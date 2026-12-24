import { expect, test } from '@playwright/test'
import {
  accountExists,
  createUser,
  expectHome,
  openPasswordResetLink,
  openVerificationLink,
  PASSWORD,
  publishPost,
  signIn,
  signOut,
  submitSignIn,
  uniqueEmail,
} from './helpers.ts'

const NEW_PASSWORD = 'new-password456'
const WRONG_CREDENTIALS = 'Incorrect email or password.'

test('sign up, verify the email address and post', async ({ page }) => {
  const email = uniqueEmail()
  await page.goto('/sign-up')
  await page.getByLabel('First name').fill('Ada')
  await page.getByLabel('Last name').fill('Lovelace')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByLabel('Confirm password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()

  await expectHome(page)
  const banner = page.getByRole('region', { name: 'Verify your email address' })
  const composer = page.getByRole('form', { name: 'New post' })
  await expect(banner).toContainText(email)
  await expect(composer).toBeHidden()

  await openVerificationLink(email)
  const profileRefreshed = page.waitForResponse('**/api/me')
  await banner.getByRole('button', { name: 'I’ve verified' }).click()
  await expect(banner).toBeHidden()
  await profileRefreshed

  await publishPost(page, 'My first post')
  await expect(page.getByRole('main').getByRole('link', { name: 'Ada Lovelace' })).toBeVisible()
})

test('reject a wrong password, then sign in and sign out', async ({ page }) => {
  const user = await createUser()
  await page.goto('/sign-in')
  await submitSignIn(page, user.email, 'wrong-password')
  await expect(page.getByRole('alert')).toHaveText(WRONG_CREDENTIALS)
  await expect(page).toHaveURL('/sign-in')

  await submitSignIn(page, user.email, user.password)
  await expectHome(page)

  await signOut(page, user.name)
  await page.goto('/')
  await expect(page).toHaveURL('/sign-in')
})

for (const target of ['/settings', '/search?q=hello']) {
  test(`return to ${target} after signing in`, async ({ page }) => {
    const user = await createUser()
    await page.goto(target)
    await expect(page).toHaveURL(`/sign-in?redirect=${encodeURIComponent(target)}`)

    await submitSignIn(page, user.email, user.password)
    await expect(page).toHaveURL(target)
  })
}

test('reset a forgotten password', async ({ page }) => {
  const user = await createUser()
  await page.goto('/sign-in')
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible()
  await page.getByLabel('Email').fill(user.email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()

  await openPasswordResetLink(user.email, NEW_PASSWORD)
  await page.getByRole('link', { name: 'Back to sign in' }).click()
  await submitSignIn(page, user.email, user.password)
  await expect(page.getByRole('alert')).toHaveText(WRONG_CREDENTIALS)

  await submitSignIn(page, user.email, NEW_PASSWORD)
  await expectHome(page)
})

test('sign in with Google and get a profile with the Google name', async ({ page }) => {
  await page.goto('/sign-in')
  const popupPromise = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  const popup = await popupPromise
  await popup.getByRole('button', { name: 'Add new account' }).click()
  await popup.getByLabel('Email').fill(uniqueEmail())
  await popup.getByLabel('Display name').fill('Grace Hopper')
  await popup.getByRole('button', { name: 'Sign in with Google' }).click()

  await expectHome(page)
  await page.getByRole('button', { name: 'Grace Hopper' }).click()
  await page.getByRole('menuitem', { name: 'Your profile' }).click()
  await expect(page.getByRole('heading', { name: 'Grace Hopper' })).toBeVisible()
})

test('change the password in settings', async ({ page }) => {
  const user = await createUser()
  await signIn(page, user)
  await page.goto('/settings')
  const section = page.getByRole('region', { name: 'Password' })
  await section.getByLabel('Current password').fill(user.password)
  await section.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD)
  await section.getByLabel('Confirm new password').fill(NEW_PASSWORD)
  await section.getByRole('button', { name: 'Change password' }).click()
  await expect(section.getByRole('status')).toHaveText('Your password was changed.')

  await signOut(page, user.name)
  await submitSignIn(page, user.email, user.password)
  await expect(page.getByRole('alert')).toHaveText(WRONG_CREDENTIALS)
  await submitSignIn(page, user.email, NEW_PASSWORD)
  await expectHome(page)
})

test('delete the account with its posts and profile', async ({ page }) => {
  const [user, visitor] = await Promise.all([createUser(), createUser()])
  await signIn(page, user)
  const postPath = await publishPost(page, 'Soon to be gone')

  await page.goto('/settings')
  await page.getByRole('region', { name: 'Delete account' }).getByRole('button', { name: 'Delete account' }).click()
  const dialog = page.getByRole('alertdialog', { name: 'Delete your account?' })
  await dialog.getByLabel('Current password').fill(user.password)
  await dialog.getByRole('button', { name: 'Delete account' }).click()
  await expect(page.getByRole('status')).toHaveText('Your account has been deleted.')
  expect(await accountExists(user.uid)).toBe(false)

  await submitSignIn(page, user.email, user.password)
  await expect(page.getByRole('alert')).toHaveText(WRONG_CREDENTIALS)

  await signIn(page, visitor)
  await page.goto(postPath)
  await expect(page.getByRole('heading', { name: 'Post not found' })).toBeVisible()
  await page.goto(`/users/${user.uid}`)
  await expect(page.getByRole('heading', { name: 'User not found' })).toBeVisible()
})
