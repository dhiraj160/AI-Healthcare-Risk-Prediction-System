'use client'

import { motion } from 'motion/react'
import {
  Lock,
  UserCheck,
  Eye,
  Stethoscope,
  ShieldCheck,
  BanknoteIcon,
  type LucideIcon,
} from 'lucide-react'
import { Reveal, SectionLabel } from './primitives'
import { revealViewport } from '@/lib/motion'

const TRUST_CARDS: { icon: LucideIcon; title: string; desc: string }[] = [
  {
    icon: Lock,
    title: 'End-to-End Encryption',
    desc: 'All health data is encrypted in transit and at rest using AES-256. No one — not even us — can access your raw data.',
  },
  {
    icon: UserCheck,
    title: 'You Own Your Data',
    desc: 'Full data portability and deletion rights. Export or permanently delete your data at any time.',
  },
  {
    icon: Eye,
    title: 'Transparent AI',
    desc: 'Every prediction includes a full SHAP explanation. No black-box decisions — you always see why.',
  },
  {
    icon: ShieldCheck,
    title: 'Explainable Results',
    desc: 'Risk scores are decomposed into individual feature contributions so you and your doctor can understand them.',
  },
  {
    icon: Stethoscope,
    title: 'Clinical Knowledge Based',
    desc: 'Models are trained on peer-reviewed medical literature and validated against clinical datasets.',
  },
  {
    icon: BanknoteIcon,
    title: 'No Data Selling',
    desc: 'We will never sell, share, or monetize your health data. Your health information is not a product.',
  },
]

export function TrustCenter() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 md:py-20">
      <Reveal>
        <SectionLabel index="08">Trust & Privacy Center</SectionLabel>
        <h2 className="mt-5 max-w-xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          Built on{' '}
          <span className="text-glow bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Trust, Transparency
          </span>{' '}
          & Privacy
        </h2>
        <p className="mt-3 max-w-lg text-pretty leading-relaxed text-muted-foreground">
          Your health data deserves the highest standard of protection. AI CURE is designed with privacy-first architecture from the ground up.
        </p>
      </Reveal>

      <motion.div
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
        initial="hidden"
        whileInView="show"
        viewport={revealViewport}
        className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {TRUST_CARDS.map((card) => (
          <motion.div
            key={card.title}
            variants={{
              hidden: { opacity: 0, y: 24 },
              show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
            }}
            whileHover={{ y: -6, transition: { duration: 0.25 } }}
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40 p-5 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-cyan-500/40 hover:shadow-[0_20px_50px_-20px_rgba(6,182,212,0.3)] transition-all duration-300"
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
            {/* Glow effect on hover */}
            <div className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-primary/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />

            <span className="relative flex size-10 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary transition-all duration-300 group-hover:shadow-[0_0_16px_oklch(0.62_0.24_262/50%)]">
              <card.icon className="size-5" />
            </span>
            <p className="mt-4 text-sm font-semibold text-foreground">{card.title}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{card.desc}</p>
          </motion.div>
        ))}
      </motion.div>
    </section>
  )
}
