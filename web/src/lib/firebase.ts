import { type FirebaseOptions, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectStorageEmulator, getStorage } from 'firebase/storage'

const EMULATOR_HOST = '127.0.0.1'
const AUTH_EMULATOR_PORT = 9099
const STORAGE_EMULATOR_PORT = 9199

const env = import.meta.env

const configEnvKeys = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  storageBucket: 'VITE_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'VITE_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'VITE_FIREBASE_APP_ID',
} as const satisfies Partial<Record<keyof FirebaseOptions, keyof ImportMetaEnv>>

type ConfigKey = keyof typeof configEnvKeys
type ConfigEnvKey = (typeof configEnvKeys)[ConfigKey]

function readFirebaseConfig(): FirebaseOptions {
  const config = {} as Record<ConfigKey, string>
  const missing: ConfigEnvKey[] = []
  for (const [key, envKey] of Object.entries(configEnvKeys) as [ConfigKey, ConfigEnvKey][]) {
    const value = env[envKey]?.trim()
    if (value) {
      config[key] = value
    } else {
      missing.push(envKey)
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `Missing Firebase environment variables: ${missing.join(', ')}. Copy web/.env.example to web/.env.local and fill them in.`,
    )
  }
  return config
}

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]'])

const isLocalHost = LOCAL_HOSTNAMES.has(window.location.hostname)

export const emulatorsEnabled = env.VITE_USE_EMULATORS === 'true' && isLocalHost

export const firebaseApp = initializeApp(readFirebaseConfig())
export const auth = getAuth(firebaseApp)
export const storage = getStorage(firebaseApp)

if (emulatorsEnabled) {
  connectAuthEmulator(auth, `http://${EMULATOR_HOST}:${String(AUTH_EMULATOR_PORT)}`)
  connectStorageEmulator(storage, EMULATOR_HOST, STORAGE_EMULATOR_PORT)
}
