'use client'

import { useState, useEffect } from 'react'
import { getUserProfile } from '@/lib/user-profile'

export interface StoredReport {
  id: string
  title: string
  date: string
  generatedAt?: string
  reportNumber: string
  score: number
  riskLevel?: string
  category?: string
  summary?: string
  primaryDisease?: string | null
  rawModelScore?: number | null
  modelVersion?: string | null
  dataSource?: string
  requestId?: string | null
  patientName?: string
  patientAge?: number
  patientGender?: string
  patientHeightCm?: number
  patientWeightKg?: number
  reportedSymptoms?: string[]
  symptomDurations?: Record<string, number>
  matchedSymptoms?: string[]
  lifestyle?: {
    physicalActivity?: string
    smoking?: string
    alcohol?: string
    sleepHours?: number
    dietQuality?: string
  }
  predictedDiseaseRisks?: Array<{
    disease: string
    probability: number
    level: 'Low' | 'Moderate' | 'High'
  }>
  shapExplainability?: Array<{
    feature: string
    impact: number
    description: string
  }>
  lifestyleInsights?: Array<{
    category: string
    status: string
    insight: string
  }>
  recommendations?: string[]
}

export interface StoredAssessment {
  id: string
  date: string
  timestamp: string
  riskScore: number
  riskLevel: string
  confidenceScore: number
  symptoms: string[]
  healthScore: number
  primaryDisease?: string | null
}

export interface HealthStoreState {
  healthScore: number
  scoreDelta: string
  assessmentCount: number
  assessmentCountDelta: string
  lastCheckup: string
  hospitalsNearby: string
  reports: StoredReport[]
  assessments: StoredAssessment[]
}

const STORAGE_KEY_PREFIX = 'ai_cure_os_health_store_v3'
const LEGACY_STORAGE_KEYS = ['ai_cure_os_health_store_v1', 'ai_cure_os_health_store_v2']

function getActiveStorageKey(): string {
  const profile = getUserProfile()
  const rawId = (profile.id || profile.email || '').trim().toLowerCase()
  if (!rawId) return `${STORAGE_KEY_PREFIX}:guest`
  const safeId = rawId.replace(/[^a-z0-9._@-]/g, '_')
  return `${STORAGE_KEY_PREFIX}:${safeId}`
}

const DEFAULT_STATE: HealthStoreState = {
  healthScore: 0,
  scoreDelta: '0%',
  assessmentCount: 0,
  assessmentCountDelta: '0',
  lastCheckup: 'Never',
  hospitalsNearby: '100+',
  reports: [],
  assessments: [],
}

/**
 * Reads state safely from LocalStorage with fallback
 */
export function getHealthStore(): HealthStoreState {
  if (typeof window === 'undefined') {
    return DEFAULT_STATE
  }

  try {
    // Remove legacy shared keys so previous global records never leak to a new user
    for (const oldKey of LEGACY_STORAGE_KEYS) {
      if (localStorage.getItem(oldKey) !== null) {
        localStorage.removeItem(oldKey)
      }
    }
    const raw = localStorage.getItem(getActiveStorageKey())
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw)
    return {
      ...DEFAULT_STATE,
      ...parsed,
      reports: Array.isArray(parsed.reports) ? parsed.reports : DEFAULT_STATE.reports,
      assessments: Array.isArray(parsed.assessments) ? parsed.assessments : DEFAULT_STATE.assessments,
    }
  } catch (e) {
    console.error('Error reading health store:', e)
    return DEFAULT_STATE
  }
}

/**
 * Writes state to LocalStorage and emits change event
 */
function setHealthStore(state: HealthStoreState) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(getActiveStorageKey(), JSON.stringify(state))
    window.dispatchEvent(new CustomEvent('ai_cure_health_store_change', { detail: state }))
  } catch (e) {
    console.error('Error writing health store:', e)
  }
}

/**
 * Registers an assessment result into the shared pipeline:
 * - Increments total assessment count
 * - Recalculates dynamic health score
 * - Inserts a new report into Recent Reports
 * - Updates last checkup timestamp to 'Just now'
 */
export function recordAssessmentCompletion(
  assessmentPayload: any,
  predictionResults: any,
  meta?: { source?: string; requestId?: string | null }
): { store: HealthStoreState; newReport: StoredReport } {
  const current = getHealthStore()

  // Calculate updated score based on risk score (e.g. risk 10% -> 99.0% health score)
  const riskScore = predictionResults?.riskScore ?? 14
  const calculatedHealthScore = Math.max(75, Math.min(99.4, Number((100 - (riskScore * 0.12)).toFixed(1))))
  const diff = current.assessmentCount > 0
    ? Number((calculatedHealthScore - current.healthScore).toFixed(1))
    : 0
  const deltaString = diff >= 0 ? `+${diff}%` : `${diff}%`

  const newId = `rep-${Date.now()}`
  const reportNumber = `#AIC-2026-${Math.floor(1000 + Math.random() * 9000)}`
  const now = new Date()
  const dateFormatted = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  const reportedSymptoms: string[] = Array.isArray(assessmentPayload?.symptoms) ? assessmentPayload.symptoms : []

  const newReport: StoredReport = {
    id: newId,
    title: 'AI-Assisted Health Screening Report',
    date: dateFormatted,
    generatedAt: now.toISOString(),
    reportNumber,
    score: riskScore,
    riskLevel: predictionResults?.riskLevel || 'Low',
    category: 'Multi-Disease Health Screening',
    summary: `Reported symptoms: ${reportedSymptoms.length > 0 ? reportedSymptoms.join(', ') : 'None'}. Primary screening result: ${predictionResults?.primaryDisease || 'General Risk Screening'} (${predictionResults?.riskLevel || 'Low'} Risk).`,
    primaryDisease: predictionResults?.primaryDisease ?? null,
    rawModelScore: typeof predictionResults?.rawModelScore === 'number' ? predictionResults.rawModelScore : null,
    modelVersion: predictionResults?.modelVersion ?? null,
    dataSource: meta?.source || 'clinical-rule-engine',
    requestId: meta?.requestId ?? null,
    patientName: assessmentPayload?.personal?.name?.trim() || getUserProfile().name?.trim() || undefined,
    patientAge: assessmentPayload?.personal?.age,
    patientGender: assessmentPayload?.personal?.gender,
    patientHeightCm: assessmentPayload?.personal?.height,
    patientWeightKg: assessmentPayload?.personal?.weight,
    reportedSymptoms,
    symptomDurations: assessmentPayload?.symptomDurations || {},
    matchedSymptoms: Array.isArray(predictionResults?.matchedSymptoms) ? predictionResults.matchedSymptoms : [],
    lifestyle: assessmentPayload?.lifestyle,
    predictedDiseaseRisks: Array.isArray(predictionResults?.predictedDiseaseRisks) ? predictionResults.predictedDiseaseRisks : [],
    shapExplainability: Array.isArray(predictionResults?.shapExplainability) ? predictionResults.shapExplainability : [],
    lifestyleInsights: Array.isArray(predictionResults?.lifestyleInsights) ? predictionResults.lifestyleInsights : [],
    recommendations: Array.isArray(predictionResults?.recommendations) ? predictionResults.recommendations : [],
  }

  const newAssessment: StoredAssessment = {
    id: `asm-${Date.now()}`,
    date: dateFormatted,
    timestamp: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    riskScore: riskScore,
    riskLevel: predictionResults?.riskLevel || 'Low',
    confidenceScore: predictionResults?.confidenceScore ?? 95,
    symptoms: assessmentPayload?.symptoms || [],
    healthScore: calculatedHealthScore,
    primaryDisease: predictionResults?.primaryDisease ?? null,
  }

  const updatedState: HealthStoreState = {
    ...current,
    healthScore: calculatedHealthScore,
    scoreDelta: deltaString,
    assessmentCount: current.assessmentCount + 1,
    assessmentCountDelta: '+1',
    lastCheckup: 'Just now',
    reports: [newReport, ...current.reports],
    assessments: [newAssessment, ...current.assessments],
  }

  setHealthStore(updatedState)
  return { store: updatedState, newReport }
}

/**
 * Clears all stored assessments and reports from LocalStorage.
 */
export function clearHealthStore(): HealthStoreState {
  setHealthStore(DEFAULT_STATE)
  return DEFAULT_STATE
}

/**
 * React Hook for consuming live synchronized health store state
 */
export function useHealthStore() {
  const [state, setState] = useState<HealthStoreState>(DEFAULT_STATE)
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    // Initial hydration
    setState(getHealthStore())
    setIsLoaded(true)

    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<HealthStoreState>
      if (customEvent.detail) {
        setState(customEvent.detail)
      } else {
        setState(getHealthStore())
      }
    }

    const handleProfileChange = () => {
      // Immediately switch to the newly signed-in user's isolated store (or empty DEFAULT_STATE)
      setState(getHealthStore())
    }

    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith(STORAGE_KEY_PREFIX) || e.key === 'aicure_user_profile_v1') {
        setState(getHealthStore())
      }
    }

    window.addEventListener('ai_cure_health_store_change', handleUpdate)
    window.addEventListener('aicure_user_profile_change', handleProfileChange)
    window.addEventListener('storage', handleStorage)

    return () => {
      window.removeEventListener('ai_cure_health_store_change', handleUpdate)
      window.removeEventListener('aicure_user_profile_change', handleProfileChange)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const resetToDefault = () => {
    setHealthStore(DEFAULT_STATE)
    setState(DEFAULT_STATE)
  }

  return {
    ...state,
    isLoaded,
    resetToDefault,
  }
}

