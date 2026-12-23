import { Injectable } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { type Page } from '../common/page.js'
import { validationFailed } from '../common/validation-exception.factory.js'
import { UploadedImageService } from '../uploads/uploaded-image.service.js'
import { missingAuthorProfile, toAuthorProfile } from '../users/user-profile.mapper.js'
import { UsersService } from '../users/users.service.js'
import { type NewPost, type PostChanges, type PostMutationResult, type PostRecord, type PostResponse } from './post.js'
import { decodeHotPostCursor, decodePostCursor, encodeHotPostCursor, encodePostCursor } from './post-cursor.js'
import { POST_IMAGE_POLICY, POST_IMAGE_PROBLEM_MESSAGES, isOwnPostImagePath } from './post-image-policy.js'
import { toPostResponse } from './post.mapper.js'
import { type ReactionType } from './post-reaction.js'
import { PostReactionsRepository } from './post-reactions.repository.js'
import { PostForbiddenException } from './post-forbidden.exception.js'
import { PostNotFoundException } from './post-not-found.exception.js'
import { PostsRepository } from './posts.repository.js'
import { searchQueryTerms } from './search-tokens.js'

function unwrap<T>(result: PostMutationResult<T>): T {
  switch (result.status) {
    case 'ok':
      return result.value
    case 'not-found':
      throw new PostNotFoundException()
    case 'forbidden':
      throw new PostForbiddenException()
  }
}

function decodeCursor<C>(value: string | undefined, decode: (value: string) => C | null): C | null {
  if (value === undefined) {
    return null
  }
  const cursor = decode(value)
  if (cursor === null) {
    throw validationFailed([{ field: 'cursor', constraints: ['cursor must be a cursor returned by a previous page'] }])
  }
  return cursor
}

@Injectable()
export class PostsService {
  constructor(
    private readonly postsRepository: PostsRepository,
    private readonly postReactionsRepository: PostReactionsRepository,
    private readonly usersService: UsersService,
    private readonly uploadedImages: UploadedImageService,
  ) {}

  async createPost(user: AuthUser, input: NewPost): Promise<PostResponse> {
    await this.assertUsableImage(user.uid, input.imagePath)
    const author = await this.usersService.getOwnProfile(user)
    const post = await this.postsRepository.create(user.uid, input)
    return toPostResponse(post, toAuthorProfile(author), null)
  }

  async getPost(viewer: AuthUser, id: string): Promise<PostResponse> {
    const post = await this.postsRepository.findById(id)
    if (!post) {
      throw new PostNotFoundException()
    }
    const [response] = await this.toResponses(viewer.uid, [post])
    return response
  }

  async listUserPosts(
    viewer: AuthUser,
    uid: string,
    limit: number,
    cursorValue: string | undefined,
  ): Promise<Page<PostResponse>> {
    const cursor = decodeCursor(cursorValue, decodePostCursor)
    const [, slice] = await Promise.all([
      this.usersService.getPublicProfile(uid),
      this.postsRepository.findByAuthor(uid, limit, cursor),
    ])
    return {
      items: await this.toResponses(viewer.uid, slice.posts),
      nextCursor: slice.nextCursor === null ? null : encodePostCursor(slice.nextCursor),
    }
  }

  async listHotPosts(viewer: AuthUser, limit: number, cursorValue: string | undefined): Promise<Page<PostResponse>> {
    const slice = await this.postsRepository.findHot(limit, decodeCursor(cursorValue, decodeHotPostCursor))
    return {
      items: await this.toResponses(viewer.uid, slice.posts),
      nextCursor: slice.nextCursor === null ? null : encodeHotPostCursor(slice.nextCursor),
    }
  }

  async searchPosts(
    viewer: AuthUser,
    q: string,
    limit: number,
    cursorValue: string | undefined,
  ): Promise<Page<PostResponse>> {
    const cursor = decodeCursor(cursorValue, decodePostCursor)
    const slice = await this.postsRepository.search(searchQueryTerms(q), limit, cursor)
    return {
      items: await this.toResponses(viewer.uid, slice.posts),
      nextCursor: slice.nextCursor === null ? null : encodePostCursor(slice.nextCursor),
    }
  }

  async updatePost(user: AuthUser, id: string, changes: PostChanges): Promise<PostResponse> {
    await this.assertUsableImage(user.uid, changes.imagePath)
    const { post, previousImagePath } = unwrap(await this.postsRepository.update(id, user.uid, changes))
    if (changes.imagePath !== undefined && previousImagePath !== changes.imagePath) {
      await this.deleteImageQuietly(user.uid, previousImagePath)
    }
    const [response] = await this.toResponses(user.uid, [post])
    return response
  }

  async deletePost(user: AuthUser, id: string): Promise<void> {
    const deleted = unwrap(await this.postsRepository.delete(id, user.uid))
    await this.deleteImageQuietly(user.uid, deleted.imagePath)
  }

  deleteUserPosts(uid: string): Promise<number> {
    return this.postsRepository.deleteByAuthor(uid)
  }

  deleteUserReactions(uid: string): Promise<number> {
    return this.postReactionsRepository.deleteByUser(uid)
  }

  deleteUserImages(uid: string): Promise<number> {
    return this.uploadedImages.deleteAll(POST_IMAGE_POLICY, uid)
  }

  async setReaction(user: AuthUser, id: string, type: ReactionType): Promise<PostResponse> {
    const post = unwrap(await this.postReactionsRepository.set(id, user.uid, type))
    const authors = await this.usersService.getAuthorProfiles([post.authorId])
    return toPostResponse(post, authors.get(post.authorId) ?? missingAuthorProfile(post.authorId), type)
  }

  async removeReaction(user: AuthUser, id: string): Promise<void> {
    unwrap(await this.postReactionsRepository.set(id, user.uid, null))
  }

  private async assertUsableImage(uid: string, imagePath: string | null | undefined): Promise<void> {
    if (typeof imagePath !== 'string') {
      return
    }
    const problem = await this.uploadedImages.findProblem(POST_IMAGE_POLICY, uid, imagePath)
    if (problem !== null) {
      throw validationFailed([{ field: 'imagePath', constraints: [POST_IMAGE_PROBLEM_MESSAGES[problem]] }])
    }
  }

  private async deleteImageQuietly(uid: string, imagePath: string | null): Promise<void> {
    if (imagePath !== null && isOwnPostImagePath(uid, imagePath)) {
      await this.uploadedImages.deleteQuietly(imagePath)
    }
  }

  private async toResponses(viewerUid: string, posts: PostRecord[]): Promise<PostResponse[]> {
    const [authors, reactions] = await Promise.all([
      this.usersService.getAuthorProfiles(posts.map((post) => post.authorId)),
      this.postReactionsRepository.findTypes(
        posts.map((post) => post.id),
        viewerUid,
      ),
    ])
    return posts.map((post) =>
      toPostResponse(
        post,
        authors.get(post.authorId) ?? missingAuthorProfile(post.authorId),
        reactions.get(post.id) ?? null,
      ),
    )
  }
}
