import { randomUUID } from 'node:crypto'
import { crc32, deflateSync } from 'node:zlib'
import { type Browser, expect, type Locator, type Page } from '@playwright/test'

const PROJECT_ID = 'yapper-162c0'
const AUTH_EMULATOR = 'http://127.0.0.1:9099'
const ACCOUNTS = `${AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1`
const API = `http://127.0.0.1:5001/${PROJECT_ID}/europe-west1/api/api`
const STORAGE = `http://127.0.0.1:9199/v0/b/${PROJECT_ID}.firebasestorage.app/o`
const ADMIN_TOKEN = 'owner'

export const PASSWORD = 'password123'

export type TestUser = {
  uid: string
  email: string
  password: string
  name: string
  token: string
}

type CreateUserOptions = {
  name?: string
  verified?: boolean
}

type OobRequestType = 'VERIFY_EMAIL' | 'PASSWORD_RESET'

type OobCode = {
  email: string
  requestType: string
  oobLink: string
}

type RequestOptions = {
  method?: string
  token?: string
  data?: unknown
}

type NewPost = {
  title: string
  text?: string
  imagePath?: string
}

type NewComment = {
  text: string
  parentId?: string
}

type ImageFile = {
  name: string
  mimeType: string
  buffer: Buffer
}

export function uniqueEmail(): string {
  return `user-${randomUUID()}@example.com`
}

export function uniqueWord(): string {
  return `w${randomUUID().replaceAll('-', '').slice(0, 14)}`
}

export function uniqueTitle(label: string): string {
  return `${label} ${uniqueWord()}`
}

function sendJson(url: string, { method = 'POST', token, data }: RequestOptions): Promise<Response> {
  return fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: data === undefined ? undefined : JSON.stringify(data),
  })
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`${response.url} failed with ${String(response.status)}: ${await response.text()}`)
  }
  return (await response.json()) as T
}

export async function createUser({ name = 'Test Person', verified = true }: CreateUserOptions = {}): Promise<TestUser> {
  const email = uniqueEmail()
  const { localId } = await readJson<{ localId: string }>(
    await sendJson(`${ACCOUNTS}/accounts:signUp?key=emulator`, {
      data: { email, password: PASSWORD, displayName: name },
    }),
  )
  if (verified) {
    await readJson(
      await sendJson(`${ACCOUNTS}/projects/${PROJECT_ID}/accounts:update`, {
        token: ADMIN_TOKEN,
        data: { localId, emailVerified: true },
      }),
    )
  }
  const { idToken } = await readJson<{ idToken: string }>(
    await sendJson(`${ACCOUNTS}/accounts:signInWithPassword?key=emulator`, {
      data: { email, password: PASSWORD, returnSecureToken: true },
    }),
  )
  return { uid: localId, email, password: PASSWORD, name, token: idToken }
}

export async function accountExists(uid: string): Promise<boolean> {
  const { users = [] } = await readJson<{ users?: unknown[] }>(
    await sendJson(`${ACCOUNTS}/projects/${PROJECT_ID}/accounts:lookup`, {
      token: ADMIN_TOKEN,
      data: { localId: [uid] },
    }),
  )
  return users.length > 0
}

export function sendApi(user: TestUser, method: string, path: string, data?: unknown): Promise<Response> {
  return sendJson(`${API}${path}`, { method, token: user.token, data })
}

async function createThroughApi(user: TestUser, path: string, data: unknown): Promise<string> {
  const created = await readJson<{ data: { id: string } }>(await sendApi(user, 'POST', path, data))
  return created.data.id
}

export function createPost(user: TestUser, { text = 'Written by an end-to-end test.', ...post }: NewPost) {
  return createThroughApi(user, '/posts', { ...post, text })
}

export function createComment(user: TestUser, postId: string, comment: NewComment): Promise<string> {
  return createThroughApi(user, `/posts/${postId}/comments`, comment)
}

export async function likePost(user: TestUser, postId: string): Promise<void> {
  await readJson(await sendApi(user, 'PUT', `/posts/${postId}/reaction`, { type: 'like' }))
}

function pngChunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, checksum])
}

export function pngFile(): ImageFile {
  const side = 32
  const header = Buffer.alloc(13)
  header.writeUInt32BE(side, 0)
  header.writeUInt32BE(side, 4)
  header.writeUInt8(8, 8)
  const pixels = Buffer.alloc((side + 1) * side)
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const chunks = [pngChunk('IHDR', header), pngChunk('IDAT', deflateSync(pixels)), pngChunk('IEND', Buffer.alloc(0))]
  return { name: 'image.png', mimeType: 'image/png', buffer: Buffer.concat([signature, ...chunks]) }
}

export async function uploadPostImage(user: TestUser): Promise<string> {
  const path = `posts/${user.uid}/${randomUUID()}`
  const { mimeType, buffer } = pngFile()
  await readJson(
    await fetch(`${STORAGE}?uploadType=media&name=${encodeURIComponent(path)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${user.token}`, 'Content-Type': mimeType },
      body: new Uint8Array(buffer),
    }),
  )
  return path
}

async function readOobLink(email: string, requestType: OobRequestType): Promise<string> {
  const { oobCodes } = await readJson<{ oobCodes: OobCode[] }>(
    await fetch(`${AUTH_EMULATOR}/emulator/v1/projects/${PROJECT_ID}/oobCodes`),
  )
  const code = oobCodes.findLast((entry) => entry.email === email && entry.requestType === requestType)
  if (!code) throw new Error(`No ${requestType} link was sent to ${email}`)
  return code.oobLink
}

async function openLink(link: string): Promise<void> {
  const response = await fetch(link, { redirect: 'manual' })
  if (response.status !== 303) {
    throw new Error(`The emulator link failed with ${String(response.status)}: ${await response.text()}`)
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

export async function openAs(browser: Browser, user: TestUser, path: string): Promise<Page> {
  const context = await browser.newContext()
  const page = await context.newPage()
  await signIn(page, user)
  await page.goto(path)
  return page
}

export async function chooseImage(page: Page, button: Locator): Promise<void> {
  const chooserPromise = page.waitForEvent('filechooser')
  await button.click()
  await (await chooserPromise).setFiles(pngFile())
}

export async function chooseAction(page: Page, item: Locator, action: 'Edit' | 'Delete'): Promise<void> {
  await item.getByRole('button', { name: 'More' }).click()
  await page.getByRole('menuitem', { name: action }).click()
}

export async function openFromUserMenu(page: Page, name: string, item: 'Your profile' | 'Settings'): Promise<void> {
  await page.getByRole('banner').getByRole('button', { name }).click()
  await page.getByRole('menuitem', { name: item }).click()
}

export function postCard(page: Page, title: string): Locator {
  return page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
}

export function commentItem(page: Page, text: string): Locator {
  return page.getByRole('article').filter({ hasText: text }).last()
}

export function postImage(card: Locator): Locator {
  return card.getByRole('img', { name: 'Post image' })
}

export async function expectLoadedImage(image: Locator): Promise<void> {
  await expect(image).toBeVisible()
  await expect(image).toHaveCSS('opacity', '1')
}

export async function openWholeFeed(page: Page): Promise<Locator> {
  await page.goto('/')
  const feed = page.getByRole('region', { name: 'Feed' })
  const posts = feed.getByRole('article')
  const loadMore = feed.getByRole('button', { name: /^(Load more posts|Loading\.\.\.)$/ })
  await expect(posts.or(feed.getByText('No posts yet.')).first()).toBeVisible()
  while (await loadMore.isVisible()) {
    const shown = await posts.count()
    await loadMore.click()
    await expect.poll(async () => (await posts.count()) > shown || !(await loadMore.isVisible())).toBe(true)
  }
  return feed
}
