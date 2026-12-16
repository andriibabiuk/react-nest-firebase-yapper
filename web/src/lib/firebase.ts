import { type FirebaseOptions, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectStorageEmulator, getStorage } from 'firebase/storage'

const EMULATOR_HOST = '127.0.0.1'
const AUTH_EMULATOR_PORT = 9099
const STORAGE_EMULATOR_PORT = 9199

const env = import.meta.env

const requiredEnv = {
  VITE_FIREBASE_API_KEY: env.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN: env.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID: env.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_STORAGE_BUCKET: env.VITE_FIREBASE_STORAGE_BUCKET,
  VITE_FIREBASE_MESSAGING_SENDER_ID: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  VITE_FIREBASE_APP_ID: env.VITE_FIREBASE_APP_ID,
}

type RequiredEnvKey = keyof typeof requiredEnv

function readFirebaseConfig(): FirebaseOptions {
  const missing = (Object.keys(requiredEnv) as RequiredEnvKey[]).filter((key) => !requiredEnv[key]?.trim())
  if (missing.length > 0) {
    throw new Error(
      `Missing Firebase environment variables: ${missing.join(', ')}. Copy web/.env.example to web/.env.local and fill them in.`,
    )
  }
  const value = (key: RequiredEnvKey): string => requiredEnv[key]?.trim() ?? ''
  return {
    apiKey: value('VITE_FIREBASE_API_KEY'),
    authDomain: value('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: value('VITE_FIREBASE_PROJECT_ID'),
    storageBucket: value('VITE_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: value('VITE_FIREBASE_MESSAGING_SENDER_ID'),
    appId: value('VITE_FIREBASE_APP_ID'),
  }
}

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]'])

const isLocalHost = LOCAL_HOSTNAMES.has(window.location.hostname)

export const useEmulators = env.VITE_USE_EMULATORS === 'true' && isLocalHost

export const firebaseApp = initializeApp(readFirebaseConfig())
export const auth = getAuth(firebaseApp)
export const storage = getStorage(firebaseApp)

if (useEmulators) {
  connectAuthEmulator(auth, `http://${EMULATOR_HOST}:${String(AUTH_EMULATOR_PORT)}`)
  connectStorageEmulator(storage, EMULATOR_HOST, STORAGE_EMULATOR_PORT)
}
