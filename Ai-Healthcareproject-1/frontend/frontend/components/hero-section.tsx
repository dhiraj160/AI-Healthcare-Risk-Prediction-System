'use client'

import { motion } from 'motion/react'
import {
  ArrowRight,
  Play,
  ShieldCheck,
  Lock,
  BrainCircuit,
  Stethoscope,
  Fingerprint,
  Sparkles,
} from 'lucide-react'
import { HealthCore } from './health-core'
import { SectionLabel, Reveal } from './primitives'
import { stagger, fadeUp } from '@/lib/motion'

const TRUST = [
  { icon: BrainCircuit, label: 'Explainable AI' },
  { icon: Lock, label: 'You Own Your Data' },
  { icon: ShieldCheck, label: 'End-to-End Encrypted' },
  { icon: Stethoscope, label: 'Clinical Knowledge' },
]

const TWIN_SIGNALS = ['Lifestyle', 'Symptoms', 'Duration', 'Severity', 'History']

export function HeroSection() {
  return (
    <section id="top" className="relative pt-32 md:pt-36">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
      <div className="bg-grid pointer-events-none absolute inset-0 -z-10 mask-fade-b opacity-40" />

      <div className="mx-auto grid max-w-[85rem] grid-cols-1 gap-10 px-4 lg:grid-cols-[1fr_1.35fr_0.9fr] lg:gap-8 xl:grid-cols-[1fr_1.45fr_0.9fr]">
        {/* Left: copy */}
        <motion.div variants={stagger(0.12)} initial="hidden" animate="show" className="flex flex-col justify-center">
          <motion.div variants={fadeUp}>
            <SectionLabel index="01">AI Health Intelligence Core</SectionLabel>
          </motion.div>
          <motion.h1
            variants={fadeUp}
            className="mt-6 text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl"
          >
            Your Personal{' '}
            <span className="text-glow bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              AI Health Intelligence
            </span>{' '}
            System
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-5 max-w-md text-pretty leading-relaxed text-muted-foreground">
            Transform symptoms, lifestyle, duration, severity, and health history into explainable
            risk intelligence and personalized recommendations.
          </motion.p>
          <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-3">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="group flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_8px_30px_-8px_oklch(0.62_0.24_262/70%)]"
            >
              Start Your Assessment
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 rounded-full border border-border bg-card/50 px-5 py-3 text-sm font-semibold text-foreground backdrop-blur-sm"
            >
              <Play className="size-4 fill-current" /> Explore Demo
            </motion.button>
          </motion.div>

          <motion.ul variants={fadeUp} className="mt-8 flex flex-wrap gap-x-5 gap-y-2">
            {TRUST.map((t) => (
              <li key={t.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <t.icon className="size-3.5 text-accent" />
                {t.label}
              </li>
            ))}
          </motion.ul>
        </motion.div>

        {/* Center: core */}
        <div className="flex items-center justify-center">
          <HealthCore />
        </div>

        {/* Right: patient health profile + engine legend */}
        <div className="flex flex-col justify-center gap-4">
          <Reveal className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40 p-5 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-cyan-500/40 transition-all duration-300 group" delay={0.1}>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
            <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-primary/15 blur-2xl" />
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Patient Health Profile</p>
              <span className="flex items-center gap-1 rounded-full bg-white/[0.06] border border-white/10 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                <Lock className="size-2.5 text-cyan-400" /> Locked
              </span>
            </div>

            {/* locked twin visual */}
            <div className="mt-5 flex flex-col items-center">
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="relative flex size-24 items-center justify-center rounded-full border border-dashed border-primary/40 bg-slate-950/40 backdrop-blur-md"
              >
                <div className="absolute inset-0 rounded-full bg-primary/10 blur-md" />
                <Fingerprint className="size-9 text-primary/70" />
              </motion.div>
              <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
                Your Health Profile is{' '}
                <span className="text-foreground">generated after your first assessment</span> and
                updates with every check-in.
              </p>
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {TWIN_SIGNALS.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-muted-foreground backdrop-blur-sm"
                >
                  {s}
                </span>
              ))}
            </div>

            <button className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-500/15 py-2 text-xs font-semibold text-cyan-300 ring-1 ring-inset ring-cyan-400/30 transition-all hover:bg-cyan-500 hover:text-white shadow-[0_0_15px_rgba(34,211,238,0.2)]">
              <Sparkles className="size-3.5" /> Start Health Assessment
            </button>
          </Reveal>

          <Reveal className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40 p-5 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-cyan-500/40 transition-all duration-300 group" delay={0.2}>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
            <p className="text-sm font-semibold">How the engine works</p>
            <ul className="mt-3 space-y-2 text-xs">
              <li className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
                <span className="text-muted-foreground">6 health signals flow in</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-primary shadow-[0_0_8px_oklch(0.62_0.24_262)]" />
                <span className="text-muted-foreground">AI Engine reasons over them</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-teal-400 shadow-[0_0_8px_#2dd4bf]" />
                <span className="text-muted-foreground">6 intelligent outputs flow out</span>
              </li>
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
