'use client'

import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import {
  UserRound,
  HeartPulse,
  Stethoscope,
  Clock,
  Gauge,
  BrainCircuit,
  ShieldAlert,
  Lightbulb,
  ListChecks,
  ClipboardCheck,
  type LucideIcon,
} from 'lucide-react'
import { SectionLabel, Reveal } from './primitives'
import { cn } from '@/lib/utils'

type Step = { icon: LucideIcon; title: string; desc: string }

const STEPS: Step[] = [
  { icon: UserRound, title: 'Profile', desc: 'Personal & medical information' },
  { icon: HeartPulse, title: 'Lifestyle', desc: 'Daily habits & behavior' },
  { icon: Stethoscope, title: 'Symptoms', desc: 'What you feel & when it started' },
  { icon: Clock, title: 'Duration', desc: 'How long symptoms persist' },
  { icon: Gauge, title: 'Severity', desc: 'Intensity of each symptom' },
  { icon: BrainCircuit, title: 'AI Intelligence', desc: 'Deep pattern & correlation analysis' },
  { icon: ShieldAlert, title: 'Risk Assessment', desc: 'Multi-model risk calculation' },
  { icon: Lightbulb, title: 'Explainability', desc: 'SHAP-powered reasoning' },
  { icon: ListChecks, title: 'Recommendations', desc: 'Personalized next steps' },
  { icon: ClipboardCheck, title: 'Health Passport', desc: 'Track, compare & improve' },
]

function StepNode({ step, index, progress }: { step: Step; index: number; progress: any }) {
  const threshold = index / STEPS.length
  const nodeOpacity = useTransform(progress, [threshold - 0.05, threshold + 0.02], [0.3, 1])
  const nodeScale = useTransform(progress, [threshold - 0.05, threshold + 0.02], [0.85, 1])
  const glowOpacity = useTransform(progress, [threshold - 0.05, threshold + 0.02], [0, 1])

  const Icon = step.icon
  const isEngine = index === 5 // AI Intelligence is the center node

  return (
    <motion.div
      style={{ opacity: nodeOpacity, scale: nodeScale }}
      className="relative flex items-start gap-4"
    >
      {/* Connector line (except last) */}
      {index < STEPS.length - 1 && (
        <div className="absolute left-[23px] top-12 h-[calc(100%+8px)] w-px bg-gradient-to-b from-primary/30 to-primary/5" />
      )}

      {/* Node circle */}
      <div className="relative z-10 flex flex-col items-center">
        <motion.div
          className={cn(
            'relative flex size-12 items-center justify-center rounded-full border backdrop-blur-sm',
            isEngine
              ? 'border-primary/60 bg-gradient-to-b from-primary/30 to-background'
              : 'border-primary/30 bg-card'
          )}
        >
          {/* Glow ring */}
          <motion.span
            style={{ opacity: glowOpacity }}
            className={cn(
              'absolute inset-0 rounded-full blur-sm',
              isEngine ? 'bg-primary/30' : 'bg-primary/15'
            )}
          />
          <Icon className="relative size-5 text-primary" />
        </motion.div>
      </div>

      {/* Text */}
      <div className="pb-8 pt-2">
        <p className={cn('text-sm font-semibold', isEngine && 'text-primary')}>{step.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{step.desc}</p>
      </div>
    </motion.div>
  )
}

export function UnderstandingFlow() {
  const containerRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  })

  return (
    <section ref={containerRef} className="relative mx-auto max-w-7xl px-4 py-16 md:py-20">
      <Reveal>
        <SectionLabel index="03">How AI CURE Understands Health</SectionLabel>
        <h2 className="mt-5 max-w-xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          From Raw Signals to{' '}
          <span className="text-glow bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Intelligent Insight
          </span>
        </h2>
        <p className="mt-3 max-w-lg text-pretty leading-relaxed text-muted-foreground">
          AI CURE processes your health signals through a 10-stage intelligence pipeline — each step
          lights up as you scroll.
        </p>
      </Reveal>

      <div className="mt-10 grid grid-cols-1 gap-0 lg:grid-cols-2 lg:gap-12">
        {/* Left column */}
        <div className="space-y-0">
          {STEPS.slice(0, 5).map((step, i) => (
            <StepNode key={step.title} step={step} index={i} progress={scrollYProgress} />
          ))}
        </div>
        {/* Right column */}
        <div className="space-y-0">
          {STEPS.slice(5).map((step, i) => (
            <StepNode key={step.title} step={step} index={i + 5} progress={scrollYProgress} />
          ))}
        </div>
      </div>
    </section>
  )
}
