import { Controller, Get, Param } from '@nestjs/common'
import { type PublicUserProfile } from './user-profile.js'
import { UserIdParams } from './user-id.params.js'
import { UsersService } from './users.service.js'

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  getUser(@Param() params: UserIdParams): Promise<PublicUserProfile> {
    return this.usersService.getPublicProfile(params.id)
  }
}
