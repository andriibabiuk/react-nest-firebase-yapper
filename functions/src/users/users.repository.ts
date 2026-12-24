import { Injectable } from '@nestjs/common'
import {
  type DocumentSnapshot,
  FieldValue,
  Firestore,
  type FirestoreDataConverter,
  GrpcStatus,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore'
import { isValidDocumentId } from '../firebase/firestore-document-id.js'
import { toProviderPhotoUrl } from './provider-photo-url.js'
import {
  type NewUserProfile,
  type UserDocument,
  type UserProfile,
  type UserProfileUpdate,
  type UserProfileWrite,
} from './user-profile.js'

const USERS_COLLECTION = 'users'

const userConverter: FirestoreDataConverter<UserDocument> = {
  toFirestore: (user) => user,
  fromFirestore: (snapshot: QueryDocumentSnapshot) => snapshot.data() as UserDocument,
}

function isAlreadyExists(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === GrpcStatus.ALREADY_EXISTS
}

function toProfile(snapshot: DocumentSnapshot<UserDocument>): UserProfile | null {
  const data = snapshot.data()
  if (!data) {
    return null
  }
  return {
    uid: snapshot.id,
    firstName: data.firstName,
    lastName: data.lastName,
    photoPath: data.photoPath,
    providerPhotoUrl: toProviderPhotoUrl(data.providerPhotoUrl ?? null),
    createdAt: data.createdAt.toDate().toISOString(),
    updatedAt: data.updatedAt.toDate().toISOString(),
  }
}

function canFillProviderPhoto(user: UserDocument): boolean {
  return user.photoPath === null && user.providerPhotoUrl === undefined
}

@Injectable()
export class UsersRepository {
  constructor(private readonly firestore: Firestore) {}

  private doc(uid: string) {
    return this.firestore.collection(USERS_COLLECTION).withConverter(userConverter).doc(uid)
  }

  async findById(uid: string): Promise<UserProfile | null> {
    if (!isValidDocumentId(uid)) {
      return null
    }
    return toProfile(await this.doc(uid).get())
  }

  async findWithPhotoState(uid: string): Promise<{ profile: UserProfile; canFillProviderPhoto: boolean } | null> {
    if (!isValidDocumentId(uid)) {
      return null
    }
    const snapshot = await this.doc(uid).get()
    const data = snapshot.data()
    const profile = toProfile(snapshot)
    return data && profile ? { profile, canFillProviderPhoto: canFillProviderPhoto(data) } : null
  }

  async findByIds(uids: readonly string[]): Promise<UserProfile[]> {
    const refs = [...new Set(uids)].filter(isValidDocumentId).map((uid) => this.doc(uid))
    if (refs.length === 0) {
      return []
    }
    const snapshots = (await this.firestore.getAll(...refs)) as DocumentSnapshot<UserDocument>[]
    return snapshots.map(toProfile).filter((profile) => profile !== null)
  }

  async createIfAbsent(uid: string, profile: NewUserProfile): Promise<UserProfile> {
    const ref = this.firestore.collection(USERS_COLLECTION).doc(uid)
    try {
      await ref.create({
        firstName: profile.firstName,
        lastName: profile.lastName,
        photoPath: null,
        providerPhotoUrl: profile.providerPhotoUrl,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
    } catch (error) {
      if (!isAlreadyExists(error)) {
        throw error
      }
    }
    return this.getExisting(uid)
  }

  async update(uid: string, changes: UserProfileWrite): Promise<UserProfileUpdate> {
    const previousPhotoPath = await this.firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(this.doc(uid))
      const current = snapshot.data()
      if (!current) {
        throw new Error(`User profile ${uid} is missing`)
      }
      transaction.update(this.firestore.collection(USERS_COLLECTION).doc(uid), {
        ...(changes.firstName !== undefined && { firstName: changes.firstName }),
        ...(changes.lastName !== undefined && { lastName: changes.lastName }),
        ...(changes.photoPath !== undefined && { photoPath: changes.photoPath }),
        ...(changes.providerPhotoUrl !== undefined && { providerPhotoUrl: changes.providerPhotoUrl }),
        updatedAt: FieldValue.serverTimestamp(),
      })
      return current.photoPath
    })
    return { profile: await this.getExisting(uid), previousPhotoPath }
  }

  async fillProviderPhotoUrl(uid: string, providerPhotoUrl: string): Promise<UserProfile> {
    await this.firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(this.doc(uid))
      const current = snapshot.data()
      if (!current || !canFillProviderPhoto(current)) {
        return
      }
      transaction.update(this.firestore.collection(USERS_COLLECTION).doc(uid), {
        providerPhotoUrl,
        updatedAt: FieldValue.serverTimestamp(),
      })
    })
    return this.getExisting(uid)
  }

  async delete(uid: string): Promise<void> {
    await this.doc(uid).delete()
  }

  private async getExisting(uid: string): Promise<UserProfile> {
    const profile = await this.findById(uid)
    if (!profile) {
      throw new Error(`User profile ${uid} is missing`)
    }
    return profile
  }
}
