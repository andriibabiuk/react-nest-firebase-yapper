const MAX_DOCUMENT_ID_BYTES = 1500
const RESERVED_DOCUMENT_ID = /^__.*__$/s

export function isValidDocumentId(id: string): boolean {
  return (
    id.length > 0 &&
    id !== '.' &&
    id !== '..' &&
    !id.includes('/') &&
    !RESERVED_DOCUMENT_ID.test(id) &&
    id.isWellFormed() &&
    Buffer.byteLength(id, 'utf8') <= MAX_DOCUMENT_ID_BYTES
  )
}
