import { FirebaseError } from 'firebase/app'
import { auth } from '@/lib/firebase'

const API_BASE = '/api'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }

  get isClientError(): boolean {
    return this.status >= 400 && this.status < 500
  }
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type RequestOptions = {
  signal?: AbortSignal
  headers?: HeadersInit
}

type ErrorEnvelope = {
  error: { code: string; message: string; details?: unknown }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isErrorEnvelope(value: unknown): value is ErrorEnvelope {
  return (
    isRecord(value) &&
    isRecord(value.error) &&
    typeof value.error.code === 'string' &&
    typeof value.error.message === 'string'
  )
}

export const NETWORK_ERROR_MESSAGE = 'Unable to reach the server. Check your connection and try again.'

async function getIdToken(): Promise<string | null> {
  try {
    await auth.authStateReady()
    const user = auth.currentUser
    return user ? await user.getIdToken() : null
  } catch (error) {
    if (error instanceof FirebaseError && error.code === 'auth/network-request-failed') {
      throw new ApiError(0, 'NETWORK_ERROR', NETWORK_ERROR_MESSAGE)
    }
    throw new ApiError(401, 'UNAUTHENTICATED', 'Your session could not be verified. Please sign in again.')
  }
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new ApiError(
      response.status,
      'INVALID_RESPONSE',
      `Unexpected non-JSON response (HTTP ${String(response.status)})`,
    )
  }
}

async function request<T>(method: HttpMethod, path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }
  const token = await getIdToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'NETWORK_ERROR', NETWORK_ERROR_MESSAGE)
  }

  const payload = await readJson(response)

  if (!response.ok) {
    if (isErrorEnvelope(payload)) {
      const { code, message, details } = payload.error
      throw new ApiError(response.status, code, message, details)
    }
    throw new ApiError(response.status, 'HTTP_ERROR', `Request failed with HTTP ${String(response.status)}`)
  }

  if (response.status === 204 || payload === undefined) return undefined as T
  if (!isRecord(payload) || !('data' in payload)) {
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'Response is missing the data envelope')
  }
  return payload.data as T
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.code === 'NETWORK_ERROR' ? NETWORK_ERROR_MESSAGE : fallback
}

export function apiValidationFields(error: unknown): string[] {
  if (!(error instanceof ApiError) || error.code !== 'VALIDATION_FAILED') return []
  const details: unknown = error.details
  if (!Array.isArray(details)) return []
  return details.flatMap((detail: unknown) =>
    isRecord(detail) && typeof detail.field === 'string' ? [detail.field] : [],
  )
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('POST', path, body, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('PUT', path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('PATCH', path, body, options),
  del: <T = void>(path: string, options?: RequestOptions) => request<T>('DELETE', path, undefined, options),
}
