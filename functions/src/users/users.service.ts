import { Injectable } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { AvatarStorage } from '../avatars/avatar-storage.service.js'
import { isOwnAvatarPath } from '../avatars/avatar-policy.js'
import { validationFailed } from '../common/validation-exception.factory.js'
import {
  NAME_MAX_LENGTH,
  type AuthorProfile,
  type NewUserProfile,
  type PublicUserProfile,
  type UserProfile,
  type UserProfileChanges,
  type UserProfileWrite,
} from './user-profile.js'
import { toProviderPhotoUrl } from './provider-photo-url.js'
import { missingAuthorProfile, toAuthorProfile, toPublicUserProfile } from './user-profile.mapper.js'
import { UserNotFoundException } from './user-not-found.exception.js'
import { UsersRepository } from './users.repository.js'

function limitName(name: string): string {
  return Array.from(name).slice(0, NAME_MAX_LENGTH).join('').trim()
}

type ProfileNames = Pick<NewUserProfile, 'firstName' | 'lastName'>

function namesFromDisplayName(name: string | null): ProfileNames {
  const trimmed = name?.trim() ?? ''
  const space = trimmed.indexOf(' ')
  if (space === -1) {
    return { firstName: limitName(trimmed), lastName: '' }
  }
  return { firstName: limitName(trimmed.slice(0, space)), lastName: limitName(trimmed.slice(space + 1).trim()) }
}

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly avatarStorage: AvatarStorage,
  ) {}

  async getOwnProfile(user: AuthUser): Promise<UserProfile> {
    const existing = await this.usersRepository.findById(user.uid)
    if (!existing) {
      return this.createProfile(user)
    }
    const providerPhotoUrl = toProviderPhotoUrl(user.picture)
    if (providerPhotoUrl !== null && existing.photoPath === null && existing.providerPhotoUrl === null) {
      return this.usersRepository.fillProviderPhotoUrl(user.uid, providerPhotoUrl)
    }
    return existing
  }

  private async ensureProfile(user: AuthUser): Promise<void> {
    if (!(await this.usersRepository.findById(user.uid))) {
      await this.createProfile(user)
    }
  }

  private createProfile(user: AuthUser): Promise<UserProfile> {
    return this.usersRepository.createIfAbsent(user.uid, {
      ...namesFromDisplayName(user.name),
      providerPhotoUrl: toProviderPhotoUrl(user.picture),
    })
  }

  deleteProfile(uid: string): Promise<void> {
    return this.usersRepository.delete(uid)
  }

  async getPublicProfile(uid: string): Promise<PublicUserProfile> {
    const profile = await this.usersRepository.findById(uid)
    if (!profile) {
      throw new UserNotFoundException()
    }
    return toPublicUserProfile(profile)
  }

  async getAuthorProfiles(uids: readonly string[]): Promise<Map<string, AuthorProfile>> {
    const profiles = await this.usersRepository.findByIds(uids)
    const authors = new Map(profiles.map((profile) => [profile.uid, toAuthorProfile(profile)]))
    for (const uid of uids) {
      if (!authors.has(uid)) {
        authors.set(uid, missingAuthorProfile(uid))
      }
    }
    return authors
  }

  async updateProfile(user: AuthUser, changes: UserProfileChanges): Promise<UserProfile> {
    const { uid } = user
    if (typeof changes.photoPath === 'string') {
      const problem = await this.avatarStorage.findProblem(uid, changes.photoPath)
      if (problem !== null) {
        throw validationFailed([{ field: 'photoPath', constraints: [problem] }])
      }
    }
    await this.ensureProfile(user)
    const write: UserProfileWrite = changes.photoPath === undefined ? changes : { ...changes, providerPhotoUrl: null }
    const { profile, previousPhotoPath } = await this.usersRepository.update(uid, write)
    if (previousPhotoPath && previousPhotoPath !== profile.photoPath && isOwnAvatarPath(uid, previousPhotoPath)) {
      await this.avatarStorage.deleteQuietly(previousPhotoPath)
    }
    return profile
  }
}
