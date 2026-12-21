import { Controller, Get, Param, Query } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { CurrentUser } from '../auth/current-user.decorator.js'
import { type Page } from '../common/page.js'
import { UserIdParams } from '../users/user-id.params.js'
import { ListPostsQuery } from './list-posts.query.js'
import { type PostResponse } from './post.js'
import { PostsService } from './posts.service.js'

@Controller('users/:id/posts')
export class UserPostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  listUserPosts(
    @CurrentUser() user: AuthUser,
    @Param() params: UserIdParams,
    @Query() query: ListPostsQuery,
  ): Promise<Page<PostResponse>> {
    return this.postsService.listUserPosts(user, params.id, query.limit, query.cursor)
  }
}
