'use client'

import { useRef } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import {
  User,
  Zap,
  Stethoscope,
  Clock,
  Gauge,
  FileClock,
  ShieldAlert,
  BrainCircuit,
  Activity,
  Sparkles,
  ListChecks,
  IdCard,
  type LucideIcon,
} from 'lucide-react'

type Node = { label: string; icon: LucideIcon; angle: number; kind: 'in' | 'out' }

// 12 nodes evenly distributed: 6 inputs on left arc (195°-345°), 6 outputs on right arc (15°-165°).
// Every single gap is exactly 30° across the full 360° circle.
const INPUTS: Node[] = [
  { label: 'Profile', icon: User, angle: 195, kind: 'in' },
  { label: 'Lifestyle', icon: Zap, angle: 225, kind: 'in' },
  { label: 'Symptoms', icon: Stethoscope, angle: 255, kind: 'in' },
  { label: 'Duration', icon: Clock, angle: 285, kind: 'in' },
  { label: 'Severity', icon: Gauge, angle: 315, kind: 'in' },
  { label: 'Health History', icon: FileClock, angle: 345, kind: 'in' },
]
const OUTPUTS: Node[] = [
  { label: 'Risk Assessment', icon: ShieldAlert, angle: 15, kind: 'out' },
  { label: 'Explainable AI', icon: BrainCircuit, angle: 45, kind: 'out' },
  { label: 'Clinical Intel', icon: Activity, angle: 75, kind: 'out' },
  { label: 'Health Profile', icon: Sparkles, angle: 105, kind: 'out' },
  { label: 'Recommendations', icon: ListChecks, angle: 135, kind: 'out' },
  { label: 'Health Passport', icon: IdCard, angle: 165, kind: 'out' },
]
const NODES = [...INPUTS, ...OUTPUTS]
const RADIUS = 34

function pos(angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180
  return { x: 50 + RADIUS * Math.cos(rad), y: 50 + RADIUS * Math.sin(rad) }
}

export function HealthCore() {
  const wrap = useRef<HTMLDivElement>(null)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [6, -6]), { stiffness: 120, damping: 18 })
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-6, 6]), { stiffness: 120, damping: 18 })

  function onMove(e: React.MouseEvent) {
    const r = wrap.current?.getBoundingClientRect()
    if (!r) return
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }
  function onLeave() {
    mx.set(0)
    my.set(0)
  }

  return (
    <div
      ref={wrap}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="relative mx-auto aspect-square w-[calc(100%-4rem)] sm:w-[calc(100%-6rem)] md:w-full max-w-[560px]"
      style={{ perspective: 1000 }}
    >
      <motion.div style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }} className="absolute inset-0">
        {/* signal lines */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden="true">
          <defs>
            <linearGradient id="inLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="oklch(0.62 0.24 262 / 0%)" />
              <stop offset="100%" stopColor="oklch(0.62 0.24 262 / 60%)" />
            </linearGradient>
            <linearGradient id="outLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="oklch(0.62 0.24 262 / 60%)" />
              <stop offset="100%" stopColor="oklch(0.62 0.24 262 / 0%)" />
            </linearGradient>
          </defs>
          {NODES.map((n, i) => {
            const p = pos(n.angle)
            return (
              <g key={n.label}>
                <motion.line
                  x1="50"
                  y1="50"
                  x2={p.x}
                  y2={p.y}
                  stroke={n.kind === 'in' ? 'url(#inLine)' : 'url(#outLine)'}
                  strokeWidth="0.5"
                  initial={{ pathLength: 0, opacity: 0 }}
                  whileInView={{ pathLength: 1, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, delay: 0.3 + i * 0.05 }}
                />
                {/* travelling signal pulse */}
                <motion.circle
                  r="0.9"
                  fill="oklch(0.62 0.24 262)"
                  initial={{ opacity: 0 }}
                  animate={{
                    cx: n.kind === 'in' ? [p.x, 50] : [50, p.x],
                    cy: n.kind === 'in' ? [p.y, 50] : [50, p.y],
                    opacity: [0, 1, 0],
                  }}
                  transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.25, ease: 'easeInOut' }}
                />
              </g>
            )
          })}
          <circle cx="50" cy="50" r="34" fill="none" stroke="oklch(0.62 0.21 262 / 12%)" strokeWidth="0.3" />
        </svg>

        {/* rotating rings */}
        <div className="absolute inset-[16%] animate-[spin-slow_44s_linear_infinite] rounded-full border border-dashed border-primary/20" />
        <div className="absolute inset-[25%] animate-[spin-reverse_30s_linear_infinite] rounded-full border border-dashed border-accent/20" />

        {/* Engine core */}
        <div className="absolute left-1/2 top-1/2 flex size-[34%] -translate-x-1/2 -translate-y-1/2 items-center justify-center">
          <motion.div
            animate={{ scale: [1, 1.07, 1] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-full bg-primary/30 blur-2xl"
          />
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ type: 'spring', stiffness: 120, damping: 14 }}
            className="relative flex size-full items-center justify-center rounded-full border border-primary/40 bg-gradient-to-b from-primary/25 to-background text-center shadow-[inset_0_0_34px_oklch(0.62_0.24_262/45%)]"
          >
            <span className="absolute inset-2 animate-[pulse-ring_3s_ease-in-out_infinite] rounded-full border border-primary/30" />
            <div className="px-2">
              <BrainCircuit className="mx-auto size-5 text-primary" />
              <p className="mt-1 text-[10px] font-bold uppercase leading-tight tracking-wide text-foreground sm:text-[11px]">
                AI Intelligence
                <br />
                <span className="text-primary">Engine</span>
              </p>
            </div>
          </motion.div>
        </div>

        {/* Permanently fixed nodes with exact 30° spacing */}
        {NODES.map((n, i) => {
          const p = pos(n.angle)
          const Icon = n.icon
          const isIn = n.kind === 'in'
          return (
            <motion.div
              key={n.label}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5"
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              initial={{ opacity: 0, scale: 0 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', stiffness: 200, damping: 16, delay: 0.3 + i * 0.05 }}
            >
              <motion.div
                whileHover={{ scale: 1.15 }}
                className={cnNode(isIn)}
              >
                <Icon className="size-5" strokeWidth={2} />
              </motion.div>
              <span className="whitespace-nowrap text-[10px] font-medium text-muted-foreground sm:text-xs">
                {n.label}
              </span>
            </motion.div>
          )
        })}
      </motion.div>
    </div>
  )
}

function cnNode(isIn: boolean) {
  return [
    'flex size-11 items-center justify-center rounded-full border backdrop-blur-md sm:size-12 transition-colors duration-200 cursor-pointer',
    isIn
      ? 'border-cyan-400/40 bg-slate-900/70 text-cyan-400 shadow-[0_0_20px_-4px_rgba(34,211,238,0.5)] hover:border-cyan-400 hover:shadow-[0_0_25px_rgba(34,211,238,0.8)]'
      : 'border-primary/40 bg-slate-900/70 text-primary shadow-[0_0_20px_-4px_oklch(0.62_0.24_262/60%)] hover:border-primary hover:shadow-[0_0_25px_oklch(0.62_0.24_262/90%)]',
  ].join(' ')
}
