import { Transform } from 'class-transformer'
import { IsString, Length } from 'class-validator'
import { trimString } from '../common/trim-string.transform.js'
import { COMMENT_TEXT_MAX_LENGTH } from './comment.js'

export class CreateCommentDto {
  @Transform(trimString)
  @Length(1, COMMENT_TEXT_MAX_LENGTH)
  @IsString()
  text: string
}
