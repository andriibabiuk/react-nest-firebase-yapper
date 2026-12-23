import { Module } from '@nestjs/common'
import { AvatarsModule } from '../avatars/avatars.module.js'
import { CommentsModule } from '../comments/comments.module.js'
import { PostsModule } from '../posts/posts.module.js'
import { UsersModule } from '../users/users.module.js'
import { AccountDeletionService } from './account-deletion.service.js'
import { MeController } from './me.controller.js'

@Module({
  imports: [UsersModule, PostsModule, CommentsModule, AvatarsModule],
  controllers: [MeController],
  providers: [AccountDeletionService],
})
export class MeModule {}
