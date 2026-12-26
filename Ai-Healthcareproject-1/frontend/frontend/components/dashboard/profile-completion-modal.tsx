'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { UserCheck, Calendar, Ruler, Scale, Loader2 } from 'lucide-react'
import { calculateAgeFromDob, saveUserProfile, type UserProfile } from '@/lib/user-profile'

interface ProfileCompletionModalProps {
  open: boolean
  profile: UserProfile
  onComplete: () => void
}

export function ProfileCompletionModal({ open, profile, onComplete }: ProfileCompletionModalProps) {
  const [dob, setDob] = useState(profile.dob || '')
  const [gender, setGender] = useState(profile.gender || 'Male')
  const [heightCm, setHeightCm] = useState(profile.heightCm ? String(profile.heightCm) : '')
  const [weightKg, setWeightKg] = useState(profile.weightKg ? String(profile.weightKg) : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const h = Number(heightCm)
    const w = Number(weightKg)
    const age = calculateAgeFromDob(dob)

    if (!dob || !age) {
      setError('Please enter a valid Date of Birth.')
      return
    }
    if (!h || h < 40 || h > 260) {
      setError('Please enter a valid height in cm (40–260).')
      return
    }
    if (!w || w < 10 || w > 350) {
      setError('Please enter a valid weight in kg (10–350).')
      return
    }

    // Optimistic UI: apply profile changes immediately and close before server responds
    const previousSnapshot = {
      dob: profile.dob,
      age: profile.age,
      gender: profile.gender,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
    }
    saveUserProfile({
      dob,
      age,
      gender,
      heightCm: h,
      weightKg: w,
    })
    onComplete()

    setSaving(true)
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dob,
          gender,
          heightCm: h,
          weightKg: w,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data?.user) {
          saveUserProfile(data.user)
        }
      } else {
        // Roll back on server rejection
        saveUserProfile(previousSnapshot)
        setError('Server could not save profile. Please try again.')
      }
    } catch {
      saveUserProfile(previousSnapshot)
      setError('Failed to sync profile with server. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="relative z-10 w-full max-w-md rounded-3xl border border-white/15 bg-background/95 p-6 backdrop-blur-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] space-y-5"
          >
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-2xl bg-primary/15 border border-primary/40 flex items-center justify-center text-primary">
                <UserCheck className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Complete Your Health Profile</h3>
                <p className="text-xs text-muted-foreground">
                  Welcome{profile.name ? `, ${profile.name}` : ''}! Add your DOB, height, and weight to personalize assessments.
                </p>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Calendar className="size-3.5 text-primary" /> Date of Birth
                  </label>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Ruler className="size-3.5 text-primary" /> Height (cm)
                  </label>
                  <input
                    type="number"
                    required
                    min={40}
                    max={260}
                    placeholder="e.g. 172"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Scale className="size-3.5 text-primary" /> Weight (kg)
                  </label>
                  <input
                    type="number"
                    required
                    min={10}
                    max={350}
                    placeholder="e.g. 68"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary to-accent text-primary-foreground text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-60"
              >
                {saving ? <Loader2 className="size-4 animate-spin" /> : 'Save & Continue to Dashboard'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
