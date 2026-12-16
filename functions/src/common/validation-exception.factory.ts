import { HttpStatus, type ValidationError } from '@nestjs/common'
import { ApiException } from './api.exception.js'

export interface FieldError {
  field: string
  constraints: string[]
}

function flatten(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property
    const own = error.constraints ? [{ field, constraints: Object.values(error.constraints) }] : []
    return [...own, ...flatten(error.children ?? [], field)]
  })
}

export function validationFailed(details: FieldError[]): ApiException {
  return new ApiException(HttpStatus.BAD_REQUEST, 'VALIDATION_FAILED', 'Request validation failed', details)
}

export function validationExceptionFactory(errors: ValidationError[]): ApiException {
  return validationFailed(flatten(errors))
}
