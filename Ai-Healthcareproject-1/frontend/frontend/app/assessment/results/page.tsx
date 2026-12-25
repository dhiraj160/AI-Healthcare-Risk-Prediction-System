'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'motion/react'
import {
  Activity,
  ArrowLeft,
  ShieldCheck,
  Gauge,
  Sparkles,
  Printer,
  ChevronRight,
  Database,
  ArrowDownToLine,
  TrendingUp,
} from 'lucide-react'
// import { SiteHeader } from '@/components/site-header'
// import { SiteFooter } from '@/components/site-footer'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { recordAssessmentCompletion } from '@/lib/health-store'
import { downloadClinicalReportPdf } from '@/lib/pdf-report-generator'
import { getUserProfile } from '@/lib/user-profile'

// Interfaces mapping actual backend API response structure
interface DiseaseRisk {
  disease: string
  probability: number
  level: 'Low' | 'Moderate' | 'High'
}

interface ShapExplain {
  feature: string;
  impact: number;
  description: string;
}

interface LifestyleInsight {
  category: string
  status: string
  insight: string
}

interface BackendResults {
  riskScore: number
  riskLevel: string
  confidenceScore: number
  primaryDisease?: string | null
  rawModelScore?: number | null
  modelVersion?: string | null
  matchedSymptoms?: string[]
  predictedDiseaseRisks: DiseaseRisk[]
  shapExplainability: ShapExplain[]
  lifestyleInsights: LifestyleInsight[]
  recommendations: string[]
}

const DISEASE_DISPLAY_NAMES: Record<string, string> = {
  diabetes: 'Type 2 Diabetes',
  heart: 'Cardiovascular Disease',
  hypertension: 'Hypertension',
  kidney: 'Chronic Kidney Disease',
  liver: 'Liver Disease',
  obesity: 'Obesity / Metabolic Syndrome',
}

function formatDiseaseName(raw?: string | null, fallback?: string): string {
  if (!raw) return fallback || 'General Wellness Baseline'
  const key = raw.toLowerCase().trim()
  return (
    DISEASE_DISPLAY_NAMES[key] ||
    raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  )
}

export default function ResultsPage() {
  const router = useRouter()
  const [response, setResponse] = useState<{
    success: boolean
    source?: string
    requestId?: string | null
    patientId?: string
    results: BackendResults
  } | null>(null)
  const [assessmentPayload, setAssessmentPayload] = useState<any>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  useEffect(() => {
    const rawResponse = sessionStorage.getItem('ai_cure_prediction_response')
    if (rawResponse) {
      try {
        setResponse(JSON.parse(rawResponse))
      } catch (e) {
        console.error('Failed to parse backend response', e)
      }
    }
    const rawPayload = sessionStorage.getItem('ai_cure_assessment_data')
    if (rawPayload) {
      try {
        setAssessmentPayload(JSON.parse(rawPayload))
      } catch (e) {
        console.error('Failed to parse assessment payload', e)
      }
    }
  }, [])

  const handleSaveToPassport = () => {
    try {
      const payload = assessmentPayload || {}
      if (response?.results) {
        recordAssessmentCompletion(payload, response.results, {
          source: response.source,
          requestId: response.requestId,
        })
      }
    } catch (e) {
      console.error('Error syncing to passport:', e)
    }

    setSaveSuccess(true)
    setTimeout(() => {
      setSaveSuccess(false)
      alert('Diagnostic report successfully encrypted and synced to your secure Health Passport!')
    }, 1500)
  }

  if (!response || !response.results) {
    return (
      <div className="relative min-h-screen flex flex-col justify-between bg-background text-foreground overflow-x-hidden">
        <div className="pointer-events-none fixed inset-0 -z-10">
          <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
          <div className="bg-grid pointer-events-none absolute inset-0 -z-10 mask-fade-b opacity-40" />
        </div>
        <header className="fixed top-0 left-0 right-0 z-50 h-14 flex items-center px-6 border-b border-white/10 bg-background/60 backdrop-blur-2xl">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/15 border border-primary/30 shadow-[0_0_12px_oklch(0.62_0.24_262/40%)]">
              <Activity className="size-4 text-primary" />
            </div>
            <span className="font-mono text-xs font-bold text-foreground tracking-widest uppercase">AI CURE</span>
            <span className="text-white/20 mx-1">|</span>
            <span className="text-xs text-muted-foreground font-medium">Diagnostic Results</span>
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

        <main className="mx-auto max-w-md px-4 py-36 text-center">
          <div className="p-8 rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)]">
            <Activity className="size-10 text-teal-400 mx-auto mb-4 animate-pulse" />
            <h3 className="text-lg font-bold text-white mb-2">No Active Assessment Data</h3>
            <p className="text-xs text-slate-400 mb-6">Complete a new health scan to generate your real-time risk report.</p>
            <Button
              onClick={() => router.push('/assessment')}
              className="bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-bold"
            >
              Start New Health Scan
            </Button>
          </div>
        </main>
      </div>
    )
  }

  const { results } = response
  const primaryDiseaseLabel = formatDiseaseName(
    results.primaryDisease,
    results.predictedDiseaseRisks?.[0]?.disease
  )
  const levelColor =
    results.riskLevel === 'Low'
      ? 'oklch(0.74 0.19 155)'
      : results.riskLevel === 'Moderate'
        ? 'oklch(0.72 0.16 210)'
        : results.riskLevel === 'Elevated'
          ? 'oklch(0.78 0.15 70)'
          : 'oklch(0.62 0.22 25)'

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      {/* ── Landing-matched background, grid, and ambient glow ── */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
        <div className="bg-grid pointer-events-none absolute inset-0 -z-10 mask-fade-b opacity-40" />
      </div>

      {/* ── Integrated App Header (consistent with assessment & dashboard) ── */}
      <header className="fixed top-0 left-0 right-0 z-50 h-14 flex items-center px-6 border-b border-white/10 bg-background/60 backdrop-blur-2xl">
        <div className="flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/15 border border-primary/30 shadow-[0_0_12px_oklch(0.62_0.24_262/40%)]">
            <Activity className="size-4 text-primary" />
          </div>
          <span className="font-mono text-xs font-bold text-foreground tracking-widest uppercase">AI CURE</span>
          <span className="text-white/20 mx-1">|</span>
          <span className="text-xs text-muted-foreground font-medium">Diagnostic Analysis Report</span>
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

      <main className="mx-auto max-w-5xl px-4 pt-24 pb-16">
        {/* Top Actions */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 text-[11px] font-semibold text-primary mb-2 tracking-wide">
              <Sparkles className="size-3" />
              AI CURE · V4 ENGINE
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">AI Diagnostic Analysis</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Assessment generated on {new Date().toLocaleDateString()} • Powered by XGBoost + Clinical Scoring Engine
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const personal = assessmentPayload?.personal || {}
                const lifestyle = assessmentPayload?.lifestyle || {}
                const reportedSymptoms: string[] = Array.isArray(assessmentPayload?.symptoms) ? assessmentPayload.symptoms : []
                const symptomDurations: Record<string, number> = assessmentPayload?.symptomDurations || {}
                const completedCount = [
                  personal.age,
                  personal.gender,
                  personal.height,
                  personal.weight,
                  lifestyle.physicalActivity,
                  lifestyle.smoking,
                  lifestyle.alcohol,
                  lifestyle.sleepHours,
                  lifestyle.dietQuality,
                  reportedSymptoms.length > 0 ? 'ok' : '',
                ].filter((v) => v !== undefined && v !== null && v !== '').length
                const completionPercent = Math.round((completedCount / 10) * 100)

                const hasValidPrediction = Boolean(results.primaryDisease)
                const primaryDiseaseLabel = hasValidPrediction
                  ? formatDiseaseName(results.primaryDisease)
                  : null

                const assessedDiseases = hasValidPrediction && primaryDiseaseLabel
                  ? [
                      {
                        disease: primaryDiseaseLabel,
                        predictionResult: `${results.riskLevel} Screening Risk`,
                        riskLevel: results.riskLevel,
                        modelScore: typeof results.rawModelScore === 'number' ? results.rawModelScore : null,
                      },
                    ]
                  : []

                downloadClinicalReportPdf({
                  title: 'AI-Assisted Health Screening Report',
                  reportId: `AIC-${Date.now().toString().slice(-4)}`,
                  date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                  generatedAt: new Date().toISOString(),
                  assessmentCategory: 'Multi-Disease Health Screening',
                  patientName: personal.name || getUserProfile().name || undefined,
                  patientAge: typeof personal.age === 'number' ? personal.age : undefined,
                  patientGender: personal.gender || undefined,
                  patientHeightCm: typeof personal.height === 'number' ? personal.height : undefined,
                  patientWeightKg: typeof personal.weight === 'number' ? personal.weight : undefined,
                  primaryDisease: primaryDiseaseLabel,
                  predictionResult: hasValidPrediction && primaryDiseaseLabel
                    ? `${primaryDiseaseLabel} — ${results.riskLevel} Risk`
                    : undefined,
                  riskLevel: hasValidPrediction ? results.riskLevel : undefined,
                  modelScore: hasValidPrediction && typeof results.rawModelScore === 'number' ? results.rawModelScore : null,
                  modelVersion: results.modelVersion || (response.source === 'flask-ml-engine' ? 'V4_SCORING_ENGINE' : null),
                  dataSource: response.source === 'flask-ml-engine' ? 'Patient Self-Reported Assessment (ML Pipeline)' : 'Patient Self-Reported Assessment',
                  assessedDiseases,
                  reportedSymptoms,
                  symptomDurations,
                  matchedSymptoms: results.matchedSymptoms || [],
                  lifestyle,
                  completionPercent,
                  influencingFactors: results.shapExplainability || [],
                  hasGenuineShap: response.source === 'flask-ml-engine',
                  lifestyleInsights: results.lifestyleInsights || [],
                  recommendations: results.recommendations || [],
                  requestId: response.requestId || null,
                })
              }}
              className="flex items-center gap-1.5 text-xs border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white"
            >
              <Printer className="size-3.5" /> Download Clinical PDF
            </Button>
            <Button
              size="sm"
              onClick={handleSaveToPassport}
              disabled={saveSuccess}
              className={cn(
                "flex items-center gap-1.5 text-xs font-bold transition-all duration-300",
                saveSuccess
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 shadow-[0_0_15px_rgba(45,212,191,0.3)]"
              )}
            >
              <Database className="size-3.5 animate-pulse" />
              {saveSuccess ? 'Saved to Passport!' : 'Save To Health Passport'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Section 1: Risk Score & Confidence Score */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] text-center flex flex-col items-center justify-center min-h-[320px]">
            <span className="text-xs text-teal-400 font-mono font-semibold tracking-wider uppercase">Overall Risk Score</span>

            {/* SVG Circular Gauge */}
            <div className="relative inline-flex items-center justify-center mt-5">
              <svg width="150" height="150" className="-rotate-90">
                <circle cx="75" cy="75" r="66" fill="none" stroke="oklch(0.32 0.04 264 / 40%)" strokeWidth="10" />
                <motion.circle
                  cx="75"
                  cy="75"
                  r="66"
                  fill="none"
                  stroke={levelColor}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 66}
                  initial={{ strokeDashoffset: 2 * Math.PI * 66 }}
                  animate={{ strokeDashoffset: 2 * Math.PI * 66 * (1 - results.riskScore / 100) }}
                  transition={{ duration: 1.4, ease: 'easeOut' }}
                  style={{ filter: `drop-shadow(0 0 8px ${levelColor})` }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-4xl font-bold" style={{ color: levelColor }}>
                  {results.riskScore}
                </span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Score</span>
              </div>
            </div>

            <div className="mt-5 space-y-1.5">
              <div>
                <span className="text-xs text-muted-foreground">Predicted Condition:</span>
                <p className="text-base font-bold text-foreground mt-0.5">{primaryDiseaseLabel}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">General Status:</span>
                <span className="ml-1 text-sm font-bold" style={{ color: levelColor }}>
                  {results.riskLevel} Risk
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 w-full border-t border-border pt-4 text-left">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase">Confidence Score</p>
                <div className="flex items-center gap-1 font-mono text-xs font-semibold text-foreground mt-0.5">
                  <ShieldCheck className="size-3.5 text-positive" />
                  {results.confidenceScore}%
                </div>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase">Active Signals</p>
                <div className="flex items-center gap-1 font-mono text-xs font-semibold text-foreground mt-0.5">
                  <Gauge className="size-3.5 text-primary" />
                  {results.shapExplainability.length} Logged
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Predicted Disease Risks */}
          <div className="rounded-2xl border border-border bg-card/60 p-6 backdrop-blur-md lg:col-span-2">
            <span className="text-xs text-primary font-mono font-semibold tracking-wider uppercase">Predicted Disease Risks</span>
            <h3 className="text-sm font-bold mt-1 text-foreground">Multi-Model Probability Forecast</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Statistical risk values compiled relative to symptom clusters.</p>

            <div className="mt-5 space-y-4">
              {results.predictedDiseaseRisks.map((item, i) => {
                const isPrimary =
                  item.disease.toLowerCase() === primaryDiseaseLabel.toLowerCase()
                const itemColor =
                  item.level === 'Low'
                    ? 'oklch(0.74 0.19 155)'
                    : item.level === 'Moderate'
                      ? 'oklch(0.72 0.16 210)'
                      : 'oklch(0.62 0.22 25)'
                return (
                  <div
                    key={item.disease}
                    className={cn(
                      'rounded-xl border p-3',
                      isPrimary
                        ? 'border-primary/40 bg-primary/5'
                        : 'border-white/5 bg-white/[0.01]'
                    )}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-foreground">{item.disease}</span>
                        {isPrimary && (
                          <span className="rounded bg-primary/20 px-1.5 py-0.5 text-[9px] font-bold text-primary">
                            Primary Prediction
                          </span>
                        )}
                        <span
                          className="rounded px-1.5 py-0.5 text-[9px] font-bold"
                          style={{
                            backgroundColor: `${itemColor}20`,
                            color: itemColor,
                          }}
                        >
                          {item.level}
                        </span>
                      </div>
                      <span className="font-mono font-bold" style={{ color: itemColor }}>
                        {item.probability}%
                      </span>
                    </div>
                    {/* Progress Bar */}
                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                      <motion.div
                        className="h-full"
                        style={{ backgroundColor: itemColor }}
                        initial={{ width: 0 }}
                        animate={{ width: `${item.probability}%` }}
                        transition={{ duration: 1.2, delay: i * 0.1 }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Section 3: SHAP Explainability */}
          <div className="rounded-2xl border border-border bg-card/60 p-6 backdrop-blur-md lg:col-span-2">
            <span className="text-xs text-primary font-mono font-semibold tracking-wider uppercase">SHAP Explainability</span>
            <h3 className="text-sm font-bold mt-1 text-foreground">Model Attribution Explanations</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Feature weights showing positive or protective risk shifts.</p>

            <div className="mt-5 space-y-3.5">
              {results.shapExplainability.map((s, i) => (
                <div key={s.feature} className="text-xs">
                  <div className="mb-1 flex justify-between">
                    <div>
                      <span className="text-foreground font-semibold">{s.feature}</span>
                      <span className="text-[10px] text-muted-foreground ml-2">({s.description})</span>
                    </div>
                    <span
                      className="font-mono font-semibold"
                      style={{ color: s.impact > 0 ? 'oklch(0.62 0.22 25)' : 'oklch(0.74 0.19 155)' }}
                    >
                      {s.impact > 0 ? '+' : ''}
                      {s.impact.toFixed(2)}
                    </span>
                  </div>
                  <span className="block h-1.5 overflow-hidden rounded-full bg-secondary">
                    <motion.span
                      className="block h-full rounded-full"
                      style={{
                        background: s.impact > 0 ? 'oklch(0.62 0.22 25)' : 'oklch(0.74 0.19 155)',
                      }}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, Math.abs(s.impact) * 160)}%` }}
                      transition={{ duration: 1, delay: i * 0.05 }}
                    />
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Lifestyle Insights */}
          <div className="rounded-2xl border border-border bg-card/60 p-6 backdrop-blur-md">
            <span className="text-xs text-primary font-mono font-semibold tracking-wider uppercase">Lifestyle Insights</span>
            <h3 className="text-sm font-bold mt-1 text-foreground">Habit Correlation Logs</h3>
            <p className="text-xs text-muted-foreground mt-0.5">AI summary of behavioral signals and physical trends.</p>

            <div className="mt-5 space-y-4">
              {results.lifestyleInsights.map((insight, i) => (
                <motion.div
                  key={insight.category}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="rounded-xl border border-white/5 bg-white/[0.01] p-3 text-xs leading-relaxed"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-foreground flex items-center gap-1.5">
                      <TrendingUp className="size-3.5 text-accent" />
                      {insight.category}
                    </span>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.2 text-[9px] font-bold",
                        insight.status === 'Optimal' ? "bg-positive/10 text-positive" : "bg-destructive/10 text-destructive"
                      )}
                    >
                      {insight.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">{insight.insight}</p>
                </motion.div>
              ))}
              {results.lifestyleInsights.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-6">No specific lifestyle anomalies logged.</p>
              )}
            </div>
          </div>

          {/* Section 5: Recommendations */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] lg:col-span-3">
            <span className="text-xs text-teal-400 font-mono font-semibold tracking-wider uppercase">Clinical Recommendations</span>
            <h3 className="text-sm font-bold mt-1 text-white">Next Action Steps</h3>
            <p className="text-xs text-slate-400 mt-0.5">Personalized recommendations generated based on your inputs.</p>

            <ul className="mt-4 space-y-3">
              {results.recommendations.map((rec, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex gap-3 items-start border-b border-white/5 pb-3 last:border-b-0 last:pb-0"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
                    <ChevronRight className="size-4" />
                  </span>
                  <p className="text-xs leading-relaxed text-slate-300 mt-0.5">
                    {rec}
                  </p>
                </motion.li>
              ))}
            </ul>
          </div>
        </div>

        {/* Back Link */}
        <div className="mt-8 flex justify-start">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/dashboard')}
            className="flex items-center gap-1.5 text-xs border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white"
          >
            <ArrowLeft className="size-3.5" /> Back to Dashboard
          </Button>
        </div>
      </main>
    </div>
  )
}
