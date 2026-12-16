import { type Express } from 'express'
import { logger, setGlobalOptions } from 'firebase-functions'
import { onRequest } from 'firebase-functions/https'
import { type ApiError } from './common/api-response.js'

const REGION = 'europe-west1'

setGlobalOptions({ region: REGION, maxInstances: 10 })

const UNAVAILABLE: ApiError = { error: { code: 'UNAVAILABLE', message: 'Service temporarily unavailable' } }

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
  res.removeHeader('X-Powered-By')
  let app: Express
  try {
    app = await getServer()
  } catch (error) {
    logger.error('API bootstrap failed', error)
    res.status(503).json(UNAVAILABLE)
    return
  }
  app(req, res)
})
