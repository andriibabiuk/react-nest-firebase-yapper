import { expect, test } from '@playwright/test'
import { createPost, createUser, signIn, uniqueWord } from './helpers.ts'

test('find posts from the header and the search page', async ({ page }) => {
  const user = await createUser()
  const titleWord = uniqueWord()
  const textWord = uniqueWord()
  const bothTitle = `Both ${titleWord}`
  const titleOnly = `Title only ${titleWord}`
  await createPost(user, { title: bothTitle, text: `Some words and ${textWord}.` })
  await createPost(user, { title: titleOnly })
  await signIn(page, user)
  const results = page.getByRole('region', { name: 'Results' }).getByRole('heading', { level: 3 })

  const headerBox = page.getByRole('banner').getByRole('searchbox', { name: 'Search posts' })
  await headerBox.fill(titleWord)
  await headerBox.press('Enter')
  await expect(page).toHaveURL(`/search?q=${titleWord}`)
  await expect(results).toHaveText([titleOnly, bothTitle])

  const search = page.getByRole('main').getByRole('search')
  const queries = [
    { q: textWord, found: [bothTitle] },
    { q: titleWord.slice(0, 10), found: [titleOnly, bothTitle] },
    { q: `${titleWord} ${textWord}`, found: [bothTitle] },
  ]
  for (const { q, found } of queries) {
    await search.getByRole('searchbox', { name: 'Search posts' }).fill(q)
    await search.getByRole('button', { name: 'Search' }).click()
    await expect(page).toHaveTitle(`Search: ${q} · Yapper`)
    await expect(results).toHaveText(found)
  }

  const missing = uniqueWord()
  await search.getByRole('searchbox', { name: 'Search posts' }).fill(missing)
  await search.getByRole('button', { name: 'Search' }).click()
  await expect(page.getByText(`No posts match "${missing}".`)).toBeVisible()
  await expect(results).toHaveCount(0)
})
