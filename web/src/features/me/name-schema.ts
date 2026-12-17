import * as z from 'zod'

export const NAME_MAX_LENGTH = 50

function nameSchema(label: string) {
  return z
    .string()
    .trim()
    .min(1, { error: `Enter your ${label.toLowerCase()}.` })
    .refine((value) => Array.from(value).length <= NAME_MAX_LENGTH, {
      error: `${label} must be at most ${String(NAME_MAX_LENGTH)} characters.`,
    })
}

export const firstNameSchema = nameSchema('First name')
export const lastNameSchema = nameSchema('Last name')
