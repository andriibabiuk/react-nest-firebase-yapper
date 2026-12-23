import { Injectable, Logger } from '@nestjs/common'
import { Auth, AuthErrorCode, FirebaseAuthError } from 'firebase-admin/auth'
import { UsersService } from '../users/users.service.js'

async function ignoreUserNotFound(operation: Promise<void>): Promise<void> {
  try {
    await operation
  } catch (error) {
    if (!(error instanceof FirebaseAuthError) || !error.hasCode(AuthErrorCode.USER_NOT_FOUND)) {
      throw error
    }
  }
}

@Injectable()
export class AccountDeletionService {
  private readonly logger = new Logger(AccountDeletionService.name)

  constructor(
    private readonly auth: Auth,
    private readonly usersService: UsersService,
  ) {}

  async deleteAccount(uid: string): Promise<void> {
    await ignoreUserNotFound(this.auth.revokeRefreshTokens(uid))
    await this.usersService.deleteProfile(uid)
    await ignoreUserNotFound(this.auth.deleteUser(uid))
    this.logger.log(`Deleted account ${uid}`)
  }
}
