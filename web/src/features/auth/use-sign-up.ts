import { useQueryClient } from '@tanstack/react-query'
import { createUserWithEmailAndPassword, type UserCredential } from 'firebase/auth'
import { useState } from 'react'
import { auth } from '@/lib/firebase'
import { signUpErrorMessage } from './auth-errors'
import { runSetupSteps, SETUP_STEPS, type SetupFailure, type SignUpNames } from './sign-up'

export interface SignUpCredentials extends SignUpNames {
  email: string
  password: string
}

export type SignUpStage = 'form' | 'creating' | 'incomplete' | 'done'

interface SignUpState {
  stage: SignUpStage
  names: SignUpNames | null
  failures: SetupFailure[]
  retrying: boolean
}

const INITIAL_STATE: SignUpState = { stage: 'form', names: null, failures: [], retrying: false }

function stateAfterSetup(names: SignUpNames, failures: SetupFailure[]): SignUpState {
  return { stage: failures.length > 0 ? 'incomplete' : 'done', names, failures, retrying: false }
}

export function useSignUp() {
  const queryClient = useQueryClient()
  const [state, setState] = useState<SignUpState>(INITIAL_STATE)

  async function signUp({ email, password, ...names }: SignUpCredentials): Promise<string | null> {
    setState({ ...INITIAL_STATE, stage: 'creating', names })
    let credential: UserCredential
    try {
      credential = await createUserWithEmailAndPassword(auth, email, password)
    } catch (error) {
      setState(INITIAL_STATE)
      return signUpErrorMessage(error)
    }
    const failures = await runSetupSteps(SETUP_STEPS, credential.user, names, queryClient)
    setState(stateAfterSetup(names, failures))
    return null
  }

  async function retry(): Promise<void> {
    const user = auth.currentUser
    const { names, failures } = state
    if (!user || !names) {
      setState(INITIAL_STATE)
      return
    }
    setState({ ...state, retrying: true })
    const remaining = await runSetupSteps(
      failures.map((failure) => failure.step),
      user,
      names,
      queryClient,
    )
    setState(stateAfterSetup(names, remaining))
  }

  function skip(): void {
    setState({ ...state, stage: 'done', retrying: false })
  }

  return {
    stage: state.stage,
    failures: state.failures,
    retrying: state.retrying,
    holdRedirect: state.stage === 'creating' || state.stage === 'incomplete',
    signUp,
    retry,
    skip,
  }
}
