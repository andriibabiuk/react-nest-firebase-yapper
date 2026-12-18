import { Body, Controller, Get, Param, Post } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { CurrentUser } from '../auth/current-user.decorator.js'
import { RequireVerifiedEmail } from '../auth/require-verified-email.decorator.js'
import { CreatePostDto } from './create-post.dto.js'
import { type PostResponse } from './post.js'
import { PostsService } from './posts.service.js'

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  @RequireVerifiedEmail()
  createPost(@CurrentUser() user: AuthUser, @Body() body: CreatePostDto): Promise<PostResponse> {
    return this.postsService.createPost(user, { title: body.title, text: body.text })
  }

  @Get(':id')
  getPost(@Param('id') id: string): Promise<PostResponse> {
    return this.postsService.getPost(id)
  }
}
