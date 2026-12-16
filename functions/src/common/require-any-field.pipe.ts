import { type PipeTransform } from '@nestjs/common'
import { validationFailed } from './validation-exception.factory.js'

export class RequireAnyFieldPipe<T extends object> implements PipeTransform<T, T> {
  constructor(private readonly fields: readonly (keyof T & string)[]) {}

  transform(value: T): T {
    if (this.fields.some((field) => value[field] !== undefined)) {
      return value
    }
    throw validationFailed([{ field: '', constraints: [`at least one of ${this.fields.join(', ')} is required`] }])
  }
}
