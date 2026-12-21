import { IsIn, IsString } from 'class-validator'
import { REACTION_TYPES, type ReactionType } from './post-reaction.js'

export class SetReactionDto {
  @IsIn(REACTION_TYPES, { message: `$property must be one of: ${REACTION_TYPES.join(', ')}` })
  @IsString()
  type: ReactionType
}
