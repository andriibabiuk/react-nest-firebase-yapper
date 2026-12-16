import 'reflect-metadata'
import { type Express } from 'express'
import { setGlobalOptions } from 'firebase-functions'
import { onRequest } from 'firebase-functions/https'
import { createApp } from './app.js'

const REGION = 'europe-west1'

setGlobalOptions({ region: REGION, maxInstances: 10 })

let server: Promise<Express> | undefined

function getServer(): Promise<Express> {
  server ??= createApp().catch((error: unknown) => {
    server = undefined
    throw error
  })
  return server
}

export const api = onRequest({ region: REGION, invoker: 'public' }, async (req, res) => {
  const app = await getServer()
  app(req, res)
})
