import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Put, Query } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { CurrentUser } from '../auth/current-user.decorator.js'
import { RequireVerifiedEmail } from '../auth/require-verified-email.decorator.js'
import { type Page } from '../common/page.js'
import { RequireAnyFieldPipe } from '../common/require-any-field.pipe.js'
import { CreatePostDto } from './create-post.dto.js'
import { ListPostsQuery } from './list-posts.query.js'
import { type PostResponse } from './post.js'
import { PostsService } from './posts.service.js'
import { SearchPostsQuery } from './search-posts.query.js'
import { SetReactionDto } from './set-reaction.dto.js'
import { UpdatePostDto } from './update-post.dto.js'

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  @RequireVerifiedEmail()
  createPost(@CurrentUser() user: AuthUser, @Body() body: CreatePostDto): Promise<PostResponse> {
    return this.postsService.createPost(user, { title: body.title, text: body.text, imagePath: body.imagePath ?? null })
  }

  @Get()
  listPosts(@CurrentUser() user: AuthUser, @Query() query: ListPostsQuery): Promise<Page<PostResponse>> {
    return this.postsService.listHotPosts(user, query.limit, query.cursor)
  }

  @Get('search')
  searchPosts(@CurrentUser() user: AuthUser, @Query() query: SearchPostsQuery): Promise<Page<PostResponse>> {
    return this.postsService.searchPosts(user, query.q, query.limit, query.cursor)
  }

  @Get(':id')
  getPost(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<PostResponse> {
    return this.postsService.getPost(user, id)
  }

  @Patch(':id')
  @RequireVerifiedEmail()
  updatePost(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new RequireAnyFieldPipe<UpdatePostDto>(['title', 'text', 'imagePath'])) body: UpdatePostDto,
  ): Promise<PostResponse> {
    return this.postsService.updatePost(user, id, { title: body.title, text: body.text, imagePath: body.imagePath })
  }

  @Delete(':id')
  @RequireVerifiedEmail()
  @HttpCode(HttpStatus.NO_CONTENT)
  deletePost(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    return this.postsService.deletePost(user, id)
  }

  @Put(':id/reaction')
  @RequireVerifiedEmail()
  setReaction(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: SetReactionDto,
  ): Promise<PostResponse> {
    return this.postsService.setReaction(user, id, body.type)
  }

  @Delete(':id/reaction')
  @RequireVerifiedEmail()
  @HttpCode(HttpStatus.NO_CONTENT)
  removeReaction(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    return this.postsService.removeReaction(user, id)
  }
}
