import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createUserWithEmailAndPassword, type User, type UserCredential } from 'firebase/auth'
import { useState } from 'react'
import { auth } from '@/lib/firebase'
import { signUpErrorMessage } from './auth-errors'
import { runSetupSteps, SETUP_STEPS, type SetupFailure, type SetupStep, type SignUpNames } from './sign-up'

export type SignUpCredentials = SignUpNames & {
  email: string
  password: string
}

export type SignUpStage = 'form' | 'creating' | 'incomplete' | 'done'

type SignUpState = {
  stage: SignUpStage
  names: SignUpNames | null
  failures: SetupFailure[]
}

type SetupVariables = {
  user: User
  names: SignUpNames
  steps: readonly SetupStep[]
}

const INITIAL_STATE: SignUpState = { stage: 'form', names: null, failures: [] }

function stateAfterSetup(names: SignUpNames, failures: SetupFailure[]): SignUpState {
  return { stage: failures.length > 0 ? 'incomplete' : 'done', names, failures }
}

export function useSignUp() {
  const queryClient = useQueryClient()
  const [state, setState] = useState<SignUpState>(INITIAL_STATE)

  const setup = useMutation({
    mutationFn: ({ user, names, steps }: SetupVariables) => runSetupSteps(steps, user, names, queryClient),
    onSuccess: (failures, { names }) => {
      setState(stateAfterSetup(names, failures))
    },
  })

  const signUp = async ({ email, password, ...names }: SignUpCredentials): Promise<string | null> => {
    setState({ ...INITIAL_STATE, stage: 'creating', names })
    let credential: UserCredential
    try {
      credential = await createUserWithEmailAndPassword(auth, email, password)
    } catch (error) {
      setState(INITIAL_STATE)
      return signUpErrorMessage(error)
    }
    await setup.mutateAsync({ user: credential.user, names, steps: SETUP_STEPS })
    return null
  }

  const retry = () => {
    const user = auth.currentUser
    const { names, failures } = state
    if (!user || !names) {
      setState(INITIAL_STATE)
      return
    }
    setup.mutate({ user, names, steps: failures.map((failure) => failure.step) })
  }

  const skip = () => {
    setState({ ...state, stage: 'done' })
  }

  return {
    stage: state.stage,
    failures: state.failures,
    retrying: setup.isPending,
    holdRedirect: state.stage === 'creating' || state.stage === 'incomplete',
    signUp,
    retry,
    skip,
  }
}
