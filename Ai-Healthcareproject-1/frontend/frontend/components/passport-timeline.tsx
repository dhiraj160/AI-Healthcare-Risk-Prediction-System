'use client'

import { motion } from 'motion/react'
import { ShieldCheck, TrendingDown, ArrowRight } from 'lucide-react'
import { Reveal, SectionLabel } from './primitives'
import { AnimatedCounter } from './animated-counter'
import { revealViewport } from '@/lib/motion'

const ASSESSMENTS = [
  { id: 1, date: 'Jan 15, 2026', riskScore: 68, level: 'Elevated', signals: ['Fatigue', 'Low Sleep', 'Sedentary'] },
  { id: 2, date: 'Feb 20, 2026', riskScore: 51, level: 'Moderate', signals: ['Improved Sleep', 'Added Exercise'] },
  { id: 3, date: 'Mar 28, 2026', riskScore: 37, level: 'Low', signals: ['Consistent Habits', 'Lower Stress'] },
]

function levelColor(level: string) {
  if (level === 'Low') return 'oklch(0.74 0.19 155)'
  if (level === 'Moderate') return 'oklch(0.72 0.16 210)'
  if (level === 'Elevated') return 'oklch(0.78 0.15 70)'
  return 'oklch(0.62 0.22 25)'
}

export function PassportTimeline() {
  const improvement = ASSESSMENTS[0].riskScore - ASSESSMENTS[ASSESSMENTS.length - 1].riskScore

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 md:py-20">
      <Reveal>
        <SectionLabel index="06">Health Passport Timeline</SectionLabel>
        <h2 className="mt-5 max-w-xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          Your Health Journey,{' '}
          <span className="text-glow bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Tracked Over Time
          </span>
        </h2>
        <p className="mt-3 max-w-lg text-pretty leading-relaxed text-muted-foreground">
          Every assessment builds your Health Passport — a longitudinal health record that tracks biomarker changes and reveals improvement trends.
        </p>
      </Reveal>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        {/* Timeline */}
        <div className="relative">
          {/* Vertical connector line */}
          <div className="absolute left-5 top-6 bottom-6 w-px bg-gradient-to-b from-destructive/40 via-accent/40 to-positive/40 sm:left-6" />

          <div className="space-y-6">
            {ASSESSMENTS.map((a, i) => (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.6, delay: i * 0.15, ease: [0.16, 1, 0.3, 1] }}
                className="relative flex gap-4 sm:gap-5"
              >
                {/* Node */}
                <div className="relative z-10 flex flex-col items-center">
                  <motion.div
                    whileHover={{ scale: 1.15 }}
                    className="flex size-10 items-center justify-center rounded-full border-2 bg-card sm:size-12"
                    style={{ borderColor: levelColor(a.level) }}
                  >
                    <span
                      className="font-mono text-sm font-bold sm:text-base"
                      style={{ color: levelColor(a.level) }}
                    >
                      {a.riskScore}
                    </span>
                  </motion.div>
                </div>

                {/* Card */}
                <div className="flex-1 relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40 p-4 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] transition-all duration-300 hover:border-cyan-500/40 hover:shadow-[0_20px_50px_-20px_rgba(6,182,212,0.3)] group">
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">Assessment #{a.id}</p>
                      <p className="text-[11px] text-muted-foreground">{a.date}</p>
                    </div>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: `${levelColor(a.level)}15`,
                        color: levelColor(a.level),
                      }}
                    >
                      {a.level} Risk
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {a.signals.map((s) => (
                      <span
                        key={s}
                        className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] text-muted-foreground"
                      >
                        {s}
                      </span>
                    ))}
                  </div>

                  {/* Progress bar */}
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: levelColor(a.level) }}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${a.riskScore}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.2, delay: 0.3 + i * 0.15 }}
                    />
                  </div>
                </div>
              </motion.div>
            ))}

            {/* Improvement Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.6, type: 'spring', stiffness: 200 }}
              className="relative flex gap-4 sm:gap-5"
            >
              <div className="relative z-10 flex flex-col items-center">
                <div className="flex size-10 items-center justify-center rounded-full border-2 border-positive bg-positive/15 sm:size-12">
                  <TrendingDown className="size-5 text-positive sm:size-6" />
                </div>
              </div>
              <div className="flex-1 rounded-2xl border border-positive/30 bg-positive/5 p-4 backdrop-blur-sm">
                <p className="text-sm font-semibold text-positive">Improvement Trend</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Risk score reduced by{' '}
                  <span className="font-mono font-bold text-positive">
                    <AnimatedCounter value={improvement} />
                  </span>{' '}
                  points across 3 assessments. Your Health Passport is growing stronger.
                </p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Side Summary */}
        <Reveal
          delay={0.2}
          className="relative overflow-hidden flex flex-col rounded-2xl border border-white/10 bg-slate-900/40 p-5 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-cyan-500/40 transition-all duration-300 group"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            <p className="text-sm font-semibold">Passport Summary</p>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="font-mono text-2xl font-bold">
                <AnimatedCounter value={3} />
              </p>
              <p className="text-[10px] text-muted-foreground">Assessments</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-positive">
                <AnimatedCounter value={improvement} suffix="%" />
              </p>
              <p className="text-[10px] text-muted-foreground">Improvement</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold">
                <AnimatedCounter value={37} />
              </p>
              <p className="text-[10px] text-muted-foreground">Latest Score</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold" style={{ color: 'oklch(0.74 0.19 155)' }}>
                Low
              </p>
              <p className="text-[10px] text-muted-foreground">Current Level</p>
            </div>
          </div>

          <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
            Your Health Passport records every check-in. Track long-term trends, compare past results, and receive evolving recommendations.
          </p>

          <button className="group mt-auto flex w-full items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/10 py-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 mt-5">
            Open Health Passport
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
          </button>
        </Reveal>
      </div>
    </section>
  )
}
