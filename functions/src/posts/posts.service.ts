import { Injectable } from '@nestjs/common'
import { type AuthUser } from '../auth/auth-user.js'
import { missingAuthorProfile, toAuthorProfile } from '../users/user-profile.mapper.js'
import { UsersService } from '../users/users.service.js'
import { type NewPost, type PostRecord, type PostResponse } from './post.js'
import { toPostResponse } from './post.mapper.js'
import { PostNotFoundException } from './post-not-found.exception.js'
import { PostsRepository } from './posts.repository.js'

@Injectable()
export class PostsService {
  constructor(
    private readonly postsRepository: PostsRepository,
    private readonly usersService: UsersService,
  ) {}

  async createPost(user: AuthUser, input: NewPost): Promise<PostResponse> {
    const author = await this.usersService.getOwnProfile(user)
    const post = await this.postsRepository.create(user.uid, input)
    return toPostResponse(post, toAuthorProfile(author))
  }

  async getPost(id: string): Promise<PostResponse> {
    const post = await this.postsRepository.findById(id)
    if (!post) {
      throw new PostNotFoundException()
    }
    const [response] = await this.withAuthors([post])
    return response
  }

  private async withAuthors(posts: PostRecord[]): Promise<PostResponse[]> {
    const authors = await this.usersService.getAuthorProfiles(posts.map((post) => post.authorId))
    return posts.map((post) => toPostResponse(post, authors.get(post.authorId) ?? missingAuthorProfile(post.authorId)))
  }
}
