import { expect, type Page, test } from '@playwright/test'
import {
  chooseAction,
  commentItem,
  createComment,
  createPost,
  createUser,
  postCard,
  sendApi,
  signIn,
  uniqueTitle,
} from './helpers.ts'

async function expectCommentCount(page: Page, title: string, count: number): Promise<void> {
  const label = count === 1 ? '1 comment' : `${String(count)} comments`
  await expect(postCard(page, title).getByText(label, { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(`Comments${String(count)}`)
}

test('add, edit and delete a comment', async ({ page }) => {
  const user = await createUser()
  const title = uniqueTitle('Discuss')
  const id = await createPost(user, { title })
  await signIn(page, user)
  await page.goto(`/posts/${id}`)
  await expectCommentCount(page, title, 0)

  const composer = page.getByRole('form', { name: 'New comment' })
  await composer.getByLabel('Comment').fill('First version.')
  await composer.getByRole('button', { name: 'Comment' }).click()
  await expect(commentItem(page, 'First version.')).toBeVisible()
  await expectCommentCount(page, title, 1)

  await chooseAction(page, commentItem(page, 'First version.'), 'Edit')
  const editor = page.getByRole('form', { name: 'Edit comment' })
  await editor.getByLabel('Edit comment').fill('Second version.')
  await editor.getByRole('button', { name: 'Save' }).click()
  await expect(editor).toBeHidden()
  await page.reload()
  await expect(commentItem(page, 'Second version.')).toBeVisible()
  await expect(page.getByText('First version.')).toBeHidden()

  await chooseAction(page, commentItem(page, 'Second version.'), 'Delete')
  await page
    .getByRole('alertdialog', { name: 'Delete this comment?' })
    .getByRole('button', { name: 'Delete', exact: true })
    .click()
  await expect(page.getByText('No comments yet.')).toBeVisible()
  await expectCommentCount(page, title, 0)
  await page.reload()
  await expect(page.getByText('No comments yet.')).toBeVisible()
  await expectCommentCount(page, title, 0)
})

test('reply to a comment and to a reply', async ({ page }) => {
  const author = await createUser({ name: 'Ana Costa' })
  const friend = await createUser({ name: 'Ben Okoye' })
  const title = uniqueTitle('Thread')
  const id = await createPost(author, { title })
  await createComment(author, id, { text: 'Who is coming?' })
  await signIn(page, friend)
  await page.goto(`/posts/${id}`)

  await page.getByRole('button', { name: `Reply to ${author.name}` }).click()
  const firstForm = page.getByRole('form', { name: `Reply to ${author.name}` })
  await firstForm.getByLabel(`Reply to ${author.name}`).fill('I am.')
  await firstForm.getByRole('button', { name: 'Reply' }).click()
  const replies = page.getByRole('list', { name: 'Replies' })
  await expect(replies.getByRole('article')).toHaveCount(1)
  await expectCommentCount(page, title, 2)

  await replies.getByRole('button', { name: `Reply to ${friend.name}` }).click()
  const secondForm = page.getByRole('form', { name: `Reply to ${friend.name}` })
  const field = secondForm.getByLabel(`Reply to ${friend.name}`)
  await expect(field).toHaveValue(`@${friend.name} `)
  await field.fill(`@${friend.name} bring snacks.`)
  await secondForm.getByRole('button', { name: 'Reply' }).click()
  await expect(replies.getByRole('article')).toHaveCount(2)
  await expectCommentCount(page, title, 3)

  await page.reload()
  await expectCommentCount(page, title, 3)
  await page.getByRole('button', { name: 'View 2 replies' }).click()
  await expect(replies.getByRole('article').first()).toContainText('I am.')
  await expect(replies.getByRole('article').last()).toContainText(`@${friend.name} bring snacks.`)
})

test('do not let another user edit or delete my comment', async ({ page }) => {
  const [author, visitor] = await Promise.all([createUser(), createUser()])
  const title = uniqueTitle('Hands off')
  const id = await createPost(author, { title })
  const commentId = await createComment(author, id, { text: 'Mine alone.' })
  const path = `/posts/${id}/comments/${commentId}`
  expect((await sendApi(visitor, 'PATCH', path, { text: 'Changed.' })).status).toBe(403)
  expect((await sendApi(visitor, 'DELETE', path)).status).toBe(403)

  await signIn(page, visitor)
  await page.goto(`/posts/${id}`)
  await expect(commentItem(page, 'Mine alone.')).toBeVisible()
  await expect(commentItem(page, 'Mine alone.').getByRole('button', { name: 'More' })).toBeHidden()
  await expectCommentCount(page, title, 1)
})
