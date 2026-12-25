'use client'

import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, TrendingUp, TrendingDown, Info } from 'lucide-react'
import { Reveal, SectionLabel } from './primitives'
import { revealViewport } from '@/lib/motion'
import { cn } from '@/lib/utils'

const SHAP_FEATURES = [
  {
    label: 'Sleep Quality',
    shapValue: 0.42,
    positive: true,
    humanLabel: 'Increased Risk',
    explanation:
      'Poor sleep quality elevates cortisol levels and reduces immune function, contributing to higher metabolic and cardiovascular risk markers.',
  },
  {
    label: 'Physical Activity',
    shapValue: -0.31,
    positive: false,
    humanLabel: 'Reduced Risk',
    explanation:
      'Regular physical activity improves insulin sensitivity, reduces inflammation, and strengthens cardiovascular health, lowering overall risk.',
  },
  {
    label: 'Stress Level',
    shapValue: 0.27,
    positive: true,
    humanLabel: 'Increased Risk',
    explanation:
      'Chronic stress triggers sustained cortisol release, raising blood pressure, disrupting sleep, and increasing systemic inflammation.',
  },
  {
    label: 'Diet Quality',
    shapValue: -0.18,
    positive: false,
    humanLabel: 'Reduced Risk',
    explanation:
      'A nutrient-dense diet with adequate fiber, vitamins, and minerals supports metabolic health and reduces disease risk markers.',
  },
  {
    label: 'BMI',
    shapValue: 0.14,
    positive: true,
    humanLabel: 'Increased Risk',
    explanation:
      'Elevated BMI correlates with insulin resistance, joint stress, and cardiovascular load, increasing multi-system risk.',
  },
]

export function ShapShowcase() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 md:py-20">
      <Reveal>
        <SectionLabel index="05">Explainable AI Showcase</SectionLabel>
        <h2 className="mt-5 max-w-xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          Understand <span className="text-glow bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Why</span> AI Thinks This
        </h2>
        <p className="mt-3 max-w-lg text-pretty leading-relaxed text-muted-foreground">
          Every prediction is transparent. AI CURE uses SHAP (SHapley Additive exPlanations) to show exactly which factors increased or reduced your risk score.
        </p>
      </Reveal>

      <motion.div
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
        initial="hidden"
        whileInView="show"
        viewport={revealViewport}
        className="mt-10 space-y-3"
      >
        {SHAP_FEATURES.map((feature, i) => (
          <motion.div
            key={feature.label}
            variants={{
              hidden: { opacity: 0, x: -20 },
              show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
            }}
            onMouseEnter={() => setHoveredIndex(i)}
            onMouseLeave={() => setHoveredIndex(null)}
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40 p-5 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-cyan-500/40 hover:shadow-[0_20px_50px_-20px_rgba(6,182,212,0.3)] transition-all duration-300"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              {/* Left: Feature Info */}
              <div className="flex items-center gap-4">
                <div
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-xl border transition-colors',
                    feature.positive
                      ? 'border-destructive/30 bg-destructive/10 text-destructive'
                      : 'border-positive/30 bg-positive/10 text-positive'
                  )}
                >
                  {feature.positive ? (
                    <TrendingUp className="size-5" />
                  ) : (
                    <TrendingDown className="size-5" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{feature.label}</p>
                  <p
                    className="text-xs font-medium"
                    style={{
                      color: feature.positive ? 'oklch(0.62 0.22 25)' : 'oklch(0.74 0.19 155)',
                    }}
                  >
                    {feature.positive ? '↑' : '↓'} {feature.humanLabel}
                  </p>
                </div>
              </div>

              {/* Right: SHAP Value + Bar */}
              <div className="flex items-center gap-4 sm:min-w-[280px]">
                <div className="flex-1">
                  <span className="block h-2 overflow-hidden rounded-full bg-secondary">
                    <motion.span
                      className="block h-full rounded-full"
                      style={{
                        background: feature.positive
                          ? 'oklch(0.62 0.22 25)'
                          : 'oklch(0.74 0.19 155)',
                      }}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${Math.abs(feature.shapValue) * 160}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: 0.2 + i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </span>
                </div>
                <span
                  className="min-w-[48px] text-right font-mono text-sm font-bold"
                  style={{
                    color: feature.positive ? 'oklch(0.62 0.22 25)' : 'oklch(0.74 0.19 155)',
                  }}
                >
                  {feature.shapValue > 0 ? '+' : ''}
                  {feature.shapValue.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Hover Tooltip Explanation */}
            <motion.div
              initial={false}
              animate={{
                height: hoveredIndex === i ? 'auto' : 0,
                opacity: hoveredIndex === i ? 1 : 0,
              }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <Info className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {feature.explanation}
                </p>
              </div>
            </motion.div>
          </motion.div>
        ))}
      </motion.div>

      <Reveal className="mt-6">
        <button className="group flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-5 py-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20">
          View Full SHAP Report
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
        </button>
      </Reveal>
    </section>
  )
}
