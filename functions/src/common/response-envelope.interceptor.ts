import { type CallHandler, type ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common'
import { map, type Observable } from 'rxjs'
import { type ApiSuccess } from './api-response.js'

@Injectable()
export class ResponseEnvelopeInterceptor<T> implements NestInterceptor<T, ApiSuccess<T | null>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ApiSuccess<T | null>> {
    return next.handle().pipe(map((data) => ({ data: data ?? null })))
  }
}
