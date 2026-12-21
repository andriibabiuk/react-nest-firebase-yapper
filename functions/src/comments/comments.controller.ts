import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { CurrentUser } from '../auth/current-user.decorator.js'
import { RequireVerifiedEmail } from '../auth/require-verified-email.decorator.js'
import { type Page } from '../common/page.js'
import { ListPostsQuery } from '../posts/list-posts.query.js'
import { type CommentResponse } from './comment.js'
import { CommentsService } from './comments.service.js'
import { CreateCommentDto } from './create-comment.dto.js'
import { UpdateCommentDto } from './update-comment.dto.js'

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
    return this.commentsService.createComment(user, postId, body.text, body.parentId ?? null)
  }

  @Get()
  listComments(@Param('postId') postId: string, @Query() query: ListPostsQuery): Promise<Page<CommentResponse>> {
    return this.commentsService.listComments(postId, query.limit, query.cursor)
  }

  @Get(':commentId/replies')
  listReplies(
    @Param('postId') postId: string,
    @Param('commentId') commentId: string,
    @Query() query: ListPostsQuery,
  ): Promise<Page<CommentResponse>> {
    return this.commentsService.listReplies(postId, commentId, query.limit, query.cursor)
  }

  @Patch(':commentId')
  @RequireVerifiedEmail()
  updateComment(
    @CurrentUser() user: AuthUser,
    @Param('postId') postId: string,
    @Param('commentId') commentId: string,
    @Body() body: UpdateCommentDto,
  ): Promise<CommentResponse> {
    return this.commentsService.updateComment(user, postId, commentId, body.text)
  }

  @Delete(':commentId')
  @RequireVerifiedEmail()
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteComment(
    @CurrentUser() user: AuthUser,
    @Param('postId') postId: string,
    @Param('commentId') commentId: string,
  ): Promise<void> {
    return this.commentsService.deleteComment(user, postId, commentId)
  }
}
