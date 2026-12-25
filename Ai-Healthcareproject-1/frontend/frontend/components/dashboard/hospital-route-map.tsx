'use client'

import React, { useEffect, useRef } from 'react'
import 'leaflet/dist/leaflet.css'

export interface MapHospitalPin {
  id: string
  name: string
  lat: number
  lng: number
  distance: string
  isMultispecialty?: boolean
  matchesCondition?: boolean
}

interface HospitalRouteMapProps {
  userCoords: { lat: number; lng: number } | null
  hospitals: MapHospitalPin[]
  selectedHospital: MapHospitalPin | null
  routeGeometry: [number, number][] | null
  mapLayer: 'm' | 'k' | 'p'
  mapMode: 'facility' | 'directions' | 'area'
  zoomLevel: number
  onSelectHospital: (hospitalId: string) => void
}

const TILE_LAYERS: Record<'m' | 'k' | 'p', { url: string; attribution: string }> = {
  m: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  k: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
  },
  p: {
    url: 'https://tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap',
  },
}

export function HospitalRouteMap({
  userCoords,
  hospitals,
  selectedHospital,
  routeGeometry,
  mapLayer,
  mapMode,
  zoomLevel,
  onSelectHospital,
}: HospitalRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<any>(null)
  const tileLayerRef = useRef<any>(null)
  const overlayGroupRef = useRef<any>(null)
  const leafletRef = useRef<any>(null)

  useEffect(() => {
    let mounted = true
    async function initMap() {
      if (!containerRef.current || mapRef.current) return
      const L = (await import('leaflet')).default
      if (!mounted || !containerRef.current) return

      leafletRef.current = L
      const centerLat = selectedHospital?.lat ?? userCoords?.lat ?? 20.5937
      const centerLng = selectedHospital?.lng ?? userCoords?.lng ?? 78.9629

      const map = L.map(containerRef.current, {
        center: [centerLat, centerLng],
        zoom: zoomLevel,
        zoomControl: false,
      })

      const layerCfg = TILE_LAYERS[mapLayer]
      tileLayerRef.current = L.tileLayer(layerCfg.url, {
        attribution: layerCfg.attribution,
        maxZoom: 19,
      }).addTo(map)

      overlayGroupRef.current = L.layerGroup().addTo(map)
      mapRef.current = map
    }

    void initMap()

    return () => {
      mounted = false
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
        tileLayerRef.current = null
        overlayGroupRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Update tile layer when mapLayer changes
  useEffect(() => {
    const L = leafletRef.current
    const map = mapRef.current
    if (!L || !map) return
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current)
    }
    const layerCfg = TILE_LAYERS[mapLayer]
    tileLayerRef.current = L.tileLayer(layerCfg.url, {
      attribution: layerCfg.attribution,
      maxZoom: 19,
    }).addTo(map)
  }, [mapLayer])

  // Update markers, route polyline, and camera bounds
  useEffect(() => {
    const L = leafletRef.current
    const map = mapRef.current
    const group = overlayGroupRef.current
    if (!L || !map || !group) return

    group.clearLayers()

    // 1. User GPS pin
    if (userCoords) {
      const userIcon = L.divIcon({
        className: 'ai-cure-user-pin',
        html: `<div style="position:relative;width:18px;height:18px;display:flex;align-items:center;justify-content:center;">
          <span style="position:absolute;width:28px;height:28px;border-radius:9999px;background:rgba(34,211,238,0.28);border:1px solid rgba(34,211,238,0.6);"></span>
          <span style="width:12px;height:12px;border-radius:9999px;background:#22d3ee;border:2px solid #ffffff;box-shadow:0 0 12px #22d3ee;"></span>
        </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      })
      L.marker([userCoords.lat, userCoords.lng], { icon: userIcon })
        .bindTooltip('Your Location', { direction: 'top', offset: [0, -10] })
        .addTo(group)
    }

    // 2. Route polyline if available in directions mode
    if (mapMode === 'directions' && routeGeometry && routeGeometry.length >= 2) {
      L.polyline(routeGeometry, {
        color: '#06b6d4',
        weight: 8,
        opacity: 0.35,
      }).addTo(group)

      L.polyline(routeGeometry, {
        color: '#22d3ee',
        weight: 4,
        opacity: 0.95,
      }).addTo(group)
    }

    // 3. Hospital pins
    for (const h of hospitals) {
      const isSelected = selectedHospital?.id === h.id
      const bgColor = isSelected ? '#ef4444' : h.matchesCondition ? '#10b981' : '#3b82f6'
      const size = isSelected ? 22 : 14
      const hospIcon = L.divIcon({
        className: 'ai-cure-hospital-pin',
        html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bgColor};border:2.5px solid #ffffff;box-shadow:0 2px 10px rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:${isSelected ? 12 : 9}px;">+</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      })
      const tooltipEl = document.createElement('span')
      tooltipEl.textContent = `${h.name} (${h.distance})`
      const marker = L.marker([h.lat, h.lng], { icon: hospIcon })
        .bindTooltip(tooltipEl, {
          direction: 'top',
          offset: [0, -8],
          permanent: isSelected,
        })
        .addTo(group)

      marker.on('click', () => onSelectHospital(h.id))
    }

    // 4. Fit view
    if (mapMode === 'directions' && routeGeometry && routeGeometry.length >= 2) {
      const bounds = L.latLngBounds(routeGeometry)
      map.fitBounds(bounds, { padding: [55, 55], maxZoom: 16 })
    } else if (mapMode === 'area' && hospitals.length > 0) {
      const pts: [number, number][] = hospitals.slice(0, 12).map((h) => [h.lat, h.lng])
      if (userCoords) pts.push([userCoords.lat, userCoords.lng])
      map.fitBounds(L.latLngBounds(pts), { padding: [45, 45], maxZoom: 14 })
    } else if (selectedHospital) {
      map.setView([selectedHospital.lat, selectedHospital.lng], zoomLevel, { animate: true })
    } else if (userCoords) {
      map.setView([userCoords.lat, userCoords.lng], Math.min(zoomLevel, 14), { animate: true })
    }
  }, [userCoords, hospitals, selectedHospital, routeGeometry, mapMode, zoomLevel, onSelectHospital])

  return <div ref={containerRef} className="w-full h-full min-h-[500px] rounded-2xl z-10" />
}
