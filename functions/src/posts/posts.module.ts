import { Module } from '@nestjs/common'
import { UploadsModule } from '../uploads/uploads.module.js'
import { UsersModule } from '../users/users.module.js'
import { PostsController } from './posts.controller.js'
import { PostsRepository } from './posts.repository.js'
import { PostsService } from './posts.service.js'
import { UserPostsController } from './user-posts.controller.js'

@Module({
  imports: [UsersModule, UploadsModule],
  controllers: [PostsController, UserPostsController],
  providers: [PostsRepository, PostsService],
})
export class PostsModule {}
