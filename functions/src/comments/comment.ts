import { type Timestamp } from 'firebase-admin/firestore'
import { type PostCursor } from '../posts/post-cursor.js'
import { type AuthorProfile } from '../users/user-profile.js'

export const COMMENT_TEXT_MAX_LENGTH = 2000

export interface CommentDocument {
  authorId: string
  text: string
  parentId: string | null
  repliesCount: number
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface CommentRecord {
  id: string
  postId: string
  authorId: string
  text: string
  parentId: string | null
  repliesCount: number
  createdAt: string
  updatedAt: string
}

export interface CommentsSlice {
  comments: CommentRecord[]
  nextCursor: PostCursor | null
}

export type CommentResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'post-not-found' }
  | { status: 'comment-not-found' }
  | { status: 'forbidden' }
  | { status: 'thread-too-large'; maxReplies: number }

export type CommentResponse = Omit<CommentRecord, 'authorId'> & { author: AuthorProfile }
