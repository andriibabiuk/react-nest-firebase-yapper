import { type Timestamp } from 'firebase-admin/firestore'

export const REACTION_TYPES = ['like', 'dislike'] as const

export type ReactionType = (typeof REACTION_TYPES)[number]

export interface ReactionDocument {
  uid: string
  type: ReactionType
  createdAt: Timestamp
  updatedAt: Timestamp
}
