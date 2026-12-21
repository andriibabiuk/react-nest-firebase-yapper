import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { CurrentUser } from '../auth/current-user.decorator.js'
import { RequireVerifiedEmail } from '../auth/require-verified-email.decorator.js'
import { type Page } from '../common/page.js'
import { ListPostsQuery } from '../posts/list-posts.query.js'
import { type CommentResponse } from './comment.js'
import { CommentsService } from './comments.service.js'
import { CreateCommentDto } from './create-comment.dto.js'

@Controller('posts/:postId/comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post()
  @RequireVerifiedEmail()
  createComment(
    @CurrentUser() user: AuthUser,
    @Param('postId') postId: string,
    @Body() body: CreateCommentDto,
  ): Promise<CommentResponse> {
    return this.commentsService.createComment(user, postId, body.text)
  }

  @Get()
  listComments(@Param('postId') postId: string, @Query() query: ListPostsQuery): Promise<Page<CommentResponse>> {
    return this.commentsService.listComments(postId, query.limit, query.cursor)
  }
}
