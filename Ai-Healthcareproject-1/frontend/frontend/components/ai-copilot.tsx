'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Sparkles, BrainCircuit, ChevronRight } from 'lucide-react'
import { Reveal, SectionLabel } from './primitives'

const CONVERSATION = [
  {
    type: 'ai' as const,
    delay: 0.3,
    message:
      "I noticed your sleep quality has declined across your last 3 assessments. Your average dropped from 7.2 to 5.8 hours.",
  },
  {
    type: 'ai' as const,
    delay: 1.2,
    message:
      "This correlates with a 12% increase in your fatigue-related risk markers. Would you like to explore possible causes?",
  },
  {
    type: 'user' as const,
    delay: 2.4,
    message: "Yes, what could be causing this?",
  },
  {
    type: 'ai' as const,
    delay: 3.2,
    message:
      "Based on your lifestyle data, I see two potential factors: your stress levels increased by 18% since January, and your screen time before bed has been consistently high. I'd recommend a wind-down routine starting 1 hour before sleep.",
  },
]

const SUGGESTIONS = [
  'Show my sleep trend graph',
  'Compare with last assessment',
  'Create a sleep improvement plan',
]

export function AiCopilot() {
  const [visibleMessages, setVisibleMessages] = useState(0)

  useEffect(() => {
    if (visibleMessages >= CONVERSATION.length) return
    const nextDelay = CONVERSATION[visibleMessages]?.delay ?? 1
    const prevDelay = visibleMessages > 0 ? CONVERSATION[visibleMessages - 1]?.delay ?? 0 : 0
    const timeout = setTimeout(
      () => setVisibleMessages((v) => v + 1),
      (nextDelay - prevDelay) * 1000
    )
    return () => clearTimeout(timeout)
  }, [visibleMessages])

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 md:py-20">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.2fr]">
        {/* Left: Description */}
        <Reveal className="flex flex-col justify-center">
          <SectionLabel index="07">AI Health Copilot</SectionLabel>
          <h2 className="mt-5 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            An Assistant That{' '}
            <span className="text-glow bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Actually Understands
            </span>{' '}
            Your Health
          </h2>
          <p className="mt-3 max-w-md text-pretty leading-relaxed text-muted-foreground">
            AI CURE's copilot doesn't just answer questions — it proactively detects patterns across
            your assessments, correlates lifestyle changes with risk shifts, and offers context-aware
            guidance.
          </p>
          <ul className="mt-6 space-y-2">
            {[
              'Detects patterns across multiple assessments',
              'Correlates lifestyle changes with risk shifts',
              'Provides evidence-based recommendations',
              'Learns from your Health Passport over time',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="size-1.5 rounded-full bg-primary" />
                {item}
              </li>
            ))}
          </ul>
        </Reveal>

        {/* Right: Chat Preview */}
        <Reveal delay={0.15} className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-cyan-500/40 transition-all duration-300 group">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
          {/* Header */}
          <div className="flex items-center gap-2.5 border-b border-border px-5 py-3.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary/15">
              <BrainCircuit className="size-4 text-primary" />
            </span>
            <div>
              <p className="text-xs font-semibold">AI Health Copilot</p>
              <p className="text-[10px] text-muted-foreground">Context-aware • Pattern Detection</p>
            </div>
            <span className="ml-auto flex items-center gap-1.5 text-[10px] text-positive">
              <span className="size-1.5 animate-pulse rounded-full bg-positive" />
              Active
            </span>
          </div>

          {/* Messages */}
          <div className="space-y-3 p-5 min-h-[280px]">
            <AnimatePresence>
              {CONVERSATION.slice(0, visibleMessages).map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className={msg.type === 'user' ? 'flex justify-end' : 'flex justify-start'}
                >
                  {msg.type === 'ai' ? (
                    <div className="flex max-w-[88%] gap-2">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent">
                        <Sparkles className="size-3.5" />
                      </span>
                      <p className="rounded-2xl rounded-tl-sm border border-border bg-secondary px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                        {msg.message}
                      </p>
                    </div>
                  ) : (
                    <p className="max-w-[75%] rounded-2xl rounded-tr-sm bg-primary/20 px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
                      {msg.message}
                    </p>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Typing indicator */}
            {visibleMessages < CONVERSATION.length && (
              <div className="flex items-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent">
                  <Sparkles className="size-3.5" />
                </span>
                <div className="flex gap-1 rounded-2xl rounded-tl-sm border border-border bg-secondary px-4 py-3">
                  {[0, 1, 2].map((j) => (
                    <motion.span
                      key={j}
                      className="size-1.5 rounded-full bg-muted-foreground"
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 1.2, repeat: Infinity, delay: j * 0.2 }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Suggestion chips */}
          {visibleMessages >= CONVERSATION.length && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="border-t border-border px-5 py-3"
            >
              <p className="mb-2 text-[10px] text-muted-foreground">Suggested follow-ups</p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    className="flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2.5 py-1 text-[10px] font-medium text-primary transition-colors hover:bg-primary/15"
                  >
                    <ChevronRight className="size-2.5" />
                    {s}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </Reveal>
      </div>
    </section>
  )
}
