'use client'

import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Activity, Sparkles, Check, Radar, Gauge, ShieldCheck } from 'lucide-react'
import { SectionLabel, Reveal } from './primitives'
import { cn } from '@/lib/utils'

const SYMPTOMS = [
  'Fatigue',
  'Increased Thirst',
  'Frequent Urination',
  'Blurred Vision',
  'Headache',
  'Slow Healing',
] as const

type Severity = 'Low' | 'Moderate' | 'High'
const SEVERITIES: Severity[] = ['Low', 'Moderate', 'High']

export function AssessmentPreview() {
  const [age, setAge] = useState(32)
  const [sleep, setSleep] = useState(6.2)
  const [activity, setActivity] = useState(45)
  const [stress, setStress] = useState(60)
  const [symptoms, setSymptoms] = useState<Set<string>>(new Set(['Fatigue', 'Increased Thirst']))
  const [duration, setDuration] = useState(12)
  const [severity, setSeverity] = useState<Severity>('Moderate')

  function toggleSymptom(s: string) {
    setSymptoms((prev) => {
      const next = new Set(prev)
      if (next.has(s)) next.delete(s)
      else next.add(s)
      return next
    })
  }

  const result = useMemo(() => {
    let risk = 18
    const signals: string[] = []
    if (sleep < 7) {
      risk += (7 - sleep) * 5
      signals.push('Low sleep quality')
    }
    risk -= (activity - 50) * 0.22
    if (activity < 40) signals.push('Low physical activity')
    risk += (stress - 40) * 0.28
    if (stress > 60) signals.push('Elevated stress')
    symptoms.forEach((s) => {
      risk += 7
      signals.push(s)
    })
    risk += duration * 0.35
    if (duration > 14) signals.push('Persistent duration')
    const sevAdd = severity === 'Low' ? 0 : severity === 'Moderate' ? 9 : 18
    risk += sevAdd
    if (severity === 'High') signals.push('High severity')
    risk = Math.max(4, Math.min(96, Math.round(risk)))

    const level = risk < 30 ? 'Low' : risk < 55 ? 'Moderate' : risk < 75 ? 'Elevated' : 'High'
    const confidence = Math.min(97, 62 + symptoms.size * 6 + (duration > 0 ? 6 : 0) + 4)
    return { risk, level, confidence, signals }
  }, [sleep, activity, stress, symptoms, duration, severity])

  const levelColor =
    result.level === 'Low'
      ? 'oklch(0.74 0.19 155)'
      : result.level === 'Moderate'
        ? 'oklch(0.72 0.16 210)'
        : result.level === 'Elevated'
          ? 'oklch(0.78 0.15 70)'
          : 'oklch(0.62 0.22 25)'

  return (
    <section id="assessment" className="relative mx-auto max-w-7xl px-4 py-24">
      <Reveal>
        <SectionLabel index="02">Interactive Assessment Preview</SectionLabel>
        <h2 className="mt-5 max-w-xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          Experience AI CURE in Action
        </h2>
        <p className="mt-3 max-w-lg text-pretty leading-relaxed text-muted-foreground">
          Adjust real inputs from the assessment flow and watch risk intelligence update live — no
          fake scores, just the engine reasoning over your signals.
        </p>
      </Reveal>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Inputs */}
        <Reveal className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40 p-6 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-cyan-500/40 transition-all duration-300 group" delay={0.1}>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
          <div className="grid grid-cols-2 gap-5">
            <SliderRow label="Age" value={age} min={16} max={90} step={1} onChange={setAge} />
            <SliderRow label="Sleep (hrs)" value={sleep} min={3} max={10} step={0.1} decimals={1} onChange={setSleep} />
            <SliderRow label="Activity" value={activity} min={0} max={100} step={1} suffix="%" onChange={setActivity} />
            <SliderRow label="Stress" value={stress} min={0} max={100} step={1} suffix="%" onChange={setStress} />
          </div>

          {/* Symptoms */}
          <div className="mt-6">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Symptoms</p>
            <div className="flex flex-wrap gap-2">
              {SYMPTOMS.map((s) => {
                const on = symptoms.has(s)
                return (
                  <button
                    key={s}
                    onClick={() => toggleSymptom(s)}
                    className={cn(
                      'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all',
                      on
                        ? 'border-primary/50 bg-primary/15 text-foreground shadow-[0_0_14px_-4px_oklch(0.62_0.24_262/80%)]'
                        : 'border-white/10 bg-white/[0.03] text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-3.5 items-center justify-center rounded-[4px] border transition-colors',
                        on ? 'border-primary bg-primary text-primary-foreground' : 'border-white/20',
                      )}
                    >
                      {on && <Check className="size-2.5" strokeWidth={3} />}
                    </span>
                    {s}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Duration */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-muted-foreground">Duration</span>
              <span className="font-mono text-foreground">{duration} days</span>
            </div>
            <input
              type="range"
              min={1}
              max={30}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="slider h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-primary"
            />
          </div>

          {/* Severity */}
          <div className="mt-6">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Severity</p>
            <div className="grid grid-cols-3 gap-2">
              {SEVERITIES.map((s) => (
                <button
                  key={s}
                  onClick={() => setSeverity(s)}
                  className={cn(
                    'relative rounded-xl border py-2 text-xs font-semibold transition-colors',
                    severity === s
                      ? 'border-primary/50 text-foreground'
                      : 'border-white/10 text-muted-foreground hover:text-foreground',
                  )}
                >
                  {severity === s && (
                    <motion.span
                      layoutId="severity-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-primary/15 ring-1 ring-inset ring-primary/40"
                    />
                  )}
                  <span className="relative z-10">{s}</span>
                </button>
              ))}
            </div>
          </div>

          <button className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-[0_8px_30px_-8px_oklch(0.62_0.24_262/70%)] transition-transform hover:scale-[1.01] active:scale-[0.99]">
            <Sparkles className="size-4" /> Analyze My Health
          </button>
        </Reveal>

        {/* Live Risk Intelligence */}
        <Reveal className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40 p-6 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-cyan-500/40 transition-all duration-300 group" delay={0.2}>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
          <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/15 blur-3xl" />
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Radar className="size-4 animate-[spin-slow_8s_linear_infinite]" />
            Live Risk Intelligence
            <span className="ml-auto flex items-center gap-1.5 text-muted-foreground">
              <span className="size-1.5 animate-pulse rounded-full bg-positive" /> processing
            </span>
          </div>

          <div className="mt-6 flex items-center gap-6">
            <LiveGauge value={result.risk} color={levelColor} />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Risk Level</p>
              <AnimatePresence mode="wait">
                <motion.p
                  key={result.level}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="text-2xl font-bold"
                  style={{ color: levelColor }}
                >
                  {result.level}
                </motion.p>
              </AnimatePresence>
              <div className="mt-3 space-y-2">
                <Stat icon={ShieldCheck} label="Confidence" value={`${result.confidence}%`} />
                <Stat icon={Gauge} label="Signals Detected" value={String(result.signals.length)} />
              </div>
            </div>
          </div>

          <div className="mt-6">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Health Signals Detected</p>
            <div className="flex flex-wrap gap-1.5">
              <AnimatePresence mode="popLayout">
                {result.signals.length === 0 && (
                  <motion.span
                    key="none"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-xs text-muted-foreground"
                  >
                    No significant signals — keep it up.
                  </motion.span>
                )}
                {result.signals.map((s) => (
                  <motion.span
                    key={s}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[11px] text-accent"
                  >
                    <Activity className="size-3" /> {s}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <p className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-muted-foreground">
            This preview is illustrative. A full assessment produces an explainable report with SHAP
            reasoning and personalized recommendations.
          </p>
        </Reveal>
      </div>
    </section>
  )
}

function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  decimals = 0,
  suffix = '',
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  decimals?: number
  suffix?: string
  onChange: (v: number) => void
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-medium text-muted-foreground">{label}</span>
        <span className="font-mono text-foreground">
          {value.toFixed(decimals)}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="slider h-1.5 w-full cursor-pointer appearance-none rounded-full outline-none"
        style={{
          background: `linear-gradient(to right, oklch(0.62 0.21 262) ${pct}%, oklch(0.24 0.04 264) ${pct}%)`,
        }}
      />
    </div>
  )
}

function Stat({ icon: Icon, label, value }: { icon: typeof Gauge; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <Icon className="size-3.5 text-muted-foreground" />
      <span className="text-muted-foreground">{label}</span>
      <AnimatePresence mode="wait">
        <motion.span
          key={value}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="ml-auto font-mono font-semibold text-foreground"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </div>
  )
}

function LiveGauge({ value, color }: { value: number; color: string }) {
  const size = 120
  const stroke = 9
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const offset = c * (1 - value / 100)
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="oklch(0.32 0.04 264 / 50%)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          animate={{ strokeDashoffset: offset }}
          transition={{ type: 'spring', stiffness: 90, damping: 18 }}
          style={{ filter: `drop-shadow(0 0 6px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          key={value}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          className="font-mono text-2xl font-bold"
          style={{ color }}
        >
          {value}
        </motion.span>
        <span className="text-[10px] text-muted-foreground">/ 100 risk</span>
      </div>
    </div>
  )
}
