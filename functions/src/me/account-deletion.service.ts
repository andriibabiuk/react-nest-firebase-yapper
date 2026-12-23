import { Injectable, Logger } from '@nestjs/common'
import { Auth, AuthErrorCode, FirebaseAuthError } from 'firebase-admin/auth'
import { AvatarStorage } from '../avatars/avatar-storage.service.js'
import { CommentsService } from '../comments/comments.service.js'
import { PostsService } from '../posts/posts.service.js'
import { UsersService } from '../users/users.service.js'

async function ignoreUserNotFound(operation: Promise<void>): Promise<void> {
  try {
    await operation
  } catch (error) {
    if (!(error instanceof FirebaseAuthError) || !error.hasCode(AuthErrorCode.USER_NOT_FOUND)) {
      throw error
    }
  }
}

@Injectable()
export class AccountDeletionService {
  private readonly logger = new Logger(AccountDeletionService.name)

  constructor(
    private readonly auth: Auth,
    private readonly usersService: UsersService,
    private readonly postsService: PostsService,
    private readonly commentsService: CommentsService,
    private readonly avatarStorage: AvatarStorage,
  ) {}

  async deleteAccount(uid: string): Promise<void> {
    await ignoreUserNotFound(this.auth.revokeRefreshTokens(uid))
    const posts = await this.postsService.deleteUserPosts(uid)
    const reactions = await this.postsService.deleteUserReactions(uid)
    const comments = await this.commentsService.deleteUserComments(uid)
    const [images, avatars] = await Promise.all([
      this.postsService.deleteUserImages(uid),
      this.avatarStorage.deleteAll(uid),
    ])
    await this.usersService.deleteProfile(uid)
    await ignoreUserNotFound(this.auth.deleteUser(uid))
    const counts = [
      `${String(posts)} posts`,
      `${String(comments)} comments`,
      `${String(reactions)} reactions`,
      `${String(images + avatars)} files`,
    ]
    this.logger.log(`Deleted account ${uid}: ${counts.join(', ')}`)
  }
}
