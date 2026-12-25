'use client'

import React from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  X,
  HeartPulse,
  FileText,
  ShieldCheck,
  Calendar,
  Sparkles,
  Download,
  Share2,
  CheckCircle2,
  AlertCircle,
  Activity,
  Droplets,
} from 'lucide-react'
import { downloadClinicalReportPdf, storedReportToPdfData } from '@/lib/pdf-report-generator'
import { useHealthStore } from '@/lib/health-store'

export type ModalType = 'health-score' | 'assessments' | 'risk-matrix' | 'report-detail' | 'hydration-guide' | null

interface ExpandedCardModalProps {
  type: ModalType
  data?: any
  onClose: () => void
}

export function ExpandedCardModal({ type, data, onClose }: ExpandedCardModalProps) {
  const { assessmentCount, assessments, healthScore } = useHealthStore()
  if (!type) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-slate-950/80 p-6 sm:p-8 backdrop-blur-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7),0_0_30px_rgba(34,211,238,0.2)] z-10 my-8"
        >
          {/* Top liquid specular highlight */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
          <div className="pointer-events-none absolute -right-20 -top-20 size-60 rounded-full bg-cyan-500/15 blur-3xl" />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full border border-white/10 bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all"
            aria-label="Close modal"
          >
            <X className="size-4.5" />
          </button>

          {/* Modal Content Switch */}
          {type === 'health-score' && (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.4)]">
                  <HeartPulse className="size-6 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-wide">Health Score Deep-Dive</h3>
                  <p className="text-xs text-cyan-300/80 font-mono">CLINICAL BIOMARKER STABILITY // {healthScore.toFixed(1)}%</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Heart Rate Variability', val: '68 ms', status: 'Optimal' },
                  { label: 'Resting Heart Rate', val: '58 bpm', status: 'Excellent' },
                  { label: 'Blood Oxygen (SpO2)', val: '99%', status: 'Peak' },
                  { label: 'Metabolic Stability', val: '96%', status: 'Balanced' },
                ].map((item) => (
                  <div key={item.label} className="p-3.5 rounded-xl border border-white/10 bg-white/[0.03] backdrop-blur-md">
                    <p className="text-[11px] text-slate-400 font-medium">{item.label}</p>
                    <p className="text-lg font-bold text-white mt-1 font-mono">{item.val}</p>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 mt-1">
                      <CheckCircle2 className="size-3" /> {item.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-2xl border border-cyan-500/20 bg-cyan-950/20 backdrop-blur-md space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                  <Sparkles className="size-4" />
                  <span>AI Predictive Insights</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Your cardiovascular and metabolic parameters are functioning in the top 3rd percentile for your demographic. Maintaining your current hydration and sleep intervals will sustain this score over the upcoming 30 days.
                </p>
              </div>
            </div>
          )}

          {type === 'assessments' && (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-2xl bg-primary/20 border border-primary/40 flex items-center justify-center text-primary shadow-[0_0_20px_oklch(0.62_0.24_262/40%)]">
                  <FileText className="size-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-wide">Assessment History</h3>
                  <p className="text-xs text-primary/80 font-mono">{assessmentCount} COMPLETED SESSIONS VERIFIED</p>
                </div>
              </div>

              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {assessments.length === 0 ? (
                  <div className="p-6 rounded-xl border border-white/10 bg-white/[0.02] text-center space-y-1">
                    <p className="text-sm font-semibold text-white">No assessments completed yet</p>
                    <p className="text-xs text-slate-400">Run a new health scan to record your first session.</p>
                  </div>
                ) : assessments.map((a, i) => (
                  <div key={a.id || i} className="flex items-center justify-between p-3.5 rounded-xl border border-white/10 bg-white/[0.03]">
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-white">Clinical Assessment #{assessments.length - i}</p>
                      <p className="text-xs text-slate-400">{a.date} • {a.timestamp}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono text-cyan-400 font-semibold">{a.riskLevel} Risk ({a.riskScore}%)</span>
                      <p className="text-[10px] text-emerald-400 font-mono">Score: {a.healthScore.toFixed(1)}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {type === 'risk-matrix' && (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-2xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-300 shadow-[0_0_20px_rgba(45,212,191,0.4)]">
                  <ShieldCheck className="size-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-wide">Full Biomarker Risk Matrix</h3>
                  <p className="text-xs text-teal-300/80 font-mono">MULTI-FACTOR HEALTH EVALUATION</p>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  { label: 'Cardiovascular Risk', score: 'Low (12%)', pct: 12, color: 'bg-teal-400' },
                  { label: 'Metabolic Disruption Risk', score: 'Low (9%)', pct: 9, color: 'bg-cyan-400' },
                  { label: 'Inflammatory Stress Index', score: 'Minimal (6%)', pct: 6, color: 'bg-emerald-400' },
                  { label: 'Chronic Sleep Deficit', score: 'Low (14%)', pct: 14, color: 'bg-blue-400' },
                ].map((item) => (
                  <div key={item.label} className="p-3 rounded-xl border border-white/10 bg-white/[0.02] space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-white">{item.label}</span>
                      <span className="font-mono text-cyan-300 font-bold">{item.score}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct * 2}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {type === 'report-detail' && (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-2xl bg-blue-500/20 border border-blue-400/40 flex items-center justify-center text-blue-300 shadow-[0_0_20px_rgba(59,130,246,0.4)]">
                  <Activity className="size-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-wide">
                    {data?.title || 'AI-Assisted Health Screening Report'}
                  </h3>
                  <p className="text-xs text-primary font-mono">
                    REPORT ID: {data?.reportNumber || data?.id || 'AIC-SCREENING'} • ISSUED {data?.date || 'Today'}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-white/10 bg-white/[0.03] space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Predicted Condition:</span>
                  <span className="font-semibold text-white">
                    {data?.primaryDisease || 'Assessment Result Unavailable'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Risk Category:</span>
                  <span className="font-semibold text-primary">
                    {data?.primaryDisease ? `${data?.riskLevel || 'Screened'} Risk` : 'Unavailable'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Reported Symptoms:</span>
                  <span className="font-semibold text-slate-200">
                    {Array.isArray(data?.reportedSymptoms) && data.reportedSymptoms.length > 0
                      ? data.reportedSymptoms.join(', ')
                      : 'Not provided'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Report Status:</span>
                  <span className="font-semibold text-amber-300">AI Generated – Pending Clinical Review</span>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => {
                    downloadClinicalReportPdf(
                      data?.reportNumber
                        ? storedReportToPdfData(data)
                        : {
                            title: data?.title || 'AI-Assisted Health Screening Report',
                            reportId: data?.id || 'AIC-SCREENING',
                          }
                    )
                    onClose()
                  }}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-cyan-500 text-black font-bold text-xs hover:bg-cyan-400 transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                >
                  <Download className="size-4" /> Download Official Clinical PDF
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-white hover:bg-white/10 transition-all flex items-center gap-2"
                >
                  <Share2 className="size-4" /> Close
                </button>
              </div>
            </div>
          )}

          {type === 'hydration-guide' && (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.4)]">
                  <Droplets className="size-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-wide">Kidney & Hydration Protocol</h3>
                  <p className="text-xs text-amber-300/80 font-mono">OPTIMAL CELLULAR DETOXIFICATION</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Adequate daily water intake (2.5L to 3.0L) regulates renal filtration, stabilizes serum electrolyte ratios, and boosts cellular waste clearance.
              </p>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl border border-white/10 bg-white/[0.03]">
                  <p className="text-[10px] text-slate-400">Daily Target</p>
                  <p className="text-lg font-bold text-cyan-300 font-mono mt-0.5">2.7 Liters</p>
                </div>
                <div className="p-3 rounded-xl border border-white/10 bg-white/[0.03]">
                  <p className="text-[10px] text-slate-400">Current Intake</p>
                  <p className="text-lg font-bold text-emerald-400 font-mono mt-0.5">2.2 Liters</p>
                </div>
                <div className="p-3 rounded-xl border border-white/10 bg-white/[0.03]">
                  <p className="text-[10px] text-slate-400">Kidney Clearance</p>
                  <p className="text-lg font-bold text-purple-300 font-mono mt-0.5">Optimal</p>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

