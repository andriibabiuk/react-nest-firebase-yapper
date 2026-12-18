import { Injectable } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { type Page } from '../common/page.js'
import { validationFailed } from '../common/validation-exception.factory.js'
import { missingAuthorProfile, toAuthorProfile } from '../users/user-profile.mapper.js'
import { UsersService } from '../users/users.service.js'
import { type NewPost, type PostChanges, type PostMutationResult, type PostRecord, type PostResponse } from './post.js'
import { decodePostCursor, encodePostCursor } from './post-cursor.js'
import { toPostResponse } from './post.mapper.js'
import { PostForbiddenException } from './post-forbidden.exception.js'
import { PostNotFoundException } from './post-not-found.exception.js'
import { PostsRepository } from './posts.repository.js'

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

@Injectable()
export class PostsService {
  constructor(
    private readonly postsRepository: PostsRepository,
    private readonly usersService: UsersService,
  ) {}

  async createPost(user: AuthUser, input: NewPost): Promise<PostResponse> {
    const author = await this.usersService.getOwnProfile(user)
    const post = await this.postsRepository.create(user.uid, input)
    return toPostResponse(post, toAuthorProfile(author))
  }

  async getPost(id: string): Promise<PostResponse> {
    const post = await this.postsRepository.findById(id)
    if (!post) {
      throw new PostNotFoundException()
    }
    const [response] = await this.withAuthors([post])
    return response
  }

  async listUserPosts(uid: string, limit: number, cursorValue: string | undefined): Promise<Page<PostResponse>> {
    const cursor = cursorValue === undefined ? null : decodePostCursor(cursorValue)
    if (cursorValue !== undefined && cursor === null) {
      throw validationFailed([
        { field: 'cursor', constraints: ['cursor must be a cursor returned by a previous page'] },
      ])
    }
    const [, slice] = await Promise.all([
      this.usersService.getPublicProfile(uid),
      this.postsRepository.findByAuthor(uid, limit, cursor),
    ])
    return {
      items: await this.withAuthors(slice.posts),
      nextCursor: slice.nextCursor === null ? null : encodePostCursor(slice.nextCursor),
    }
  }

  async updatePost(user: AuthUser, id: string, changes: PostChanges): Promise<PostResponse> {
    const post = unwrap(await this.postsRepository.update(id, user.uid, changes))
    const [response] = await this.withAuthors([post])
    return response
  }

  async deletePost(user: AuthUser, id: string): Promise<void> {
    unwrap(await this.postsRepository.delete(id, user.uid))
  }

  private async withAuthors(posts: PostRecord[]): Promise<PostResponse[]> {
    const authors = await this.usersService.getAuthorProfiles(posts.map((post) => post.authorId))
    return posts.map((post) => toPostResponse(post, authors.get(post.authorId) ?? missingAuthorProfile(post.authorId)))
  }
}
