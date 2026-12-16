import { type Timestamp } from 'firebase-admin/firestore'

export interface UserDocument {
  firstName: string
  lastName: string
  photoPath: string | null
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface UserProfile {
  uid: string
  firstName: string
  lastName: string
  photoPath: string | null
  createdAt: string
  updatedAt: string
}

export interface NewUserProfile {
  firstName: string
  lastName: string
}
