import { Transform, type TransformFnParams } from 'class-transformer'
import { IsInt, IsString, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator'
import { isProvided } from '../common/is-provided.js'

export const POSTS_PAGE_DEFAULT_LIMIT = 20
export const POSTS_PAGE_MAX_LIMIT = 50
const CURSOR_MAX_LENGTH = 4096
const DIGITS_PATTERN = /^\d{1,3}$/

function toInteger({ value }: TransformFnParams): unknown {
  return typeof value === 'string' && DIGITS_PATTERN.test(value) ? Number(value) : value
}

export class ListPostsQuery {
  @Transform(toInteger)
  @Max(POSTS_PAGE_MAX_LIMIT)
  @Min(1)
  @IsInt()
  limit: number = POSTS_PAGE_DEFAULT_LIMIT

  @ValidateIf(isProvided)
  @Matches(/^[A-Za-z0-9_-]+$/, { message: '$property must be a cursor returned by a previous page' })
  @MaxLength(CURSOR_MAX_LENGTH)
  @IsString()
  cursor?: string
}
