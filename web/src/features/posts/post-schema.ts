import * as z from 'zod'

export const POST_TITLE_MAX_LENGTH = 120
export const POST_TEXT_MAX_LENGTH = 5000

export function characterCount(value: string): number {
  return Array.from(value).length
}

function postFieldSchema(label: string, maxLength: number, emptyMessage: string) {
  return z
    .string()
    .trim()
    .min(1, { error: emptyMessage })
    .refine((value) => characterCount(value) <= maxLength, {
      error: `${label} must be at most ${String(maxLength)} characters.`,
    })
}

export const postSchema = z.object({
  title: postFieldSchema('Title', POST_TITLE_MAX_LENGTH, 'Enter a title.'),
  text: postFieldSchema('Text', POST_TEXT_MAX_LENGTH, 'Write something.'),
})

export type PostInput = z.input<typeof postSchema>
export type PostValues = z.output<typeof postSchema>
