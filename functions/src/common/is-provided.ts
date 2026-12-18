export function isProvided(_object: object, value: unknown): boolean {
  return value !== undefined
}

export function isProvidedAndNotNull(_object: object, value: unknown): boolean {
  return value !== undefined && value !== null
}
