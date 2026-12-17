import { Global, Module } from '@nestjs/common'
import { type App, getApps, initializeApp } from 'firebase-admin/app'
import { Auth, getAuth } from 'firebase-admin/auth'
import { Firestore, getFirestore } from 'firebase-admin/firestore'
import { getStorage, Storage } from 'firebase-admin/storage'

export const FIREBASE_APP = Symbol('FIREBASE_APP')

function getFirebaseApp(): App {
  return getApps()[0] ?? initializeApp()
}

@Global()
@Module({
  providers: [
    { provide: FIREBASE_APP, useFactory: getFirebaseApp },
    { provide: Auth, useFactory: (app: App) => getAuth(app), inject: [FIREBASE_APP] },
    { provide: Firestore, useFactory: (app: App) => getFirestore(app), inject: [FIREBASE_APP] },
    { provide: Storage, useFactory: (app: App) => getStorage(app), inject: [FIREBASE_APP] },
  ],
  exports: [FIREBASE_APP, Auth, Firestore, Storage],
})
export class FirebaseModule {}
