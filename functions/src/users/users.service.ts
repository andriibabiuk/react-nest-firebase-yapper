import { Injectable } from '@nestjs/common'
import { AvatarStorage } from '../avatars/avatar-storage.service.js'
import { isOwnAvatarPath } from '../avatars/avatar-policy.js'
import { validationFailed } from '../common/validation-exception.factory.js'
import {
  NAME_MAX_LENGTH,
  type NewUserProfile,
  type PublicUserProfile,
  type UserProfile,
  type UserProfileChanges,
} from './user-profile.js'
import { toPublicUserProfile } from './user-profile.mapper.js'
import { UserNotFoundException } from './user-not-found.exception.js'
import { UsersRepository } from './users.repository.js'

function limitName(name: string): string {
  return Array.from(name).slice(0, NAME_MAX_LENGTH).join('').trim()
}

function namesFromDisplayName(name: string | null): NewUserProfile {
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

  async getOrCreateProfile(uid: string, displayName: string | null): Promise<UserProfile> {
    const existing = await this.usersRepository.findById(uid)
    if (existing) {
      return existing
    }
    return this.usersRepository.createIfAbsent(uid, namesFromDisplayName(displayName))
  }

  async getPublicProfile(uid: string): Promise<PublicUserProfile> {
    const profile = await this.usersRepository.findById(uid)
    if (!profile) {
      throw new UserNotFoundException()
    }
    return toPublicUserProfile(profile)
  }

  async updateProfile(uid: string, displayName: string | null, changes: UserProfileChanges): Promise<UserProfile> {
    if (typeof changes.photoPath === 'string') {
      const problem = await this.avatarStorage.findProblem(uid, changes.photoPath)
      if (problem !== null) {
        throw validationFailed([{ field: 'photoPath', constraints: [problem] }])
      }
    }
    await this.getOrCreateProfile(uid, displayName)
    const { profile, previousPhotoPath } = await this.usersRepository.update(uid, changes)
    if (previousPhotoPath && previousPhotoPath !== profile.photoPath && isOwnAvatarPath(uid, previousPhotoPath)) {
      await this.avatarStorage.deleteQuietly(previousPhotoPath)
    }
    return profile
  }
}
