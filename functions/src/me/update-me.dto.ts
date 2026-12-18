import { Transform } from 'class-transformer'
import { IsString, Length, Matches, ValidateIf } from 'class-validator'
import { AVATAR_PATH_PATTERN } from '../avatars/avatar-policy.js'
import { isProvided, isProvidedAndNotNull } from '../common/is-provided.js'
import { trimString } from '../common/trim-string.transform.js'
import { NAME_MAX_LENGTH } from '../users/user-profile.js'

export class UpdateMeDto {
  @ValidateIf(isProvided)
  @Transform(trimString)
  @Length(1, NAME_MAX_LENGTH)
  @IsString()
  firstName?: string

  @ValidateIf(isProvided)
  @Transform(trimString)
  @Length(1, NAME_MAX_LENGTH)
  @IsString()
  lastName?: string

  @ValidateIf(isProvidedAndNotNull)
  @Matches(AVATAR_PATH_PATTERN, { message: '$property must be an avatar path like users/{uid}/avatars/{id}' })
  @IsString()
  photoPath?: string | null
}
