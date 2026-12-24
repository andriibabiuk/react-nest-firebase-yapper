import { expect, type Locator, type Page, test } from '@playwright/test'
import { createPost, createUser, openAs, postCard, signIn, uniqueTitle } from './helpers.ts'

type Counts = {
  likes: string
  dislikes: string
}

async function expectCounts(card: Locator, { likes, dislikes }: Counts): Promise<void> {
  await expect(card.getByRole('button', { name: `Like, ${likes}`, exact: true })).toBeVisible()
  await expect(card.getByRole('button', { name: `Dislike, ${dislikes}`, exact: true })).toBeVisible()
}

async function react(page: Page, card: Locator, action: 'Like' | 'Dislike'): Promise<void> {
  const saved = page.waitForResponse('**/reaction')
  await card.getByRole('button', { name: new RegExp(`^${action},`) }).click()
  expect((await saved).ok()).toBe(true)
}

test('like, switch to dislike and remove the reaction', async ({ page }) => {
  const user = await createUser()
  const title = uniqueTitle('Reactions')
  const id = await createPost(user, { title })
  await signIn(page, user)
  await page.goto(`/posts/${id}`)
  const card = postCard(page, title)
  await expectCounts(card, { likes: '0 likes', dislikes: '0 dislikes' })

  const steps = [
    { action: 'Like', pressed: 'Like, 1 like', counts: { likes: '1 like', dislikes: '0 dislikes' } },
    { action: 'Dislike', pressed: 'Dislike, 1 dislike', counts: { likes: '0 likes', dislikes: '1 dislike' } },
    { action: 'Dislike', pressed: null, counts: { likes: '0 likes', dislikes: '0 dislikes' } },
  ] as const
  for (const { action, pressed, counts } of steps) {
    await react(page, card, action)
    await expectCounts(card, counts)
    await page.reload()
    await expectCounts(card, counts)
    const pressedButtons = card.getByRole('button', { pressed: true })
    if (pressed) await expect(pressedButtons).toHaveAccessibleName(pressed)
    else await expect(pressedButtons).toHaveCount(0)
  }
})

test('count one reaction for each user', async ({ page, browser }) => {
  const [first, second] = await Promise.all([createUser(), createUser()])
  const title = uniqueTitle('Two fans')
  const path = `/posts/${await createPost(first, { title })}`
  await signIn(page, first)
  await page.goto(path)
  await react(page, postCard(page, title), 'Like')

  const secondPage = await openAs(browser, second, path)
  const secondCard = postCard(secondPage, title)
  await expectCounts(secondCard, { likes: '1 like', dislikes: '0 dislikes' })
  await react(secondPage, secondCard, 'Like')
  await expectCounts(secondCard, { likes: '2 likes', dislikes: '0 dislikes' })
  await react(secondPage, secondCard, 'Dislike')
  await secondPage.context().close()

  await page.reload()
  await expectCounts(postCard(page, title), { likes: '1 like', dislikes: '1 dislike' })
})

test('do not let unverified users react', async ({ page }) => {
  const [author, visitor] = await Promise.all([createUser(), createUser({ verified: false })])
  const title = uniqueTitle('Look only')
  const id = await createPost(author, { title })
  await signIn(page, visitor)
  await page.goto(`/posts/${id}`)
  const card = postCard(page, title)
  await expect(card.getByText('Verify your email to like or dislike posts.')).toBeVisible()
  await expect(card.getByRole('button', { name: 'Like, 0 likes', exact: true })).toBeDisabled()
  await expect(card.getByRole('button', { name: 'Dislike, 0 dislikes', exact: true })).toBeDisabled()
})
