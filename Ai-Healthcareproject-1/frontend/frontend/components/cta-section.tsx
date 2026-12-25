'use client'

import { motion } from 'motion/react'
import { ArrowRight, Sparkles, ShieldCheck, HeartPulse } from 'lucide-react'
import { SectionLabel } from './primitives'
import { stagger, fadeUp } from '@/lib/motion'

const POINTS = [
  { icon: Sparkles, title: 'AI-Powered', sub: 'Intelligence' },
  { icon: ShieldCheck, title: '100% Secure', sub: '& Private' },
  { icon: HeartPulse, title: 'Built for Your', sub: 'Health Journey' },
]

export function CtaSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-[#030712] border border-white/5 pt-12 pb-32 md:pt-20 md:pb-48">
        
        {/* ── Cinematic Earth Horizon Background ── */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 top-[20%] z-0">
          <motion.img
            src="/earth-glow.png"
            alt="Earth Horizon"
            className="h-full w-full object-cover object-bottom opacity-90"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
          />
          {/* Top fade gradient */}
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#030712] to-transparent" />
          {/* Bottom edge fade */}
          <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#030712]/50 to-transparent" />
        </div>

        {/* ── CTA Content ── */}
        <motion.div
          variants={stagger(0.12)}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="relative z-10 px-6 md:px-12 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_auto] lg:items-start"
        >
          {/* Left Side */}
          <div className="max-w-2xl">
            <motion.div variants={fadeUp}>
              <SectionLabel index="12">Start Your Health Journey</SectionLabel>
            </motion.div>
            
            <motion.h2
              variants={fadeUp}
              className="mt-6 text-balance text-4xl font-bold tracking-tight text-white sm:text-5xl"
            >
              Ready to Understand Your Health Better?
            </motion.h2>
            
            <motion.p variants={fadeUp} className="mt-4 max-w-xl text-pretty text-lg leading-relaxed text-slate-300">
              Join thousands using AI CURE to transform symptoms, lifestyle, duration, severity, and health history into explainable health intelligence.
            </motion.p>
            
            <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center gap-4">
              <motion.a
                href="/assessment"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="group flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-black transition-colors hover:bg-slate-100 shadow-[0_0_30px_rgba(255,255,255,0.15)]"
              >
                Start Your Assessment Now
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </motion.a>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="rounded-full border border-white/10 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/10"
              >
                Explore Demo
              </motion.button>
            </motion.div>
          </div>

          {/* Right Side Feature Points */}
          <motion.div variants={fadeUp} className="flex gap-6 pt-2 lg:pt-12 lg:pr-8">
            {POINTS.map((p) => (
              <div key={p.title} className="flex flex-col items-center text-center">
                <span className="mb-3 flex size-12 items-center justify-center rounded-[1rem] bg-white/5 backdrop-blur-md border border-white/10 text-white shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                  <p.icon className="size-5 text-slate-200" strokeWidth={1.5} />
                </span>
                <span className="text-[11px] font-bold tracking-wide text-white/90">{p.title}</span>
                <span className="text-[11px] text-white/60">{p.sub}</span>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
