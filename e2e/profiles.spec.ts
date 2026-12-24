import { expect, test } from '@playwright/test'
import {
  chooseImage,
  commentItem,
  createComment,
  createPost,
  createUser,
  openFromUserMenu,
  postCard,
  signIn,
  uniqueTitle,
} from './helpers.ts'

test('show posts on my profile and on the profile of another user', async ({ page }) => {
  const me = await createUser({ name: 'Mia Berg' })
  const other = await createUser({ name: 'Omar Haddad' })
  const myTitles = [uniqueTitle('Mine'), uniqueTitle('Mine too')]
  const otherTitle = uniqueTitle('Theirs')
  for (const title of myTitles) await createPost(me, { title })
  await createPost(other, { title: otherTitle })
  const posts = page.getByRole('region', { name: 'Posts', exact: true })

  await signIn(page, me)
  await openFromUserMenu(page, me.name, 'Your profile')
  await expect(page.getByRole('heading', { name: me.name, level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Edit profile' })).toBeVisible()
  await expect(posts.getByRole('heading', { level: 3 })).toHaveText(myTitles.toReversed())

  await page.goto(`/users/${other.uid}`)
  const name = page.getByRole('heading', { name: other.name, level: 1 })
  await expect(name).toBeVisible()
  await expect(posts.getByRole('heading', { level: 3 })).toHaveText([otherTitle])
  await expect(page.getByRole('link', { name: 'Edit profile' })).toBeHidden()
  const nameBox = await name.boundingBox()
  const postsBox = await posts.boundingBox()
  expect(postsBox?.y).toBeGreaterThan(nameBox?.y ?? Infinity)
})

test('retry loading the posts of a user after an error', async ({ page }) => {
  const me = await createUser()
  const other = await createUser({ name: 'Lena Vogt' })
  const title = uniqueTitle('Loaded on retry')
  await createPost(other, { title })
  await signIn(page, me)
  await page.route(
    `**/api/users/${other.uid}/posts?*`,
    (route) => route.fulfill({ status: 404, json: { error: { code: 'USER_NOT_FOUND', message: 'User not found' } } }),
    { times: 1 },
  )

  await page.goto(`/users/${other.uid}`)
  const posts = page.getByRole('region', { name: 'Posts', exact: true })
  await expect(page.getByRole('heading', { name: other.name, level: 1 })).toBeVisible()
  await expect(posts.getByRole('alert')).toHaveText('Could not load posts. Please try again.')

  await posts.getByRole('button', { name: 'Try again' }).click()
  await expect(postCard(page, title)).toBeVisible()
  await expect(posts.getByRole('alert')).toBeHidden()
})

test('show a new name and avatar everywhere without a reload', async ({ page }) => {
  const user = await createUser({ name: 'Old Name' })
  const newName = 'Nina Larsen'
  const title = uniqueTitle('Existing post')
  const commentText = 'An existing comment.'
  const id = await createPost(user, { title })
  await createComment(user, id, { text: commentText })
  const avatarSource = new RegExp(encodeURIComponent(`users/${user.uid}/avatars/`))

  await signIn(page, user)
  await page.goto(`/posts/${id}`)
  await expect(commentItem(page, commentText).getByRole('link', { name: user.name })).toBeVisible()
  let reloads = 0
  page.on('load', () => {
    reloads += 1
  })

  await openFromUserMenu(page, user.name, 'Settings')
  const profile = page.getByRole('region', { name: 'Profile' })
  await profile.getByLabel('First name').fill('Nina')
  await profile.getByLabel('Last name').fill('Larsen')
  await profile.getByRole('button', { name: 'Save changes' }).click()
  await expect(profile.getByText('Profile saved.')).toBeVisible()
  await chooseImage(page, profile.getByRole('button', { name: 'Upload photo' }))
  await expect(profile.getByText('Photo updated.')).toBeVisible()
  const headerMenu = page.getByRole('banner').getByRole('button', { name: newName })
  await expect(headerMenu.locator('img')).toHaveAttribute('src', avatarSource)

  await openFromUserMenu(page, newName, 'Your profile')
  await expect(page.getByRole('heading', { name: newName, level: 1 })).toBeVisible()
  const card = postCard(page, title)
  await expect(card.getByRole('link', { name: newName })).toBeVisible()
  await expect(card.locator('img')).toHaveAttribute('src', avatarSource)
  await expect(page.getByRole('main').locator('img')).toHaveCount(2)

  await card.getByRole('link', { name: title }).click()
  await expect(page).toHaveURL(`/posts/${id}`)
  for (const item of [card, commentItem(page, commentText)]) {
    await expect(item.getByRole('link', { name: newName })).toBeVisible()
    await expect(item.locator('img')).toHaveAttribute('src', avatarSource)
  }
  await expect(page.getByText(user.name)).toBeHidden()
  expect(reloads).toBe(0)
})
