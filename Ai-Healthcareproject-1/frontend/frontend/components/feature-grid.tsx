'use client'

import { motion } from 'motion/react'
import {
  ArrowRight,
  Lock,
  UserCheck,
  Eye,
  Stethoscope,
  Sparkles,
  ChevronRight,
} from 'lucide-react'
import { Reveal, SectionLabel } from './primitives'
import { AnimatedCounter } from './animated-counter'
import { revealViewport } from '@/lib/motion'

const SHAP = [
  { label: 'Sleep Quality', value: 0.42, positive: true },
  { label: 'Physical Activity', value: -0.31, positive: false },
  { label: 'Stress Level', value: 0.27, positive: true },
  { label: 'Diet Quality', value: -0.18, positive: false },
  { label: 'BMI', value: 0.14, positive: true },
]

const TRUST = [
  { icon: Lock, title: 'End-to-End Encryption', desc: 'Your data is always protected' },
  { icon: UserCheck, title: 'You Own Your Data', desc: 'We never sell your data' },
  { icon: Eye, title: 'Transparent AI', desc: 'Every prediction is explainable' },
  { icon: Stethoscope, title: 'Clinically Informed', desc: 'Built with medical understanding' },
]

function CardFooterLink({ label }: { label: string }) {
  return (
    <button className="group mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/10 py-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20">
      {label}
      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
    </button>
  )
}

export function FeatureGrid() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16">
      <motion.div
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}
        initial="hidden"
        whileInView="show"
        viewport={revealViewport}
        className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4"
      >
        {/* SHAP */}
        <Card>
          <SectionLabel index="04" className="mb-4">
            Explainable AI (SHAP)
          </SectionLabel>
          <p className="mb-4 text-sm font-semibold">Why AI thinks this?</p>
          <div className="space-y-3">
            {SHAP.map((s, i) => (
              <div key={s.label} className="text-xs">
                <div className="mb-1 flex justify-between">
                  <span className="text-muted-foreground">{s.label}</span>
                  <span
                    className="font-mono font-semibold"
                    style={{ color: s.positive ? 'oklch(0.62 0.21 262)' : 'oklch(0.72 0.16 210)' }}
                  >
                    {s.value > 0 ? '+' : ''}
                    {s.value.toFixed(2)}
                  </span>
                </div>
                <span className="block h-1.5 overflow-hidden rounded-full bg-secondary">
                  <motion.span
                    className="block h-full rounded-full"
                    style={{
                      background: s.positive ? 'oklch(0.62 0.21 262)' : 'oklch(0.72 0.16 210)',
                    }}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${Math.abs(s.value) * 160}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, delay: 0.2 + i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                  />
                </span>
              </div>
            ))}
          </div>
          <CardFooterLink label="Explore Full Explanation" />
        </Card>

        {/* Timeline */}
        <Card>
          <SectionLabel index="05" className="mb-4">
            Health Passport Timeline
          </SectionLabel>
          <Sparkline />
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
            <Stat label="Assessments" value={6} />
            <Stat label="Avg. Risk Score" value={32} />
            <Stat label="Improvement" value={18} suffix="%" positive />
          </div>
          <CardFooterLink label="Open Health Passport" />
        </Card>

        {/* AI Assistant */}
        <Card>
          <SectionLabel index="06" className="mb-4">
            AI Assistant Experience
          </SectionLabel>
          <div className="space-y-3">
            <motion.div
              initial={{ opacity: 0, x: 12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="ml-auto max-w-[80%] rounded-2xl rounded-tr-sm bg-primary/20 px-3 py-2 text-xs leading-relaxed"
            >
              I feel tired even after sleeping enough.
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.6 }}
              className="flex max-w-[90%] gap-2"
            >
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent">
                <Sparkles className="size-3.5" />
              </span>
              <p className="rounded-2xl rounded-tl-sm border border-border bg-secondary px-3 py-2 text-xs leading-relaxed">
                I noticed your sleep quality has been low for 3 assessments. Would you like me to show
                possible reasons and suggestions?
              </p>
            </motion.div>
            <div className="flex justify-center gap-1 pt-1">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="size-1.5 rounded-full bg-primary"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </div>
          </div>
          <CardFooterLink label="Talk to AI Assistant" />
        </Card>

        {/* Trust */}
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <SectionLabel index="07">Trust & Privacy Center</SectionLabel>
            <ChevronRight className="size-4 text-muted-foreground" />
          </div>
          <ul className="space-y-3">
            {TRUST.map((t) => (
              <li key={t.title} className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <t.icon className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold">{t.title}</p>
                  <p className="text-[11px] text-muted-foreground">{t.desc}</p>
                </div>
              </li>
            ))}
          </ul>
          <CardFooterLink label="Learn About Our Security" />
        </Card>
      </motion.div>
    </section>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 28 },
        show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
      }}
      whileHover={{ y: -6 }}
      className="flex flex-col rounded-2xl border border-border bg-card/70 p-5 backdrop-blur-sm transition-shadow hover:shadow-[0_20px_50px_-20px_oklch(0.62_0.24_262/60%)]"
    >
      {children}
    </motion.div>
  )
}

function Stat({
  label,
  value,
  suffix,
  positive,
}: {
  label: string
  value: number
  suffix?: string
  positive?: boolean
}) {
  return (
    <div>
      <p
        className="font-mono text-lg font-bold"
        style={positive ? { color: 'oklch(0.74 0.19 155)' } : undefined}
      >
        <AnimatedCounter value={value} suffix={suffix} />
      </p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  )
}

function Sparkline() {
  // Jan-Jun risk scores (higher = worse); trending down = improvement
  const pts = [39, 34, 37, 30, 28, 32]
  const w = 260
  const h = 90
  const max = 45
  const min = 20
  const coords = pts.map((p, i) => {
    const x = (i / (pts.length - 1)) * w
    const y = h - ((p - min) / (max - min)) * h
    return [x, y] as const
  })
  const path = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c[0]} ${c[1]}`).join(' ')
  const area = `${path} L ${w} ${h} L 0 ${h} Z`
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.62 0.21 262 / 40%)" />
            <stop offset="100%" stopColor="oklch(0.62 0.21 262 / 0%)" />
          </linearGradient>
        </defs>
        <motion.path
          d={area}
          fill="url(#spark)"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay: 0.6 }}
        />
        <motion.path
          d={path}
          fill="none"
          stroke="oklch(0.72 0.16 210)"
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.circle
          cx={coords[4][0]}
          cy={coords[4][1]}
          r="4"
          fill="oklch(0.72 0.16 210)"
          initial={{ scale: 0 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 1.4, type: 'spring' }}
        />
      </svg>
      <div className="mt-1 flex justify-between text-[9px] text-muted-foreground">
        {months.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>
    </div>
  )
}
