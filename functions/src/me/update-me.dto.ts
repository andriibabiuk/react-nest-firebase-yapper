import { Transform, type TransformFnParams } from 'class-transformer'
import { IsString, Length, ValidateIf } from 'class-validator'
import { NAME_MAX_LENGTH } from '../users/user-profile.js'

function trimString({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : value
}

function isProvided(_object: object, value: unknown): boolean {
  return value !== undefined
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
}
