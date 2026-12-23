const WORD_PATTERN = /[\p{L}\p{N}]+/gu
const MIN_TOKEN_LENGTH = 2
const MAX_TOKEN_LENGTH = 20

export const MAX_SEARCH_TOKENS = 2000

export interface SearchableText {
  title: string
  text: string
}

function normalizedWords(value: string): string[][] {
  const words = value.toLowerCase().normalize('NFC').match(WORD_PATTERN) ?? []
  return words
    .map((word) => Array.from(word).slice(0, MAX_TOKEN_LENGTH))
    .filter((word) => word.length >= MIN_TOKEN_LENGTH)
}

export function searchTokens({ title, text }: SearchableText): string[] {
  const tokens = new Set<string>()
  for (const word of [...normalizedWords(title), ...normalizedWords(text)]) {
    for (let length = MIN_TOKEN_LENGTH; length <= word.length; length++) {
      tokens.add(word.slice(0, length).join(''))
      if (tokens.size === MAX_SEARCH_TOKENS) {
        return [...tokens]
      }
    }
  }
  return [...tokens]
}

export function searchQueryTerms(query: string): string[] {
  return [...new Set(normalizedWords(query).map((word) => word.join('')))]
}
