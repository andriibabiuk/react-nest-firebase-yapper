import { Transform, type TransformFnParams } from 'class-transformer'
import { IsString, Length, Matches, ValidateIf } from 'class-validator'
import { AVATAR_PATH_PATTERN } from '../avatars/avatar-policy.js'
import { NAME_MAX_LENGTH } from '../users/user-profile.js'

function trimString({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : value
}

function isProvided(_object: object, value: unknown): boolean {
  return value !== undefined
}

function isProvidedAndNotNull(_object: object, value: unknown): boolean {
  return value !== undefined && value !== null
}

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
