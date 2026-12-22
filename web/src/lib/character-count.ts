const COUNTER_THRESHOLD = 0.8

export function characterCount(value: string): number {
  return Array.from(value).length
}

export function isNearCharacterLimit(count: number, maxLength: number): boolean {
  return count >= maxLength * COUNTER_THRESHOLD
}
