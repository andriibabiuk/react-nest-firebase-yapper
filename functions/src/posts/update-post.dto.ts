import { Transform } from 'class-transformer'
import { IsString, Length, ValidateIf } from 'class-validator'
import { isProvided } from '../common/is-provided.js'
import { trimString } from '../common/trim-string.transform.js'
import { POST_TEXT_MAX_LENGTH, POST_TITLE_MAX_LENGTH } from './post.js'

export class UpdatePostDto {
  @ValidateIf(isProvided)
  @Transform(trimString)
  @Length(1, POST_TITLE_MAX_LENGTH)
  @IsString()
  title?: string

  @ValidateIf(isProvided)
  @Transform(trimString)
  @Length(1, POST_TEXT_MAX_LENGTH)
  @IsString()
  text?: string
}
