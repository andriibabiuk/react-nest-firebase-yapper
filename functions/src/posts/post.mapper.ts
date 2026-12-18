import { type AuthorProfile } from '../users/user-profile.js'
import { type PostRecord, type PostResponse } from './post.js'

export function toPostResponse(post: PostRecord, author: AuthorProfile): PostResponse {
  return {
    id: post.id,
    author,
    title: post.title,
    text: post.text,
    imagePath: post.imagePath,
    likesCount: post.likesCount,
    dislikesCount: post.dislikesCount,
    commentsCount: post.commentsCount,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  }
}
