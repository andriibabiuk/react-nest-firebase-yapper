import type { FullConfig } from '@playwright/test'

const HEALTH_URL = 'http://127.0.0.1:5001/yapper-162c0/europe-west1/api/api/health'
const REQUESTS_PER_WORKER = 2

export default async function warmUpApi({ workers }: FullConfig): Promise<void> {
  const responses = await Promise.all(Array.from({ length: workers * REQUESTS_PER_WORKER }, () => fetch(HEALTH_URL)))
  const failed = responses.find((response) => !response.ok)
  if (failed) throw new Error(`The API health check failed with ${String(failed.status)}`)
}
