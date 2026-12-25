'use client'

import { useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowRight,
  Command,
  ClipboardList,
  IdCard,
  FileBarChart,
  MessageSquare,
  GitCompare,
  Activity,
  Stethoscope,
  History,
  Moon,
  HeartPulse,
  Gauge,
  ListChecks,
  Lightbulb,
  ClipboardCheck,
  type LucideIcon,
} from 'lucide-react'
import { Reveal, SectionLabel } from './primitives'
import { AnimatedCounter } from './animated-counter'
import { revealViewport } from '@/lib/motion'

export function InsightsRow() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <RiskSimulator />
        <CommandCenter />
        <IntelligenceMap />
      </div>
    </section>
  )
}

/* ---------- 08 Risk Simulator ---------- */
function RiskSimulator() {
  const [sleep, setSleep] = useState(6)
  const [activity, setActivity] = useState(35)
  const [stress, setStress] = useState(70)

  // improvement estimate: more sleep/activity + less stress => bigger negative (better)
  const change = Math.round(
    -((sleep - 6) * 6 + (activity - 35) * 0.25 + (70 - stress) * 0.25),
  )
  const better = change <= 0
  const display = Math.abs(change)

  return (
    <Reveal className="relative overflow-hidden flex flex-col rounded-2xl border border-white/10 bg-slate-900/40 p-5 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-cyan-500/40 transition-all duration-300 group">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
      <SectionLabel index="08" className="mb-1">
        Interactive Risk Simulator
      </SectionLabel>
      <p className="mb-4 text-xs text-muted-foreground">Adjust your habits. See the potential impact.</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-4">
          <MiniSlider label="Sleep (hrs)" value={sleep} min={4} max={9} lo="6 hrs" hi="8 hrs" onChange={setSleep} />
          <MiniSlider label="Activity" value={activity} min={0} max={100} lo="Low" hi="High" onChange={setActivity} />
          <MiniSlider label="Stress" value={stress} min={0} max={100} lo="High" hi="Low" invert onChange={setStress} />
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-secondary/40 p-4 text-center">
          <span className="text-[10px] text-muted-foreground">Potential Risk Change</span>
          <motion.span
            key={change}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="my-1 font-mono text-3xl font-bold"
            style={{ color: better ? 'oklch(0.74 0.19 155)' : 'oklch(0.62 0.22 25)' }}
          >
            {better ? '-' : '+'}
            {display}%
          </motion.span>
          <span
            className="text-[11px] font-medium"
            style={{ color: better ? 'oklch(0.74 0.19 155)' : 'oklch(0.62 0.22 25)' }}
          >
            {better ? 'Better Risk Outlook' : 'Higher Risk'}
          </span>
          <svg viewBox="0 0 100 30" className="mt-3 w-full">
            <motion.path
              d="M0 24 C 20 20, 30 10, 50 12 S 80 4, 100 6"
              fill="none"
              stroke={better ? 'oklch(0.74 0.19 155)' : 'oklch(0.62 0.22 25)'}
              strokeWidth="1.5"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.2 }}
            />
          </svg>
        </div>
      </div>

      <button className="group mt-5 flex items-center gap-2 self-start rounded-xl border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/20">
        Try Full Assessment
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
      </button>
    </Reveal>
  )
}

function MiniSlider({
  label,
  value,
  min,
  max,
  lo,
  hi,
  invert,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  lo: string
  hi: string
  invert?: boolean
  onChange: (v: number) => void
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-muted-foreground">{invert ? hi : lo}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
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

/* ---------- 09 Command Center ---------- */
const COMMANDS: { icon: LucideIcon; label: string }[] = [
  { icon: ClipboardList, label: 'Start Assessment' },
  { icon: IdCard, label: 'Open Health Passport' },
  { icon: FileBarChart, label: 'View Reports' },
  { icon: MessageSquare, label: 'Ask AI Assistant' },
  { icon: GitCompare, label: 'Compare Reports' },
]

function CommandCenter() {
  const [active, setActive] = useState(0)
  return (
    <Reveal className="relative overflow-hidden flex flex-col rounded-2xl border border-white/10 bg-slate-900/40 p-5 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-cyan-500/40 transition-all duration-300 group" delay={0.1}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
      <SectionLabel index="09" className="mb-1">
        Command Center Preview
      </SectionLabel>
      <p className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        Press
        <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px]">
          Ctrl
        </kbd>
        <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px]">
          K
        </kbd>
        anywhere to open
      </p>

      <div className="overflow-hidden rounded-xl border border-border bg-background/80">
        <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
          <Command className="size-3.5 text-primary" />
          <span className="text-xs text-muted-foreground">AI Command Center</span>
        </div>
        <ul className="p-1.5">
          {COMMANDS.map((c, i) => (
            <li key={c.label}>
              <button
                onMouseEnter={() => setActive(i)}
                className="relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs"
              >
                {active === i && (
                  <motion.span
                    layoutId="cmd-active"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-primary/15 ring-1 ring-inset ring-primary/25"
                  />
                )}
                <c.icon className="relative z-10 size-4 text-primary" />
                <span className="relative z-10 font-medium">{c.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  )
}

/* ---------- 10 Intelligence Map ---------- */
const INPUTS = [
  { icon: HeartPulse, label: 'Lifestyle' },
  { icon: Stethoscope, label: 'Symptoms' },
  { icon: History, label: 'History' },
  { icon: Activity, label: 'Activity' },
  { icon: Moon, label: 'Sleep' },
]
const OUTPUTS = [
  { icon: Gauge, label: 'Risk Score' },
  { icon: ListChecks, label: 'Recommendations' },
  { icon: Lightbulb, label: 'Insights' },
  { icon: ClipboardCheck, label: 'Health Passport' },
]

function IntelligenceMap() {
  return (
    <Reveal className="relative overflow-hidden flex flex-col rounded-2xl border border-white/10 bg-slate-900/40 p-5 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-cyan-500/40 transition-all duration-300 group" delay={0.2}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
      <SectionLabel index="10" className="mb-1">
        Health Intelligence Map
      </SectionLabel>
      <p className="mb-4 text-xs text-muted-foreground">
        All your health signals. Connected by intelligence.
      </p>

      <div className="relative grid flex-1 grid-cols-[1fr_auto_1fr] items-center gap-2">
        {/* connecting lines */}
        <svg className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
          <motion.line
            x1="30%" y1="50%" x2="50%" y2="50%"
            stroke="oklch(0.62 0.21 262 / 30%)" strokeWidth="1" strokeDasharray="3 3"
            initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1 }}
          />
        </svg>

        <ul className="space-y-2">
          {INPUTS.map((n, i) => (
            <MapNode key={n.label} icon={n.icon} label={n.label} delay={i * 0.06} />
          ))}
        </ul>

        <div className="flex flex-col items-center">
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="flex size-16 flex-col items-center justify-center rounded-full border border-primary/40 bg-primary/15 text-center shadow-[0_0_24px_-4px_oklch(0.62_0.24_262/80%)]"
          >
            <span className="text-[9px] font-bold leading-tight text-primary">
              AI
              <br />
              Core
            </span>
          </motion.div>
        </div>

        <ul className="space-y-2">
          {OUTPUTS.map((n, i) => (
            <MapNode key={n.label} icon={n.icon} label={n.label} delay={0.3 + i * 0.06} align="right" />
          ))}
        </ul>
      </div>
    </Reveal>
  )
}

function MapNode({
  icon: Icon,
  label,
  delay,
  align = 'left',
}: {
  icon: LucideIcon
  label: string
  delay: number
  align?: 'left' | 'right'
}) {
  return (
    <motion.li
      initial={{ opacity: 0, x: align === 'left' ? -12 : 12 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={revealViewport}
      transition={{ delay, duration: 0.5 }}
      whileHover={{ scale: 1.04 }}
      className={`flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-2.5 py-1.5 text-[11px] font-medium ${
        align === 'right' ? 'flex-row-reverse text-right' : ''
      }`}
    >
      <Icon className="size-3.5 shrink-0 text-primary" />
      <span className="truncate">{label}</span>
    </motion.li>
  )
}
