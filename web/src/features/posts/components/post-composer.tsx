import { zodResolver } from '@hookform/resolvers/zod'
import { type Control, Controller, useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/features/auth/auth-context'
import { needsEmailVerification } from '@/features/auth/email-verification'
import { apiErrorMessage, apiValidationFields } from '@/lib/api'
import { postPath } from '@/lib/paths'
import { cn } from '@/lib/utils'
import { isEmailNotVerifiedError, useCreatePost } from '../create-post-mutation'
import {
  characterCount,
  POST_TEXT_MAX_LENGTH,
  POST_TITLE_MAX_LENGTH,
  type PostInput,
  type PostValues,
  postSchema,
} from '../post-schema'

type PostField = keyof PostValues

const FIELDS: Record<PostField, { label: string; maxLength: number }> = {
  title: { label: 'Title', maxLength: POST_TITLE_MAX_LENGTH },
  text: { label: 'Text', maxLength: POST_TEXT_MAX_LENGTH },
}

const COUNTER_THRESHOLD = 0.8
const CARD_CLASS_NAME = 'rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10'

const isPostField = (field: string): field is PostField => Object.hasOwn(FIELDS, field)

const counterId = (name: PostField) => `post-composer-${name}-count`
const inputId = (name: PostField) => `post-composer-${name}`

type CharacterCounterProps = {
  name: PostField
  count: number
}

function CharacterCounter({ name, count }: CharacterCounterProps) {
  const { maxLength } = FIELDS[name]

  return (
    <p
      id={counterId(name)}
      className={cn(
        'ml-auto shrink-0 text-xs text-muted-foreground tabular-nums',
        count > maxLength && 'text-destructive',
      )}
    >
      {count}/{maxLength}
    </p>
  )
}

type ComposerFieldProps = {
  control: Control<PostInput, unknown, PostValues>
  name: PostField
  multiline?: boolean
  placeholder: string
}

function ComposerField({ control, name, multiline = false, placeholder }: ComposerFieldProps) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const count = characterCount(field.value.trim())
        const showCounter = count >= FIELDS[name].maxLength * COUNTER_THRESHOLD
        const inputProps = {
          ...field,
          id: inputId(name),
          placeholder,
          'aria-invalid': fieldState.invalid,
          'aria-describedby': showCounter ? counterId(name) : undefined,
        }
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={inputId(name)} className="sr-only">
              {FIELDS[name].label}
            </FieldLabel>
            {multiline ? <Textarea {...inputProps} className="max-h-80 overflow-y-auto" /> : <Input {...inputProps} />}
            <div className="flex items-start gap-3 empty:hidden">
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              {showCounter && <CharacterCounter name={name} count={count} />}
            </div>
          </Field>
        )
      }}
    />
  )
}

function PostComposerForm() {
  const form = useForm<PostInput, unknown, PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: { title: '', text: '' },
  })
  const { errors, isDirty } = form.formState
  const createPost = useCreatePost()

  const handlePost = (values: PostValues) => {
    createPost.mutate(values, {
      onSuccess: () => {
        form.reset()
      },
      onError: (error) => {
        const fields = apiValidationFields(error).filter(isPostField)
        if (fields.length === 0) {
          const message = isEmailNotVerifiedError(error)
            ? 'Verify your email address before posting.'
            : apiErrorMessage(error, 'Could not publish your post. Please try again.')
          form.setError('root', { message })
          return
        }
        fields.forEach((field, index) => {
          const { label, maxLength } = FIELDS[field]
          form.setError(
            field,
            { message: `${label} must be 1 to ${String(maxLength)} characters.` },
            { shouldFocus: index === 0 },
          )
        })
      },
    })
  }

  return (
    <form
      noValidate
      aria-label="New post"
      className={CARD_CLASS_NAME}
      onSubmit={(event) => void form.handleSubmit(handlePost)(event)}
    >
      <fieldset disabled={createPost.isPending} className="flex min-w-0 flex-col gap-3">
        <ComposerField control={form.control} name="title" placeholder="Title" />
        <ComposerField control={form.control} name="text" placeholder="What's on your mind?" multiline />
        {errors.root?.message && <FieldError>{errors.root.message}</FieldError>}
        <div className="flex flex-wrap items-center justify-end gap-3">
          {createPost.isSuccess && !isDirty && (
            <p role="status" className="mr-auto text-sm text-muted-foreground">
              Posted.{' '}
              <Link to={postPath(createPost.data.id)} className="font-medium text-foreground hover:underline">
                View post
              </Link>
            </p>
          )}
          <Button type="submit">{createPost.isPending ? 'Posting...' : 'Post'}</Button>
        </div>
      </fieldset>
    </form>
  )
}

export function PostComposer() {
  const { user, emailVerified } = useAuth()

  if (!user) return null
  if (needsEmailVerification(user, emailVerified)) {
    return (
      <p className={cn(CARD_CLASS_NAME, 'text-sm text-muted-foreground')}>
        Verify your email address to start posting. Use the banner at the top of the page to resend the link or confirm
        you have verified.
      </p>
    )
  }
  return <PostComposerForm key={user.uid} />
}
