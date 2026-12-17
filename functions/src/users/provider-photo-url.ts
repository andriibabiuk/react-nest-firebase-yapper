const PROVIDER_PHOTO_URL_MAX_LENGTH = 2048

export function toProviderPhotoUrl(value: string | null): string | null {
  if (value === null || value.length > PROVIDER_PHOTO_URL_MAX_LENGTH || !URL.canParse(value)) {
    return null
  }
  return new URL(value).protocol === 'https:' ? value : null
}
