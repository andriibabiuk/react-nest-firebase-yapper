import { validationFailed } from './validation-exception.factory.js'

export function decodeCursor<C>(value: string | undefined, decode: (value: string) => C | null): C | null {
  if (value === undefined) {
    return null
  }
  const cursor = decode(value)
  if (cursor === null) {
    throw validationFailed([{ field: 'cursor', constraints: ['cursor must be a cursor returned by a previous page'] }])
  }
  return cursor
}
