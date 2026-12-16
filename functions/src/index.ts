import { type Express } from 'express'
import { setGlobalOptions } from 'firebase-functions'
import { onRequest } from 'firebase-functions/https'

const REGION = 'europe-west1'

setGlobalOptions({ region: REGION, maxInstances: 10 })

let server: Promise<Express> | undefined

async function bootstrap(): Promise<Express> {
  const { createApp } = await import('./app.js')
  return createApp()
}

function getServer(): Promise<Express> {
  server ??= bootstrap().catch((error: unknown) => {
    server = undefined
    throw error
  })
  return server
}

export const api = onRequest({ region: REGION, invoker: 'public' }, async (req, res) => {
  const app = await getServer()
  app(req, res)
})
