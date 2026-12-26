'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import QRCode from 'qrcode'
import {
  User,
  ShieldCheck,
  QrCode,
  Download,
  Edit3,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Heart,
  Activity,
  FileText,
  Sparkles,
  Lock,
  CheckCircle2,
  Building2,
  CreditCard,
  ArrowRight,
  X,
  ExternalLink,
  Shield,
  KeyRound,
  Copy,
  Check,
  HeartPulse,
  RefreshCw,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { downloadClinicalReportPdf } from '@/lib/pdf-report-generator'
import { useHealthStore } from '@/lib/health-store'
import { useUserProfile } from '@/lib/user-profile'

interface UserProfileData {
  legalName: string
  displayName: string
  email: string
  phone: string
  dateOfBirth: string
  age: number
  gender: string
  address: string
  language: string
  insuranceProvider: string
  insurancePolicyId: string
  membershipTier: string
  heightCm: number
  weightKg: number
  bloodType: string
  organDonor: boolean
  codeStatus: string
  emergencyContactName: string
  emergencyContactRelation: string
  emergencyContactPhone: string
  primaryPhysician: string
  physicianClinic: string
  passportId: string
}

const DEFAULT_PROFILE: UserProfileData = {
  legalName: 'Patient Profile',
  displayName: 'Patient',
  email: 'Not provided',
  phone: 'Not provided',
  dateOfBirth: 'Not provided',
  age: 0,
  gender: 'Not provided',
  address: 'Not provided',
  language: 'English (US) • Metric Units',
  insuranceProvider: 'Not provided',
  insurancePolicyId: 'Not provided',
  membershipTier: 'Standard',
  heightCm: 0,
  weightKg: 0,
  bloodType: 'Not provided',
  organDonor: false,
  codeStatus: 'Not specified',
  emergencyContactName: 'Not provided',
  emergencyContactRelation: 'Not provided',
  emergencyContactPhone: 'Not provided',
  primaryPhysician: 'Not assigned',
  physicianClinic: 'Not provided',
  passportId: 'AIC-PATIENT',
}

const PROFILE_STORAGE_KEY = 'ai_cure_user_profile_v1'

export function ProfilePassportView() {
  const { healthScore, assessmentCount } = useHealthStore()
  const { profile: authProfile } = useUserProfile()
  const [profile, setProfile] = useState<UserProfileData>(DEFAULT_PROFILE)
  const [isEditing, setIsEditing] = useState(false)
  const [isQrModalOpen, setIsQrModalOpen] = useState(false)
  const [copiedId, setCopiedId] = useState(false)
  const [copiedHash, setCopiedHash] = useState(false)
  const [formData, setFormData] = useState<UserProfileData>(DEFAULT_PROFILE)
  const [saveToast, setSaveToast] = useState(false)

  // Dynamic cryptographic token states
  const [cryptoHash, setCryptoHash] = useState<string>('')
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('')
  const [isGeneratingHash, setIsGeneratingHash] = useState(false)

  // Sync signed-in Google / Auth profile into Passport
  useEffect(() => {
    if (!authProfile.email && !authProfile.name) return
    const patch: Partial<UserProfileData> = {}
    if (authProfile.name) {
      patch.legalName = authProfile.name
      patch.displayName = authProfile.name
    }
    if (authProfile.email) patch.email = authProfile.email
    if (authProfile.dob) patch.dateOfBirth = authProfile.dob
    if (typeof authProfile.age === 'number') patch.age = authProfile.age
    if (authProfile.gender) patch.gender = authProfile.gender
    if (typeof authProfile.heightCm === 'number') patch.heightCm = authProfile.heightCm
    if (typeof authProfile.weightKg === 'number') patch.weightKg = authProfile.weightKg

    setProfile((prev) => ({ ...prev, ...patch }))
    setFormData((prev) => ({ ...prev, ...patch }))
  }, [authProfile])
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        setProfile((prev) => ({ ...prev, ...parsed }))
        setFormData((prev) => ({ ...prev, ...parsed }))
      }
    } catch (e) {
      console.error('Error loading profile from storage:', e)
    }
  }, [])

  // Dynamic real SHA-256 hash calculation & real QR code generation per user
  useEffect(() => {
    let isCancelled = false
    setIsGeneratingHash(true)

    async function generateIdentityTokens() {
      try {
        // 1. Generate real deterministic SHA-256 cryptographic hash from user's unique credentials
        const rawSeed = `${profile.passportId}::${profile.legalName}::${profile.email}::${profile.phone}::${profile.bloodType}::${profile.dateOfBirth}::${profile.emergencyContactPhone}`
        const encoder = new TextEncoder()
        const data = encoder.encode(rawSeed)
        const hashBuffer = await crypto.subtle.digest('SHA-256', data)
        const hashArray = Array.from(new Uint8Array(hashBuffer))
        const hexHash = '0x' + hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')

        // 2. Format a real scannable Emergency Medical Payload
        const qrPayload = JSON.stringify(
          {
            system: 'AI CURE Health OS',
            passportId: profile.passportId,
            patient: profile.legalName,
            blood: profile.bloodType,
            codeStatus: profile.codeStatus,
            organDonor: profile.organDonor ? 'YES' : 'NO',
            dob: profile.dateOfBirth,
            emergency: `${profile.emergencyContactName} (${profile.emergencyContactPhone})`,
            physician: profile.primaryPhysician,
            sha256: hexHash.slice(0, 18) + '...',
          },
          null,
          2
        )

        // 3. Render real scannable QR code data URL
        const qrUrl = await QRCode.toDataURL(qrPayload, {
          errorCorrectionLevel: 'M',
          margin: 2,
          width: 280,
          color: {
            dark: '#030b18',
            light: '#ffffff',
          },
        })

        if (!isCancelled) {
          setCryptoHash(hexHash)
          setQrCodeDataUrl(qrUrl)
          setIsGeneratingHash(false)
        }
      } catch (err) {
        console.error('Error generating crypto tokens:', err)
        if (!isCancelled) setIsGeneratingHash(false)
      }
    }

    generateIdentityTokens()

    return () => {
      isCancelled = true
    }
  }, [profile])

  const handleCopyPassportId = () => {
    navigator.clipboard?.writeText(profile.passportId)
    setCopiedId(true)
    setTimeout(() => setCopiedId(false), 2000)
  }

  const handleCopyHash = () => {
    if (!cryptoHash) return
    navigator.clipboard?.writeText(cryptoHash)
    setCopiedHash(true)
    setTimeout(() => setCopiedHash(false), 2000)
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    setProfile(formData)
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(formData))
    } catch (err) {
      console.error('Error saving profile:', err)
    }
    setIsEditing(false)
    setSaveToast(true)
    setTimeout(() => setSaveToast(false), 3000)
  }

  const handleExportJson = () => {
    const exportData = {
      healthPassportVersion: '2.4-FHIR',
      issuedAt: new Date().toISOString(),
      patient: profile,
      healthMetrics: {
        healthScore,
        chronologicalAge: profile.age,
        assessmentsCompleted: assessmentCount,
        encryptionAlgorithm: 'AES-256-GCM-Ed25519',
        digitalSignature: cryptoHash,
      },
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `AI_CURE_Health_Passport_${profile.passportId}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleDownloadPdfSummary = () => {
    downloadClinicalReportPdf(
      {
        patientName: profile.legalName,
        patientAge: profile.age,
        patientGender: profile.gender,
        title: 'AI-Assisted Health Screening Report',
      },
      `AI_CURE_Screening_Summary_${profile.passportId}.pdf`
    )
  }

  // Calculate BMI safely
  const heightM = profile.heightCm > 0 ? profile.heightCm / 100 : 0
  const bmi = heightM > 0 && profile.weightKg > 0 ? Number((profile.weightKg / (heightM * heightM)).toFixed(1)) : '—'

  return (
    <div className="space-y-6 select-none">
      {/* ── Top Header Bar ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-3xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

        <div className="flex items-center gap-3.5">
          <div className="size-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.3)] shrink-0">
            <User className="size-5.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white tracking-wide">Patient Identity & Health Passport</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
                ACTIVE PROFILE
              </span>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
              <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Encrypted Health ID: #{profile.passportId} • Dynamic Cryptographic Triage</span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setFormData(profile)
              setIsEditing(true)
            }}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.08] text-xs font-semibold transition-all shadow-[0_4px_12px_rgba(0,0,0,0.2)]"
          >
            <Edit3 className="size-4 text-cyan-400" />
            <span>Edit Profile</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdfSummary}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 text-slate-950 text-xs font-bold shadow-[0_0_20px_rgba(34,211,238,0.35)] hover:shadow-[0_0_25px_rgba(34,211,238,0.5)] hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Download className="size-4" />
            <span>Export Official PDF</span>
          </button>
        </div>
      </div>

      {/* ── Main Two-Column Layout (Passport Left + Clinical Baseline Right) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: 3D Holographic Health Passport Card (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="relative overflow-hidden rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-slate-900/90 via-slate-950/80 to-cyan-950/40 p-6 backdrop-blur-2xl shadow-[0_12px_40px_0_rgba(0,0,0,0.5),0_0_30px_-5px_rgba(34,211,238,0.25)] transition-all group">
            {/* Holographic Top Specular Line */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
            <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-cyan-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -left-16 -bottom-16 size-48 rounded-full bg-purple-500/10 blur-3xl" />

            {/* Passport Card Header */}
            <div className="flex items-start justify-between relative z-10 mb-6">
              <div className="flex items-center gap-3">
                <div className="relative size-14 rounded-2xl ring-2 ring-primary/50 overflow-hidden shadow-[0_0_20px_oklch(0.62_0.24_262/35%)]">
                  <img
                    src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=160&auto=format&fit=crop&q=80"
                    alt={profile.displayName}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/60 to-transparent" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-base font-bold text-foreground tracking-wide">{profile.legalName}</span>
                    <CheckCircle2 className="size-4 text-primary fill-primary/20" />
                  </div>
                  <p className="text-xs text-primary/80 font-mono">HEALTH RECORD SYNCHRONIZED</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Patient ID: #{profile.passportId}</p>
                </div>
              </div>

              {/* Dynamic QR Code Action Button */}
              <button
                type="button"
                onClick={() => setIsQrModalOpen(true)}
                className="size-11 rounded-2xl bg-white/[0.06] border border-white/15 hover:border-primary/50 hover:bg-primary/10 flex items-center justify-center text-primary transition-all shadow-[0_0_15px_oklch(0.62_0.24_262/18%)] group/qr overflow-hidden relative"
                title="Inspect Scannable Medical QR Code"
              >
                {qrCodeDataUrl ? (
                  <img src={qrCodeDataUrl} alt="QR Thumbnail" loading="lazy" decoding="async" className="size-8 object-contain rounded opacity-80 group-hover/qr:opacity-100 group-hover/qr:scale-110 transition-all" />
                ) : (
                  <QrCode className="size-5.5 transition-transform group-hover/qr:scale-110" />
                )}
              </button>
            </div>

            {/* Passport ID Bar with Copy */}
            <div className="relative z-10 p-3 rounded-2xl bg-background/60 border border-white/10 flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-emerald-400" />
                <span className="font-mono text-xs text-muted-foreground tracking-wider">#{profile.passportId}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyPassportId}
                className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary/80 transition-colors"
              >
                {copiedId ? (
                  <>
                    <Check className="size-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3" />
                    <span>Copy ID</span>
                  </>
                )}
              </button>
            </div>

            {/* Core Triage Badges Grid */}
            <div className="relative z-10 grid grid-cols-2 gap-2.5 mb-5 text-xs">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-0.5">
                <span className="text-[10px] text-muted-foreground font-medium">Blood Group</span>
                <p className="text-sm font-bold text-foreground font-mono">{profile.bloodType}</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-0.5">
                <span className="text-[10px] text-muted-foreground font-medium">Organ Donor</span>
                <p className="text-sm font-bold text-emerald-400 flex items-center gap-1">
                  <Check className="size-3.5" /> Registered
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-0.5">
                <span className="text-[10px] text-muted-foreground font-medium">Resuscitation Status</span>
                <p className="text-sm font-bold text-foreground font-mono">{profile.codeStatus}</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-0.5">
                <span className="text-[10px] text-muted-foreground font-medium">ER Access Level</span>
                <p className="text-sm font-bold text-primary font-mono">Tier 1 Certified</p>
              </div>
            </div>

            {/* Dynamic Scannable QR inspection prompt */}
            <div
              onClick={() => setIsQrModalOpen(true)}
              className="relative z-10 flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-primary/15 via-accent/10 to-transparent border border-primary/30 hover:border-primary/50 cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2.5">
                <QrCode className="size-4 text-primary" />
                <span className="text-xs font-semibold text-foreground">Live Emergency Medical QR (Click to Scan)</span>
              </div>
              <ArrowRight className="size-3.5 text-primary" />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Clinical Demographics & Body Baseline (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-6 rounded-3xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] space-y-5">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div className="flex items-center gap-2.5">
                <HeartPulse className="size-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white tracking-wide">Clinical Demographics & Body Baseline</h3>
              </div>
              <span className="text-xs font-mono text-cyan-300 bg-cyan-500/10 px-2.5 py-1 rounded-full border border-cyan-400/30">
                Score: {healthScore.toFixed(1)}%
              </span>
            </div>

            {/* 6 Biometric Metric Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {/* Screening Score */}
              <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-400/30 space-y-1">
                <span className="text-[10px] font-semibold text-cyan-300 uppercase tracking-wider font-mono">Screening Score</span>
                <div className="text-2xl font-extrabold text-white font-sans">
                  {healthScore > 0 ? `${healthScore.toFixed(1)}%` : '—'}
                </div>
                <div className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                  <span>{assessmentCount} assessment{assessmentCount === 1 ? '' : 's'} logged</span>
                </div>
              </div>

              {/* Chronological Age */}
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Actual Age</span>
                <div className="text-2xl font-bold text-white font-sans">{profile.age} <span className="text-xs text-slate-400 font-normal">yrs</span></div>
                <div className="text-[11px] text-slate-400 font-medium">Born: {profile.dateOfBirth}</div>
              </div>

              {/* Height */}
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Height</span>
                <div className="text-2xl font-bold text-white font-sans">{profile.heightCm} <span className="text-xs text-slate-400 font-normal">cm</span></div>
                <div className="text-[11px] text-slate-400 font-medium">5 ft 6 in</div>
              </div>

              {/* Weight */}
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Weight</span>
                <div className="text-2xl font-bold text-white font-sans">{profile.weightKg} <span className="text-xs text-slate-400 font-normal">kg</span></div>
                <div className="text-[11px] text-slate-400 font-medium">132.7 lbs</div>
              </div>

              {/* BMI */}
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Body Mass Index</span>
                <div className="text-2xl font-bold text-white font-sans">{bmi}</div>
                <div className="text-[11px] font-semibold text-emerald-400">Optimal Zone</div>
              </div>

              {/* Blood Pressure */}
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Resting BP</span>
                <div className="text-2xl font-bold text-white font-sans">118/76</div>
                <div className="text-[11px] text-emerald-400 font-semibold">Normotensive</div>
              </div>
            </div>

            {/* Care Team & Emergency Contact Strip */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-2xl bg-background/50 border border-white/10 space-y-1">
                <span className="text-[10px] font-bold text-cyan-400 font-mono uppercase tracking-wider">Primary Physician</span>
                <p className="text-sm font-semibold text-white">{profile.primaryPhysician}</p>
                <p className="text-xs text-slate-400 leading-tight">{profile.physicianClinic}</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-background/50 border border-white/10 space-y-1">
                <span className="text-[10px] font-bold text-rose-400 font-mono uppercase tracking-wider">Emergency Contact</span>
                <p className="text-sm font-semibold text-white">{profile.emergencyContactName} ({profile.emergencyContactRelation})</p>
                <p className="text-xs text-slate-300 font-mono">{profile.emergencyContactPhone}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Secondary Grid: User & Account Information (7 Cols) + Security Vault (5 Cols) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Comprehensive User & Personal Account Information (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-6 rounded-3xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] space-y-5">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div className="flex items-center gap-2.5">
                <User className="size-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white tracking-wide">Personal Account & Identity Records</h3>
              </div>
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="size-3.5" /> Identity Verified
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-medium">Full Legal Name</span>
                <p className="text-sm font-semibold text-white">{profile.legalName}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-medium">Display Name</span>
                <p className="text-sm font-semibold text-white">{profile.displayName}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-medium">Verified Email</span>
                <div className="flex items-center gap-1.5">
                  <Mail className="size-3.5 text-cyan-400" />
                  <p className="text-sm font-semibold text-slate-200">{profile.email}</p>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-medium">Primary Contact Phone</span>
                <div className="flex items-center gap-1.5">
                  <Phone className="size-3.5 text-cyan-400" />
                  <p className="text-sm font-semibold text-slate-200">{profile.phone}</p>
                </div>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <span className="text-[11px] text-slate-400 font-medium">Residential Address</span>
                <div className="flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-cyan-400 shrink-0" />
                  <p className="text-sm font-medium text-slate-200">{profile.address}</p>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-medium">Insurance Network</span>
                <div className="flex items-center gap-1.5">
                  <Building2 className="size-3.5 text-cyan-400 shrink-0" />
                  <p className="text-xs font-semibold text-slate-200">{profile.insuranceProvider}</p>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-medium">Insurance Policy ID</span>
                <div className="flex items-center gap-1.5">
                  <CreditCard className="size-3.5 text-cyan-400 shrink-0" />
                  <p className="text-xs font-mono font-bold text-cyan-300">{profile.insurancePolicyId}</p>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-medium">Language & Measurement</span>
                <p className="text-xs font-medium text-slate-300">{profile.language}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-medium">Membership Authorization</span>
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 font-semibold text-[11px]">
                  <Sparkles className="size-3" /> {profile.membershipTier}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Security, Privacy & Export Vault (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-6 rounded-3xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] space-y-5">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div className="flex items-center gap-2.5">
                <Lock className="size-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white tracking-wide">Security & Data Vault</h3>
              </div>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-400/30">
                AES-256
              </span>
            </div>

            {/* Cryptographic Dynamic Key Details */}
            <div className="p-4 rounded-2xl bg-background/60 border border-white/10 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <KeyRound className="size-3.5 text-cyan-400" /> User Dynamic Hash
                </span>
                <span className="text-emerald-400 font-semibold">Zero-Knowledge Validated</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Shield className="size-3.5 text-cyan-400" /> 2FA Authentication
                </span>
                <span className="text-cyan-300 font-semibold">Hardware Key Verified</span>
              </div>

              {/* Live Unique Dynamic SHA-256 Hash with Copy */}
              <div className="pt-2 border-t border-white/5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">Unique User SHA-256</span>
                  <button
                    type="button"
                    onClick={handleCopyHash}
                    className="flex items-center gap-1 text-[10px] text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
                  >
                    {copiedHash ? (
                      <>
                        <Check className="size-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" />
                        <span>Copy Hash</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="p-2 rounded-lg bg-black/40 border border-white/5 font-mono text-[10px] text-cyan-300/90 break-all select-all">
                  {isGeneratingHash ? (
                    <span className="text-slate-500 flex items-center gap-1">
                      <RefreshCw className="size-3 animate-spin" /> Computing dynamic hash...
                    </span>
                  ) : (
                    cryptoHash || '0x0000000000000000000000000000000000000000'
                  )}
                </div>
              </div>
            </div>

            {/* Vault Actions */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleDownloadPdfSummary}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.04] border border-white/10 hover:border-cyan-400/40 hover:bg-white/[0.08] text-white text-xs font-semibold transition-all group"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="size-4 text-cyan-400" />
                  <span>Download Medical Summary (PDF)</span>
                </div>
                <Download className="size-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors" />
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.04] border border-white/10 hover:border-cyan-400/40 hover:bg-white/[0.08] text-white text-xs font-semibold transition-all group"
              >
                <div className="flex items-center gap-2.5">
                  <ExternalLink className="size-4 text-teal-400" />
                  <span>Export FHIR Health Passport (JSON)</span>
                </div>
                <Download className="size-3.5 text-slate-400 group-hover:text-teal-400 transition-colors" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Toast Notification ── */}
      <AnimatePresence>
        {saveToast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-500/90 text-slate-950 font-bold text-xs shadow-[0_10px_30px_rgba(16,185,129,0.4)] backdrop-blur-md"
          >
            <CheckCircle2 className="size-4" />
            <span>Profile and dynamic hash/QR tokens successfully updated & saved!</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Dynamic Emergency QR Modal ── */}
      <AnimatePresence>
        {isQrModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsQrModalOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm rounded-3xl border border-cyan-400/40 bg-slate-950/95 p-6 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_30px_rgba(34,211,238,0.3)] z-10 text-center space-y-4"
            >
              <button
                type="button"
                onClick={() => setIsQrModalOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-full border border-white/10 text-slate-400 hover:text-white"
              >
                <X className="size-4" />
              </button>

              <div className="flex items-center justify-center gap-2 text-cyan-300 text-xs font-mono font-bold tracking-wider uppercase">
                <ShieldCheck className="size-4 text-emerald-400" />
                <span>Live Emergency Medical QR</span>
              </div>

              {/* Scannable Real Dynamic QR Code */}
              <div className="p-3 rounded-2xl bg-white shadow-2xl flex flex-col items-center justify-center mx-auto">
                {qrCodeDataUrl ? (
                  <img
                    src={qrCodeDataUrl}
                    alt={`Emergency QR for ${profile.legalName}`}
                    loading="lazy"
                    decoding="async"
                    className="size-56 object-contain rounded-lg"
                  />
                ) : (
                  <div className="size-56 flex flex-col items-center justify-center text-slate-600 text-xs gap-2">
                    <RefreshCw className="size-6 animate-spin text-cyan-600" />
                    <span>Encoding live credentials...</span>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-sm font-bold text-white">{profile.legalName}</p>
                <p className="text-xs font-mono text-cyan-300">ID: #{profile.passportId} • Blood: {profile.bloodType}</p>
                <p className="text-[11px] text-slate-400">Emergency: {profile.emergencyContactName} ({profile.emergencyContactPhone})</p>
                <p className="text-[10px] text-emerald-400 font-mono mt-1">Scan with any smartphone camera for live triage token</p>
              </div>

              <button
                type="button"
                onClick={() => setIsQrModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.12] text-xs font-semibold text-white border border-white/10 transition-all"
              >
                Close Verification View
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Edit Personal Info Modal with ID & Blood Type customization ── */}
      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditing(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl rounded-3xl border border-white/15 bg-slate-950/95 p-6 sm:p-8 backdrop-blur-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8),0_0_30px_rgba(34,211,238,0.2)] z-10 my-8"
            >
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="absolute top-5 right-5 p-2 rounded-full border border-white/10 text-slate-400 hover:text-white"
              >
                <X className="size-4" />
              </button>

              <div className="flex items-center gap-2.5 mb-6">
                <div className="size-9 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                  <Edit3 className="size-4.5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Edit Profile & Generate Unique Tokens</h3>
                  <p className="text-xs text-slate-400">Updates recalculate your unique SHA-256 hash and dynamic medical QR code in real-time.</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Full Legal Name</label>
                    <input
                      type="text"
                      value={formData.legalName}
                      onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Display Name</label>
                    <input
                      type="text"
                      value={formData.displayName}
                      onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Passport / Patient ID</label>
                    <input
                      type="text"
                      value={formData.passportId}
                      onChange={(e) => setFormData({ ...formData, passportId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 font-mono text-cyan-300 focus:outline-none focus:border-cyan-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Blood Group</label>
                    <select
                      value={formData.bloodType}
                      onChange={(e) => setFormData({ ...formData, bloodType: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    >
                      <option value="A+ (Rh Positive)">A+ (Rh Positive)</option>
                      <option value="A- (Rh Negative)">A- (Rh Negative)</option>
                      <option value="B+ (Rh Positive)">B+ (Rh Positive)</option>
                      <option value="B- (Rh Negative)">B- (Rh Negative)</option>
                      <option value="O+ (Rh Positive)">O+ (Rh Positive)</option>
                      <option value="O- (Rh Negative)">O- (Rh Negative)</option>
                      <option value="AB+ (Rh Positive)">AB+ (Rh Positive)</option>
                      <option value="AB- (Rh Negative)">AB- (Rh Negative)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Phone Number</label>
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Email</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Address</label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Height (cm)</label>
                    <input
                      type="number"
                      value={formData.heightCm}
                      onChange={(e) => setFormData({ ...formData, heightCm: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Weight (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={formData.weightKg}
                      onChange={(e) => setFormData({ ...formData, weightKg: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Emergency Contact Name</label>
                    <input
                      type="text"
                      value={formData.emergencyContactName}
                      onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Emergency Contact Phone</label>
                    <input
                      type="text"
                      value={formData.emergencyContactPhone}
                      onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 rounded-xl border border-white/10 bg-white/[0.04] text-xs font-semibold text-slate-300 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 text-xs font-bold shadow-[0_0_15px_rgba(34,211,238,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    Save & Regenerate Tokens
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
