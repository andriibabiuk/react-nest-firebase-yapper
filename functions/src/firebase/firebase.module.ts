import { Global, Module } from '@nestjs/common'
import { type App, getApps, initializeApp } from 'firebase-admin/app'
import { Auth, getAuth } from 'firebase-admin/auth'

export const FIREBASE_APP = Symbol('FIREBASE_APP')

function getFirebaseApp(): App {
  return getApps()[0] ?? initializeApp()
}

@Global()
@Module({
  providers: [
    { provide: FIREBASE_APP, useFactory: getFirebaseApp },
    { provide: Auth, useFactory: (app: App) => getAuth(app), inject: [FIREBASE_APP] },
  ],
  exports: [FIREBASE_APP, Auth],
})
export class FirebaseModule {}
