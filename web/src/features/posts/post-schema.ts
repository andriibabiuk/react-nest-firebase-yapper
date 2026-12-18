import type { UseFormSetError } from 'react-hook-form'
import * as z from 'zod'
import { apiValidationFields } from '@/lib/api'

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

export type PostField = keyof PostValues

export const POST_FIELDS: Record<PostField, { label: string; maxLength: number }> = {
  title: { label: 'Title', maxLength: POST_TITLE_MAX_LENGTH },
  text: { label: 'Text', maxLength: POST_TEXT_MAX_LENGTH },
}

export const isPostField = (field: string): field is PostField => Object.hasOwn(POST_FIELDS, field)

export function setPostFieldErrors(setError: UseFormSetError<PostInput>, error: unknown): boolean {
  const fields = apiValidationFields(error).filter(isPostField)
  fields.forEach((field, index) => {
    const { label, maxLength } = POST_FIELDS[field]
    setError(field, { message: `${label} must be 1 to ${String(maxLength)} characters.` }, { shouldFocus: index === 0 })
  })
  return fields.length > 0
}
