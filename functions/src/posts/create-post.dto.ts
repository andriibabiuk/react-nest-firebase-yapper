import { Transform } from 'class-transformer'
import { IsString, Length } from 'class-validator'
import { trimString } from '../common/trim-string.transform.js'
import { POST_TEXT_MAX_LENGTH, POST_TITLE_MAX_LENGTH } from './post.js'

export class CreatePostDto {
  @Transform(trimString)
  @Length(1, POST_TITLE_MAX_LENGTH)
  @IsString()
  title: string

  @Transform(trimString)
  @Length(1, POST_TEXT_MAX_LENGTH)
  @IsString()
  text: string
}
