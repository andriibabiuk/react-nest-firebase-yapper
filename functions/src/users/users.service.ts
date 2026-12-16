import { Injectable } from '@nestjs/common'
import { type NewUserProfile, type UserProfile } from './user-profile.js'
import { UsersRepository } from './users.repository.js'

function namesFromDisplayName(name: string | null): NewUserProfile {
  const trimmed = name?.trim() ?? ''
  const space = trimmed.indexOf(' ')
  if (space === -1) {
    return { firstName: trimmed, lastName: '' }
  }
  return { firstName: trimmed.slice(0, space), lastName: trimmed.slice(space + 1).trim() }
}

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async getOrCreateProfile(uid: string, displayName: string | null): Promise<UserProfile> {
    const existing = await this.usersRepository.findById(uid)
    if (existing) {
      return existing
    }
    return this.usersRepository.createIfAbsent(uid, namesFromDisplayName(displayName))
  }
}
