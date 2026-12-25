'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Stethoscope,
  ShieldCheck,
  Activity,
  ArrowRight,
  Zap,
  Clock,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  ChevronRight,
  Scan,
  Brain,
  Heart,
  Dna,
  Wind,
  Droplets,
  RefreshCcw,
  BarChart3,
} from 'lucide-react'
import { HealthRiskOverview } from '@/components/dashboard/health-risk-overview'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useHealthStore } from '@/lib/health-store'

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
interface AssessmentRecord {
  id: string
  title: string
  date: string
  riskLevel: 'Low' | 'Moderate' | 'High'
  riskPercent: number
  status: 'Certified' | 'Reviewed' | 'Pending'
  icon: React.ElementType
  iconColor: string
}

interface RiskBar {
  label: string
  category: string
  percent: number
  level: 'Minimal' | 'Low' | 'Moderate' | 'High'
  icon: React.ElementType
  color: string
  glowColor: string
  trend: 'up' | 'down' | 'stable'
}

interface DiseasePredictionViewProps {
  onOpenModal: (type: 'risk-matrix' | 'assessments') => void
  onSelectTab?: (tab: string) => void
}

// ─────────────────────────────────────────────
// Static Baseline Labels
// ─────────────────────────────────────────────

const RISK_BARS: RiskBar[] = [
  {
    label: 'Cardiovascular Risk',
    category: 'Cardio',
    percent: 12,
    level: 'Low',
    icon: Heart,
    color: '#f87171',
    glowColor: 'rgba(248,113,113,0.4)',
    trend: 'down',
  },
  {
    label: 'Metabolic Disruption',
    category: 'Metabolic',
    percent: 9,
    level: 'Low',
    icon: Dna,
    color: '#a78bfa',
    glowColor: 'rgba(167,139,250,0.4)',
    trend: 'stable',
  },
  {
    label: 'Inflammatory Stress Index',
    category: 'Inflammatory',
    percent: 6,
    level: 'Minimal',
    icon: Activity,
    color: '#34d399',
    glowColor: 'rgba(52,211,153,0.4)',
    trend: 'down',
  },
  {
    label: 'Chronic Sleep Deficit',
    category: 'Sleep',
    percent: 14,
    level: 'Low',
    icon: Wind,
    color: '#38bdf8',
    glowColor: 'rgba(56,189,248,0.4)',
    trend: 'down',
  },
  {
    label: 'Renal Hydration Index',
    category: 'Renal',
    percent: 5,
    level: 'Minimal',
    icon: Droplets,
    color: '#2dd4bf',
    glowColor: 'rgba(45,212,191,0.4)',
    trend: 'stable',
  },
]

const DISEASE_FORECASTS = [
  { disease: 'Type 2 Diabetes', probability: 7, level: 'Low' as const },
  { disease: 'Hypertension', probability: 11, level: 'Low' as const },
  { disease: 'Coronary Artery Disease', probability: 5, level: 'Low' as const },
  { disease: 'Obstructive Sleep Apnea', probability: 14, level: 'Low' as const },
  { disease: 'Chronic Kidney Disease', probability: 4, level: 'Low' as const },
]

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
function riskBadgeClass(level: string) {
  if (level === 'Low') return 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30'
  if (level === 'Moderate') return 'bg-amber-500/15 text-amber-400 border-amber-400/30'
  if (level === 'Minimal') return 'bg-teal-500/15 text-teal-400 border-teal-400/30'
  return 'bg-rose-500/15 text-rose-400 border-rose-400/30'
}

function statusBadge(status: 'Certified' | 'Reviewed' | 'Pending') {
  if (status === 'Certified') return 'bg-emerald-500/10 text-emerald-300 border border-emerald-400/30'
  if (status === 'Reviewed') return 'bg-blue-500/10 text-blue-300 border border-blue-400/30'
  return 'bg-slate-500/10 text-slate-300 border border-slate-400/30'
}

function diseaseColor(level: 'Low' | 'Moderate' | 'High') {
  if (level === 'Low') return 'oklch(0.74 0.19 155)'
  if (level === 'Moderate') return 'oklch(0.72 0.16 210)'
  return 'oklch(0.62 0.22 25)'
}

// ─────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────
export function DiseasePredictionView({ onOpenModal, onSelectTab }: DiseasePredictionViewProps) {
  const router = useRouter()
  const [expandedAssessment, setExpandedAssessment] = useState<string | null>(null)
  const { assessments, assessmentCount } = useHealthStore()

  const latestAssessment = assessments[0]
  const overallRiskDisplay = latestAssessment ? `${latestAssessment.riskScore}%` : '—'
  const overallRiskSub = latestAssessment ? `${latestAssessment.riskLevel} Risk` : 'No scans yet'
  const confidenceDisplay = latestAssessment ? `${latestAssessment.confidenceScore}%` : '—'

  const liveRecords: AssessmentRecord[] =
    assessments.length > 0
      ? assessments.slice(0, 3).map((a, idx) => ({
          id: a.id,
          title:
            a.symptoms.length > 0
              ? `Scan · ${a.symptoms.slice(0, 2).join(', ')}${a.symptoms.length > 2 ? '…' : ''}`
              : idx === 0
                ? 'Full Comprehensive Health Scan'
                : 'Baseline Health Assessment',
          date: `${a.date} · ${a.timestamp}`,
          riskLevel: (a.riskLevel === 'Elevated' ? 'High' : a.riskLevel) as 'Low' | 'Moderate' | 'High',
          riskPercent: a.riskScore,
          status: idx === 0 ? 'Certified' : 'Reviewed',
          icon: idx === 0 ? ShieldCheck : idx === 1 ? Heart : Brain,
          iconColor: idx === 0 ? 'text-emerald-400' : idx === 1 ? 'text-rose-400' : 'text-violet-400',
        }))
      : []

  return (
    <div className="space-y-6">
      {/* ── Header Card ── */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_0_rgba(255,255,255,0.08)] p-6">
        {/* glow */}
        <div className="pointer-events-none absolute -left-10 -top-10 size-48 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 border border-primary/30 shadow-[0_0_20px_oklch(0.62_0.24_262/25%)]">
              <Stethoscope className="size-6 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground tracking-tight">AI Disease Prediction Engine</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Early-warning multi-organ risk analysis · {assessmentCount} assessments completed</p>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-wrap gap-2 shrink-0">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => router.push('/assessment')}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-primary/25 to-accent/25 border border-primary/40 text-foreground text-xs font-semibold hover:from-primary/35 hover:to-accent/35 transition-all shadow-[0_0_16px_oklch(0.62_0.24_262/20%)]"
            >
              <Scan className="size-3.5 text-primary" />
              Start New Health Scan
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onOpenModal('risk-matrix')}
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/[0.04] text-muted-foreground text-xs font-semibold hover:bg-white/[0.08] hover:text-foreground hover:border-white/20 transition-all"
            >
              <BarChart3 className="size-3.5" />
              Full Risk Matrix
            </motion.button>
          </div>
        </div>

        {/* Summary Stats Row */}
        <div className="relative z-10 mt-5 grid grid-cols-3 gap-3">
          {[
            { label: 'Overall Risk Score', value: overallRiskDisplay, sub: overallRiskSub, color: 'text-emerald-400' },
            { label: 'Confidence Index', value: confidenceDisplay, sub: 'AI Verified', color: 'text-primary' },
            { label: 'Active Biomarkers', value: '12', sub: 'Signals Tracked', color: 'text-violet-400' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-center">
              <p className={cn('text-xl font-black font-mono', stat.color)}>{stat.value}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wider">{stat.sub}</p>
              <p className="text-[9px] text-muted-foreground/80 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Grid: Assessment History + Risk Overview Donut ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">

        {/* Assessment History — 3 cols */}
        <div className="lg:col-span-3 rounded-2xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-7 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center">
                <Clock className="size-4 text-primary" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Assessment History</h3>
                <p className="text-[10px] text-muted-foreground">Certified diagnostic records</p>
              </div>
            </div>
            <button
              onClick={() => onOpenModal('assessments')}
              className="text-[10px] text-primary/80 hover:text-primary transition-colors flex items-center gap-1"
            >
              View All <ChevronRight className="size-3" />
            </button>
          </div>

          <div className="space-y-2.5">
            {liveRecords.length === 0 ? (
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-6 text-center space-y-2">
                <p className="text-xs font-semibold text-foreground">No assessments recorded yet</p>
                <p className="text-[11px] text-muted-foreground">Start a new health scan to generate your first prediction record.</p>
              </div>
            ) : liveRecords.map((rec, i) => {
              const Icon = rec.icon
              const isExpanded = expandedAssessment === rec.id
              return (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className={cn(
                    'rounded-xl border bg-white/[0.02] overflow-hidden transition-all duration-300 cursor-pointer',
                    isExpanded
                      ? 'border-teal-400/30 shadow-[0_0_16px_rgba(45,212,191,0.12)]'
                      : 'border-white/[0.07] hover:border-white/20'
                  )}
                  onClick={() => setExpandedAssessment(isExpanded ? null : rec.id)}
                >
                  <div className="p-3 flex items-center gap-3">
                    <div className={cn('size-8 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center shrink-0', rec.iconColor)}>
                      <Icon className="size-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-200 truncate">{rec.title}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{rec.date}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={cn('text-[9px] font-bold px-2 py-0.5 rounded-full border', riskBadgeClass(rec.riskLevel))}>
                        {rec.riskPercent}% · {rec.riskLevel}
                      </span>
                      <span className={cn('text-[9px] font-semibold px-2 py-0.5 rounded-full', statusBadge(rec.status))}>
                        {rec.status}
                      </span>
                    </div>
                  </div>

                  {/* Expanded Row */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-3 pb-3 pt-1 border-t border-white/[0.06] grid grid-cols-3 gap-2">
                          {[
                            { label: 'Risk Level', value: rec.riskLevel },
                            { label: 'Risk Score', value: `${rec.riskPercent}%` },
                            { label: 'Status', value: rec.status },
                          ].map((m) => (
                            <div key={m.label} className="rounded-lg bg-white/[0.03] p-2 text-center">
                              <p className="text-sm font-bold text-primary font-mono">{m.value}</p>
                              <p className="text-[9px] text-muted-foreground mt-0.5">{m.label}</p>
                            </div>
                          ))}
                        </div>
                        <div className="px-3 pb-3">
                          <button
                            onClick={(e) => { e.stopPropagation(); router.push('/assessment/results') }}
                            className="w-full py-2 rounded-lg border border-primary/25 bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 transition-all flex items-center justify-center gap-2"
                          >
                            View Full Results <ArrowRight className="size-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Health Risk Overview Donut — 2 cols */}
        <div className="lg:col-span-2">
          <HealthRiskOverview onOpenModal={onOpenModal} />
        </div>
      </div>

      {/* ── Risk Category Bars ── */}
      <div className="rounded-2xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] p-5">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="size-7 rounded-lg bg-violet-500/15 border border-violet-400/30 flex items-center justify-center">
            <Activity className="size-4 text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">Multi-Organ Risk Breakdown</h3>
            <p className="text-[10px] text-muted-foreground">Multi-factor risk analysis across 5 body systems</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {RISK_BARS.map((bar, i) => {
            const Icon = bar.icon
            return (
              <motion.div
                key={bar.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 hover:border-white/15 transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="size-7 rounded-lg flex items-center justify-center"
                      style={{ background: `${bar.color}18`, border: `1px solid ${bar.color}40` }}
                    >
                      <Icon className="size-3.5" style={{ color: bar.color }} />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-slate-200 leading-tight">{bar.label}</p>
                      <p className="text-[9px] text-slate-500">{bar.category}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {bar.trend === 'down' && <TrendingDown className="size-3 text-emerald-400" />}
                    {bar.trend === 'up' && <TrendingUp className="size-3 text-rose-400" />}
                    {bar.trend === 'stable' && <RefreshCcw className="size-3 text-slate-400" />}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-1.5 rounded-full overflow-hidden bg-white/[0.06] mb-2">
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      background: `linear-gradient(90deg, ${bar.color}80, ${bar.color})`,
                      boxShadow: `0 0 8px ${bar.glowColor}`,
                    }}
                    initial={{ width: 0 }}
                    animate={{ width: `${bar.percent}%` }}
                    transition={{ duration: 1, delay: i * 0.1, ease: 'easeOut' }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className={cn('text-[9px] font-bold px-1.5 py-0.5 rounded border', riskBadgeClass(bar.level))}>
                    {bar.level}
                  </span>
                  <span className="text-xs font-black font-mono" style={{ color: bar.color }}>
                    {bar.percent}%
                  </span>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* ── Multi-Model Disease Forecasts ── */}
      <div className="rounded-2xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="size-7 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center">
              <Brain className="size-4 text-primary" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Multi-Model Disease Forecast</h3>
              <p className="text-[10px] text-muted-foreground">Statistical probability forecast · Relative to your latest screening inputs</p>
            </div>
          </div>
          <span className="text-[9px] font-mono text-muted-foreground bg-white/[0.04] border border-white/[0.07] px-2 py-1 rounded-full">
            V4_SCORING_ENGINE
          </span>
        </div>

        <div className="space-y-3">
          {DISEASE_FORECASTS.map((item, i) => {
            const color = diseaseColor(item.level)
            return (
              <motion.div
                key={item.disease}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="rounded-xl border border-white/[0.05] bg-white/[0.01] p-3"
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                    <span className="font-semibold text-slate-200">{item.disease}</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[9px] font-bold"
                      style={{ backgroundColor: `${color}20`, color }}
                    >
                      {item.level}
                    </span>
                  </div>
                  <span className="font-mono font-black text-sm" style={{ color }}>
                    {item.probability}%
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}60` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${item.probability}%` }}
                    transition={{ duration: 1.1, delay: i * 0.1, ease: 'easeOut' }}
                  />
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* ── Recommendations Footer ── */}
      <div className="rounded-2xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] p-5">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="size-7 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
            <Zap className="size-4 text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">Clinical Recommendations</h3>
            <p className="text-[10px] text-muted-foreground">Personalized next-action guidance based on recent assessment</p>
          </div>
        </div>

        <ul className="space-y-2.5">
          {[
            'Maintain your current exercise regimen of 30+ minutes daily moderate aerobic activity.',
            'Schedule a follow-up cardiovascular echo within the next 60 days to track Cardio Index progression.',
            'Continue hydration protocol: 2.8–3.2 L/day based on current renal biomarker profile.',
            'Consider a sleep hygiene audit — sleep deficit index is 14%, slightly above optimal threshold.',
            'Next comprehensive AI scan recommended in 30 days to verify metabolic stability trend.',
          ].map((rec, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.07 }}
              className="flex gap-3 items-start border-b border-white/[0.05] pb-2.5 last:border-b-0 last:pb-0"
            >
              <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-amber-500/15 text-amber-400 mt-0.5">
                <ChevronRight className="size-3.5" />
              </span>
              <p className="text-xs text-slate-400 leading-relaxed">{rec}</p>
            </motion.li>
          ))}
        </ul>

        <div className="mt-5 flex gap-2 flex-wrap">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push('/assessment')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-primary/25 to-accent/25 border border-primary/40 text-foreground text-xs font-bold hover:from-primary/35 hover:to-accent/35 transition-all shadow-[0_0_20px_oklch(0.62_0.24_262/20%)]"
          >
            <Scan className="size-3.5" />
            Run New Assessment
            <ArrowRight className="size-3.5" />
          </motion.button>
          {onSelectTab && (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelectTab('assistant')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/10 bg-white/[0.04] text-slate-300 text-xs font-semibold hover:bg-white/[0.08] transition-all"
            >
              Ask AI Copilot
              <ArrowRight className="size-3.5" />
            </motion.button>
          )}
        </div>
      </div>
    </div>
  )
}

