import { type Express } from 'express'
import { logger, setGlobalOptions } from 'firebase-functions'
import { onRequest } from 'firebase-functions/https'
import { type ApiError } from './common/api-response.js'

setGlobalOptions({ region: 'europe-west1', maxInstances: 10, memory: '512MiB', timeoutSeconds: 60 })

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

export const api = onRequest({ invoker: 'public' }, async (req, res) => {
  res.removeHeader('X-Powered-By')
  res.setHeader('Cache-Control', 'no-store')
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
