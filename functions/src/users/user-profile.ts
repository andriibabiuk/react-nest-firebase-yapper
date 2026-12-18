import { type Timestamp } from 'firebase-admin/firestore'

export const NAME_MAX_LENGTH = 50

export interface UserDocument {
  firstName: string
  lastName: string
  photoPath: string | null
  providerPhotoUrl?: string | null
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface UserProfile {
  uid: string
  firstName: string
  lastName: string
  photoPath: string | null
  providerPhotoUrl: string | null
  createdAt: string
  updatedAt: string
}

export interface NewUserProfile {
  firstName: string
  lastName: string
  providerPhotoUrl: string | null
}

export type UserProfileChanges = Partial<Pick<UserProfile, 'firstName' | 'lastName' | 'photoPath'>>

export type UserProfileWrite = UserProfileChanges & { providerPhotoUrl?: null }

export interface UserProfileUpdate {
  profile: UserProfile
  previousPhotoPath: string | null
}

export type AuthorProfile = Pick<UserProfile, 'uid' | 'firstName' | 'lastName' | 'photoPath' | 'providerPhotoUrl'>

export type PublicUserProfile = Pick<
  UserProfile,
  'uid' | 'firstName' | 'lastName' | 'photoPath' | 'providerPhotoUrl' | 'createdAt'
>
