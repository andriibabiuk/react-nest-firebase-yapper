import { Controller, Get } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { CurrentUser } from '../auth/current-user.decorator.js'
import { type UserProfile } from '../users/user-profile.js'
import { UsersService } from '../users/users.service.js'

type MeResponse = UserProfile & Pick<AuthUser, 'email' | 'emailVerified'>

@Controller('me')
export class MeController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getMe(@CurrentUser() user: AuthUser): Promise<MeResponse> {
    const profile = await this.usersService.getOrCreateProfile(user.uid, user.name)
    return { ...profile, email: user.email, emailVerified: user.emailVerified }
  }
}
