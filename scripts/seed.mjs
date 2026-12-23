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
const FIRESTORE = `http://127.0.0.1:8080/v1/projects/${PROJECT_ID}/databases/(default)/documents`
const STORAGE = `http://127.0.0.1:9199/v0/b/${BUCKET}/o`
const API = `http://127.0.0.1:5001/${PROJECT_ID}/europe-west1/api/api`
const WEB = 'http://127.0.0.1:5173'
const EMULATOR_ADMIN = { Authorization: 'Bearer owner' }

const HOT_SCORE_MODULE = '../functions/lib/posts/hot-score.js'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const PASSWORD = 'password123'
const LONG_WORD = 'Supercalifragilisticexpialidocious'.repeat(6)

const USERS = {
  maya: { email: 'maya.chen@example.com', firstName: 'Maya', lastName: 'Chen', avatar: [236, 72, 153] },
  daniel: { email: 'daniel.okafor@example.com', firstName: 'Daniel', lastName: 'Okafor', avatar: [14, 165, 233] },
  sofia: { email: 'sofia.marino@example.com', firstName: 'Sofia', lastName: 'Marino', avatar: null },
}

const BOOK_CLUB_REMARKS = [
  'I am in.',
  'Halfway through, no spoilers please.',
  'Can I bring a friend?',
  'Tea or coffee this time?',
  'Started it last night, already hooked.',
]
const BOOK_CLUB_COMMENT_AUTHORS = ['daniel', 'sofia', 'maya']
const BOOK_CLUB_COMMENT_COUNT = 25
const BOOK_CLUB_REPLY_COUNT = 25
const BOOK_CLUB_REPLIES = [
  'Same here.',
  'Chapter four changed my mind.',
  'Bringing biscuits.',
  'Who has the spare copy?',
  'Can we start at seven?',
]

const POSTS = [
  {
    key: 'withImage',
    author: 'maya',
    title: 'Morning light over the harbour',
    age: 25 * MINUTE,
    text: 'Woke up early and caught the fog lifting off the water. Worth every minute of lost sleep.',
    image: { width: 1200, height: 675, tint: [255, 170, 90] },
    comments: [
      {
        author: 'daniel',
        text: 'That fog is unreal. What time did you get up?',
        replies: [
          { author: 'maya', text: 'Quarter past five. Never again.' },
          { author: 'sofia', text: 'Worth it though!' },
        ],
      },
      { author: 'sofia', text: 'Framing this one.' },
    ],
  },
  {
    author: 'sofia',
    title: 'First post!',
    age: 9 * DAY + 20 * HOUR,
    text: 'Hi everyone, Sofia here. Still figuring out how this place works.',
  },
  {
    key: 'lineBreaks',
    author: 'daniel',
    title: 'Packing list for the weekend hike',
    age: 5 * HOUR,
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
    comments: [
      {
        author: 'maya',
        text: 'Count me in!\nI can bring the thermos.\n\nWhich trail?',
        replies: [{ author: 'daniel', text: 'The ridge loop, about 14 km.' }],
      },
      { author: 'sofia', text: 'Sadly busy on Saturday.', edit: 'Sadly busy on Saturday. Next time!' },
    ],
  },
  {
    key: 'tallImage',
    author: 'daniel',
    title: 'A tall one',
    age: 3 * DAY + 4 * HOUR,
    text: 'Portrait photo, to see how the card handles images that are taller than they are wide.',
    image: { width: 600, height: 900, tint: [80, 200, 140] },
  },
  {
    key: 'edited',
    author: 'maya',
    title: 'Favourite coffee spots in town',
    age: DAY + 3 * HOUR,
    editAge: 20 * HOUR,
    text: 'My top three so far. Suggestions welcome.',
    comments: [
      {
        author: 'sofia',
        text: 'The roastery near the river is the best one.',
        replies: [
          { author: 'daniel', text: 'Agreed.' },
          { author: 'maya', text: 'Their flat white is perfect.' },
          { author: 'sofia', text: 'See, everyone agrees.', toPreviousReply: true },
        ],
      },
      { author: 'daniel', text: 'You forgot the van at the Saturday market.' },
    ],
    edit: {
      title: 'Favourite coffee spots in town (updated)',
      text: 'My top three so far:\n1. The tiny place by the station\n2. The bakery on the corner\n3. The roastery near the river\n\nSuggestions still welcome.',
    },
  },
  {
    key: 'longWord',
    author: 'sofia',
    title: 'The longest word I know',
    age: 2 * DAY + 7 * HOUR,
    text: `Trying to break the layout on purpose:\n\n${LONG_WORD}\n\nDid it wrap?`,
    comments: [
      { author: 'daniel', text: `It wrapped for me: ${LONG_WORD}` },
      { author: 'maya', text: 'Layout survived. Impressive.' },
    ],
  },
  {
    key: 'missingImage',
    author: 'daniel',
    title: 'This image went missing',
    age: 6 * DAY + 2 * HOUR,
    text: 'The image file behind this post was deleted, so the card should show a placeholder.',
    image: { width: 1200, height: 675, tint: [120, 120, 220] },
    deleteImageFile: true,
  },
  {
    author: 'sofia',
    title: 'Sunset from the balcony',
    age: 8 * HOUR,
    text: 'Not a bad view for a Tuesday.',
    image: { width: 1200, height: 800, tint: [250, 110, 80] },
  },
  {
    key: 'manyComments',
    author: 'maya',
    title: 'Book club next week',
    age: 4 * DAY + 5 * HOUR,
    text: 'We are reading "The Left Hand of Darkness". Bring tea and opinions.',
    comments: Array.from({ length: BOOK_CLUB_COMMENT_COUNT }, (_, index) => ({
      author: BOOK_CLUB_COMMENT_AUTHORS[index % BOOK_CLUB_COMMENT_AUTHORS.length],
      text: `${BOOK_CLUB_REMARKS[index % BOOK_CLUB_REMARKS.length]} (#${index + 1})`,
      replies:
        index === 0
          ? [{ author: 'maya', text: 'Great, see you there.' }]
          : index === 1
            ? Array.from({ length: BOOK_CLUB_REPLY_COUNT }, (_, replyIndex) => ({
                author: BOOK_CLUB_COMMENT_AUTHORS[(replyIndex + 2) % BOOK_CLUB_COMMENT_AUTHORS.length],
                text: `${BOOK_CLUB_REPLIES[replyIndex % BOOK_CLUB_REPLIES.length]} (reply ${replyIndex + 1})`,
              }))
            : [],
    })),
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
const NEWEST_SHORT_POST_AGE = 8 * MINUTE
const SHORT_POST_AGE_STEP = 24 * MINUTE

const PARALLEL_REQUESTS = 5

const SHORT_POSTS = Array.from({ length: MAYA_SHORT_POST_COUNT }, (_, index) => {
  const [title, text] = SHORT_POST_TOPICS[index % SHORT_POST_TOPICS.length]
  const newerPosts = MAYA_SHORT_POST_COUNT - 1 - index
  return {
    author: 'maya',
    title: `${title} #${index + 1}`,
    text,
    age: NEWEST_SHORT_POST_AGE + SHORT_POST_AGE_STEP * newerPosts ** 2,
  }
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
  const results = []
  for (let start = 0; start < items.length; start += PARALLEL_REQUESTS) {
    results.push(...(await Promise.all(items.slice(start, start + PARALLEL_REQUESTS).map(task))))
  }
  return results
}

async function resetUser(user, profile) {
  await updateProfile(user, { firstName: profile.firstName, lastName: profile.lastName, photoPath: null })
  await inBatches(await listPostIds(user), (id) =>
    call(`${API}/posts/${id}`, { method: 'DELETE', headers: bearer(user) }),
  )
  const files = [...(await listFiles(`posts/${user.uid}/`)), ...(await listFiles(`users/${user.uid}/avatars/`))]
  await inBatches(files, deleteFile)
}

function createComment(user, postId, text, parentId = null) {
  return call(`${API}/posts/${postId}/comments`, jsonRequest('POST', { text, parentId }, bearer(user)))
}

async function seedComments(users, postId, specs = []) {
  let count = 0
  for (const spec of specs) {
    const { data: comment } = await createComment(users[spec.author], postId, spec.text)
    count++
    if (spec.edit) {
      await call(
        `${API}/posts/${postId}/comments/${comment.id}`,
        jsonRequest('PATCH', { text: spec.edit }, bearer(users[spec.author])),
      )
    }
    let previous = comment
    for (const reply of spec.replies ?? []) {
      const parent = reply.toPreviousReply ? previous : comment
      const { data } = await createComment(users[reply.author], postId, reply.text, parent.id)
      previous = data
      count++
    }
  }
  return count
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

async function backdatePosts(seededPosts) {
  const { hotScore, MILLISECONDS_PER_SECOND } = await import(HOT_SCORE_MODULE)
  const documentName = (id) => `projects/${PROJECT_ID}/databases/(default)/documents/posts/${id}`
  const results = await call(
    `${FIRESTORE}:batchGet`,
    jsonRequest('POST', { documents: seededPosts.map(({ id }) => documentName(id)) }, EMULATOR_ADMIN),
  )
  const documents = new Map(results.flatMap(({ found }) => (found ? [[found.name, found]] : [])))
  const now = Date.now()
  const writes = seededPosts.map(({ id, spec }) => {
    const name = documentName(id)
    const document = documents.get(name)
    if (!document) {
      throw new SeedError(`Post ${id} disappeared while seeding.`)
    }
    const { likesCount, dislikesCount, commentsCount } = document.fields
    const counts = {
      likesCount: Number(likesCount.integerValue),
      dislikesCount: Number(dislikesCount.integerValue),
      commentsCount: Number(commentsCount.integerValue),
    }
    const createdAt = now - spec.age
    const updatedAt = now - (spec.editAge ?? spec.age)
    return {
      update: {
        name,
        fields: {
          createdAt: { timestampValue: new Date(createdAt).toISOString() },
          updatedAt: { timestampValue: new Date(updatedAt).toISOString() },
          hotScore: { doubleValue: hotScore(counts, createdAt / MILLISECONDS_PER_SECOND) },
        },
      },
      updateMask: { fieldPaths: ['createdAt', 'updatedAt', 'hotScore'] },
      currentDocument: { updateTime: document.updateTime },
    }
  })
  await call(`${FIRESTORE}:commit`, jsonRequest('POST', { writes }, EMULATOR_ADMIN))
  const ages = seededPosts.map(({ spec }) => spec.age)
  return { oldest: new Date(now - Math.max(...ages)), newest: new Date(now - Math.min(...ages)) }
}

function formatDate(date) {
  return date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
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

  const seededPosts = await inBatches(SHORT_POSTS, async (spec) => {
    const { id } = await seedPost(users[spec.author], spec, run, null)
    return { id, spec }
  })

  const links = {}
  let commentCount = 0
  for (const [index, spec] of POSTS.entries()) {
    const post = await seedPost(users[spec.author], spec, run, index)
    seededPosts.push({ id: post.id, spec })
    commentCount += await seedComments(users, post.id, spec.comments)
    if (spec.key) {
      links[spec.key] = `${WEB}/posts/${post.id}`
    }
  }

  const { oldest, newest } = await backdatePosts(seededPosts)

  console.log(
    `Seeded ${Object.keys(USERS).length} users, ${SHORT_POSTS.length + POSTS.length} posts and ${commentCount} comments and replies.`,
  )
  console.log(`Posts span ${formatDate(oldest)} to ${formatDate(newest)}.`)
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
  console.log(`  Many comments:       ${links.manyComments}`)
  console.log(`  Not found:           ${WEB}/posts/does-not-exist`)
}

try {
  await seed()
} catch (error) {
  console.error(error instanceof SeedError ? error.message : error)
  process.exitCode = 1
}
