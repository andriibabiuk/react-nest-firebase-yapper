import { expect, test } from '@playwright/test'
import {
  chooseAction,
  chooseImage,
  createPost,
  createUser,
  expectLoadedImage,
  openAs,
  openWholeFeed,
  postCard,
  postImage,
  signIn,
  uniqueTitle,
  uploadPostImage,
} from './helpers.ts'

test('create a post with an image', async ({ page }) => {
  const title = uniqueTitle('Harbour')
  await signIn(page, await createUser())
  const composer = page.getByRole('form', { name: 'New post' })
  await composer.getByLabel('Title').fill(title)
  await composer.getByLabel('Text').fill('Fog over the water.')
  await chooseImage(page, composer.getByRole('button', { name: 'Add image' }))
  await expect(composer.getByRole('img', { name: 'Selected image' })).toBeVisible()
  await composer.getByRole('button', { name: 'Post', exact: true }).click()
  await composer.getByRole('link', { name: 'View post' }).click()

  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
  const card = postCard(page, title)
  await expect(card.getByText('Fog over the water.')).toBeVisible()
  await expectLoadedImage(postImage(card))
})

test('show the image at the top of the card', async ({ page }) => {
  const user = await createUser()
  const title = uniqueTitle('Image first')
  const id = await createPost(user, { title, imagePath: await uploadPostImage(user) })
  await signIn(page, user)
  await page.goto(`/posts/${id}`)
  const card = postCard(page, title)
  await expectLoadedImage(postImage(card))

  const imageBox = await postImage(card).boundingBox()
  const titleBox = await card.getByRole('heading', { name: title }).boundingBox()
  expect(imageBox?.y).toBeLessThan(titleBox?.y ?? 0)
})

test('edit the title and text, replace the image, then remove it', async ({ page }) => {
  const user = await createUser()
  const title = uniqueTitle('Before')
  const newTitle = uniqueTitle('After')
  const id = await createPost(user, { title, text: 'Old text.', imagePath: await uploadPostImage(user) })
  await signIn(page, user)
  await page.goto(`/posts/${id}`)
  await expectLoadedImage(postImage(postCard(page, title)))
  const oldSource = (await postImage(postCard(page, title)).getAttribute('src')) ?? ''

  const dialog = page.getByRole('dialog', { name: 'Edit post' })
  await chooseAction(page, postCard(page, title), 'Edit')
  await dialog.getByLabel('Title').fill(newTitle)
  await dialog.getByLabel('Text').fill('New text.')
  await chooseImage(page, dialog.getByRole('button', { name: 'Replace' }))
  await expect(dialog.getByRole('img', { name: 'Selected image' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()

  const card = postCard(page, newTitle)
  await expect(card.getByText('New text.')).toBeVisible()
  await expect(postImage(card)).not.toHaveAttribute('src', oldSource)
  await expectLoadedImage(postImage(card))

  await chooseAction(page, card, 'Edit')
  await dialog.getByRole('button', { name: 'Remove', exact: true }).click()
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
  await expect(postImage(card)).toBeHidden()

  await page.reload()
  await expect(card.getByText('New text.')).toBeVisible()
  await expect(postImage(card)).toBeHidden()
})

test('delete a post everywhere, only as its author', async ({ page, browser }) => {
  const [author, visitor] = await Promise.all([createUser(), createUser()])
  const title = uniqueTitle('Short lived')
  const path = `/posts/${await createPost(author, { title })}`

  const visitorPage = await openAs(browser, visitor, path)
  await expect(postCard(visitorPage, title)).toBeVisible()
  await expect(postCard(visitorPage, title).getByRole('button', { name: 'More' })).toBeHidden()

  await signIn(page, author)
  await page.goto(path)
  await chooseAction(page, postCard(page, title), 'Delete')
  await page
    .getByRole('alertdialog', { name: 'Delete this post?' })
    .getByRole('button', { name: 'Delete', exact: true })
    .click()
  await expect(page).toHaveURL(`/users/${author.uid}`)
  await expect(page.getByText('You have not posted anything yet.')).toBeVisible()

  await visitorPage.reload()
  await expect(visitorPage.getByRole('heading', { name: 'Post not found' })).toBeVisible()
  await openWholeFeed(visitorPage)
  await expect(postCard(visitorPage, title)).toBeHidden()
  await visitorPage.context().close()
})
