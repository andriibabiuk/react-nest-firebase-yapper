import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { CurrentUser } from '../auth/current-user.decorator.js'
import { RequireRecentLogin } from '../auth/require-recent-login.decorator.js'
import { RequireAnyFieldPipe } from '../common/require-any-field.pipe.js'
import { type UserProfile } from '../users/user-profile.js'
import { UsersService } from '../users/users.service.js'
import { AccountDeletionService } from './account-deletion.service.js'
import { UpdateMeDto } from './update-me.dto.js'

type MeResponse = UserProfile & Pick<AuthUser, 'email' | 'emailVerified'>

function toMeResponse(profile: UserProfile, user: AuthUser): MeResponse {
  return { ...profile, email: user.email, emailVerified: user.emailVerified }
}

@Controller('me')
export class MeController {
  constructor(
    private readonly usersService: UsersService,
    private readonly accountDeletion: AccountDeletionService,
  ) {}

  @Get()
  async getMe(@CurrentUser() user: AuthUser): Promise<MeResponse> {
    return toMeResponse(await this.usersService.getOwnProfile(user), user)
  }

  @Patch()
  async updateMe(
    @CurrentUser() user: AuthUser,
    @Body(new RequireAnyFieldPipe<UpdateMeDto>(['firstName', 'lastName', 'photoPath'])) body: UpdateMeDto,
  ): Promise<MeResponse> {
    const changes = { firstName: body.firstName, lastName: body.lastName, photoPath: body.photoPath }
    return toMeResponse(await this.usersService.updateProfile(user, changes), user)
  }

  @Delete()
  @RequireRecentLogin()
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteMe(@CurrentUser() user: AuthUser): Promise<void> {
    return this.accountDeletion.deleteAccount(user.uid)
  }
}
