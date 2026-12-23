import { Injectable } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { type Page } from '../common/page.js'
import { validationFailed } from '../common/validation-exception.factory.js'
import { type PostCursor, decodePostCursor, encodePostCursor } from '../posts/post-cursor.js'
import { PostNotFoundException } from '../posts/post-not-found.exception.js'
import { missingAuthorProfile, toAuthorProfile } from '../users/user-profile.mapper.js'
import { UsersService } from '../users/users.service.js'
import { type CommentRecord, type CommentResponse, type CommentResult, type CommentsSlice } from './comment.js'
import { CommentForbiddenException } from './comment-forbidden.exception.js'
import { CommentNotFoundException } from './comment-not-found.exception.js'
import { CommentThreadTooLargeException } from './comment-thread-too-large.exception.js'
import { toCommentResponse } from './comment.mapper.js'
import { CommentsRepository } from './comments.repository.js'

function unwrap<T>(result: CommentResult<T>): T {
  switch (result.status) {
    case 'ok':
      return result.value
    case 'post-not-found':
      throw new PostNotFoundException()
    case 'comment-not-found':
      throw new CommentNotFoundException()
    case 'forbidden':
      throw new CommentForbiddenException()
    case 'thread-too-large':
      throw new CommentThreadTooLargeException(result.maxReplies)
  }
}

function decodeCursor(value: string | undefined): PostCursor | null {
  if (value === undefined) {
    return null
  }
  const cursor = decodePostCursor(value)
  if (cursor === null) {
    throw validationFailed([{ field: 'cursor', constraints: ['cursor must be a cursor returned by a previous page'] }])
  }
  return cursor
}

@Injectable()
export class CommentsService {
  constructor(
    private readonly commentsRepository: CommentsRepository,
    private readonly usersService: UsersService,
  ) {}

  async createComment(user: AuthUser, postId: string, text: string, parentId: string | null): Promise<CommentResponse> {
    const author = await this.usersService.getOwnProfile(user)
    const comment = unwrap(await this.commentsRepository.create(postId, user.uid, text, parentId))
    return toCommentResponse(comment, toAuthorProfile(author))
  }

  async listComments(postId: string, limit: number, cursorValue: string | undefined): Promise<Page<CommentResponse>> {
    const cursor = decodeCursor(cursorValue)
    const [exists, slice] = await Promise.all([
      this.commentsRepository.postExists(postId),
      this.commentsRepository.findTopLevel(postId, limit, cursor),
    ])
    if (!exists) {
      throw new PostNotFoundException()
    }
    return this.toPage(slice)
  }

  async listReplies(
    postId: string,
    commentId: string,
    limit: number,
    cursorValue: string | undefined,
  ): Promise<Page<CommentResponse>> {
    const cursor = decodeCursor(cursorValue)
    return this.toPage(unwrap(await this.commentsRepository.findReplies(postId, commentId, limit, cursor)))
  }

  async updateComment(user: AuthUser, postId: string, commentId: string, text: string): Promise<CommentResponse> {
    const comment = unwrap(await this.commentsRepository.update(postId, commentId, user.uid, text))
    const [response] = await this.withAuthors([comment])
    return response
  }

  async deleteComment(user: AuthUser, postId: string, commentId: string): Promise<void> {
    unwrap(await this.commentsRepository.delete(postId, commentId, user.uid))
  }

  deleteUserComments(uid: string): Promise<number> {
    return this.commentsRepository.deleteByAuthor(uid)
  }

  private async toPage(slice: CommentsSlice): Promise<Page<CommentResponse>> {
    return {
      items: await this.withAuthors(slice.comments),
      nextCursor: slice.nextCursor === null ? null : encodePostCursor(slice.nextCursor),
    }
  }

  private async withAuthors(comments: CommentRecord[]): Promise<CommentResponse[]> {
    const authors = await this.usersService.getAuthorProfiles(comments.map((comment) => comment.authorId))
    return comments.map((comment) =>
      toCommentResponse(comment, authors.get(comment.authorId) ?? missingAuthorProfile(comment.authorId)),
    )
  }
}
