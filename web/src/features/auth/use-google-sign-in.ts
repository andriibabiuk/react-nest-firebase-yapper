import { useMutation } from '@tanstack/react-query'
import { getRedirectResult, GoogleAuthProvider, signInWithPopup, signInWithRedirect } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { auth } from '@/lib/firebase'
import { googleSignInErrorMessage, isPopupBlockedError } from './auth-errors'

const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

let redirectErrorResult: Promise<unknown> | null = null

function readRedirectError(): Promise<unknown> {
  redirectErrorResult ??= getRedirectResult(auth).then(
    () => null,
    (error: unknown) => error,
  )
  return redirectErrorResult
}

async function signInWithGoogle(): Promise<void> {
  try {
    await signInWithPopup(auth, googleProvider)
  } catch (error) {
    if (!isPopupBlockedError(error)) throw error
    await signInWithRedirect(auth, googleProvider)
  }
}

export type GoogleSignInState = {
  signIn: () => void
  isPending: boolean
  errorMessage: string | null
}

export function useGoogleSignIn(): GoogleSignInState {
  const [redirectError, setRedirectError] = useState<unknown>(null)
  const mutation = useMutation({ mutationFn: signInWithGoogle })

  useEffect(() => {
    let active = true
    void readRedirectError().then((error) => {
      if (!active || error === null) return
      redirectErrorResult = Promise.resolve(null)
      setRedirectError(error)
    })
    return () => {
      active = false
    }
  }, [])

  const error = mutation.isIdle ? redirectError : mutation.error
  const signIn = () => {
    mutation.mutate()
  }

  return {
    signIn,
    isPending: mutation.isPending,
    errorMessage: error ? googleSignInErrorMessage(error) : null,
  }
}
