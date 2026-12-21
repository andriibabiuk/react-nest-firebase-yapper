import { type AuthorProfile } from '../users/user-profile.js'
import { type CommentRecord, type CommentResponse } from './comment.js'

export function toCommentResponse(comment: CommentRecord, author: AuthorProfile): CommentResponse {
  return {
    id: comment.id,
    postId: comment.postId,
    parentId: comment.parentId,
    author,
    text: comment.text,
    repliesCount: comment.repliesCount,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
  }
}
