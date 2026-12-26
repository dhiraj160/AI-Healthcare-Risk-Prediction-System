import { NextResponse } from 'next/server'
import { checkBackendStatus } from '@/lib/api-client'
import { TTLCache } from '@/lib/ttl-cache'

type BackendStatus = Awaited<ReturnType<typeof checkBackendStatus>>
const statusCache = new TTLCache<BackendStatus>(10)
const STATUS_CACHE_KEY = 'flask_health_status'
const STATUS_TTL_MS = 15_000

export async function GET() {
  const cached = statusCache.get(STATUS_CACHE_KEY)
  if (cached) {
    return NextResponse.json(cached, {
      headers: {
        'Cache-Control': 'public, max-age=10, stale-while-revalidate=20',
        'X-Cache': 'HIT',
      },
    })
  }

  const status = await checkBackendStatus(4000)
  statusCache.set(STATUS_CACHE_KEY, status, STATUS_TTL_MS)
  return NextResponse.json(status, {
    headers: {
      'Cache-Control': 'public, max-age=10, stale-while-revalidate=20',
      'X-Cache': 'MISS',
    },
  })
}
