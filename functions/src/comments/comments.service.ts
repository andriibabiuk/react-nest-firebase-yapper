import { Injectable } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { type Page } from '../common/page.js'
import { validationFailed } from '../common/validation-exception.factory.js'
import { decodePostCursor, encodePostCursor } from '../posts/post-cursor.js'
import { PostNotFoundException } from '../posts/post-not-found.exception.js'
import { missingAuthorProfile, toAuthorProfile } from '../users/user-profile.mapper.js'
import { UsersService } from '../users/users.service.js'
import { type CommentMutationResult, type CommentRecord, type CommentResponse } from './comment.js'
import { CommentForbiddenException } from './comment-forbidden.exception.js'
import { CommentNotFoundException } from './comment-not-found.exception.js'
import { toCommentResponse } from './comment.mapper.js'
import { CommentsRepository } from './comments.repository.js'

function unwrap<T>(result: CommentMutationResult<T>): T {
  switch (result.status) {
    case 'ok':
      return result.value
    case 'post-not-found':
      throw new PostNotFoundException()
    case 'comment-not-found':
      throw new CommentNotFoundException()
    case 'forbidden':
      throw new CommentForbiddenException()
  }
}

@Injectable()
export class CommentsService {
  constructor(
    private readonly commentsRepository: CommentsRepository,
    private readonly usersService: UsersService,
  ) {}

  async createComment(user: AuthUser, postId: string, text: string): Promise<CommentResponse> {
    const author = await this.usersService.getOwnProfile(user)
    const comment = await this.commentsRepository.create(postId, user.uid, text)
    if (!comment) {
      throw new PostNotFoundException()
    }
    return toCommentResponse(comment, toAuthorProfile(author))
  }

  async listComments(postId: string, limit: number, cursorValue: string | undefined): Promise<Page<CommentResponse>> {
    const cursor = cursorValue === undefined ? null : decodePostCursor(cursorValue)
    if (cursorValue !== undefined && cursor === null) {
      throw validationFailed([
        { field: 'cursor', constraints: ['cursor must be a cursor returned by a previous page'] },
      ])
    }
    const [exists, slice] = await Promise.all([
      this.commentsRepository.postExists(postId),
      this.commentsRepository.findTopLevel(postId, limit, cursor),
    ])
    if (!exists) {
      throw new PostNotFoundException()
    }
    return {
      items: await this.withAuthors(slice.comments),
      nextCursor: slice.nextCursor === null ? null : encodePostCursor(slice.nextCursor),
    }
  }

  async updateComment(user: AuthUser, postId: string, commentId: string, text: string): Promise<CommentResponse> {
    const comment = unwrap(await this.commentsRepository.update(postId, commentId, user.uid, text))
    const [response] = await this.withAuthors([comment])
    return response
  }

  async deleteComment(user: AuthUser, postId: string, commentId: string): Promise<void> {
    unwrap(await this.commentsRepository.delete(postId, commentId, user.uid))
  }

  private async withAuthors(comments: CommentRecord[]): Promise<CommentResponse[]> {
    const authors = await this.usersService.getAuthorProfiles(comments.map((comment) => comment.authorId))
    return comments.map((comment) =>
      toCommentResponse(comment, authors.get(comment.authorId) ?? missingAuthorProfile(comment.authorId)),
    )
  }
}
