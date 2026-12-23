import { connectStorageEmulator, getStorage } from 'firebase/storage'
import { EMULATOR_HOST, emulatorsEnabled, firebaseApp } from './firebase'

const STORAGE_EMULATOR_PORT = 9199

export const storage = getStorage(firebaseApp)

if (emulatorsEnabled) connectStorageEmulator(storage, EMULATOR_HOST, STORAGE_EMULATOR_PORT)

export { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage'
