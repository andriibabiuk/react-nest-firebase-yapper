import { type QueryClient } from '@tanstack/react-query'
import { updateProfile, type User } from 'firebase/auth'
import { meQueryKey, updateMe } from '@/features/me/me-query'
import { isNetworkError, isTooManyRequestsError } from './auth-errors'
import { sendVerificationEmail } from './email-verification'

export interface SignUpNames {
  firstName: string
  lastName: string
}

export type SetupStep = 'displayName' | 'profile' | 'verificationEmail'

export interface SetupFailure {
  step: SetupStep
  message: string
}

export const SETUP_STEPS: readonly SetupStep[] = ['displayName', 'profile', 'verificationEmail']

const STEP_FAILURE_MESSAGES: Record<SetupStep, string> = {
  displayName: 'Your name could not be added to your sign-in details.',
  profile: 'Your name could not be saved to your profile.',
  verificationEmail: 'The verification email could not be sent.',
}

function setupFailureMessage(step: SetupStep, error: unknown): string {
  const base = STEP_FAILURE_MESSAGES[step]
  if (isNetworkError(error)) {
    return `${base} Check your connection and try again.`
  }
  if (isTooManyRequestsError(error)) {
    return `${base} Too many requests were made. Wait a few minutes and try again.`
  }
  return `${base} Please try again.`
}

async function runSetupStep(step: SetupStep, user: User, names: SignUpNames, queryClient: QueryClient) {
  switch (step) {
    case 'displayName':
      await updateProfile(user, { displayName: `${names.firstName} ${names.lastName}` })
      return
    case 'profile': {
      const me = await updateMe(names)
      const queryKey = meQueryKey(user.uid)
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, me)
      return
    }
    case 'verificationEmail':
      await sendVerificationEmail(user)
      return
  }
}

export async function runSetupSteps(
  steps: readonly SetupStep[],
  user: User,
  names: SignUpNames,
  queryClient: QueryClient,
): Promise<SetupFailure[]> {
  const failures: SetupFailure[] = []
  for (const step of steps) {
    try {
      await runSetupStep(step, user, names, queryClient)
    } catch (error) {
      failures.push({ step, message: setupFailureMessage(step, error) })
    }
  }
  return failures
}
