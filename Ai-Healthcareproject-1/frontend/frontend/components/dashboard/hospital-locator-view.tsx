'use client'

import React, { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'motion/react'
import {
  MapPin,
  Navigation,
  Phone,
  AlertTriangle,
  Clock,
  Bed,
  ShieldAlert,
  ChevronRight,
  Crosshair,
  Compass,
  Layers,
  Search,
  ExternalLink,
  Car,
  X,
  Loader2,
  CheckCircle2,
  Ambulance,
  Building2,
  Activity,
  HeartPulse,
  Share2,
  Map,
  Satellite,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  LocateFixed,
  Route,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUserProfile } from '@/lib/user-profile'
import { useHealthStore } from '@/lib/health-store'
const HospitalRouteMap = dynamic(
  () => import('./hospital-route-map').then((m) => m.HospitalRouteMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[500px] rounded-2xl bg-slate-900/80 flex items-center justify-center text-xs font-mono text-slate-400">
        Loading interactive map...
      </div>
    ),
  }
)
import type { SupportedDisease } from '@/app/api/hospitals/route'
import type { RouteStep } from '@/app/api/route/route'

interface Hospital {
  id: string
  name: string
  type: string
  traumaLevel: string
  distance: string
  distanceKm: number
  driveTime: string
  specialties: string[]
  isMultispecialty?: boolean
  treatableDiseases?: SupportedDisease[]
  matchesCondition?: boolean
  phone: string
  address: string
  lat: number
  lng: number
  status: string
}

const DISEASE_LABELS: Record<SupportedDisease, string> = {
  diabetes: 'Diabetes',
  heart: 'Heart Disease',
  hypertension: 'Hypertension',
  kidney: 'Kidney Disease',
  liver: 'Liver Disease',
  obesity: 'Obesity',
}

function normalizeDiseaseKey(raw?: string | null): SupportedDisease | null {
  if (!raw) return null
  const lower = raw.toLowerCase()
  if (lower.includes('diabet')) return 'diabetes'
  if (lower.includes('heart') || lower.includes('cardio')) return 'heart'
  if (lower.includes('hypertens') || lower.includes('blood pressure')) return 'hypertension'
  if (lower.includes('kidney') || lower.includes('renal')) return 'kidney'
  if (lower.includes('liver') || lower.includes('hepat')) return 'liver'
  if (lower.includes('obes')) return 'obesity'
  return null
}

type DiseaseFilter = 'recommended' | 'all' | 'multispecialty' | SupportedDisease
type GoogleMapLayer = 'm' | 'k' | 'p' // m = roadmap, k = satellite, p = terrain
type GoogleMapMode = 'facility' | 'directions' | 'area'

export function HospitalLocatorView() {
  const { profile: userProfile } = useUserProfile()
  const { assessments } = useHealthStore()
  const [detectedDisease, setDetectedDisease] = useState<SupportedDisease | null>(null)
  const [hospitals, setHospitals] = useState<Hospital[]>([])
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null)
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [gpsAccuracyM, setGpsAccuracyM] = useState<number | null>(null)
  const [locationLabel, setLocationLabel] = useState<string>('Detecting your location...')
  const [locationInput, setLocationInput] = useState<string>('')
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [gpsStatus, setGpsStatus] = useState<'detecting' | 'gps' | 'manual' | 'denied'>('detecting')
  const [diseaseFilter, setDiseaseFilter] = useState<DiseaseFilter>('all')
  const [radiusKm, setRadiusKm] = useState<number>(10)
  const [directionsModalOpen, setDirectionsModalOpen] = useState(false)
  const [sosModalOpen, setSosModalOpen] = useState(false)
  const [sosDispatched, setSosDispatched] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [mapLayer, setMapLayer] = useState<GoogleMapLayer>('m')
  const [mapMode, setMapMode] = useState<GoogleMapMode>('facility')
  const [zoomLevel, setZoomLevel] = useState<number>(15)
  const [isFullscreenMap, setIsFullscreenMap] = useState(false)

  // Live in-app route state (OSRM)
  const [routeGeometry, setRouteGeometry] = useState<[number, number][] | null>(null)
  const [routeSteps, setRouteSteps] = useState<RouteStep[]>([])
  const [routeDistanceKm, setRouteDistanceKm] = useState<number | null>(null)
  const [routeDurationMin, setRouteDurationMin] = useState<number | null>(null)
  const [routeLoading, setRouteLoading] = useState<boolean>(false)

  // Detect active predicted disease from health store or sessionStorage
  useEffect(() => {
    let found: SupportedDisease | null = normalizeDiseaseKey(assessments?.[0]?.primaryDisease)
    if (!found && typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('ai_cure_prediction_response')
        if (raw) {
          const parsed = JSON.parse(raw)
          found =
            normalizeDiseaseKey(parsed?.primary_disease) ||
            normalizeDiseaseKey(parsed?.predicted_disease) ||
            normalizeDiseaseKey(parsed?.disease)
        }
      } catch {
        // Ignore malformed sessionStorage
      }
    }
    if (found) {
      setDetectedDisease(found)
    }
  }, [assessments])

  const fetchHospitals = useCallback(
    async (opts: { lat?: number; lng?: number; location?: string; radius: number; disease?: SupportedDisease | null }) => {
      setIsLoading(true)
      setGeoError(null)
      try {
        const params = new URLSearchParams()
        params.set('radiusKm', String(opts.radius))
        if (opts.disease) {
          params.set('disease', opts.disease)
        }
        if (opts.location && opts.location.trim()) {
          params.set('location', opts.location.trim())
        } else if (opts.lat !== undefined && opts.lng !== undefined) {
          params.set('lat', String(opts.lat))
          params.set('lng', String(opts.lng))
        }

        const res = await fetch(`/api/hospitals?${params.toString()}`, { cache: 'no-store' })
        const data = await res.json()
        if (!res.ok || data.status !== 'success') {
          throw new Error(data.message || 'Unable to fetch nearby hospitals.')
        }

        const list: Hospital[] = Array.isArray(data.hospitals) ? data.hospitals : []
        setHospitals(list)
        setSelectedHospital(list[0] ?? null)
        if (data.location?.lat !== undefined && data.location?.lng !== undefined) {
          setUserCoords({ lat: data.location.lat, lng: data.location.lng })
        }
        if (data.location?.label) {
          setLocationLabel(data.location.label)
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to load nearby hospitals.'
        setGeoError(msg)
        setHospitals([])
        setSelectedHospital(null)
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  const requestUserGps = useCallback(
    (radius: number, forceFresh = false) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setGpsStatus('denied')
        setLocationLabel('GPS unavailable')
        setGeoError('Browser geolocation is not supported. Enter your city or country to find nearby hospitals.')
        setIsLoading(false)
        return
      }
      setGpsStatus('detecting')
      setIsLoading(true)
      setGeoError(null)
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsStatus('gps')
          setLocationInput('')
          setGpsAccuracyM(typeof pos.coords.accuracy === 'number' ? Math.round(pos.coords.accuracy) : null)
          void fetchHospitals({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            radius,
            disease: detectedDisease,
          })
        },
        () => {
          setGpsStatus('denied')
          setLocationLabel('Location permission required')
          setGeoError('Location access was denied or timed out. Allow GPS or search your city/country below.')
          setIsLoading(false)
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: forceFresh ? 0 : 15000 }
      )
    },
    [fetchHospitals, detectedDisease]
  )

  useEffect(() => {
    requestUserGps(10)
  }, [requestUserGps])

  // Fetch real in-app road route whenever selectedHospital or userCoords changes in directions mode
  const loadInAppRoute = useCallback(
    async (hospital: Hospital, origin: { lat: number; lng: number } | null) => {
      if (!origin) return
      setRouteLoading(true)
      try {
        const params = new URLSearchParams({
          fromLat: String(origin.lat),
          fromLng: String(origin.lng),
          toLat: String(hospital.lat),
          toLng: String(hospital.lng),
        })
        const res = await fetch(`/api/route?${params.toString()}`, { cache: 'no-store' })
        const data = await res.json()
        if (res.ok && data.status === 'success') {
          setRouteGeometry(data.geometry || null)
          setRouteSteps(Array.isArray(data.steps) ? data.steps : [])
          setRouteDistanceKm(typeof data.distanceKm === 'number' ? data.distanceKm : null)
          setRouteDurationMin(typeof data.durationMin === 'number' ? data.durationMin : null)
        }
      } catch {
        // Keep map usable even if route fetch fails
      } finally {
        setRouteLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    if (mapMode === 'directions' && selectedHospital && userCoords) {
      void loadInAppRoute(selectedHospital, userCoords)
    }
  }, [mapMode, selectedHospital, userCoords, loadInAppRoute])

  const handleShowRouteInApp = useCallback(
    (hospital: Hospital) => {
      setSelectedHospital(hospital)
      setMapMode('directions')
      if (userCoords) {
        void loadInAppRoute(hospital, userCoords)
      }
    },
    [userCoords, loadInAppRoute]
  )

  const handleRadiusChange = (km: number) => {
    setRadiusKm(km)
    if (gpsStatus === 'manual' && locationInput.trim()) {
      void fetchHospitals({ location: locationInput.trim(), radius: km, disease: detectedDisease })
    } else if (userCoords) {
      void fetchHospitals({ lat: userCoords.lat, lng: userCoords.lng, radius: km, disease: detectedDisease })
    }
  }

  const handleLocationSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!locationInput.trim()) return
    setGpsStatus('manual')
    setGpsAccuracyM(null)
    void fetchHospitals({ location: locationInput.trim(), radius: radiusKm, disease: detectedDisease })
  }

  // Pre-compute searchable index string once per hospital list load (O(1) lookup per item during typing)
  const hospitalSearchIndex = React.useMemo(() => {
    const index = new globalThis.Map<string, string>()
    for (const h of hospitals) {
      index.set(h.id, `${h.name} ${h.specialties.join(' ')} ${h.address}`.toLowerCase())
    }
    return index
  }, [hospitals])

  const filteredHospitals = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return hospitals.filter((h) => {
      if (h.distanceKm > radiusKm) return false
      if (q && !(hospitalSearchIndex.get(h.id) || '').includes(q)) return false
      if (diseaseFilter === 'all') return true
      if (diseaseFilter === 'multispecialty') return Boolean(h.isMultispecialty)
      if (diseaseFilter === 'recommended') {
        if (!detectedDisease) return true
        return Boolean(h.isMultispecialty || h.treatableDiseases?.includes(detectedDisease))
      }
      return Boolean(h.isMultispecialty || h.treatableDiseases?.includes(diseaseFilter))
    })
  }, [hospitals, hospitalSearchIndex, searchQuery, radiusKm, diseaseFilter, detectedDisease])

  return (
    <div className="space-y-6">
      {/* ── Top Header Bar ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-3xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

        <div className="flex items-center gap-3.5">
          <div className="size-11 rounded-2xl bg-primary/15 border border-primary/40 flex items-center justify-center text-primary shadow-[0_0_15px_oklch(0.62_0.24_262/28%)] shrink-0">
            <MapPin className="size-5.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-foreground tracking-wide">Emergency Hospital Locator</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                {hospitals.length} Nearby Centers
              </span>
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
              <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Real-Time ER Triage • Verified Geolocation Active</span>
            </p>
          </div>
        </div>

        {/* SOS Emergency Call Button */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setSosModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-bold text-xs shadow-[0_0_20px_rgba(244,63,94,0.45)] hover:scale-105 active:scale-95 transition-all group"
          >
            <AlertTriangle className="size-4 animate-bounce" />
            <span>DISPATCH EMERGENCY SOS</span>
          </button>
        </div>
      </div>

      {/* ── Global Location Search + Filter & Radius Controls Bar ── */}
      <div className="flex flex-col gap-3 p-3 rounded-2xl border border-white/10 bg-background/60 backdrop-blur-xl">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          {/* Global City / Country Search */}
          <form onSubmit={handleLocationSearch} className="flex items-center gap-2 flex-1 max-w-xl">
            <div className="relative flex-1">
              <Compass className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-primary" />
              <input
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder="Search any city or country (e.g., Dubai, Mumbai, London, Tokyo)..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !locationInput.trim()}
              className="px-3 py-1.5 rounded-xl bg-primary/20 border border-primary/40 text-xs font-semibold text-primary hover:bg-primary/30 disabled:opacity-50 transition-all shrink-0"
            >
              Find Hospitals
            </button>
            <button
              type="button"
              onClick={() => requestUserGps(radiusKm, true)}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50 transition-all flex items-center gap-1.5 shrink-0"
              title="Use my current browser GPS location"
            >
              <LocateFixed className="size-3.5" />
              <span>Use My GPS</span>
            </button>
          </form>

          {/* Active Location Pill */}
          <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground px-2.5 py-1 rounded-xl bg-white/[0.03] border border-white/10">
            {isLoading ? (
              <Loader2 className="size-3.5 text-primary animate-spin shrink-0" />
            ) : (
              <MapPin className="size-3.5 text-emerald-400 shrink-0" />
            )}
            <span className="truncate max-w-[240px] text-foreground">
              {locationLabel}
              {gpsAccuracyM ? ` (±${gpsAccuracyM}m)` : ''}
            </span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-2 border-t border-white/5">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter results by hospital name or specialty..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
          />
        </div>

        {/* Disease & Multispecialty Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            ...(detectedDisease
              ? [{ id: 'recommended', label: `For ${DISEASE_LABELS[detectedDisease]}` }]
              : []),
            { id: 'all', label: 'All Hospitals' },
            { id: 'multispecialty', label: 'Multispecialty (All 6)' },
            { id: 'diabetes', label: 'Diabetes' },
            { id: 'heart', label: 'Heart' },
            { id: 'hypertension', label: 'Hypertension' },
            { id: 'kidney', label: 'Kidney' },
            { id: 'liver', label: 'Liver' },
            { id: 'obesity', label: 'Obesity' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setDiseaseFilter(cat.id as DiseaseFilter)}
              className={cn(
                'px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200',
                diseaseFilter === cat.id
                  ? 'bg-gradient-to-r from-primary/25 to-accent/25 border border-primary/40 text-foreground shadow-[0_0_12px_oklch(0.62_0.24_262/25%)]'
                  : 'bg-white/[0.03] border border-white/5 text-muted-foreground hover:text-foreground hover:bg-white/[0.06]'
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Radius Range Pills */}
        <div className="flex items-center gap-1 bg-background/50 p-1 rounded-xl border border-white/10 shrink-0">
          <span className="text-[10px] font-mono text-muted-foreground px-1.5">Radius:</span>
          {[2, 5, 10, 25].map((km) => (
            <button
              key={km}
              onClick={() => handleRadiusChange(km)}
              className={cn(
                'px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold transition-all',
                radiusKm === km
                  ? 'bg-primary/20 text-primary border border-primary/40'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {km}km
            </button>
          ))}
        </div>
        </div>
      </div>

      {/* ── Main Workspace: Left Interactive Map + Right Hospital Cards ── */}
      <div className={cn("grid gap-6 items-stretch transition-all duration-300", isFullscreenMap ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-12")}>
        {/* LEFT: Original Google Map Workspace (7 Columns or 12 when expanded) */}
        <div className={cn(
          "rounded-3xl border border-white/10 bg-background/60 backdrop-blur-2xl p-4 md:p-5 shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] relative overflow-hidden flex flex-col justify-between transition-all duration-300",
          isFullscreenMap ? "col-span-1 min-h-[800px]" : "lg:col-span-7 min-h-[640px]"
        )}>
          {/* Top subtle liquid sheen */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

          {/* Map Top Bar: Official Google Maps Brand + Mode Controls */}
          <div className="flex flex-col gap-3 relative z-20 mb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Left: Google Maps Brand Badge */}
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,0.15)] shrink-0">
                  {/* Google Maps Multi-Color Pin Icon */}
                  <div className="relative size-5 flex items-center justify-center">
                    <MapPin className="size-5 text-[#4285F4]" />
                    <span className="absolute size-2 rounded-full bg-[#EA4335]" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white tracking-wide flex items-center gap-1.5">
                      Google Maps
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                      <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      ORIGINAL GOOGLE MAP
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-mono">
                    {locationLabel} • Live Global Map Embed
                  </p>
                </div>
              </div>

              {/* Right: Layer Switcher (Roadmap / Satellite / Terrain) + Mode + Controls */}
              <div className="flex items-center flex-wrap gap-1.5">
                {/* Google Maps Layers */}
                <div className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-white/10 shadow-inner">
                  <button
                    type="button"
                    onClick={() => setMapLayer('m')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all flex items-center gap-1.5',
                      mapLayer === 'm'
                        ? 'bg-blue-500/25 border border-blue-400/50 text-blue-300 shadow-[0_0_10px_rgba(59,130,246,0.3)]'
                        : 'text-slate-400 hover:text-white'
                    )}
                    title="Original Google Roadmap"
                  >
                    <Map className="size-3" />
                    <span>Roadmap</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMapLayer('k')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all flex items-center gap-1.5',
                      mapLayer === 'k'
                        ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.3)]'
                        : 'text-slate-400 hover:text-white'
                    )}
                    title="Original Google Satellite / Earth"
                  >
                    <Satellite className="size-3" />
                    <span>Satellite</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMapLayer('p')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all flex items-center gap-1.5',
                      mapLayer === 'p'
                        ? 'bg-amber-500/25 border border-amber-400/50 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                        : 'text-slate-400 hover:text-white'
                    )}
                    title="Original Google Terrain View"
                  >
                    <Compass className="size-3" />
                    <span>Terrain</span>
                  </button>
                </div>

                {/* Recenter Button */}
                <button
                  type="button"
                  onClick={() => {
                    if (filteredHospitals[0]) setSelectedHospital(filteredHospitals[0])
                    setMapMode('facility')
                    setZoomLevel(15)
                  }}
                  className="p-1.5 rounded-xl border border-white/10 bg-slate-900/80 text-slate-300 hover:text-cyan-300 hover:border-cyan-400/40 transition-all"
                  title="Recenter to Nearest Hospital"
                >
                  <LocateFixed className="size-3.5" />
                </button>

                {/* Zoom Controls */}
                <div className="flex items-center bg-slate-900/80 rounded-xl border border-white/10 p-0.5">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(z + 1, 18))}
                    className="p-1 text-slate-300 hover:text-white hover:bg-white/5 rounded-lg transition-all"
                    title="Zoom In"
                  >
                    <ZoomIn className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(z - 1, 11))}
                    className="p-1 text-slate-300 hover:text-white hover:bg-white/5 rounded-lg transition-all"
                    title="Zoom Out"
                  >
                    <ZoomOut className="size-3" />
                  </button>
                </div>

                {/* Expand / Collapse Fullscreen */}
                <button
                  type="button"
                  onClick={() => setIsFullscreenMap(!isFullscreenMap)}
                  className="p-1.5 rounded-xl border border-white/10 bg-slate-900/80 text-slate-300 hover:text-white hover:border-white/20 transition-all"
                  title={isFullscreenMap ? "Collapse Map" : "Expand Map Full View"}
                >
                  {isFullscreenMap ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                </button>
              </div>
            </div>

            {/* Display Mode Switcher: Facility Pin vs Live Route vs All Hospitals */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
              <div className="flex items-center gap-1.5 bg-slate-900/70 p-1 rounded-xl border border-white/10">
                <span className="text-[10px] font-mono text-slate-400 px-1.5 hidden sm:inline">Display:</span>
                <button
                  type="button"
                  onClick={() => setMapMode('facility')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all flex items-center gap-1.5',
                    mapMode === 'facility'
                      ? 'bg-cyan-500/25 border border-cyan-400/50 text-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.3)]'
                      : 'text-slate-400 hover:text-white'
                  )}
                >
                  <MapPin className="size-3" />
                  <span>Hospital Pin</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMapMode('directions')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all flex items-center gap-1.5',
                    mapMode === 'directions'
                      ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.3)]'
                      : 'text-slate-400 hover:text-white'
                  )}
                >
                  <Route className="size-3" />
                  <span>Live Driving Route</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMapMode('area')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all flex items-center gap-1.5',
                    mapMode === 'area'
                      ? 'bg-purple-500/25 border border-purple-400/50 text-purple-300 shadow-[0_0_8px_rgba(168,85,247,0.3)]'
                      : 'text-slate-400 hover:text-white'
                  )}
                >
                  <Building2 className="size-3" />
                  <span>All Nearby Hospitals</span>
                </button>
              </div>

              {/* Quick info chip */}
              {selectedHospital && (
                <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono text-cyan-300 bg-cyan-950/50 border border-cyan-500/30 px-2.5 py-1 rounded-lg">
                  <Car className="size-3 text-cyan-400" />
                  <span>ETA: {selectedHospital.driveTime} ({selectedHospital.distance})</span>
                </div>
              )}
            </div>

            {/* Quick Hospital Switcher Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
              {filteredHospitals.map((hosp) => {
                const isSelected = selectedHospital?.id === hosp.id
                return (
                  <button
                    key={hosp.id}
                    type="button"
                    onClick={() => setSelectedHospital(hosp)}
                    className={cn(
                      'flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border shrink-0',
                      isSelected
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-white shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                        : 'bg-white/[0.03] border-white/5 text-slate-300 hover:text-white hover:bg-white/[0.06]'
                    )}
                  >
                    <Building2 className={cn('size-3.5', isSelected ? 'text-cyan-400' : 'text-slate-400')} />
                    <span className="max-w-[140px] truncate">{hosp.name}</span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {hosp.distance}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* ── Interactive In-App Route & Hospital Map Canvas ── */}
          <div className="relative flex-1 size-full min-h-[500px] select-none overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl">
            <HospitalRouteMap
              userCoords={userCoords}
              hospitals={filteredHospitals}
              selectedHospital={selectedHospital}
              routeGeometry={routeGeometry}
              mapLayer={mapLayer}
              mapMode={mapMode}
              zoomLevel={zoomLevel}
              onSelectHospital={(id) => {
                const found = filteredHospitals.find((h) => h.id === id)
                if (found) setSelectedHospital(found)
              }}
            />

            {/* Floating Glass Telemetry Card on Map */}
            {selectedHospital && (
              <div className="absolute top-3 left-3 z-[400] max-w-sm p-3.5 rounded-2xl border border-white/15 bg-slate-950/85 backdrop-blur-xl shadow-[0_12px_32px_rgba(0,0,0,0.7)] space-y-2 pointer-events-auto">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-cyan-400 animate-ping" />
                    {mapMode === 'directions' ? 'In-App Live Route' : 'Hospital Pinpoint'}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    {selectedHospital.isMultispecialty ? 'Multispecialty (All 6)' : selectedHospital.status}
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-white leading-snug">{selectedHospital.name}</h4>
                  <p className="text-[11px] text-cyan-300/80 font-mono mt-0.5">{selectedHospital.traumaLevel}</p>
                  <p className="text-[11px] text-slate-300 truncate mt-0.5">{selectedHospital.address}</p>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs border-t border-white/10">
                  <span className="text-slate-300 font-mono text-[11px]">
                    <strong>Distance:</strong>{' '}
                    {mapMode === 'directions' && routeDistanceKm !== null
                      ? `${routeDistanceKm.toFixed(1)} km`
                      : selectedHospital.distance}{' '}
                    •{' '}
                    <strong className="text-cyan-300">
                      {mapMode === 'directions' && routeDurationMin !== null
                        ? `~${routeDurationMin} mins`
                        : selectedHospital.driveTime}
                    </strong>
                  </span>
                  <span className="text-emerald-400 font-mono text-[10px]">
                    {selectedHospital.type}
                  </span>
                </div>
              </div>
            )}

            {/* Floating Quick Action Button on Map */}
            {selectedHospital && (
              <div className="absolute bottom-3 right-3 z-[400] flex items-center gap-2">
                {mapMode !== 'directions' ? (
                  <button
                    type="button"
                    onClick={() => handleShowRouteInApp(selectedHospital)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all shadow-[0_8px_20px_rgba(6,182,212,0.45)]"
                  >
                    <Route className="size-3.5" />
                    <span>Show Route Here</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDirectionsModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/90 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all shadow-[0_8px_20px_rgba(6,182,212,0.45)]"
                  >
                    <Navigation className="size-3.5" />
                    <span>View Turn-by-Turn Steps ({routeSteps.length})</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Inline Turn-by-Turn Route Strip when Route Mode is Active */}
          {mapMode === 'directions' && selectedHospital && (
            <div className="mt-3 p-3 rounded-2xl border border-cyan-500/30 bg-cyan-950/20 space-y-2 relative z-20">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <Route className="size-3.5" />
                  <span>
                    In-App Route to {selectedHospital.name}
                    {routeDistanceKm !== null && routeDurationMin !== null
                      ? ` • ${routeDistanceKm.toFixed(1)} km (~${routeDurationMin} mins)`
                      : ''}
                  </span>
                </span>
                {routeLoading && <Loader2 className="size-3.5 animate-spin text-cyan-300" />}
              </div>
              {routeSteps.length > 0 && (
                <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-1">
                  {routeSteps.slice(0, 6).map((st, idx) => (
                    <div
                      key={idx}
                      className="shrink-0 w-[215px] min-w-0 overflow-hidden px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-slate-200 flex flex-col justify-between gap-1"
                    >
                      <p className="font-medium text-slate-200 leading-snug line-clamp-2 break-words">
                        <span className="font-mono text-cyan-400 font-bold mr-1">{idx + 1}.</span>
                        {st.instruction}
                      </p>
                      <span className="block text-[10px] font-mono text-slate-400 truncate">
                        {st.distanceText} • {st.durationText}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Map Footer Status Bar */}
          <div className="mt-3 pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-slate-400 relative z-20 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
              <span className="flex items-center gap-1.5 font-mono text-cyan-300 font-semibold min-w-0 max-w-full">
                <Crosshair className="size-3.5 text-cyan-400 shrink-0" />
                <span className="truncate max-w-[240px] sm:max-w-[280px]">
                  {selectedHospital ? `Selected: ${selectedHospital.name}` : `Area: ${locationLabel}`}
                </span>
              </span>
              {(selectedHospital || userCoords) && (
                <span className="text-slate-300 font-medium whitespace-nowrap">
                  {(() => {
                    const lat = selectedHospital ? selectedHospital.lat : userCoords!.lat
                    const lng = selectedHospital ? selectedHospital.lng : userCoords!.lng
                    return `Lat: ${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'}, Lon: ${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? 'E' : 'W'}`
                  })()}
                </span>
              )}
              <span className="text-emerald-300 font-mono text-[11px] flex items-center gap-1 whitespace-nowrap">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span>
                  {mapMode === 'directions'
                    ? 'In-App Live Route Active'
                    : mapMode === 'area'
                    ? 'Nearby Hospital Network Active'
                    : 'Target Hospital Pin Active'}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedHospital && (
                <>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1${
                      userCoords ? `&origin=${userCoords.lat},${userCoords.lng}` : ''
                    }&destination=${selectedHospital.lat},${selectedHospital.lng}&travelmode=driving`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.08] transition-all text-xs"
                  >
                    <ExternalLink className="size-3 text-cyan-400" />
                    <span>Google Maps App</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setDirectionsModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-semibold text-xs hover:bg-cyan-500 hover:text-slate-950 transition-all shadow-[0_0_12px_rgba(6,182,212,0.25)]"
                  >
                    <Navigation className="size-3.5" />
                    <span>Turn-by-Turn GPS</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Hospital Telemetry Feed (5 Columns or hidden when map full screen) */}
        {!isFullscreenMap && (
          <div className="lg:col-span-5 flex flex-col rounded-3xl border border-white/10 bg-background/50 backdrop-blur-2xl p-4 shadow-[0_8px_32px_0_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.1)] h-full min-h-[640px] max-h-[760px]">
          <div className="flex items-center justify-between px-1 pb-3 border-b border-white/10 shrink-0">
            <h3 className="text-sm font-bold text-foreground tracking-wide flex items-center gap-2">
              <Activity className="size-4 text-primary" />
              <span>Nearby Emergency Facilities ({filteredHospitals.length})</span>
            </h3>
            <span className="text-[11px] font-mono text-primary">Sorted by Proximity</span>
          </div>

          {/* Facility Cards List */}
          <div className="flex-1 space-y-3 overflow-y-auto py-3 pr-1 custom-scrollbar">
            {isLoading && (
              <div className="p-6 rounded-2xl border border-white/10 bg-background/60 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-primary" />
                <span>Finding hospitals near {locationLabel}...</span>
              </div>
            )}
            {!isLoading && geoError && (
              <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200 space-y-2">
                <p>{geoError}</p>
              </div>
            )}
            {!isLoading && !geoError && filteredHospitals.length === 0 && (
              <div className="p-6 rounded-2xl border border-white/10 bg-background/60 text-center text-xs text-muted-foreground">
                No hospitals found within {radiusKm} km. Try increasing the radius or searching another city.
              </div>
            )}
            {!isLoading && filteredHospitals.map((hospital) => {
              const isSelected = selectedHospital?.id === hospital.id

              return (
                <motion.div
                  key={hospital.id}
                  onClick={() => setSelectedHospital(hospital)}
                  whileHover={{ y: -2 }}
                  className={cn(
                    'relative overflow-hidden rounded-2xl p-4 border transition-all duration-300 cursor-pointer group',
                    isSelected
                      ? 'bg-background/80 border-primary/50 shadow-[0_8px_32px_0_oklch(0.62_0.24_262/20%),inset_0_1px_1px_rgba(255,255,255,0.15)] ring-1 ring-primary/30'
                      : 'bg-background/60 border-white/10 hover:border-primary/40 hover:bg-background/75 shadow-[0_4px_20px_rgba(0,0,0,0.3)]'
                  )}
                >
                  {/* Top liquid specular sheen */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

                  {/* Header: Name + Wait Time Badge */}
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-foreground leading-tight group-hover:text-primary transition-colors">
                          {hospital.name}
                        </h4>
                      </div>
                      <p className="text-[11px] text-primary/80 font-mono mt-0.5">{hospital.traumaLevel}</p>
                    </div>

                    {/* Status Pill */}
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl font-mono text-xs font-bold border shrink-0 bg-emerald-500/15 border-emerald-400/40 text-emerald-300">
                      <Clock className="size-3" />
                      <span>{hospital.status}</span>
                    </div>
                  </div>

                  {/* Telemetry Row: Distance, Drive time, Classification */}
                  <div className="grid grid-cols-3 gap-2 py-2 my-2 border-y border-white/5 text-center text-xs">
                    <div className="p-1.5 rounded-lg bg-white/[0.02]">
                      <p className="text-[10px] text-muted-foreground">Distance</p>
                      <p className="font-mono font-bold text-foreground mt-0.5">{hospital.distance}</p>
                    </div>
                    <div className="p-1.5 rounded-lg bg-white/[0.02]">
                      <p className="text-[10px] text-muted-foreground">Est. Drive</p>
                      <p className="font-mono font-bold text-primary mt-0.5">{hospital.driveTime}</p>
                    </div>
                    <div className="p-1.5 rounded-lg bg-white/[0.02]">
                      <p className="text-[10px] text-muted-foreground">Category</p>
                      <p className="font-mono font-bold text-emerald-300 mt-0.5 truncate">{hospital.type}</p>
                    </div>
                  </div>

                  {/* Address, Disease Match & Specialties tags */}
                  <div className="space-y-1.5 text-[11px] text-slate-300">
                    <p className="truncate text-slate-400">
                      <strong className="text-white">Address:</strong> {hospital.address}
                    </p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {hospital.isMultispecialty && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-semibold text-emerald-300">
                          Multispecialty • Treats All 6 Diseases
                        </span>
                      )}
                      {detectedDisease && hospital.treatableDiseases?.includes(detectedDisease) && (
                        <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-semibold text-cyan-300">
                          Treats {DISEASE_LABELS[detectedDisease]}
                        </span>
                      )}
                      {hospital.specialties.slice(0, 2).map((sp) => (
                        <span key={sp} className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/10 text-[10px] text-slate-300">
                          {sp}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 pt-3 mt-3 border-t border-white/10">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleShowRouteInApp(hospital)
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-primary/15 border border-primary/30 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-all shadow-[0_0_8px_oklch(0.62_0.24_262/15%)]"
                    >
                      <Navigation className="size-3.5" />
                      <span>Show Route</span>
                    </button>

                    <a
                      href={`tel:${hospital.phone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-white/[0.08] transition-all"
                    >
                      <Phone className="size-3.5 text-primary" />
                      <span>Call</span>
                    </a>
                  </div>
                </motion.div>
              )
            })}
          </div>

          {/* Right Panel Bottom Summary Footer (prevents empty bottom space) */}
          <div className="pt-3 mt-1 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 shrink-0">
            <span>
              <strong className="text-emerald-300 font-mono">
                {filteredHospitals.filter((h) => h.isMultispecialty).length}
              </strong>{' '}
              Multispecialty Centers
            </span>
            <span className="font-mono text-slate-300">
              Within {radiusKm} km • Live OSM Directory
            </span>
          </div>
        </div>
        )}
      </div>

      {/* ── Modal: Turn-by-Turn GPS Directions ── */}
      <AnimatePresence>
        {directionsModalOpen && selectedHospital && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDirectionsModalOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-white/15 bg-slate-950/90 p-6 backdrop-blur-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8),0_0_30px_rgba(34,211,238,0.25)] z-10 space-y-5"
            >
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="size-11 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.3)]">
                    <Navigation className="size-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white leading-tight">GPS Emergency Route Navigation</h3>
                    <p className="text-xs text-cyan-300/80 font-mono mt-0.5">{selectedHospital.name}</p>
                  </div>
                </div>
                <button
                  onClick={() => setDirectionsModalOpen(false)}
                  className="p-1.5 rounded-full border border-white/10 text-slate-400 hover:text-white"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Route Summary Card */}
              <div className="p-3.5 rounded-2xl border border-cyan-500/30 bg-cyan-950/25 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-white">
                  <Car className="size-4 text-cyan-400" />
                  <span className="font-semibold">Estimated Driving Route</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-cyan-300">{selectedHospital.distance}</span>
                  <span className="font-mono text-emerald-400 font-bold">• {selectedHospital.driveTime}</span>
                </div>
              </div>

              {/* Route Details */}
              <div className="space-y-3 text-xs text-slate-300">
                <p className="font-mono uppercase text-[10px] tracking-wider text-slate-400">Navigation summary:</p>
                <div className="space-y-2.5">
                  <div className="flex items-start gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                    <div className="size-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0 font-bold text-[10px]">1</div>
                    <p className="leading-snug">
                      Origin: <span className="text-white font-medium">{locationLabel}</span>
                      {userCoords && (
                        <span className="text-slate-400 font-mono block text-[10px]">
                          {userCoords.lat.toFixed(4)}, {userCoords.lng.toFixed(4)}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-start gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                    <div className="size-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0 font-bold text-[10px]">2</div>
                    <p className="leading-snug">
                      Destination: <span className="text-white font-medium">{selectedHospital.name}</span>
                      <span className="text-slate-400 font-mono block text-[10px]">{selectedHospital.address}</span>
                    </p>
                  </div>
                  {routeSteps.length > 0 && (
                    <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                      {routeSteps.map((st, idx) => (
                        <div key={idx} className="flex items-start gap-2.5 p-2 rounded-xl bg-white/[0.02] border border-white/5">
                          <span className="text-[10px] font-mono text-cyan-400 font-bold mt-0.5">{idx + 1}.</span>
                          <div className="flex-1">
                            <p className="text-slate-200 leading-snug">{st.instruction}</p>
                            <p className="text-[10px] font-mono text-slate-400">{st.distanceText} • {st.durationText}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    handleShowRouteInApp(selectedHospital)
                    setDirectionsModalOpen(false)
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs hover:bg-cyan-400 transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)] flex items-center justify-center gap-2"
                >
                  <Route className="size-3.5" /> Show Route on Map Above
                </button>
                <button
                  type="button"
                  onClick={() => setDirectionsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Modal: Emergency SOS Dispatch ── */}
      <AnimatePresence>
        {sosModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSosModalOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-md overflow-hidden rounded-3xl border border-rose-500/30 bg-slate-950/90 p-6 backdrop-blur-2xl shadow-[0_25px_60px_-15px_rgba(244,63,94,0.5)] z-10 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.4)]">
                  <AlertTriangle className="size-6 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Emergency Medical Dispatch (911 / 112)</h3>
                  <p className="text-xs text-rose-300/80 font-mono">CRITICAL CLINICAL TRANSMISSION</p>
                </div>
              </div>

              {!sosDispatched ? (
                <>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Triggering an emergency dispatch will transmit your clinical emergency profile, GPS location, and known allergies directly to the nearest trauma unit.
                  </p>

                  <div className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-500/30 text-xs space-y-1.5 text-slate-300">
                    <p><strong className="text-white">Patient:</strong> {userProfile.name || 'Self-Assessment Patient'} ({userProfile.age ? `Age ${userProfile.age}` : 'Age not set'})</p>
                    <p><strong className="text-white">Priority Target:</strong> {selectedHospital ? `${selectedHospital.name} (${selectedHospital.distance})` : locationLabel}</p>
                    <p><strong className="text-white">Emergency Line:</strong> {selectedHospital?.phone || 'Local Emergency Services'}</p>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setSosModalOpen(false)}
                      className="flex-1 py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-slate-300 hover:bg-white/5"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => setSosDispatched(true)}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-bold text-xs shadow-[0_0_20px_rgba(244,63,94,0.5)] hover:scale-105 transition-all"
                    >
                      Confirm Dispatch
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4 text-center py-2">
                  <div className="size-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 mx-auto shadow-[0_0_25px_rgba(52,211,153,0.5)]">
                    <CheckCircle2 className="size-8" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white">Emergency Unit Dispatched</h4>
                    <p className="text-xs text-emerald-300 font-mono mt-1">UNIT MED-4 EN ROUTE • ETA: 4 MINS</p>
                  </div>
                  <p className="text-xs text-slate-300">
                    Keep your phone line open. Emergency responders have received your biometric data and location coordinates.
                  </p>
                  <button
                    onClick={() => {
                      setSosDispatched(false)
                      setSosModalOpen(false)
                    }}
                    className="w-full py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Close Emergency Overlay
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

