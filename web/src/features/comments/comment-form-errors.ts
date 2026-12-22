import type { UseFormSetError } from 'react-hook-form'
import { isEmailNotVerifiedError } from '@/features/posts/post-form-errors'
import { apiErrorMessage, apiValidationFields } from '@/lib/api'
import { COMMENT_TEXT_MAX_LENGTH, type CommentInput } from './comment-schema'

type CommentFormErrorMessages = {
  emailNotVerified: string
  fallback: string
}

export function setCommentFormErrors(
  setError: UseFormSetError<CommentInput>,
  error: unknown,
  messages: CommentFormErrorMessages,
): void {
  if (apiValidationFields(error).includes('text')) {
    setError(
      'text',
      { message: `Comment must be 1 to ${String(COMMENT_TEXT_MAX_LENGTH)} characters.` },
      { shouldFocus: true },
    )
    return
  }
  const message = isEmailNotVerifiedError(error) ? messages.emailNotVerified : apiErrorMessage(error, messages.fallback)
  setError('root', { message })
}
