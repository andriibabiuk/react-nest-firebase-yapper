import type { FirebaseOptions } from 'firebase/app'

const configEnvKeys = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  storageBucket: 'VITE_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'VITE_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'VITE_FIREBASE_APP_ID',
} as const satisfies Partial<Record<keyof FirebaseOptions, string>>

type ConfigKey = keyof typeof configEnvKeys
type ConfigEnvKey = (typeof configEnvKeys)[ConfigKey]

export function readFirebaseConfig(env: Partial<Record<ConfigEnvKey, string>>): FirebaseOptions {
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
