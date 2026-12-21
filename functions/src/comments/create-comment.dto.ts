import { IsString, Matches, ValidateIf } from 'class-validator'
import { isProvidedAndNotNull } from '../common/is-provided.js'
import { CommentTextDto } from './comment-text.dto.js'

export const COMMENT_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/

export class CreateCommentDto extends CommentTextDto {
  @ValidateIf(isProvidedAndNotNull)
  @Matches(COMMENT_ID_PATTERN, { message: '$property must be a comment id' })
  @IsString()
  parentId?: string | null
}
