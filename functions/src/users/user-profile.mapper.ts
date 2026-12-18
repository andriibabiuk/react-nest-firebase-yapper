import { type AuthorProfile, type PublicUserProfile, type UserProfile } from './user-profile.js'

export function toPublicUserProfile(profile: UserProfile): PublicUserProfile {
  return {
    uid: profile.uid,
    firstName: profile.firstName,
    lastName: profile.lastName,
    photoPath: profile.photoPath,
    providerPhotoUrl: profile.providerPhotoUrl,
    createdAt: profile.createdAt,
  }
}

export function toAuthorProfile(profile: UserProfile): AuthorProfile {
  return {
    uid: profile.uid,
    firstName: profile.firstName,
    lastName: profile.lastName,
    photoPath: profile.photoPath,
    providerPhotoUrl: profile.providerPhotoUrl,
  }
}

export function missingAuthorProfile(uid: string): AuthorProfile {
  return { uid, firstName: '', lastName: '', photoPath: null, providerPhotoUrl: null }
}
