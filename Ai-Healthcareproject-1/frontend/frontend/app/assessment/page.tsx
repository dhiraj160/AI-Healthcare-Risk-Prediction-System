'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'motion/react'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Search,
  Check,
  User,
  Heart,
  AlertTriangle,
  Clock,
  ClipboardCheck,
  BrainCircuit,
  Loader2,
} from 'lucide-react'
// import { SiteHeader } from '@/components/site-header'   // removed — integrated into dashboard flow
// import { SiteFooter } from '@/components/site-footer'   // removed — integrated into dashboard flow
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { recordAssessmentCompletion } from '@/lib/health-store'
import { useUserProfile } from '@/lib/user-profile'

// Types
type Gender = 'Male' | 'Female' | 'Other'
type PhysicalActivity = 'Sedentary' | 'Lightly Active' | 'Moderately Active' | 'Very Active'
type YesNo = 'Yes' | 'No'
type DietQuality = 'Poor' | 'Average' | 'Good' | 'Excellent'
type Severity = 'Low' | 'Moderate' | 'High'
type Frequency = 'Rarely' | 'Sometimes' | 'Often' | 'Constantly'

interface PersonalData {
  name: string
  age: string
  gender: Gender | ''
  height: string
  weight: string
}

interface LifestyleData {
  physicalActivity: PhysicalActivity | ''
  smoking: YesNo | ''
  alcohol: YesNo | ''
  sleepHours: string
  dietQuality: DietQuality | ''
}

// interface DurationSeverityData {
//   duration: string // in days
//   severity: Severity | ''
//   frequency: Frequency | ''
// }

// Symptom choices (aligned with all 28 backend DISEASE_RULES keys + general signals)
const SYMPTOM_POOL = [
  'Fatigue',
  'Increased Thirst',
  'Frequent Urination',
  'Blurred Vision',
  'Headache',
  'Slow Healing',
  'Weight Loss',
  'Cough',
  'Fever',
  'Nausea',
  'Muscle Pain',
  'Chest Pain',
  'Chest Pressure',
  'Arm Pain',
  'Dizziness',
  'Shortness of Breath',
  'Sore Throat',
  'Joint Pain',
  'Skin Rash',
  'Insomnia',
  'Anxiety',
  'Abdominal Pain',
  'Heart Palpitations',
  'Urination Change',
  'Swelling in Legs',
  'Jaundice (Yellowing)',
  'Dark Urine',
  'Loss of Appetite',
  'Itching',
  'Snoring',
  'Overeating',
  'Nosebleeds',
  'Visual Changes',
]

const ANALYSIS_STAGES = [
  'Collecting Signals',
  'Analyzing Lifestyle',
  'Analyzing Symptoms',
  'Running Risk Models',
  'Generating SHAP Explanations',
  'Preparing Recommendations',
]

export default function AssessmentPage() {
  const router = useRouter()
  const { profile: userProfile } = useUserProfile()
  const [step, setStep] = useState(1)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisStageIndex, setAnalysisStageIndex] = useState(0)

  // Form State
  const [hasAttemptedNext, setHasAttemptedNext] = useState(false)
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({})

  const markTouched = (field: string) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }))
  }

  const [personal, setPersonal] = useState<PersonalData>({
    name: '',
    age: '',
    gender: '',
    height: '',
    weight: '',
  })

  useEffect(() => {
    setPersonal((prev) => ({
      name: prev.name || userProfile.name || '',
      age: prev.age || (userProfile.age ? String(userProfile.age) : ''),
      gender: prev.gender || ((userProfile.gender as Gender) || ''),
      height: prev.height || (userProfile.heightCm ? String(userProfile.heightCm) : ''),
      weight: prev.weight || (userProfile.weightKg ? String(userProfile.weightKg) : ''),
    }))
  }, [userProfile])

  const [lifestyle, setLifestyle] = useState<LifestyleData>({
    physicalActivity: '',
    smoking: '',
    alcohol: '',
    sleepHours: '7',
    dietQuality: '',
  })

  const [symptoms, setSymptoms] = useState<Set<string>>(new Set())
  const [symptomDurations, setSymptomDurations] = useState<Record<string, number>>({})
  const [symptomSearch, setSymptomSearch] = useState('')

  // Retained as commented code for future re-enablement per user request
  // const [durationSeverity, setDurationSeverity] = useState<{
  //   duration: string
  //   severity: Severity | ''
  //   frequency: Frequency | ''
  // }>({
  //   duration: '3',
  //   severity: 'Moderate',
  //   frequency: 'Sometimes',
  // })

  // Filtered symptoms
  const filteredSymptoms = useMemo(() => {
    return SYMPTOM_POOL.filter((sym) =>
      sym.toLowerCase().includes(symptomSearch.toLowerCase())
    )
  }, [symptomSearch])

  // Validations per step
  const errors = useMemo(() => {
    const errs: Record<string, string> = {}
    if (step === 1) {
      if (!personal.age || isNaN(Number(personal.age)) || Number(personal.age) <= 0 || Number(personal.age) > 120) {
        errs.age = 'Please enter a valid age (1-120)'
      }
      if (!personal.gender) {
        errs.gender = 'Please select a gender'
      }
      if (!personal.height || isNaN(Number(personal.height)) || Number(personal.height) < 50 || Number(personal.height) > 250) {
        errs.height = 'Please enter height in cm (50-250)'
      }
      if (!personal.weight || isNaN(Number(personal.weight)) || Number(personal.weight) < 10 || Number(personal.weight) > 300) {
        errs.weight = 'Please enter weight in kg (10-300)'
      }
    } else if (step === 2) {
      if (!lifestyle.physicalActivity) {
        errs.physicalActivity = 'Please select physical activity level'
      }
      if (!lifestyle.smoking) {
        errs.smoking = 'Please select smoking habit'
      }
      if (!lifestyle.alcohol) {
        errs.alcohol = 'Please select alcohol habit'
      }
      if (
        !lifestyle.sleepHours ||
        isNaN(Number(lifestyle.sleepHours)) ||
        Number(lifestyle.sleepHours) < 1 ||
        Number(lifestyle.sleepHours) > 24
      ) {
        errs.sleepHours = 'Please enter valid sleep hours (1-24)'
      }
      if (!lifestyle.dietQuality) {
        errs.dietQuality = 'Please select diet quality'
      }
    } else if (step === 3) {
      if (symptoms.size === 0) {
        errs.symptoms = 'Please select at least one symptom'
      }
    }
    // Step 4 (Duration & Severity / Frequency) is merged into Step 3.
    // Kept as comment for reference:
    // else if (step === 4) {
    //   if (!durationSeverity.duration) errs.duration = 'Please enter valid duration'
    //   if (!durationSeverity.severity) errs.severity = 'Please select severity level'
    //   if (!durationSeverity.frequency) errs.frequency = 'Please select frequency'
    // }
    return errs
  }, [step, personal, lifestyle, symptoms])

  const isStepValid = Object.keys(errors).length === 0

  const shouldShowError = (field: string) => {
    return Boolean(errors[field] && (hasAttemptedNext || touchedFields[field]))
  }

  const handleNext = () => {
    setHasAttemptedNext(true)
    if (isStepValid && step < 4) {
      setHasAttemptedNext(false)
      setStep((s) => s + 1)
    }
  }

  const handleBack = () => {
    if (step > 1) {
      setHasAttemptedNext(false)
      setStep((s) => s - 1)
    }
  }

  const toggleSymptom = (sym: string) => {
    setSymptoms((prev) => {
      const next = new Set(prev)
      if (next.has(sym)) {
        next.delete(sym)
        setSymptomDurations((d) => {
          const updated = { ...d }
          delete updated[sym]
          return updated
        })
      } else {
        next.add(sym)
        setSymptomDurations((d) => ({
          ...d,
          [sym]: d[sym] || 3, // default 3 days
        }))
      }
      return next
    })
  }

  const updateSymptomDuration = (sym: string, days: number) => {
    setSymptomDurations((prev) => ({
      ...prev,
      [sym]: Math.max(1, Math.min(365, days)),
    }))
  }

  // Effect to handle stage progression when analyzing
  useEffect(() => {
    if (!isAnalyzing) return

    const intervalTime = 4000 / ANALYSIS_STAGES.length // total ~4 seconds
    const interval = setInterval(() => {
      setAnalysisStageIndex((prev) => {
        if (prev < ANALYSIS_STAGES.length - 1) {
          return prev + 1
        } else {
          clearInterval(interval)
          // Use setTimeout so navigation does not occur inside the state reducer phase of AssessmentPage
          setTimeout(() => {
            router.push('/assessment/results')
          }, 0)
          return prev
        }
      })
    }, intervalTime)

    return () => clearInterval(interval)
  }, [isAnalyzing, router])

  const handleSubmit = async () => {
    if (!isStepValid) return

    // Compute max duration across individual symptoms for backend model
    const durationsList = Object.values(symptomDurations)
    const maxDuration = durationsList.length > 0 ? Math.max(...durationsList) : 3

    const payload = {
      personal: {
        name: personal.name.trim() || userProfile.name || undefined,
        age: Number(personal.age),
        gender: personal.gender,
        height: Number(personal.height),
        weight: Number(personal.weight),
      },
      lifestyle: {
        physicalActivity: lifestyle.physicalActivity,
        smoking: lifestyle.smoking,
        alcohol: lifestyle.alcohol,
        sleepHours: Number(lifestyle.sleepHours),
        dietQuality: lifestyle.dietQuality,
      },
      symptoms: Array.from(symptoms),
      symptomDurations, // Individual days per symptom
      durationSeverity: {
        duration: maxDuration,
        severity: 'Moderate', // Defaulted since individual severity level was removed per user request
        frequency: 'Sometimes', // Frequency temporarily commented out / defaulted per user request
      },
    }

    try {
      // API call to log/verify the diagnostic structure
      const res = await fetch('/api/assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (res.ok) {
        // Save successfully received data to sessionStorage for retrieval on results screen
        sessionStorage.setItem('ai_cure_assessment_data', JSON.stringify(payload))
        sessionStorage.setItem('ai_cure_prediction_response', JSON.stringify(data))
        // Pipeline connection: record immediately into centralized health store
        recordAssessmentCompletion(payload, data.results, {
          source: data.source,
          requestId: data.requestId,
        })
        setIsAnalyzing(true)
      } else {
        alert(data.error || 'Something went wrong')
      }
    } catch (err: any) {
      alert('Error connecting to the API.')
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      {/* ── Landing-matched background, grid, and ambient glow ── */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
        <div className="bg-grid pointer-events-none absolute inset-0 -z-10 mask-fade-b opacity-40" />
      </div>

      {/* ── Integrated App Header (no login/register — dashboard flow only) ── */}
      <header className="fixed top-0 left-0 right-0 z-50 h-14 flex items-center px-6 border-b border-white/10 bg-background/60 backdrop-blur-2xl">
        <div className="flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/15 border border-primary/30 shadow-[0_0_12px_oklch(0.62_0.24_262/40%)]">
            <Activity className="size-4 text-primary" />
          </div>
          <span className="font-mono text-xs font-bold text-foreground tracking-widest uppercase">AI CURE</span>
          <span className="text-foreground/20 mx-1">|</span>
          <span className="text-xs text-muted-foreground font-medium">Health Assessment Engine</span>
        </div>
        <div className="ml-auto">
          <button
            onClick={() => router.push('/dashboard')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.04] text-xs text-muted-foreground hover:text-foreground hover:border-white/20 hover:bg-white/[0.08] transition-all"
          >
            <ArrowLeft className="size-3.5" />
            Back to Dashboard
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-24 pb-16">
        <AnimatePresence mode="wait">
          {isAnalyzing ? (
            /* Analysis Screen */
            <motion.div
              key="analysis-screen"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-border bg-card/60 p-10 text-center shadow-xl backdrop-blur-md min-h-[460px]"
            >
              {/* Rotating Futuristic Rings */}
              <div className="relative flex size-32 items-center justify-center">
                <div className="absolute inset-0 animate-[spin-slow_4s_linear_infinite] rounded-full border-2 border-dashed border-primary/30" />
                <div className="absolute inset-3 animate-[spin-reverse_3s_linear_infinite] rounded-full border border-dashed border-accent/40" />
                <div className="absolute inset-6 rounded-full bg-primary/10 flex items-center justify-center">
                  <BrainCircuit className="size-10 text-primary animate-pulse" />
                </div>
              </div>

              <h2 className="mt-8 text-2xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                AI Health Diagnosis Engine
              </h2>
              <p className="mt-2 text-xs text-muted-foreground max-w-sm">
                Reasoning over lifestyle inputs, symptoms, and health metrics to assess health risks.
              </p>

              {/* Progress Bar */}
              <div className="mt-8 w-full max-w-md h-1.5 overflow-hidden rounded-full bg-secondary">
                <motion.div
                  className="h-full bg-primary"
                  initial={{ width: '0%' }}
                  animate={{
                    width: `${((analysisStageIndex + 1) / ANALYSIS_STAGES.length) * 100}%`,
                  }}
                  transition={{ duration: 0.4 }}
                />
              </div>

              {/* Stages List */}
              <div className="mt-6 w-full max-w-xs space-y-2">
                {ANALYSIS_STAGES.map((stage, idx) => {
                  const isActive = idx === analysisStageIndex
                  const isCompleted = idx < analysisStageIndex
                  return (
                    <div
                      key={stage}
                      className={cn(
                        'flex items-center gap-3 text-left text-xs font-semibold transition-colors duration-300',
                        isActive
                          ? 'text-primary'
                          : isCompleted
                          ? 'text-positive'
                          : 'text-muted-foreground/40'
                      )}
                    >
                      <span className="flex size-4 items-center justify-center">
                        {isCompleted ? (
                          <Check className="size-3.5" strokeWidth={3} />
                        ) : isActive ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <span className="size-1.5 rounded-full bg-current" />
                        )}
                      </span>
                      <span>{stage}</span>
                    </div>
                  )
                })}
              </div>
            </motion.div>
          ) : (
            /* Multi-Step Wizard */
            <motion.div
              key="wizard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {/* Progress header */}
              <div className="mb-8 text-center">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 text-[11px] font-semibold text-primary mb-3 tracking-wide">
                  <Sparkles className="size-3" />
                  AI CLINICAL DIAGNOSTIC SCAN
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight text-foreground">AI Health Assessment</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Supply clinical biomarkers and active symptoms to calculate multi-organ predictive risk.
                </p>

                {/* Steps Indicator (Consolidated to 4 steps: Severity merged into Symptoms) */}
                <div className="mt-8 flex items-center justify-between px-4 sm:px-6">
                  {[
                    { num: 1, label: 'Profile' },
                    { num: 2, label: 'Lifestyle' },
                    { num: 3, label: 'Symptoms & Duration' },
                    { num: 4, label: 'Review' },
                  ].map((s, idx) => (
                    <div
                      key={s.num}
                      className={cn(
                        "flex items-center",
                        idx < 3 ? "flex-1" : "flex-initial"
                      )}
                    >
                      {/* Step Circle + Label centered together */}
                      <div className="relative flex flex-col items-center">
                        <div
                          className={cn(
                            'flex size-10 shrink-0 items-center justify-center rounded-full border text-xs font-mono font-bold transition-all duration-300',
                            step === s.num
                              ? 'border-primary/60 bg-gradient-to-br from-primary/25 to-accent/25 text-foreground shadow-[0_0_16px_oklch(0.62_0.24_262/35%)] ring-2 ring-primary/25'
                              : step > s.num
                              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.2)]'
                              : 'border-white/10 bg-background/60 text-muted-foreground'
                          )}
                        >
                          {step > s.num ? <Check className="size-4" strokeWidth={3} /> : s.num}
                        </div>
                        <span
                          className={cn(
                            'absolute top-12 text-[11px] font-medium tracking-wide whitespace-nowrap transition-colors duration-300',
                            step === s.num ? 'text-primary font-bold' : 'text-muted-foreground'
                          )}
                        >
                          0{s.num}. {s.label}
                        </span>
                      </div>

                      {/* Even Connecting Line spanning exact distance between circles */}
                      {idx < 3 && (
                        <div className="mx-4 sm:mx-6 flex-1 h-0.5 rounded-full overflow-hidden bg-white/10">
                          <div
                            className={cn(
                              'h-full transition-all duration-500',
                              step > s.num ? 'w-full bg-gradient-to-r from-emerald-500 to-primary shadow-[0_0_8px_oklch(0.62_0.24_262/45%)]' : 'w-0'
                            )}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {/* Spacer so the absolutely positioned labels never overlap form */}
                <div className="h-6" />
              </div>

              {/* Wizard Form Container */}
              <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-background/60 p-6 shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] backdrop-blur-2xl md:p-8">
                {/* Top liquid glass sheen */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                <div className="pointer-events-none absolute -right-12 -top-12 size-36 rounded-full bg-primary/10 blur-2xl" />
                <div className="min-h-[300px]">
                  <AnimatePresence mode="wait">
                    {step === 1 && (
                      <motion.div
                        key="step1"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-6"
                      >
                        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                          <User className="size-5 text-primary" />
                          <h2 className="text-lg font-semibold text-foreground">Personal Information</h2>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Patient Name</label>
                            <input
                              type="text"
                              placeholder="Enter patient full name"
                              value={personal.name}
                              onChange={(e) => setPersonal({ ...personal, name: e.target.value })}
                              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-all focus:border-primary/50 focus:bg-white/[0.07] focus:ring-1 focus:ring-primary/30"
                            />
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Age</label>
                            <input
                              type="number"
                              placeholder="e.g. 32"
                              value={personal.age}
                              onBlur={() => markTouched('age')}
                              onChange={(e) => {
                                setPersonal({ ...personal, age: e.target.value })
                                markTouched('age')
                              }}
                              className={cn(
                                "w-full rounded-xl border bg-white/[0.04] px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-all",
                                shouldShowError('age')
                                  ? "border-rose-500/50 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/30"
                                  : "border-white/10 focus:border-primary/50 focus:bg-white/[0.07] focus:ring-1 focus:ring-primary/30"
                              )}
                            />
                            {shouldShowError('age') && <p className="mt-1 text-[10px] text-rose-400 font-medium">{errors.age}</p>}
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Gender</label>
                            <select
                              value={personal.gender}
                              onBlur={() => markTouched('gender')}
                              onChange={(e) => {
                                setPersonal({ ...personal, gender: e.target.value as Gender })
                                markTouched('gender')
                              }}
                              className={cn(
                                "w-full rounded-xl border bg-background/90 px-3.5 py-2.5 text-sm text-foreground outline-none transition-all",
                                shouldShowError('gender')
                                  ? "border-rose-500/50 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/30"
                                  : "border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/30"
                              )}
                            >
                              <option value="">Select Gender</option>
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                              <option value="Other">Other</option>
                            </select>
                            {shouldShowError('gender') && <p className="mt-1 text-[10px] text-rose-400 font-medium">{errors.gender}</p>}
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Height (cm)</label>
                            <input
                              type="number"
                              placeholder="e.g. 175"
                              value={personal.height}
                              onBlur={() => markTouched('height')}
                              onChange={(e) => {
                                setPersonal({ ...personal, height: e.target.value })
                                markTouched('height')
                              }}
                              className={cn(
                                "w-full rounded-xl border bg-white/[0.04] px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-all",
                                shouldShowError('height')
                                  ? "border-rose-500/50 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/30"
                                  : "border-white/10 focus:border-primary/50 focus:bg-white/[0.07] focus:ring-1 focus:ring-primary/30"
                              )}
                            />
                            {shouldShowError('height') && <p className="mt-1 text-[10px] text-rose-400 font-medium">{errors.height}</p>}
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Weight (kg)</label>
                            <input
                              type="number"
                              placeholder="e.g. 70"
                              value={personal.weight}
                              onBlur={() => markTouched('weight')}
                              onChange={(e) => {
                                setPersonal({ ...personal, weight: e.target.value })
                                markTouched('weight')
                              }}
                              className={cn(
                                "w-full rounded-xl border bg-white/[0.04] px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-all",
                                shouldShowError('weight')
                                  ? "border-rose-500/50 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/30"
                                  : "border-white/10 focus:border-primary/50 focus:bg-white/[0.07] focus:ring-1 focus:ring-primary/30"
                              )}
                            />
                            {shouldShowError('weight') && <p className="mt-1 text-[10px] text-rose-400 font-medium">{errors.weight}</p>}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {step === 2 && (
                      <motion.div
                        key="step2"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-6"
                      >
                        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                          <Heart className="size-5 text-primary" />
                          <h2 className="text-lg font-semibold text-foreground">Lifestyle Information</h2>
                        </div>

                        <div className="space-y-4">
                          <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Physical Activity Level</label>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                              {(['Sedentary', 'Lightly Active', 'Moderately Active', 'Very Active'] as PhysicalActivity[]).map((level) => (
                                <button
                                  type="button"
                                  key={level}
                                  onClick={() => {
                                    setLifestyle({ ...lifestyle, physicalActivity: level })
                                    markTouched('physicalActivity')
                                  }}
                                  className={cn(
                                    'rounded-xl border py-2.5 text-center text-xs font-semibold transition-all',
                                    lifestyle.physicalActivity === level
                                      ? 'border-primary/60 bg-primary/20 text-primary shadow-[0_0_12px_oklch(0.62_0.24_262/25%)]'
                                      : 'border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/[0.04]'
                                  )}
                                >
                                  {level}
                                </button>
                              ))}
                            </div>
                            {shouldShowError('physicalActivity') && <p className="mt-1 text-[10px] text-rose-400 font-medium">{errors.physicalActivity}</p>}
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Do you smoke?</label>
                              <div className="grid grid-cols-2 gap-2">
                                {(['Yes', 'No'] as YesNo[]).map((val) => (
                                  <button
                                    type="button"
                                    key={val}
                                    onClick={() => {
                                      setLifestyle({ ...lifestyle, smoking: val })
                                      markTouched('smoking')
                                    }}
                                    className={cn(
                                      'rounded-xl border py-2 text-center text-xs font-semibold transition-all',
                                      lifestyle.smoking === val
                                        ? 'border-primary/60 bg-primary/20 text-primary shadow-[0_0_12px_oklch(0.62_0.24_262/25%)]'
                                        : 'border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/[0.04]'
                                    )}
                                  >
                                    {val}
                                  </button>
                                ))}
                              </div>
                              {shouldShowError('smoking') && <p className="mt-1 text-[10px] text-rose-400 font-medium">{errors.smoking}</p>}
                            </div>

                            <div>
                              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Do you consume alcohol?</label>
                              <div className="grid grid-cols-2 gap-2">
                                {(['Yes', 'No'] as YesNo[]).map((val) => (
                                  <button
                                    type="button"
                                    key={val}
                                    onClick={() => {
                                      setLifestyle({ ...lifestyle, alcohol: val })
                                      markTouched('alcohol')
                                    }}
                                    className={cn(
                                      'rounded-xl border py-2 text-center text-xs font-semibold transition-all',
                                      lifestyle.alcohol === val
                                        ? 'border-primary/60 bg-primary/20 text-primary shadow-[0_0_12px_oklch(0.62_0.24_262/25%)]'
                                        : 'border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/[0.04]'
                                    )}
                                  >
                                    {val}
                                  </button>
                                ))}
                              </div>
                              {shouldShowError('alcohol') && <p className="mt-1 text-[10px] text-rose-400 font-medium">{errors.alcohol}</p>}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <div className="mb-1.5 flex items-center justify-between text-xs">
                                <span className="font-medium text-muted-foreground">Sleep Hours (per night)</span>
                                <span className="font-mono text-primary font-semibold">{lifestyle.sleepHours} hrs</span>
                              </div>
                              <input
                                type="range"
                                min={1}
                                max={24}
                                step={0.5}
                                value={lifestyle.sleepHours}
                                onChange={(e) => {
                                  setLifestyle({ ...lifestyle, sleepHours: e.target.value })
                                  markTouched('sleepHours')
                                }}
                                className="slider h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-primary"
                              />
                              {shouldShowError('sleepHours') && <p className="mt-1 text-[10px] text-rose-400 font-medium">{errors.sleepHours}</p>}
                            </div>

                            <div>
                              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Diet Quality</label>
                              <select
                                value={lifestyle.dietQuality}
                                onBlur={() => markTouched('dietQuality')}
                                onChange={(e) => {
                                  setLifestyle({ ...lifestyle, dietQuality: e.target.value as DietQuality })
                                  markTouched('dietQuality')
                                }}
                                className={cn(
                                  "w-full rounded-xl border bg-background/90 px-3.5 py-2.5 text-sm text-foreground outline-none transition-all",
                                  shouldShowError('dietQuality')
                                    ? "border-rose-500/50 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/30"
                                    : "border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/30"
                                )}
                              >
                                <option value="">Select Diet Quality</option>
                                <option value="Poor">Poor</option>
                                <option value="Average">Average</option>
                                <option value="Good">Good</option>
                                <option value="Excellent">Excellent</option>
                              </select>
                              {shouldShowError('dietQuality') && <p className="mt-1 text-[10px] text-rose-400 font-medium">{errors.dietQuality}</p>}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {step === 3 && (
                      <motion.div
                        key="step3"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-6"
                      >
                        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                          <AlertTriangle className="size-5 text-primary" />
                          <div>
                            <h2 className="text-lg font-semibold text-foreground">Select Symptoms & Duration</h2>
                            <p className="text-xs text-muted-foreground">Choose symptoms and set individual days for each symptom below</p>
                          </div>
                        </div>

                        <div className="relative">
                          <Search className="absolute left-3.5 top-3 size-4 text-muted-foreground/75" />
                          <input
                            type="text"
                            placeholder="Search symptoms (e.g. fatigue, cough, headache)..."
                            value={symptomSearch}
                            onChange={(e) => setSymptomSearch(e.target.value)}
                            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary/50 focus:bg-white/[0.07] focus:ring-1 focus:ring-primary/30 transition-all"
                          />
                        </div>

                        <div>
                          <p className="mb-3 text-xs text-muted-foreground">
                            Select all symptoms you are currently experiencing:
                          </p>
                          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 max-h-[260px] overflow-y-auto pr-1">
                            {filteredSymptoms.map((sym) => {
                              const isSelected = symptoms.has(sym)
                              return (
                                <button
                                  type="button"
                                  key={sym}
                                  onClick={() => toggleSymptom(sym)}
                                  className={cn(
                                    'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-all',
                                    isSelected
                                      ? 'border-primary/60 bg-primary/20 text-primary shadow-[0_0_12px_oklch(0.62_0.24_262/25%)]'
                                      : 'border-white/10 bg-white/[0.02] text-muted-foreground hover:text-foreground hover:bg-white/[0.05]'
                                  )}
                                >
                                  <span
                                    className={cn(
                                      'flex size-4 shrink-0 items-center justify-center rounded border transition-colors',
                                      isSelected ? 'border-primary bg-primary text-slate-950 font-bold' : 'border-white/20'
                                    )}
                                  >
                                    {isSelected && <Check className="size-3 stroke-[3]" />}
                                  </span>
                                  <span className="truncate">{sym}</span>
                                </button>
                              )
                            })}
                          </div>
                          {filteredSymptoms.length === 0 && (
                            <p className="text-center py-6 text-xs text-muted-foreground/75">No symptoms match your search.</p>
                          )}
                          {shouldShowError('symptoms') && <p className="mt-2 text-xs text-rose-400 font-medium">{errors.symptoms}</p>}
                        </div>

                        {/* Individual Duration Days Per Selected Symptom */}
                        {symptoms.size > 0 && (
                          <div className="pt-4 border-t border-white/10 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-1.5">
                                <Clock className="size-3.5" />
                                Individual Symptom Duration (Days)
                              </span>
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {symptoms.size} active {symptoms.size === 1 ? 'symptom' : 'symptoms'}
                              </span>
                            </div>

                            <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                              {Array.from(symptoms).map((sym) => {
                                const days = symptomDurations[sym] || 3
                                return (
                                  <div
                                    key={sym}
                                    className="p-3 rounded-xl border border-white/10 bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="size-2 rounded-full bg-primary shrink-0 shadow-[0_0_6px_oklch(0.62_0.24_262/75%)]" />
                                      <span className="text-xs font-medium text-foreground truncate">{sym}</span>
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0">
                                      <input
                                        type="range"
                                        min={1}
                                        max={30}
                                        value={days}
                                        onChange={(e) => updateSymptomDuration(sym, Number(e.target.value))}
                                        className="slider h-1.5 w-28 cursor-pointer appearance-none rounded-full bg-white/10 accent-primary"
                                      />
                                      <div className="flex items-center gap-1">
                                        <input
                                          type="number"
                                          min={1}
                                          max={365}
                                          value={days}
                                          onChange={(e) => updateSymptomDuration(sym, Number(e.target.value))}
                                          className="w-14 rounded-lg border border-white/10 bg-background/80 px-2 py-1 text-center font-mono text-xs font-bold text-primary outline-none focus:border-primary/50"
                                        />
                                        <span className="text-[11px] text-muted-foreground">days</span>
                                      </div>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}

                    {/* Step 4 (Standalone Duration & Severity & Frequency) is replaced by individual symptom durations above.
                        Preserving previous controls as commented code per user request:
                    {false && (
                      <motion.div key="step4-commented" className="space-y-6">
                        <div className="space-y-5">
                          <div>
                            <span className="font-mono text-primary font-semibold">Duration (Days)</span>
                            <input type="range" min={1} max={30} />
                          </div>
                          <div>
                            <label>Severity Level</label>
                            {(['Low', 'Moderate', 'High']).map((level) => (
                              <button key={level}>{level}</button>
                            ))}
                          </div>
                          <div>
                            <label>Frequency</label>
                            {(['Rarely', 'Sometimes', 'Often', 'Constantly']).map((freq) => (
                              <button key={freq}>{freq}</button>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                    */}

                    {step === 4 && (
                      <motion.div
                        key="step4-review"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-6"
                      >
                        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                          <ClipboardCheck className="size-5 text-primary" />
                          <h2 className="text-lg font-semibold text-foreground">Review & Submit</h2>
                        </div>

                        <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs leading-relaxed">
                          <div className="grid grid-cols-2 gap-y-2 border-b border-white/5 pb-3">
                            <p className="font-semibold text-primary uppercase tracking-wider text-[10px]">Personal Information</p>
                            <p className="col-span-2 text-foreground/85">
                              Age: <span className="text-foreground font-semibold">{personal.age}</span> | Gender:{' '}
                              <span className="text-foreground font-semibold">{personal.gender}</span> | Height:{' '}
                              <span className="text-foreground font-semibold">{personal.height} cm</span> | Weight:{' '}
                              <span className="text-foreground font-semibold">{personal.weight} kg</span>
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-y-2 border-b border-white/5 pb-3">
                            <p className="font-semibold text-primary uppercase tracking-wider text-[10px]">Lifestyle Details</p>
                            <p className="col-span-2 text-foreground/85">
                              Activity: <span className="text-foreground font-semibold">{lifestyle.physicalActivity}</span> | Smoking:{' '}
                              <span className="text-foreground font-semibold">{lifestyle.smoking}</span> | Alcohol:{' '}
                              <span className="text-foreground font-semibold">{lifestyle.alcohol}</span> | Sleep:{' '}
                              <span className="text-foreground font-semibold">{lifestyle.sleepHours} hrs</span> | Diet Quality:{' '}
                              <span className="text-foreground font-semibold">{lifestyle.dietQuality}</span>
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-y-2">
                            <p className="font-semibold text-primary uppercase tracking-wider text-[10px]">Selected Symptoms & Durations</p>
                            <div className="col-span-2 flex flex-wrap gap-2 mt-1">
                              {Array.from(symptoms).map((s) => {
                                const days = symptomDurations[s] || 3
                                return (
                                  <div
                                    key={s}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] text-primary"
                                  >
                                    <span className="font-medium text-foreground">{s}</span>
                                    <span className="text-primary font-mono font-bold">({days}d)</span>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl border border-primary/25 bg-primary/10 p-3.5 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                          <Sparkles className="size-4 text-primary" />
                          <span>Ready to process these clinical signals? Submit to trigger AI multi-model analysis.</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Navigation Actions */}
                <div className="mt-8 flex justify-between gap-4 border-t border-white/10 pt-6">
                  <Button
                    variant="outline"
                    onClick={handleBack}
                    disabled={step === 1}
                    className="flex items-center gap-1.5 border-white/10 bg-white/[0.04] text-muted-foreground hover:bg-white/[0.08] hover:text-foreground disabled:opacity-40"
                  >
                    <ArrowLeft className="size-4" /> Back
                  </Button>

                  {step === 4 ? (
                    <Button
                      onClick={handleSubmit}
                      disabled={!isStepValid}
                      className="flex items-center gap-1.5 bg-gradient-to-r from-primary to-accent hover:opacity-90 text-primary-foreground font-bold shadow-[0_0_20px_oklch(0.62_0.24_262/35%)] disabled:opacity-50"
                    >
                      Submit Assessment
                      <Sparkles className="size-4" />
                    </Button>
                  ) : (
                    <Button
                      onClick={handleNext}
                      disabled={!isStepValid}
                      className="flex items-center gap-1.5 bg-gradient-to-r from-primary to-accent hover:opacity-90 text-primary-foreground font-bold shadow-[0_0_20px_oklch(0.62_0.24_262/30%)] disabled:opacity-50"
                    >
                      Next <ArrowRight className="size-4" />
                    </Button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
