import { randomUUID } from 'node:crypto'
import { type APIResponse, expect, type Page, request } from '@playwright/test'

const PROJECT_ID = 'yapper-162c0'
const AUTH_EMULATOR = 'http://127.0.0.1:9099'
const ACCOUNTS = `${AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1`
const EMULATOR_ADMIN = { Authorization: 'Bearer owner' }

export const PASSWORD = 'password123'

export type TestUser = {
  uid: string
  email: string
  password: string
  name: string
}

type CreateUserOptions = {
  verified?: boolean
}

type OobRequestType = 'VERIFY_EMAIL' | 'PASSWORD_RESET'

type OobCode = {
  email: string
  requestType: string
  oobLink: string
}

export function uniqueEmail(): string {
  return `user-${randomUUID()}@example.com`
}

async function readJson<T>(response: APIResponse): Promise<T> {
  if (!response.ok()) {
    throw new Error(`${response.url()} failed with ${String(response.status())}: ${await response.text()}`)
  }
  return (await response.json()) as T
}

export async function createUser({ verified = true }: CreateUserOptions = {}): Promise<TestUser> {
  const user = { email: uniqueEmail(), password: PASSWORD, name: 'Test Person' }
  const api = await request.newContext()
  try {
    const { localId } = await readJson<{ localId: string }>(
      await api.post(`${ACCOUNTS}/accounts:signUp?key=emulator`, {
        data: { email: user.email, password: user.password, displayName: user.name },
      }),
    )
    if (verified) {
      await readJson(
        await api.post(`${ACCOUNTS}/projects/${PROJECT_ID}/accounts:update`, {
          headers: EMULATOR_ADMIN,
          data: { localId, emailVerified: true },
        }),
      )
    }
    return { uid: localId, ...user }
  } finally {
    await api.dispose()
  }
}

export async function accountExists(uid: string): Promise<boolean> {
  const api = await request.newContext()
  try {
    const { users = [] } = await readJson<{ users?: unknown[] }>(
      await api.post(`${ACCOUNTS}/projects/${PROJECT_ID}/accounts:lookup`, {
        headers: EMULATOR_ADMIN,
        data: { localId: [uid] },
      }),
    )
    return users.length > 0
  } finally {
    await api.dispose()
  }
}

async function readOobLink(email: string, requestType: OobRequestType): Promise<string> {
  const api = await request.newContext()
  try {
    const { oobCodes } = await readJson<{ oobCodes: OobCode[] }>(
      await api.get(`${AUTH_EMULATOR}/emulator/v1/projects/${PROJECT_ID}/oobCodes`),
    )
    const code = oobCodes.findLast((entry) => entry.email === email && entry.requestType === requestType)
    if (!code) throw new Error(`No ${requestType} link was sent to ${email}`)
    return code.oobLink
  } finally {
    await api.dispose()
  }
}

async function openLink(link: string): Promise<void> {
  const api = await request.newContext()
  try {
    const response = await api.get(link, { maxRedirects: 0 })
    if (response.status() !== 303) {
      throw new Error(`The emulator link failed with ${String(response.status())}: ${await response.text()}`)
    }
  } finally {
    await api.dispose()
  }
}

export async function openVerificationLink(email: string): Promise<void> {
  await openLink(await readOobLink(email, 'VERIFY_EMAIL'))
}

export async function openPasswordResetLink(email: string, newPassword: string): Promise<void> {
  const link = new URL(await readOobLink(email, 'PASSWORD_RESET'))
  link.searchParams.set('newPassword', newPassword)
  await openLink(link.toString())
}

export async function submitSignIn(page: Page, email: string, password: string): Promise<void> {
  const main = page.getByRole('main')
  await main.getByLabel('Email').fill(email)
  await main.getByLabel('Password').fill(password)
  await main.getByRole('button', { name: 'Sign in', exact: true }).click()
}

export async function expectHome(page: Page): Promise<void> {
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible()
}

export async function signIn(page: Page, { email, password }: Pick<TestUser, 'email' | 'password'>): Promise<void> {
  await page.goto('/sign-in')
  await submitSignIn(page, email, password)
  await expectHome(page)
}

export async function signOut(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name }).click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/sign-in')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
}

export async function publishPost(page: Page, title: string): Promise<string> {
  const composer = page.getByRole('form', { name: 'New post' })
  await composer.getByLabel('Title').fill(title)
  await composer.getByLabel('Text').fill('Written by an end-to-end test.')
  await composer.getByRole('button', { name: 'Post', exact: true }).click()
  await composer.getByRole('link', { name: 'View post' }).click()
  await expect(page).toHaveURL(/\/posts\/[^/]+$/)
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
  return new URL(page.url()).pathname
}
