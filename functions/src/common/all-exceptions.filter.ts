import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common'
import { type HttpAdapterHost } from '@nestjs/core'
import { GrpcStatus } from 'firebase-admin/firestore'
import { type ApiError, type ApiErrorBody } from './api-response.js'

const STATUS_CODES: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHENTICATED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.METHOD_NOT_ALLOWED]: 'METHOD_NOT_ALLOWED',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'PAYLOAD_TOO_LARGE',
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'UNSUPPORTED_MEDIA_TYPE',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
  [HttpStatus.TOO_MANY_REQUESTS]: 'RATE_LIMITED',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'UNAVAILABLE',
}

const INTERNAL_MESSAGE = 'Internal server error'
const BUSY_MESSAGE = 'The server is busy. Please try again.'
const BUSY_RETRY_AFTER_SECONDS = '1'

function codeForStatus(status: number): string {
  return STATUS_CODES[status] ?? (status >= 500 ? 'INTERNAL' : 'ERROR')
}

function isAbortedError(exception: unknown): exception is Error {
  return exception instanceof Error && (exception as { code?: unknown }).code === GrpcStatus.ABORTED
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>).code === 'string' &&
    typeof (value as Record<string, unknown>).message === 'string'
  )
}

function fromHttpException(exception: HttpException): ApiErrorBody {
  const status = exception.getStatus()
  const response = exception.getResponse()
  if (isApiErrorBody(response)) {
    return response
  }
  if (typeof response === 'object') {
    const { message } = response as { message?: unknown }
    if (Array.isArray(message)) {
      return { code: codeForStatus(status), message: exception.message, details: message }
    }
    if (typeof message === 'string') {
      return { code: codeForStatus(status), message }
    }
  }
  return { code: codeForStatus(status), message: exception.message }
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name)

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost
    const ctx = host.switchToHttp()

    if (isAbortedError(exception)) {
      this.logger.warn(`Firestore transaction aborted: ${exception.message}`)
      httpAdapter.setHeader(ctx.getResponse(), 'Retry-After', BUSY_RETRY_AFTER_SECONDS)
      const body: ApiError = { error: { code: 'UNAVAILABLE', message: BUSY_MESSAGE } }
      httpAdapter.reply(ctx.getResponse(), body, HttpStatus.SERVICE_UNAVAILABLE)
      return
    }

    let status: number
    let error: ApiErrorBody

    if (exception instanceof HttpException) {
      status = exception.getStatus()
      error = status >= 500 ? { code: codeForStatus(status), message: INTERNAL_MESSAGE } : fromHttpException(exception)
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR
      error = { code: 'INTERNAL', message: INTERNAL_MESSAGE }
    }

    if (status >= 500) {
      this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception))
    }

    const body: ApiError = { error }
    httpAdapter.reply(ctx.getResponse(), body, status)
  }
}
