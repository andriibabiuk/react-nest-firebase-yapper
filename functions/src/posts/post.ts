import { type Timestamp } from 'firebase-admin/firestore'
import { type AuthorProfile } from '../users/user-profile.js'
import { type ReactionType } from './post-reaction.js'

export const POST_TITLE_MAX_LENGTH = 120
export const POST_TEXT_MAX_LENGTH = 5000

export interface PostCounts {
  likesCount: number
  dislikesCount: number
  commentsCount: number
}

export interface PostDocument extends PostCounts {
  authorId: string
  title: string
  text: string
  imagePath: string | null
  hotScore: number
  searchTokens: string[]
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface PostRecord extends PostCounts {
  id: string
  authorId: string
  title: string
  text: string
  imagePath: string | null
  hotScore: number
  createdAt: string
  updatedAt: string
}

export interface NewPost {
  title: string
  text: string
  imagePath: string | null
}

export type PostChanges = Partial<NewPost>

export interface PostUpdate {
  post: PostRecord
  previousImagePath: string | null
}

export interface DeletedPost {
  imagePath: string | null
}

export type PostMutationResult<T> = { status: 'ok'; value: T } | { status: 'not-found' } | { status: 'forbidden' }

export type PostResponse = Omit<PostRecord, 'authorId' | 'hotScore'> & {
  author: AuthorProfile
  myReaction: ReactionType | null
}
