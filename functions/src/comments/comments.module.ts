import { Module } from '@nestjs/common'
import { UsersModule } from '../users/users.module.js'
import { CommentsController } from './comments.controller.js'
import { CommentsRepository } from './comments.repository.js'
import { CommentsService } from './comments.service.js'

@Module({
  imports: [UsersModule],
  controllers: [CommentsController],
  providers: [CommentsRepository, CommentsService],
  exports: [CommentsService],
})
export class CommentsModule {}
