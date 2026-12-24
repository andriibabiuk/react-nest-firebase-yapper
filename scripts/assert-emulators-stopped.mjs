import { connect } from 'node:net'

const HOST = '127.0.0.1'
const PORTS = { hub: 4400, auth: 9099, firestore: 8080, functions: 5001, storage: 9199 }

function isListening(port) {
  return new Promise((resolve) => {
    const socket = connect({ host: HOST, port })
    const finish = (listening) => {
      socket.destroy()
      resolve(listening)
    }
    socket.once('connect', () => finish(true))
    socket.once('error', () => finish(false))
  })
}

const names = Object.keys(PORTS)
const listening = await Promise.all(Object.values(PORTS).map(isListening))
const busy = names.filter((_, index) => listening[index]).map((name) => `${name} (${PORTS[name]})`)

if (busy.length > 0) {
  console.error(
    `The e2e tests start their own empty emulators, but these ports are in use: ${busy.join(', ')}.\nStop "npm run emulators" and try again.`,
  )
  process.exit(1)
}
