import { deflateSync } from 'node:zlib'

const PROJECT_ID = 'yapper-162c0'
const BUCKET = 'yapper-162c0.firebasestorage.app'
const HUB = 'http://127.0.0.1:4400'
const EMULATORS = {
  auth: { host: '127.0.0.1', port: 9099 },
  firestore: { host: '127.0.0.1', port: 8080 },
  functions: { host: '127.0.0.1', port: 5001 },
  storage: { host: '127.0.0.1', port: 9199 },
}
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1'
const STORAGE = `http://127.0.0.1:9199/v0/b/${BUCKET}/o`
const API = `http://127.0.0.1:5001/${PROJECT_ID}/europe-west1/api/api`
const WEB = 'http://127.0.0.1:5173'
const EMULATOR_ADMIN = { Authorization: 'Bearer owner' }

const PASSWORD = 'password123'
const LONG_WORD = 'Supercalifragilisticexpialidocious'.repeat(6)

const USERS = {
  maya: { email: 'maya.chen@example.com', firstName: 'Maya', lastName: 'Chen', avatar: [236, 72, 153] },
  daniel: { email: 'daniel.okafor@example.com', firstName: 'Daniel', lastName: 'Okafor', avatar: [14, 165, 233] },
  sofia: { email: 'sofia.marino@example.com', firstName: 'Sofia', lastName: 'Marino', avatar: null },
}

const POSTS = [
  {
    key: 'withImage',
    author: 'maya',
    title: 'Morning light over the harbour',
    text: 'Woke up early and caught the fog lifting off the water. Worth every minute of lost sleep.',
    image: { width: 1200, height: 675, tint: [255, 170, 90] },
  },
  {
    author: 'sofia',
    title: 'First post!',
    text: 'Hi everyone, Sofia here. Still figuring out how this place works.',
  },
  {
    key: 'lineBreaks',
    author: 'daniel',
    title: 'Packing list for the weekend hike',
    text: [
      'Things I always forget:',
      '- a spare pair of socks',
      '- the second water bottle',
      '- sunscreen, even when it is cloudy',
      '',
      'And the one thing I never forget: snacks.',
      '',
      'Leaving Saturday at 6:30, reply if you want to join.',
    ].join('\n'),
  },
  {
    key: 'tallImage',
    author: 'daniel',
    title: 'A tall one',
    text: 'Portrait photo, to see how the card handles images that are taller than they are wide.',
    image: { width: 600, height: 900, tint: [80, 200, 140] },
  },
  {
    key: 'edited',
    author: 'maya',
    title: 'Favourite coffee spots in town',
    text: 'My top three so far. Suggestions welcome.',
    edit: {
      title: 'Favourite coffee spots in town (updated)',
      text: 'My top three so far:\n1. The tiny place by the station\n2. The bakery on the corner\n3. The roastery near the river\n\nSuggestions still welcome.',
    },
  },
  {
    key: 'longWord',
    author: 'sofia',
    title: 'The longest word I know',
    text: `Trying to break the layout on purpose:\n\n${LONG_WORD}\n\nDid it wrap?`,
  },
  {
    key: 'missingImage',
    author: 'daniel',
    title: 'This image went missing',
    text: 'The image file behind this post was deleted, so the card should show a placeholder.',
    image: { width: 1200, height: 675, tint: [120, 120, 220] },
    deleteImageFile: true,
  },
  {
    author: 'sofia',
    title: 'Sunset from the balcony',
    text: 'Not a bad view for a Tuesday.',
    image: { width: 1200, height: 800, tint: [250, 110, 80] },
  },
  {
    author: 'maya',
    title: 'Book club next week',
    text: 'We are reading "The Left Hand of Darkness". Bring tea and opinions.',
  },
]

const SHORT_POST_TOPICS = [
  ['Rainy Monday', 'Perfect weather for staying in with a book.'],
  ['New plant', 'Bought a fern. Giving it a week before I name it.'],
  ['Lunch break', 'Found a bench in the sun. Small wins.'],
  ['Playlist', 'Looking for focus music without lyrics. Ideas?'],
  ['Bike ride', 'Twenty kilometres along the river this morning.'],
  ['Bread attempt', 'Third sourdough loaf. Finally edible.'],
  ['Museum visit', 'The new photography wing is worth the trip.'],
  ['Late night', 'Should be asleep. Reading about octopuses instead.'],
  ['Farmers market', 'Strawberries are back. That is the whole post.'],
  ['Puzzle done', 'A thousand pieces, two weekends, one missing piece.'],
]
const MAYA_SHORT_POST_COUNT = 25
const PARALLEL_REQUESTS = 5

const SHORT_POSTS = Array.from({ length: MAYA_SHORT_POST_COUNT }, (_, index) => {
  const [title, text] = SHORT_POST_TOPICS[index % SHORT_POST_TOPICS.length]
  return { author: 'maya', title: `${title} #${index + 1}`, text }
})

class SeedError extends Error {}

async function call(url, init = {}) {
  let response
  try {
    response = await fetch(url, init)
  } catch {
    throw new SeedError(
      `Could not reach ${new URL(url).origin}. Are the emulators running? Start them with "npm run emulators".`,
    )
  }
  const text = await response.text()
  if (!response.ok) {
    throw new SeedError(`${init.method ?? 'GET'} ${url} failed with ${response.status}: ${text}`)
  }
  return text ? JSON.parse(text) : null
}

function jsonRequest(method, body, headers = {}) {
  return { method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }
}

function bearer(user) {
  return { Authorization: `Bearer ${user.token}` }
}

async function assertEmulatorsRunning() {
  let running
  try {
    running = await (await fetch(`${HUB}/emulators`)).json()
  } catch {
    throw new SeedError('The Firebase emulators are not running. Start them with "npm run emulators" and try again.')
  }
  for (const [name, expected] of Object.entries(EMULATORS)) {
    const actual = running[name]
    if (!actual) {
      throw new SeedError(`The ${name} emulator is not running. Start all emulators with "npm run emulators".`)
    }
    if (actual.host !== expected.host || actual.port !== expected.port) {
      throw new SeedError(
        `The ${name} emulator runs on ${actual.host}:${actual.port}, expected ${expected.host}:${expected.port}.`,
      )
    }
  }
  const health = await call(`${API}/health`)
  if (health?.data?.status !== 'ok') {
    throw new SeedError(`The API at ${API} is not healthy.`)
  }
}

function crc32(bytes) {
  let crc = ~0
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
    }
  }
  return ~crc >>> 0
}

function pngChunk(type, data) {
  const chunk = Buffer.alloc(12 + data.length)
  chunk.writeUInt32BE(data.length, 0)
  chunk.write(type, 4, 'ascii')
  data.copy(chunk, 8)
  chunk.writeUInt32BE(crc32(chunk.subarray(4, 8 + data.length)), 8 + data.length)
  return chunk
}

function gradientPng(width, height, [red, green, blue]) {
  const rowLength = width * 3 + 1
  const pixels = Buffer.alloc(rowLength * height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = y * rowLength + 1 + x * 3
      const light = 1 - (0.6 * y) / height
      pixels[offset] = Math.round(red * light)
      pixels[offset + 1] = Math.round(green * light * (0.6 + (0.4 * x) / width))
      pixels[offset + 2] = Math.round(blue * light)
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 2
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(pixels)),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

function signIn(email) {
  return call(
    `${AUTH}/accounts:signInWithPassword?key=emulator`,
    jsonRequest('POST', { email, password: PASSWORD, returnSecureToken: true }),
  )
}

async function signInOrSignUp(email, displayName) {
  try {
    return await signIn(email)
  } catch (error) {
    if (!(error instanceof SeedError) || !error.message.includes('EMAIL_NOT_FOUND')) {
      throw error
    }
    return call(
      `${AUTH}/accounts:signUp?key=emulator`,
      jsonRequest('POST', { email, password: PASSWORD, displayName, returnSecureToken: true }),
    )
  }
}

async function verifiedUser({ email, firstName, lastName }) {
  const session = await signInOrSignUp(email, `${firstName} ${lastName}`)
  await call(
    `${AUTH}/projects/${PROJECT_ID}/accounts:update`,
    jsonRequest('POST', { localId: session.localId, emailVerified: true }, EMULATOR_ADMIN),
  )
  const verified = await signIn(email)
  return { uid: verified.localId, token: verified.idToken }
}

async function listFiles(prefix) {
  const { items = [] } = await call(`${STORAGE}?prefix=${encodeURIComponent(prefix)}`, { headers: EMULATOR_ADMIN })
  return items.map((item) => item.name)
}

function deleteFile(path) {
  return call(`${STORAGE}/${encodeURIComponent(path)}`, { method: 'DELETE', headers: EMULATOR_ADMIN })
}

async function uploadImage(user, path, image) {
  await call(`${STORAGE}?uploadType=media&name=${encodeURIComponent(path)}`, {
    method: 'POST',
    headers: { ...bearer(user), 'Content-Type': 'image/png' },
    body: gradientPng(image.width, image.height, image.tint),
  })
  return path
}

function updateProfile(user, changes) {
  return call(`${API}/me`, jsonRequest('PATCH', changes, bearer(user)))
}

async function listPostIds(user) {
  const ids = []
  let cursor = null
  do {
    const query = new URLSearchParams({ limit: '50', ...(cursor ? { cursor } : {}) })
    const { data } = await call(`${API}/users/${user.uid}/posts?${query}`, { headers: bearer(user) })
    ids.push(...data.items.map((post) => post.id))
    cursor = data.nextCursor
  } while (cursor)
  return ids
}

async function inBatches(items, task) {
  for (let start = 0; start < items.length; start += PARALLEL_REQUESTS) {
    await Promise.all(items.slice(start, start + PARALLEL_REQUESTS).map(task))
  }
}

async function resetUser(user, profile) {
  await updateProfile(user, { firstName: profile.firstName, lastName: profile.lastName, photoPath: null })
  await inBatches(await listPostIds(user), (id) =>
    call(`${API}/posts/${id}`, { method: 'DELETE', headers: bearer(user) }),
  )
  const files = [...(await listFiles(`posts/${user.uid}/`)), ...(await listFiles(`users/${user.uid}/avatars/`))]
  await inBatches(files, deleteFile)
}

async function seedPost(user, spec, run, index) {
  const imagePath = spec.image ? await uploadImage(user, `posts/${user.uid}/seed-${run}-${index}`, spec.image) : null
  const { data: post } = await call(
    `${API}/posts`,
    jsonRequest('POST', { title: spec.title, text: spec.text, imagePath }, bearer(user)),
  )
  if (spec.edit) {
    await call(`${API}/posts/${post.id}`, jsonRequest('PATCH', spec.edit, bearer(user)))
  }
  if (spec.deleteImageFile && imagePath) {
    await deleteFile(imagePath)
  }
  return post
}

async function seed() {
  await assertEmulatorsRunning()
  const run = Date.now().toString(36)
  const users = {}

  for (const [key, profile] of Object.entries(USERS)) {
    const user = await verifiedUser(profile)
    await resetUser(user, profile)
    if (profile.avatar) {
      const avatarImage = { width: 256, height: 256, tint: profile.avatar }
      const photoPath = await uploadImage(user, `users/${user.uid}/avatars/seed-${run}`, avatarImage)
      await updateProfile(user, { photoPath })
    }
    users[key] = user
  }

  await inBatches(SHORT_POSTS, (spec) => seedPost(users[spec.author], spec, run, null))

  const links = {}
  for (const [index, spec] of POSTS.entries()) {
    const post = await seedPost(users[spec.author], spec, run, index)
    if (spec.key) {
      links[spec.key] = `${WEB}/posts/${post.id}`
    }
  }

  console.log(`Seeded ${Object.keys(USERS).length} users and ${SHORT_POSTS.length + POSTS.length} posts.`)
  console.log('')
  console.log(`Users (password for all: ${PASSWORD}):`)
  for (const [key, profile] of Object.entries(USERS)) {
    console.log(`  ${profile.firstName} ${profile.lastName}  ${profile.email}  ${WEB}/users/${users[key].uid}`)
  }
  console.log('')
  console.log('Posts:')
  console.log(`  With image:          ${links.withImage}`)
  console.log(`  Tall image:          ${links.tallImage}`)
  console.log(`  Line breaks:         ${links.lineBreaks}`)
  console.log(`  Very long word:      ${links.longWord}`)
  console.log(`  Edited:              ${links.edited}`)
  console.log(`  Missing image file:  ${links.missingImage}`)
  console.log(`  Not found:           ${WEB}/posts/does-not-exist`)
}

try {
  await seed()
} catch (error) {
  console.error(error instanceof SeedError ? error.message : error)
  process.exitCode = 1
}
