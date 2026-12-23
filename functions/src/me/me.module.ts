import { Module } from '@nestjs/common'
import { UsersModule } from '../users/users.module.js'
import { AccountDeletionService } from './account-deletion.service.js'
import { MeController } from './me.controller.js'

@Module({
  imports: [UsersModule],
  controllers: [MeController],
  providers: [AccountDeletionService],
})
export class MeModule {}
