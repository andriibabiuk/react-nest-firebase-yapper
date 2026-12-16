import { IsString, Length, Matches } from 'class-validator'

const USER_ID_MAX_LENGTH = 128

export class UserIdParams {
  @Matches(/^[^/]*$/, { message: '$property must not contain slashes' })
  @Length(1, USER_ID_MAX_LENGTH)
  @IsString()
  id: string
}
