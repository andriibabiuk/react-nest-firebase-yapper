import * as z from 'zod'
import { characterCount } from '@/lib/character-count'

export const COMMENT_TEXT_MAX_LENGTH = 2000

export const commentSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, { error: 'Write a comment.' })
    .refine((value) => characterCount(value) <= COMMENT_TEXT_MAX_LENGTH, {
      error: `Comment must be at most ${String(COMMENT_TEXT_MAX_LENGTH)} characters.`,
    }),
})

export type CommentInput = z.input<typeof commentSchema>
export type CommentValues = z.output<typeof commentSchema>
