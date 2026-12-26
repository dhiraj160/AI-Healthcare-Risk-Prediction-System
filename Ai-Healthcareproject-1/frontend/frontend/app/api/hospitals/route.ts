import { NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '@/lib/rate-limiter'
import { TTLCache } from '@/lib/ttl-cache'

const hospitalsCache = new TTLCache<{
  status: 'success'
  location: { lat: number; lng: number; label: string }
  radiusKm: number
  count: number
  hospitals: LiveHospital[]
}>(200)
const HOSPITALS_CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

export type SupportedDisease = 'diabetes' | 'heart' | 'hypertension' | 'kidney' | 'liver' | 'obesity'

export interface LiveHospital {
  id: string
  name: string
  type: string
  traumaLevel: string
  distance: string
  distanceKm: number
  driveTime: string
  specialties: string[]
  isMultispecialty: boolean
  treatableDiseases: SupportedDisease[]
  matchesCondition: boolean
  phone: string
  address: string
  lat: number
  lng: number
  status: string
}

const ALL_DISEASES: SupportedDisease[] = [
  'diabetes',
  'heart',
  'hypertension',
  'kidney',
  'liver',
  'obesity',
]

const OVERPASS_ENDPOINTS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 9000): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: 'no-store' })
  } finally {
    clearTimeout(timer)
  }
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

function classifyHospitalCapabilities(
  name: string,
  tags: Record<string, string | undefined>,
  specialties: string[]
): {
  isMultispecialty: boolean
  treatableDiseases: SupportedDisease[]
  typeLabel: string
} {
  const text = `${name} ${specialties.join(' ')} ${tags.description || ''} ${tags.healthcare || ''} ${tags.amenity || ''}`.toLowerCase()

  // Strictly non-medical/unrelated narrow single-organ clinics
  const narrowOnlyKeywords = [
    'eye ', 'ophthalm', 'vision', 'netralaya', 'optical', 'dental', 'dentist', 'orthodont',
    'skin', 'dermatol', 'cosmetic', 'hair ', 'physiotherap', 'veterinary', 'pet ', 'animal',
  ]
  const multiKeywords = [
    'multi', 'super specialty', 'superspecialty', 'super-specialty', 'multispeciality', 'multi-speciality',
    'general', 'medical college', 'university', 'teaching', 'institute of medical', 'memorial',
    'apollo', 'fortis', 'max ', 'medanta', 'lilavati', 'kokilaben', 'hinduja', 'sahyadri', 'ruby hall',
    'manipal', 'narayana', 'aster', 'cleveland', 'mayo', 'mount sinai', 'mediclinic', 'nmc ',
    'saudi german', 'king', 'city hospital', 'district hospital', 'civil hospital', 'nursing home',
    'govt hospital', 'government hospital', 'central hospital', 'care hospital', 'polyclinic',
    'medical centre', 'medical center', 'healthcare', 'hospital',
  ]

  const matchedSpecific = new Set<SupportedDisease>()
  if (/diabet|endocrin|sugar|insulin|metabolic/.test(text)) matchedSpecific.add('diabetes')
  if (/cardio|cardiac|heart|coronary|vascular|chest/.test(text)) {
    matchedSpecific.add('heart')
    matchedSpecific.add('hypertension')
  }
  if (/hypertens|blood pressure|cardio|vascular|internal medicine/.test(text)) matchedSpecific.add('hypertension')
  if (/nephro|kidney|renal|dialysis|urolog/.test(text)) matchedSpecific.add('kidney')
  if (/hepat|liver|gastro|digestive|biliary/.test(text)) matchedSpecific.add('liver')
  if (/obes|bariatric|metabolic|endocrin|weight|nutrition/.test(text)) matchedSpecific.add('obesity')

  const hasMultiKeyword = multiKeywords.some((kw) => text.includes(kw))
  const hasNarrowKeyword = narrowOnlyKeywords.some((kw) => text.includes(kw))
  const isEmergency = tags.emergency === 'yes'
  const isHospitalTag = tags.amenity === 'hospital' || tags.healthcare === 'hospital' || tags.building === 'hospital'

  // Treat hospitals, multispecialty centers, and general medical centers as capable of treating all 6 conditions
  // unless explicitly marked as a narrow unrelated specialty (e.g. eye/dental/veterinary).
  const isMultispecialty =
    !hasNarrowKeyword && (hasMultiKeyword || isEmergency || isHospitalTag || specialties.length >= 2)

  if (isMultispecialty) {
    return {
      isMultispecialty: true,
      treatableDiseases: [...ALL_DISEASES],
      typeLabel: text.includes('multi') || text.includes('super') ? 'Multispecialty Hospital' : 'General & Multispecialty',
    }
  }

  const treatable = Array.from(matchedSpecific)
  let typeLabel = 'Specialty Center'
  if (matchedSpecific.has('heart')) typeLabel = 'Cardiac Specialty'
  else if (matchedSpecific.has('kidney')) typeLabel = 'Renal & Nephrology'
  else if (matchedSpecific.has('liver')) typeLabel = 'Gastro & Liver Care'
  else if (matchedSpecific.has('diabetes')) typeLabel = 'Diabetes & Endocrine'

  return {
    isMultispecialty: false,
    treatableDiseases: treatable,
    typeLabel,
  }
}

async function geocodeLocation(query: string): Promise<{ lat: number; lng: number; label: string } | null> {
  try {
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`
    const omRes = await fetchWithTimeout(omUrl, {}, 6000)
    if (omRes.ok) {
      const omData = await omRes.json()
      const first = omData?.results?.[0]
      if (first && typeof first.latitude === 'number' && typeof first.longitude === 'number') {
        const parts = [first.name, first.admin1, first.country].filter(Boolean)
        return { lat: first.latitude, lng: first.longitude, label: parts.join(', ') }
      }
    }
  } catch {
    // Fall through to Nominatim
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
    const res = await fetchWithTimeout(
      url,
      { headers: { 'User-Agent': 'AI-CURE-Healthcare-Locator/1.0 (https://localhost)' } },
      7000
    )
    if (res.ok) {
      const items = await res.json()
      if (Array.isArray(items) && items.length > 0) {
        return {
          lat: Number(items[0].lat),
          lng: Number(items[0].lon),
          label: items[0].display_name || query,
        }
      }
    }
  } catch {
    // Ignore
  }
  return null
}

async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
    const res = await fetchWithTimeout(
      url,
      { headers: { 'User-Agent': 'AI-CURE-Healthcare-Locator/1.0 (https://localhost)' } },
      5000
    )
    if (!res.ok) return null
    const data = await res.json()
    const addr = data?.address || {}
    const neighborhood = addr.suburb || addr.neighbourhood || addr.road
    const city = addr.city || addr.town || addr.village || addr.state_district || addr.state
    const country = addr.country
    const parts = [neighborhood, city, country].filter(Boolean)
    if (parts.length > 0) return parts.join(', ')
    return data?.display_name || null
  } catch {
    return null
  }
}

async function queryOverpassHospitals(
  lat: number,
  lng: number,
  radiusMeters: number,
  activeDiseases: SupportedDisease[]
): Promise<LiveHospital[] | null> {
  // Query hospitals, healthcare centres, and clinics so multispecialty facilities tagged as clinics/centres are included
  const overpassQuery = `[out:json][timeout:14];(nwr["amenity"="hospital"](around:${radiusMeters},${lat},${lng});nwr["healthcare"="hospital"](around:${radiusMeters},${lat},${lng});nwr["building"="hospital"](around:${radiusMeters},${lat},${lng});nwr["healthcare"="centre"](around:${radiusMeters},${lat},${lng});nwr["amenity"="clinic"](around:${radiusMeters},${lat},${lng}););out center tags 400;`

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(overpassQuery)}`,
        },
        11000
      )
      if (!res.ok) continue
      const osmData = await res.json()
      const elements: any[] = Array.isArray(osmData?.elements) ? osmData.elements : []

      const hospitals: LiveHospital[] = []

      for (const el of elements) {
        const tags = el.tags || {}
        const name = (tags['name:en'] || tags.name || '').trim()
        if (!name) continue

        const hLat = typeof el.lat === 'number' ? el.lat : el.center?.lat
        const hLng = typeof el.lon === 'number' ? el.lon : el.center?.lon
        if (typeof hLat !== 'number' || typeof hLng !== 'number') continue

        const distKm = haversineKm(lat, lng, hLat, hLng)
        const driveMins = Math.max(2, Math.round(distKm * 2.5))

        const addrParts = [
          tags['addr:housenumber'],
          tags['addr:street'],
          tags['addr:suburb'] || tags['addr:district'],
          tags['addr:city'] || tags['addr:town'],
          tags['addr:country'],
        ].filter(Boolean)

        const isEmergency = tags.emergency === 'yes'
        const specialtyRaw = tags['healthcare:speciality'] || tags.speciality || ''
        const parsedSpecialties = specialtyRaw
          ? String(specialtyRaw)
              .split(';')
              .map((s) => s.trim().replace(/_/g, ' '))
              .filter(Boolean)
              .slice(0, 5)
          : []

        const { isMultispecialty, treatableDiseases, typeLabel } = classifyHospitalCapabilities(
          name,
          tags,
          parsedSpecialties
        )

        const displaySpecialties =
          parsedSpecialties.length > 0
            ? parsedSpecialties
            : isMultispecialty
            ? ['Multispecialty Care', isEmergency ? '24/7 Emergency' : 'Internal Medicine']
            : [typeLabel]

        const matchesCondition =
          activeDiseases.length === 0 || activeDiseases.some((d) => treatableDiseases.includes(d))

        hospitals.push({
          id: `${el.type}-${el.id}`,
          name,
          type: typeLabel,
          traumaLevel: isEmergency
            ? '24/7 Emergency & Trauma Care'
            : isMultispecialty
            ? 'Multispecialty Care Center'
            : 'Specialty Clinical Care',
          distance: `${distKm.toFixed(1)} km`,
          distanceKm: Number(distKm.toFixed(2)),
          driveTime: `~${driveMins} mins`,
          specialties: displaySpecialties,
          isMultispecialty,
          treatableDiseases,
          matchesCondition,
          phone: tags.phone || tags['contact:phone'] || 'Not listed',
          address: addrParts.length > 0 ? addrParts.join(', ') : `${hLat.toFixed(4)}, ${hLng.toFixed(4)}`,
          lat: hLat,
          lng: hLng,
          status: isEmergency ? 'Emergency 24/7' : isMultispecialty ? 'Multispecialty' : 'Hospital',
        })
      }

      hospitals.sort((a, b) => a.distanceKm - b.distanceKm)
      return hospitals
    } catch {
      continue
    }
  }
  return null
}

async function queryNominatimHospitals(
  lat: number,
  lng: number,
  radiusKm: number,
  activeDiseases: SupportedDisease[]
): Promise<LiveHospital[]> {
  const latDelta = radiusKm / 111
  const lngDelta = radiusKm / (111 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)))
  const viewbox = `${lng - lngDelta},${lat + latDelta},${lng + lngDelta},${lat - latDelta}`
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=hospital&bounded=1&viewbox=${viewbox}&limit=40&addressdetails=1`
  const res = await fetchWithTimeout(
    url,
    { headers: { 'User-Agent': 'AI-CURE-Healthcare-Locator/1.0 (https://localhost)' } },
    8000
  )
  if (!res.ok) return []
  const items = await res.json()
  if (!Array.isArray(items)) return []

  const hospitals: LiveHospital[] = []
  for (const item of items) {
    const hLat = Number(item.lat)
    const hLng = Number(item.lon)
    if (!Number.isFinite(hLat) || !Number.isFinite(hLng)) continue
    const rawName = (item.name || String(item.display_name || '').split(',')[0] || '').trim()
    if (!rawName) continue

    const distKm = haversineKm(lat, lng, hLat, hLng)
    if (distKm > radiusKm * 1.2) continue

    const { isMultispecialty, treatableDiseases, typeLabel } = classifyHospitalCapabilities(rawName, {}, [])
    const matchesCondition =
      activeDiseases.length === 0 || activeDiseases.some((d) => treatableDiseases.includes(d))

    hospitals.push({
      id: `nom-${item.place_id}`,
      name: rawName,
      type: typeLabel,
      traumaLevel: isMultispecialty ? 'Multispecialty Care Center' : 'Hospital & Clinical Care',
      distance: `${distKm.toFixed(1)} km`,
      distanceKm: Number(distKm.toFixed(2)),
      driveTime: `~${Math.max(2, Math.round(distKm * 2.5))} mins`,
      specialties: isMultispecialty ? ['Multispecialty Care', 'General Medicine'] : [typeLabel],
      isMultispecialty,
      treatableDiseases,
      matchesCondition,
      phone: 'Not listed',
      address: item.display_name || `${hLat.toFixed(4)}, ${hLng.toFixed(4)}`,
      lat: hLat,
      lng: hLng,
      status: isMultispecialty ? 'Multispecialty' : 'Hospital',
    })
  }
  hospitals.sort((a, b) => a.distanceKm - b.distanceKm)
  return hospitals
}

function mergeAndDeduplicateHospitals(primary: LiveHospital[], secondary: LiveHospital[]): LiveHospital[] {
  const merged: LiveHospital[] = []
  const seen = new Map<string, LiveHospital>()

  for (const h of [...primary, ...secondary]) {
    const normName = h.name.toLowerCase().replace(/[^a-z0-9]/g, '')
    const existing = seen.get(normName)
    if (existing) {
      // Only treat as duplicate if within ~300m of the same name
      if (haversineKm(existing.lat, existing.lng, h.lat, h.lng) < 0.3) {
        continue
      }
    }
    seen.set(normName, h)
    merged.push(h)
  }

  merged.sort((a, b) => a.distanceKm - b.distanceKm)
  return merged
}

export async function GET(request: Request) {
  try {
    const clientIp = getClientIp(request)
    const rate = checkRateLimit(clientIp, 'hospitals_lookup', { limit: 30, windowMs: 60000 })
    if (!rate.success) {
      return NextResponse.json(
        { status: 'error', message: 'Rate limit exceeded. Please wait a moment.' },
        { status: 429 }
      )
    }

    const { searchParams } = new URL(request.url)
    const locationQuery = (searchParams.get('location') || '').trim()
    if (locationQuery.length > 120) {
      return NextResponse.json(
        { status: 'error', message: 'Location query must be 120 characters or fewer.' },
        { status: 400 }
      )
    }
    const radiusParam = Number(searchParams.get('radiusKm') || '10')
    const radiusKm = Math.max(1, Math.min(50, Number.isFinite(radiusParam) ? radiusParam : 10))
    const diseaseParam = (searchParams.get('disease') || '').toLowerCase()
    const activeDiseases = diseaseParam
      .split(',')
      .map((s) => s.trim())
      .filter((s): s is SupportedDisease => ALL_DISEASES.includes(s as SupportedDisease))

    let lat = Number(searchParams.get('lat'))
    let lng = Number(searchParams.get('lng'))
    let resolvedLabel: string | null = null

    if (locationQuery) {
      const geo = await geocodeLocation(locationQuery)
      if (!geo) {
        return NextResponse.json(
          { status: 'error', message: `Could not find location "${locationQuery}".` },
          { status: 404 }
        )
      }
      lat = geo.lat
      lng = geo.lng
      resolvedLabel = geo.label
    }

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json(
        { status: 'error', message: 'Valid latitude and longitude (or location query) required.' },
        { status: 400 }
      )
    }

    const radiusMeters = Math.round(radiusKm * 1000)
    const cacheKey = `${lat.toFixed(3)},${lng.toFixed(3)}:${radiusKm}:${activeDiseases.slice().sort().join(',')}`
    const cached = hospitalsCache.get(cacheKey)
    if (cached) {
      return NextResponse.json(cached, {
        headers: {
          'Cache-Control': 'private, max-age=60, stale-while-revalidate=240',
          'X-Cache': 'HIT',
        },
      })
    }

    const [overpassHospitals, nominatimHospitals, areaName] = await Promise.all([
      queryOverpassHospitals(lat, lng, radiusMeters, activeDiseases),
      queryNominatimHospitals(lat, lng, radiusKm, activeDiseases).catch(() => []),
      resolvedLabel ? Promise.resolve(resolvedLabel) : reverseGeocode(lat, lng),
    ])

    const hospitals = mergeAndDeduplicateHospitals(overpassHospitals ?? [], nominatimHospitals)

    const payload = {
      status: 'success' as const,
      location: { lat, lng, label: areaName || `${lat.toFixed(3)}, ${lng.toFixed(3)}` },
      radiusKm,
      count: hospitals.length,
      hospitals: hospitals.slice(0, 100),
    }

    if (hospitals.length > 0) {
      hospitalsCache.set(cacheKey, payload, HOSPITALS_CACHE_TTL_MS)
    }

    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'private, max-age=60, stale-while-revalidate=240',
        'X-Cache': 'MISS',
      },
    })
  } catch (err) {
    console.error('[API /hospitals] Error:', err)
    return NextResponse.json(
      { status: 'error', message: 'Unable to fetch nearby hospitals.' },
      { status: 500 }
    )
  }
}
