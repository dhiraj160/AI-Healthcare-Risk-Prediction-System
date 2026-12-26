'use client'

import { useEffect, useState } from 'react'

export interface UserProfile {
  id?: string
  name: string
  email: string
  avatar: string
  provider: 'google' | 'local' | string
  dob: string
  age: number | null
  gender: string
  heightCm: number | null
  weightKg: number | null
}

const PROFILE_STORAGE_KEY = 'aicure_user_profile_v1'
const PROFILE_CHANGE_EVENT = 'aicure_user_profile_change'

const EMPTY_PROFILE: UserProfile = {
  name: '',
  email: '',
  avatar: '',
  provider: 'local',
  dob: '',
  age: null,
  gender: '',
  heightCm: null,
  weightKg: null,
}

export function calculateAgeFromDob(dobStr?: string): number | null {
  if (!dobStr) return null
  const parts = dobStr.trim().slice(0, 10).split('-')
  if (parts.length !== 3) return null
  const year = Number(parts[0])
  const month = Number(parts[1])
  const day = Number(parts[2])
  if (!year || !month || !day) return null
  const today = new Date()
  let age = today.getFullYear() - year
  const mDiff = today.getMonth() + 1 - month
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < day)) {
    age -= 1
  }
  return age > 0 && age < 130 ? age : null
}

export function getUserProfile(): UserProfile {
  if (typeof window === 'undefined') return EMPTY_PROFILE
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY)
    if (!raw) return EMPTY_PROFILE
    const parsed = JSON.parse(raw)
    return { ...EMPTY_PROFILE, ...parsed }
  } catch {
    return EMPTY_PROFILE
  }
}

export function saveUserProfile(partial: Partial<UserProfile> & { token?: unknown }): UserProfile {
  const current = getUserProfile()
  const { token: _discardedToken, ...safePartial } = partial
  const next: UserProfile = {
    ...current,
    ...safePartial,
  }
  if (safePartial.dob !== undefined && safePartial.age === undefined) {
    next.age = calculateAgeFromDob(safePartial.dob)
  }
  if (typeof window !== 'undefined') {
    try {
      const prevKey = (current.id || current.email || '').trim().toLowerCase()
      const nextKey = (next.id || next.email || '').trim().toLowerCase()
      if (prevKey !== nextKey) {
        // Different user signed in: clear previous user's active prediction/assessment session
        sessionStorage.removeItem('ai_cure_prediction_response')
        sessionStorage.removeItem('ai_cure_assessment_data')
      }
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next))
      sessionStorage.setItem('aicure_user_session', JSON.stringify(next))
      window.dispatchEvent(new CustomEvent(PROFILE_CHANGE_EVENT, { detail: next }))
    } catch (e) {
      console.error('Failed to persist user profile', e)
    }
  }
  return next
}

export function clearUserProfile() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY)
      sessionStorage.removeItem('aicure_user_session')
      sessionStorage.removeItem('ai_cure_prediction_response')
      sessionStorage.removeItem('ai_cure_assessment_data')
      window.dispatchEvent(new CustomEvent(PROFILE_CHANGE_EVENT, { detail: EMPTY_PROFILE }))
    } catch (e) {
      console.error('Failed to clear user profile', e)
    }
  }
}

export function needsHealthOnboarding(profile: UserProfile): boolean {
  if (!profile.email && !profile.name) return false
  return !profile.dob || !profile.heightCm || !profile.weightKg
}

export function useUserProfile() {
  const [profile, setProfile] = useState<UserProfile>(EMPTY_PROFILE)
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    setProfile(getUserProfile())
    setIsLoaded(true)

    const onUpdate = (e: Event) => {
      const ce = e as CustomEvent<UserProfile>
      setProfile(ce.detail || getUserProfile())
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === PROFILE_STORAGE_KEY) {
        setProfile(getUserProfile())
      }
    }
    window.addEventListener(PROFILE_CHANGE_EVENT, onUpdate)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(PROFILE_CHANGE_EVENT, onUpdate)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return {
    profile,
    isLoaded,
    needsOnboarding: isLoaded && needsHealthOnboarding(profile),
    updateProfile: saveUserProfile,
  }
}
