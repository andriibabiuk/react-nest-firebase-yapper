const PROVIDER_PHOTO_URL_MAX_LENGTH = 2048
const PROVIDER_PHOTO_HOSTS = [
  'lh3.googleusercontent.com',
  'lh4.googleusercontent.com',
  'lh5.googleusercontent.com',
  'lh6.googleusercontent.com',
]

export function toProviderPhotoUrl(value: string | null): string | null {
  if (value === null || value.length > PROVIDER_PHOTO_URL_MAX_LENGTH || !URL.canParse(value)) {
    return null
  }
  const { protocol, hostname, username, password } = new URL(value)
  const isAllowed =
    protocol === 'https:' && PROVIDER_PHOTO_HOSTS.includes(hostname) && username === '' && password === ''
  return isAllowed ? value : null
}
