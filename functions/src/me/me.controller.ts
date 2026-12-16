import { Controller, Get } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { CurrentUser } from '../auth/current-user.decorator.js'

@Controller('me')
export class MeController {
  @Get()
  getMe(@CurrentUser() user: AuthUser): AuthUser {
    return { uid: user.uid, email: user.email, emailVerified: user.emailVerified }
  }
}
