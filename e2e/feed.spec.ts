import { expect, test } from '@playwright/test'
import { createComment, createPost, createUser, likePost, openWholeFeed, signIn, uniqueTitle } from './helpers.ts'

const PAGE_SIZE = 10

test('load more posts without duplicates', async ({ page }) => {
  const user = await createUser()
  const titles = Array.from({ length: PAGE_SIZE + 2 }, (_, index) => uniqueTitle(`Page ${String(index)}`))
  for (const title of titles) await createPost(user, { title })

  await signIn(page, user)
  const feed = page.getByRole('region', { name: 'Feed' })
  await expect(feed.getByRole('article')).toHaveCount(PAGE_SIZE)
  await feed.getByRole('button', { name: 'Load more posts' }).click()
  await expect.poll(() => feed.getByRole('article').count()).toBeGreaterThan(PAGE_SIZE)

  await openWholeFeed(page)
  const headings = feed.getByRole('heading', { level: 3 })
  expect(await headings.allTextContents()).toEqual(expect.arrayContaining(titles))
  const links = await headings.getByRole('link').all()
  const paths = await Promise.all(links.map((link) => link.getAttribute('href')))
  expect(new Set(paths).size).toBe(paths.length)
})

test('rank a post with likes and comments above posts without them', async ({ page }) => {
  const [author, fan] = await Promise.all([createUser(), createUser()])
  const older = uniqueTitle('Quiet and older')
  const popular = uniqueTitle('Popular')
  const newer = uniqueTitle('Quiet and newer')
  await createPost(author, { title: older })
  const popularId = await createPost(author, { title: popular })
  await createPost(author, { title: newer })
  await likePost(author, popularId)
  await likePost(fan, popularId)
  await createComment(fan, popularId, { text: 'Great post.' })

  await signIn(page, fan)
  const feed = await openWholeFeed(page)
  const titles = await feed.getByRole('heading', { level: 3 }).allTextContents()
  expect(titles.filter((title) => [older, popular, newer].includes(title))).toEqual([popular, newer, older])
})
