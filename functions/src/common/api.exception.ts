import { HttpException, HttpStatus } from '@nestjs/common'
import { type ApiErrorBody } from './api-response.js'

export class ApiException extends HttpException {
  constructor(status: HttpStatus, code: string, message: string, details?: unknown) {
    const body: ApiErrorBody = details === undefined ? { code, message } : { code, message, details }
    super(body, status)
  }
}
