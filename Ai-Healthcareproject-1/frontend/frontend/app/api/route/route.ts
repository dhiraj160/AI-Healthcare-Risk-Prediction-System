import { NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '@/lib/rate-limiter'
import { TTLCache } from '@/lib/ttl-cache'

const routeCache = new TTLCache<{
  status: 'success'
  isFallback: boolean
  distanceKm: number
  durationMin: number
  geometry: [number, number][]
  steps: RouteStep[]
}>(250)
const ROUTE_CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes

export interface RouteStep {
  instruction: string
  distanceText: string
  durationText: string
  roadName: string
}

function formatStepDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m'
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`
  return `${Math.round(meters)} m`
}

function formatStepDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0 min'
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} sec`
  return `${Math.round(seconds / 60)} min`
}

function buildInstruction(step: any): string {
  const type = step?.maneuver?.type || 'continue'
  const modifier = step?.maneuver?.modifier ? ` ${step.maneuver.modifier}` : ''
  const road = step?.name ? ` onto ${step.name}` : ''
  if (type === 'depart') return `Head${modifier}${road || ' toward your route'}`
  if (type === 'arrive') return 'Arrive at hospital destination'
  if (type === 'turn') return `Turn${modifier}${road}`
  if (type === 'roundabout' || type === 'rotary') return `Enter roundabout${road}`
  if (type === 'merge') return `Merge${modifier}${road}`
  if (type === 'fork') return `Keep${modifier} at fork${road}`
  return `Continue${modifier}${road}`
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

export async function GET(request: Request) {
  try {
    const clientIp = getClientIp(request)
    const rate = checkRateLimit(clientIp, 'hospital_route', { limit: 60, windowMs: 60000 })
    if (!rate.success) {
      return NextResponse.json({ status: 'error', message: 'Rate limit exceeded.' }, { status: 429 })
    }

    const { searchParams } = new URL(request.url)
    const fromLat = Number(searchParams.get('fromLat'))
    const fromLng = Number(searchParams.get('fromLng'))
    const toLat = Number(searchParams.get('toLat'))
    const toLng = Number(searchParams.get('toLng'))

    if (
      !Number.isFinite(fromLat) ||
      !Number.isFinite(fromLng) ||
      !Number.isFinite(toLat) ||
      !Number.isFinite(toLng) ||
      fromLat < -90 ||
      fromLat > 90 ||
      toLat < -90 ||
      toLat > 90 ||
      fromLng < -180 ||
      fromLng > 180 ||
      toLng < -180 ||
      toLng > 180
    ) {
      return NextResponse.json(
        { status: 'error', message: 'Valid latitude (-90..90) and longitude (-180..180) coordinates are required.' },
        { status: 400 }
      )
    }

    const routeCacheKey = `${fromLat.toFixed(4)},${fromLng.toFixed(4)}->${toLat.toFixed(4)},${toLng.toFixed(4)}`
    const cachedRoute = routeCache.get(routeCacheKey)
    if (cachedRoute) {
      return NextResponse.json(cachedRoute, {
        headers: {
          'Cache-Control': 'private, max-age=300, stale-while-revalidate=600',
          'X-Cache': 'HIT',
        },
      })
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)

    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=true`
      const res = await fetch(osrmUrl, { signal: controller.signal, cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        const route = data?.routes?.[0]
        if (route && Array.isArray(route.geometry?.coordinates)) {
          const geometry: [number, number][] = route.geometry.coordinates.map(
            (coord: [number, number]) => [coord[1], coord[0]]
          )
          const rawSteps = route.legs?.[0]?.steps || []
          const steps: RouteStep[] = rawSteps.map((st: any) => ({
            instruction: buildInstruction(st),
            distanceText: formatStepDistance(st.distance),
            durationText: formatStepDuration(st.duration),
            roadName: st.name || '',
          }))

          const payload = {
            status: 'success' as const,
            isFallback: false,
            distanceKm: Number((route.distance / 1000).toFixed(2)),
            durationMin: Math.max(1, Math.round(route.duration / 60)),
            geometry,
            steps,
          }
          routeCache.set(routeCacheKey, payload, ROUTE_CACHE_TTL_MS)
          return NextResponse.json(payload, {
            headers: {
              'Cache-Control': 'private, max-age=300, stale-while-revalidate=600',
              'X-Cache': 'MISS',
            },
          })
        }
      }
    } catch {
      // Fall back to direct estimate
    } finally {
      clearTimeout(timer)
    }

    const directKm = haversineKm(fromLat, fromLng, toLat, toLng)
    return NextResponse.json({
      status: 'success',
      isFallback: true,
      distanceKm: Number(directKm.toFixed(2)),
      durationMin: Math.max(2, Math.round(directKm * 2.5)),
      geometry: [
        [fromLat, fromLng],
        [toLat, toLng],
      ],
      steps: [
        {
          instruction: 'Head directly toward the selected hospital',
          distanceText: `${directKm.toFixed(1)} km`,
          durationText: `${Math.max(2, Math.round(directKm * 2.5))} min`,
          roadName: '',
        },
        {
          instruction: 'Arrive at hospital destination',
          distanceText: '0 m',
          durationText: '0 min',
          roadName: '',
        },
      ],
    })
  } catch (err) {
    console.error('[API /route] Error:', err)
    return NextResponse.json({ status: 'error', message: 'Unable to calculate route.' }, { status: 500 })
  }
}
