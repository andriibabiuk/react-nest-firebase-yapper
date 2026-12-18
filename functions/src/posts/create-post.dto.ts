import { Transform } from 'class-transformer'
import { IsString, Length, Matches, ValidateIf } from 'class-validator'
import { isProvidedAndNotNull } from '../common/is-provided.js'
import { trimString } from '../common/trim-string.transform.js'
import { POST_IMAGE_PATH_PATTERN } from './post-image-policy.js'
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

  @ValidateIf(isProvidedAndNotNull)
  @Matches(POST_IMAGE_PATH_PATTERN, { message: '$property must be a post image path like posts/{uid}/{id}' })
  @IsString()
  imagePath?: string | null
}
