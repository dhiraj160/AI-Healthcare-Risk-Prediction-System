'use client'

import React, { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  FileText,
  Download,
  Printer,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Sparkles,
  QrCode,
  Hexagon,
  Activity,
  HeartPulse,
  Share2,
  ExternalLink,
  ChevronRight,
  Eye,
  X,
  Stethoscope,
  Clock,
  ArrowDownToLine,
  Lock,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  downloadClinicalReportPdf,
  generateClinicalReportPdf,
  storedReportToPdfData,
  ClinicalReportData,
} from '@/lib/pdf-report-generator'
import { useHealthStore, clearHealthStore, type StoredReport } from '@/lib/health-store'
import { useUserProfile } from '@/lib/user-profile'

interface ClinicalReportItem {
  id: string
  reportNumber: string
  title: string
  category: string
  date: string
  timestamp: string
  score: number
  doctor: string
  status: 'Certified' | 'Signed' | 'Archived'
  badgeColor: string
  summary: string
  data: Partial<ClinicalReportData>
  rawReport?: StoredReport
}

const CLINICAL_REPORTS: ClinicalReportItem[] = []

function formatDiseaseLabel(raw?: string | null): string {
  if (!raw) return 'Assessment Result Unavailable'
  const map: Record<string, string> = {
    diabetes: 'Diabetes',
    heart: 'Heart Disease',
    hypertension: 'Hypertension',
    kidney: 'Kidney Disease',
    liver: 'Liver Disease',
    obesity: 'Obesity',
  }
  const key = raw.toLowerCase().trim()
  return map[key] || raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function getRiskBadgeStyle(level?: string | null): string {
  const norm = (level || '').toLowerCase()
  if (norm.includes('high') || norm.includes('elevated')) {
    return 'text-rose-300 border-rose-400/40 bg-rose-500/15'
  }
  if (norm.includes('mod')) {
    return 'text-amber-300 border-amber-400/40 bg-amber-500/15'
  }
  if (norm.includes('low')) {
    return 'text-emerald-300 border-emerald-400/40 bg-emerald-500/15'
  }
  return 'text-muted-foreground border-white/15 bg-white/5'
}

export function ClinicalReportsView() {
  const { reports } = useHealthStore()
  const { profile: userProfile } = useUserProfile()
  const { profile: authProfile } = useUserProfile()

  const allReports: ClinicalReportItem[] = useMemo(() => {
    const customReports: ClinicalReportItem[] = reports
      .filter((r) => !CLINICAL_REPORTS.some((c) => c.id === r.id))
      .map((r) => ({
        id: r.id,
        reportNumber: r.reportNumber,
        title: r.title,
        category: r.category || 'Multi-Disease Health Screening',
        date: r.date === 'Just now' ? 'Today' : r.date,
        timestamp: r.generatedAt
          ? new Date(r.generatedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
          : 'Recent',
        score: r.score,
        doctor: 'AI Generated – Pending Clinical Review',
        status: 'Certified' as const,
        badgeColor: getRiskBadgeStyle(r.primaryDisease ? r.riskLevel : null),
        summary: r.summary || 'AI-assisted health screening summary.',
        data: storedReportToPdfData(r),
        rawReport: r,
      }))
    return customReports
  }, [reports])

  const [selectedReport, setSelectedReport] = useState<ClinicalReportItem | null>(allReports[0] ?? null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [downloadSuccess, setDownloadSuccess] = useState(false)
  const [previewModalOpen, setPreviewModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'summary' | 'biomarkers' | 'shap' | 'signoff'>('summary')

  React.useEffect(() => {
    if (allReports.length === 0) {
      setSelectedReport(null)
    } else if (!selectedReport || !allReports.some((r) => r.id === selectedReport.id)) {
      setSelectedReport(allReports[0])
    }
  }, [allReports, selectedReport])

  const handleDownloadPdf = (reportItem: ClinicalReportItem) => {
    setIsGenerating(true)
    setDownloadSuccess(false)

    setTimeout(() => {
      try {
        downloadClinicalReportPdf(
          {
            ...reportItem.data,
            patientName: reportItem.data.patientName || userProfile.name || undefined,
          },
          `AI_CURE_Screening_Report_${reportItem.reportNumber.replace('#', '')}.pdf`
        )
        setDownloadSuccess(true)
        setTimeout(() => setDownloadSuccess(false), 4000)
      } catch (err) {
        console.error('PDF generation error:', err)
      } finally {
        setIsGenerating(false)
      }
    }, 600)
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="space-y-6 select-none">
      {/* ── Top Header Bar ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-3xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

        <div className="flex items-center gap-3.5">
          <div className="size-11 rounded-2xl bg-primary/15 border border-primary/40 flex items-center justify-center text-primary shadow-[0_0_15px_oklch(0.62_0.24_262/28%)] shrink-0">
            <FileText className="size-5.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-foreground tracking-wide">AI Screening Reports & Archive</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-amber-500/15 border border-amber-400/30 text-amber-300">
                PENDING CLINICAL REVIEW
              </span>
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
              <span className="size-2 rounded-full bg-primary animate-pulse" />
              <span>AI-Assisted Health Screening History • Patient-Reported Assessment Archive</span>
            </p>
          </div>
        </div>

        {/* Primary PDF Download Action */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={!selectedReport}
            onClick={() => selectedReport && setPreviewModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-white/10 bg-white/[0.04] text-muted-foreground hover:text-foreground hover:bg-white/[0.08] text-xs font-semibold transition-all disabled:opacity-40 disabled:pointer-events-none"
            title="Inspect Interactive Print Layout"
          >
            <Eye className="size-4 text-primary" />
            <span className="hidden sm:inline">Preview & Print</span>
          </button>

          <button
            type="button"
            onClick={() => selectedReport && handleDownloadPdf(selectedReport)}
            disabled={isGenerating || !selectedReport}
            className={cn(
              'flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-lg active:scale-95 group disabled:opacity-40 disabled:pointer-events-none',
              downloadSuccess
                ? 'bg-emerald-500 text-slate-950 shadow-[0_0_20px_rgba(52,211,153,0.5)]'
                : 'bg-gradient-to-r from-primary to-accent hover:opacity-90 text-primary-foreground shadow-[0_0_20px_oklch(0.62_0.24_262/40%)]'
            )}
          >
            {isGenerating ? (
              <>
                <span className="size-4 rounded-full border-2 border-slate-950 border-t-transparent animate-spin" />
                <span>Compiling Official PDF...</span>
              </>
            ) : downloadSuccess ? (
              <>
                <CheckCircle2 className="size-4 text-slate-950" />
                <span>PDF Downloaded!</span>
              </>
            ) : (
              <>
                <ArrowDownToLine className="size-4 transition-transform group-hover:translate-y-0.5" />
                <span>Download Official Clinical PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Main Workspace Grid: Left Reports List & Passport + Right Live Document Canvas ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Report Archive Cards + Digital Health Passport (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-bold text-foreground tracking-wide flex items-center gap-2">
              <Calendar className="size-4 text-primary" />
              <span>Screening History ({allReports.length})</span>
            </h3>
            {allReports.length > 0 && (
              <button
                type="button"
                onClick={() => clearHealthStore()}
                className="text-[11px] font-mono text-rose-400 hover:text-rose-300 transition-colors"
              >
                Clear History
              </button>
            )}
          </div>

          {/* Clinical Reports List */}
          <div className="space-y-3">
            {allReports.length === 0 ? (
              <div className="rounded-2xl p-6 border border-white/10 bg-background/60 text-center space-y-2">
                <p className="text-sm font-semibold text-foreground">No clinical reports in archive</p>
                <p className="text-xs text-muted-foreground">Complete a health assessment to generate your first certified clinical report.</p>
              </div>
            ) : allReports.map((rep) => {
              const isSelected = selectedReport?.id === rep.id

              return (
                <motion.div
                  key={rep.id}
                  onClick={() => setSelectedReport(rep)}
                  whileHover={{ y: -2 }}
                  className={cn(
                    'relative overflow-hidden rounded-2xl p-4 border transition-all duration-300 cursor-pointer group',
                    isSelected
                      ? 'bg-background/80 border-primary/60 shadow-[0_8px_32px_0_oklch(0.62_0.24_262/25%),inset_0_1px_1px_rgba(255,255,255,0.15)] ring-1 ring-primary/40'
                      : 'bg-background/60 border-white/10 hover:border-primary/40 hover:bg-background/75 shadow-[0_4px_20px_rgba(0,0,0,0.3)]'
                  )}
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-primary font-bold">{rep.reportNumber}</span>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-[10px] text-muted-foreground font-mono">{rep.date}</span>
                      </div>
                      <h4 className="text-sm font-bold text-foreground leading-tight group-hover:text-primary transition-colors mt-0.5">
                        {rep.title}
                      </h4>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{rep.category}</p>
                    </div>

                    <div className="text-right shrink-0">
                      {rep.rawReport?.primaryDisease ? (
                        <>
                          <span className={cn('inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border', rep.badgeColor)}>
                            {rep.rawReport.riskLevel || 'Screened'} Risk
                          </span>
                          <p className="text-[10px] font-mono text-muted-foreground mt-1">
                            {formatDiseaseLabel(rep.rawReport.primaryDisease)}
                          </p>
                        </>
                      ) : (
                        <span className="text-[10px] font-mono text-muted-foreground">Unavailable</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-300/90 mb-2">
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/10">
                      {rep.rawReport?.patientName || userProfile.name || 'Patient'}
                    </span>
                    {typeof rep.rawReport?.patientAge === 'number' && (
                      <span className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/10">
                        Age {rep.rawReport.patientAge}
                      </span>
                    )}
                    {typeof rep.rawReport?.patientHeightCm === 'number' && (
                      <span className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/10">
                        {rep.rawReport.patientHeightCm} cm
                      </span>
                    )}
                    {typeof rep.rawReport?.patientWeightKg === 'number' && (
                      <span className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/10">
                        {rep.rawReport.patientWeightKg} kg
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-300/90 leading-relaxed line-clamp-2 my-2 p-2 rounded-xl bg-white/[0.02] border border-white/5">
                    {rep.summary}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[11px] text-slate-400">
                    <span className="truncate max-w-[200px] text-muted-foreground">
                      {rep.rawReport?.modelVersion || 'AI Screening Engine'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDownloadPdf(rep)
                      }}
                      className="flex items-center gap-1 text-cyan-400 font-semibold hover:text-cyan-300"
                    >
                      <Download className="size-3" />
                      <span>Export PDF</span>
                    </button>
                  </div>
                </motion.div>
              )
            })}
          </div>

          {/* Digital Health Passport Card */}
          <div className="p-4 rounded-2xl border border-primary/30 bg-gradient-to-b from-primary/15 to-background/60 backdrop-blur-xl shadow-[0_8px_30px_oklch(0.62_0.24_262/15%)] relative overflow-hidden space-y-3">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-primary/20 border border-primary/40 flex items-center justify-center text-primary shadow-[0_0_12px_oklch(0.62_0.24_262/25%)]">
                  <ShieldCheck className="size-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">Patient Screening Profile</h4>
                  <p className="text-[10px] font-mono text-primary">
                    {authProfile.name || 'Self-Assessment Patient'}
                  </p>
                </div>
              </div>
              <div className="size-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-foreground">
                <QrCode className="size-6 text-primary" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[10px] text-slate-400 block">Age / Gender</span>
                <span className="font-bold text-white font-mono">
                  {authProfile.age ?? 'Not set'} / {authProfile.gender || 'Not set'}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-white/[0.03] border border-white/5">
                <span className="text-[10px] text-slate-400 block">Saved Reports</span>
                <span className="font-bold text-emerald-400 font-mono">{allReports.length}</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-white/10">
              <span className="flex items-center gap-1 text-primary font-bold">
                <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                AI Generated – Pending Clinical Review
              </span>
              <span>AI Screening</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Official Clinical Report Document Canvas (7 Cols) */}
        {!selectedReport ? (
          <div className="lg:col-span-7 rounded-3xl border border-white/15 bg-background/60 backdrop-blur-2xl p-10 shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] flex flex-col items-center justify-center text-center space-y-3 min-h-[320px]">
            <FileText className="size-10 text-primary/60" />
            <h3 className="text-base font-bold text-foreground">No Report Selected</h3>
            <p className="text-xs text-muted-foreground max-w-sm">
              Your report history has been cleared. Run a new health assessment to generate and inspect a clinical report.
            </p>
          </div>
        ) : (
          <div className="lg:col-span-7 rounded-3xl border border-white/15 bg-background/60 backdrop-blur-2xl p-6 shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] relative overflow-hidden space-y-5">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

            {/* ── Official Letterhead & Company Emblem ── */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="relative size-12 rounded-2xl bg-primary/15 border border-primary/40 flex items-center justify-center text-primary shadow-[0_0_20px_oklch(0.62_0.24_262/25%)] shrink-0">
                  <Hexagon className="size-8 text-primary" strokeWidth={1.5} />
                  <Activity className="size-4 text-primary absolute animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-extrabold text-foreground tracking-widest">AI CURE</h3>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-primary/20 text-primary border border-primary/30">
                      {selectedReport.rawReport?.modelVersion || 'SCREENING'}
                    </span>
                  </div>
                  <p className="text-[11px] text-primary font-mono font-semibold">AI-ASSISTED HEALTH SCREENING REPORT</p>
                  <p className="text-[9px] text-muted-foreground font-mono">Informational Decision Support • Not a Medical Diagnosis</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-background/70 border border-white/10 text-right font-mono text-[11px] shrink-0">
                <p className="text-muted-foreground">REPORT ID: <strong className="text-foreground">{selectedReport.reportNumber}</strong></p>
                <p className="text-muted-foreground">DATE: <strong className="text-foreground">{selectedReport.date}</strong></p>
                <p className="text-amber-400 font-bold flex items-center justify-end gap-1 mt-0.5">
                  <span className="size-1.5 rounded-full bg-amber-400" />
                  AI GENERATED – PENDING REVIEW
                </p>
              </div>
            </div>

            {/* ── Patient Information & Assessment Metadata ── */}
            <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 text-xs space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-[10px] text-muted-foreground font-mono uppercase block">Patient</span>
                  <span className="text-sm font-bold text-foreground">
                    {selectedReport.rawReport?.patientName || userProfile.name || 'Self-Assessment Patient'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground font-mono uppercase block">Age / Gender</span>
                  <span className="text-sm font-semibold text-foreground/90">
                    {selectedReport.rawReport?.patientAge ?? 'Not provided'} / {selectedReport.rawReport?.patientGender || 'Not provided'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground font-mono uppercase block">Height / Weight</span>
                  <span className="text-sm font-semibold text-foreground/90">
                    {selectedReport.rawReport?.patientHeightCm ? `${selectedReport.rawReport.patientHeightCm} cm` : 'Not provided'} / {selectedReport.rawReport?.patientWeightKg ? `${selectedReport.rawReport.patientWeightKg} kg` : 'Not provided'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground font-mono uppercase block">Assessment Type</span>
                  <span className="text-sm font-semibold text-primary font-mono">{selectedReport.category}</span>
                </div>
              </div>
            </div>

            {/* ── 3 Patient-Focused Summary Cards ── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-2xl bg-background/70 border border-primary/30 text-center">
                <span className="text-[10px] text-muted-foreground font-mono uppercase">Predicted Condition</span>
                <p className="text-base font-bold text-foreground mt-0.5">
                  {selectedReport.rawReport?.primaryDisease
                    ? formatDiseaseLabel(selectedReport.rawReport.primaryDisease)
                    : 'Assessment Result Unavailable'}
                </p>
                {selectedReport.rawReport?.primaryDisease && (
                  <span className={cn('inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border', selectedReport.badgeColor)}>
                    {selectedReport.rawReport.riskLevel} Risk
                  </span>
                )}
              </div>

              <div className="p-3 rounded-2xl bg-background/70 border border-white/10 text-center">
                <span className="text-[10px] text-muted-foreground font-mono uppercase">Model Score</span>
                <p className="text-xl font-bold font-mono text-primary mt-0.5">
                  {typeof selectedReport.rawReport?.rawModelScore === 'number'
                    ? selectedReport.rawReport.rawModelScore.toFixed(2)
                    : 'Not available'}
                </p>
                <span className="text-[9px] text-muted-foreground font-mono">
                  {selectedReport.rawReport?.modelVersion || 'Model version unavailable'}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-background/70 border border-white/10 text-center">
                <span className="text-[10px] text-muted-foreground font-mono uppercase">Reported Symptoms</span>
                <p className="text-xl font-bold font-mono text-foreground mt-0.5">
                  {selectedReport.rawReport?.reportedSymptoms?.length ?? 0}
                </p>
                <span className="text-[9px] text-muted-foreground font-mono">
                  {selectedReport.rawReport?.dataSource === 'flask-ml-engine' ? 'ML Pipeline' : 'Self-Reported'}
                </span>
              </div>
            </div>

            {/* ── Document Section Navigation Tabs ── */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-background/70 border border-white/10 text-xs">
              {[
                { id: 'summary', label: 'Prediction & Overview' },
                { id: 'shap', label: 'Explanation & Next Steps' },
                { id: 'signoff', label: 'Doctor Summary & Info' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    'flex-1 py-1.5 rounded-lg font-semibold transition-all text-center',
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-primary/25 to-accent/25 text-foreground border border-primary/40 shadow-[0_0_10px_oklch(0.62_0.24_262/25%)]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab 1: Prediction & Patient Assessment Overview */}
            {activeTab === 'summary' && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] space-y-2">
                  <p className="font-bold text-foreground uppercase text-[10px] font-mono">AI Disease Prediction Results</p>
                  {selectedReport.rawReport?.primaryDisease ? (
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.03] border border-white/5">
                      <div>
                        <p className="font-bold text-foreground">{formatDiseaseLabel(selectedReport.rawReport.primaryDisease)}</p>
                        <p className="text-[11px] text-muted-foreground">
                          Model Score: {typeof selectedReport.rawReport.rawModelScore === 'number' ? selectedReport.rawReport.rawModelScore.toFixed(2) : 'Not available'}
                        </p>
                      </div>
                      <span className={cn('px-2.5 py-1 rounded-full text-[10px] font-bold border', selectedReport.badgeColor)}>
                        {selectedReport.rawReport.riskLevel} Risk
                      </span>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">Assessment Result Unavailable</p>
                  )}
                </div>

                <div className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] space-y-2">
                  <p className="font-bold text-foreground uppercase text-[10px] font-mono">Patient Assessment Overview</p>
                  <div className="space-y-1.5">
                    <div className="flex justify-between gap-4 py-1 border-b border-white/5">
                      <span className="text-muted-foreground">Reported Symptoms</span>
                      <span className="text-foreground text-right">
                        {selectedReport.rawReport?.reportedSymptoms?.length
                          ? selectedReport.rawReport.reportedSymptoms.join(', ')
                          : 'Not provided'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 py-1 border-b border-white/5">
                      <span className="text-muted-foreground">Symptom Duration</span>
                      <span className="text-foreground text-right">
                        {selectedReport.rawReport?.symptomDurations && Object.keys(selectedReport.rawReport.symptomDurations).length > 0
                          ? Object.entries(selectedReport.rawReport.symptomDurations).map(([k, v]) => `${k}: ${v}d`).join(', ')
                          : 'Not provided'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 py-1">
                      <span className="text-muted-foreground">Lifestyle</span>
                      <span className="text-foreground text-right">
                        {selectedReport.rawReport?.lifestyle
                          ? `${selectedReport.rawReport.lifestyle.physicalActivity || 'N/A'} • Sleep ${selectedReport.rawReport.lifestyle.sleepHours ?? 'N/A'}h`
                          : 'Not provided'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Explanation & Next Steps */}
            {activeTab === 'shap' && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/30 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-primary">
                    <Sparkles className="size-4" />
                    <span>What Influenced Your Assessment?</span>
                  </div>
                  <div className="space-y-1.5 text-[11px] text-foreground/90">
                    {selectedReport.rawReport?.shapExplainability?.length ? (
                      selectedReport.rawReport.shapExplainability.slice(0, 4).map((f, i) => (
                        <p key={i}>• <strong>{f.feature}:</strong> {f.description}</p>
                      ))
                    ) : (
                      <p className="text-muted-foreground">No factor attributions returned for this session.</p>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-1.5 text-foreground/85">
                  <span className="font-bold text-foreground block">Your Recommended Next Steps</span>
                  {selectedReport.rawReport?.recommendations?.length ? (
                    selectedReport.rawReport.recommendations.map((rec, i) => (
                      <p key={i}>• {rec}</p>
                    ))
                  ) : (
                    <p>• Consult a qualified healthcare professional to review your screening results.</p>
                  )}
                </div>
              </div>
            )}

            {/* Tab 3: Doctor Summary & Report Info */}
            {activeTab === 'signoff' && (
              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-xl bg-background/70 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground text-sm">Summary for Your Doctor</span>
                    <span className="text-[10px] font-mono text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded bg-amber-500/10">
                      AI GENERATED – PENDING CLINICAL REVIEW
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    <strong>AI Screening Result:</strong>{' '}
                    {selectedReport.rawReport?.primaryDisease
                      ? `${formatDiseaseLabel(selectedReport.rawReport.primaryDisease)} (${selectedReport.rawReport.riskLevel} Risk)`
                      : 'Assessment Result Unavailable'}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    <strong>Reported Symptoms:</strong>{' '}
                    {selectedReport.rawReport?.reportedSymptoms?.join(', ') || 'Not provided'}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-200 leading-relaxed">
                  <strong>Medical Disclaimer:</strong> This report provides AI-assisted health screening information based on the data supplied by the patient. It is not a confirmed medical diagnosis and should not replace professional medical evaluation.
                </div>
              </div>
            )}

            {/* ── Document Footer & Fast Action Bar ── */}
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-slate-400 font-mono text-[11px]">
                Ready for Export • Format: Standard Medical A4 PDF
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.08] transition-all font-semibold"
                >
                  <Printer className="size-3.5 text-cyan-400" />
                  <span>Print Document</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadPdf(selectedReport)}
                  disabled={isGenerating}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition-all shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                >
                  <Download className="size-3.5" />
                  <span>{isGenerating ? 'Exporting...' : 'Export PDF'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Printable / Interactive PDF Inspection Modal ── */}
      <AnimatePresence>
        {previewModalOpen && selectedReport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewModalOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-white/20 bg-slate-950/95 p-6 backdrop-blur-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8),0_0_30px_rgba(34,211,238,0.25)] z-10 space-y-5"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                    <FileText className="size-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Screening PDF Print Preview</h3>
                    <p className="text-xs text-primary font-mono">{selectedReport.reportNumber} • {selectedReport.date}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewModalOpen(false)}
                  className="p-1.5 rounded-full border border-white/10 text-slate-400 hover:text-white"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* The Realistic PDF Preview Canvas */}
              <div className="p-6 rounded-2xl bg-white text-slate-900 shadow-2xl space-y-4 font-sans select-text">
                {/* PDF Header with Company Symbol */}
                <div className="flex items-center justify-between pb-3 border-b-2 border-teal-600">
                  <div className="flex items-center gap-3">
                    <div className="size-10 rounded-xl bg-teal-600 flex items-center justify-center text-white font-bold text-xl shadow-md">
                      +
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-slate-900 tracking-wider">AI CURE</h2>
                      <p className="text-[10px] font-bold text-teal-700 tracking-wide font-mono">
                        AI-ASSISTED HEALTH SCREENING REPORT
                      </p>
                      <p className="text-[8px] text-slate-500 font-mono">Patient-Friendly Screening Summary • Informational Decision Support</p>
                    </div>
                  </div>
                  <div className="text-right text-[10px] font-mono">
                    <p><strong>REPORT:</strong> {selectedReport.reportNumber}</p>
                    <p><strong>DATE:</strong> {selectedReport.date}</p>
                    <p className="text-amber-700 font-bold">AI GENERATED – PENDING REVIEW</p>
                  </div>
                </div>

                {/* Patient & Assessment Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs">
                  <div><strong>Patient:</strong> {selectedReport.rawReport?.patientName || userProfile.name || 'Self-Assessment Patient'}</div>
                  <div><strong>Age / Gender:</strong> {selectedReport.rawReport?.patientAge ?? 'Not provided'} / {selectedReport.rawReport?.patientGender || 'Not provided'}</div>
                  <div><strong>Height / Weight:</strong> {selectedReport.rawReport?.patientHeightCm ? `${selectedReport.rawReport.patientHeightCm} cm` : 'Not provided'} / {selectedReport.rawReport?.patientWeightKg ? `${selectedReport.rawReport.patientWeightKg} kg` : 'Not provided'}</div>
                  <div><strong>Type:</strong> {selectedReport.category}</div>
                </div>

                {/* Screening Result */}
                <div className="p-3 rounded-lg border border-sky-200 bg-white flex items-center justify-between text-xs">
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase">Predicted Condition</p>
                    <p className="text-base font-black text-slate-900">
                      {selectedReport.rawReport?.primaryDisease
                        ? formatDiseaseLabel(selectedReport.rawReport.primaryDisease)
                        : 'Assessment Result Unavailable'}
                    </p>
                  </div>
                  {selectedReport.rawReport?.primaryDisease && (
                    <div className="text-right">
                      <span className="px-2.5 py-1 rounded-full bg-teal-100 text-teal-800 font-bold text-[11px]">
                        {selectedReport.rawReport.riskLevel} Risk
                      </span>
                      <p className="text-[10px] text-slate-500 font-mono mt-1">
                        Score: {typeof selectedReport.rawReport.rawModelScore === 'number' ? selectedReport.rawReport.rawModelScore.toFixed(2) : 'Not available'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Reported Symptoms & Recommendations */}
                <div className="text-xs space-y-2">
                  <div className="p-2.5 bg-slate-50 border rounded-lg">
                    <p className="font-bold text-slate-800 text-[11px]">Reported Symptoms:</p>
                    <p className="text-slate-600">{selectedReport.rawReport?.reportedSymptoms?.join(', ') || 'Not provided'}</p>
                  </div>
                  <div className="p-2.5 bg-slate-50 border rounded-lg">
                    <p className="font-bold text-slate-800 text-[11px]">Recommended Next Steps:</p>
                    <p className="text-slate-600">{selectedReport.rawReport?.recommendations?.[0] || 'Consult a qualified healthcare professional for evaluation.'}</p>
                  </div>
                </div>

                {/* Disclaimer */}
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-[10px] text-amber-900">
                  <strong>MEDICAL DISCLAIMER:</strong> This report provides AI-assisted health screening information based on the data supplied by the patient. It is not a confirmed medical diagnosis.
                </div>
              </div>

              {/* Modal Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-2"
                >
                  <Printer className="size-4" /> Print Document
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-slate-300 hover:bg-white/5"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleDownloadPdf(selectedReport)
                      setPreviewModalOpen(false)
                    }}
                    className="px-5 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs hover:bg-cyan-400 transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                  >
                    <Download className="size-4" /> Download Official PDF
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

