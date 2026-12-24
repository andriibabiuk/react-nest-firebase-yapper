import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { readFirebaseConfig } from './firebase-config'

export const EMULATOR_HOST = '127.0.0.1'
const AUTH_EMULATOR_PORT = 9099

const env = import.meta.env

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]'])

const isLocalHost = LOCAL_HOSTNAMES.has(window.location.hostname)

export const emulatorsEnabled = env.VITE_USE_EMULATORS === 'true' && isLocalHost

export const firebaseApp = initializeApp(readFirebaseConfig(env))
export const auth = getAuth(firebaseApp)

if (emulatorsEnabled) {
  connectAuthEmulator(auth, `http://${EMULATOR_HOST}:${String(AUTH_EMULATOR_PORT)}`)
}
