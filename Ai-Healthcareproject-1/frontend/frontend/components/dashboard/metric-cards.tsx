'use client'

import React from 'react'
import { motion } from 'motion/react'
import { HeartPulse, FileText, Calendar, Building2, Clock, MapPin } from 'lucide-react'
import { GlassCard3D } from './glass-card-3d'
import { useHealthStore } from '@/lib/health-store'

interface MetricCardsProps {
  onOpenModal?: (type: 'health-score' | 'assessments') => void
}

export function MetricCards({ onOpenModal }: MetricCardsProps) {
  const { healthScore, scoreDelta, assessmentCount, assessmentCountDelta, lastCheckup, hospitalsNearby } = useHealthStore()

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
      {/* 1. Health Score Card (Clickable 3D Glass Card) */}
      <GlassCard3D
        clickable
        onClick={() => onOpenModal?.('health-score')}
        glowColor="cyan"
        className="relative p-4.5 min-h-[118px] overflow-hidden"
        contentClassName="flex items-center justify-between gap-3 h-full"
      >
        <div className="flex items-start gap-3.5">
          <div className="size-11 rounded-2xl bg-primary/20 border border-primary/35 flex items-center justify-center shadow-[0_0_15px_oklch(0.62_0.24_262/28%)] shrink-0 transition-transform duration-300 group-hover:scale-110">
            <HeartPulse className="size-5.5 text-primary transition-transform duration-300 group-hover:animate-pulse" />
          </div>
          <div>
            <div className="text-2xl font-bold text-foreground tracking-tight font-sans leading-none">{healthScore.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground font-medium mt-1">Health Score</div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400 mt-0.5">
              <span>↑ {scoreDelta}</span>
            </div>
          </div>
        </div>

        {/* 1. Sparkline Indicator */}
        <div className="self-end ml-auto shrink-0 w-[76px] h-[38px] flex items-end justify-end relative pb-0.5">
          <div className="absolute inset-0 bg-primary/15 blur-md rounded-full pointer-events-none opacity-70 group-hover:opacity-100 transition-opacity" />
          <svg className="w-full h-full overflow-visible relative z-10 transition-transform duration-500 group-hover:scale-105" viewBox="0 0 64 36">
            <defs>
              <linearGradient id="cyanSparkGlow" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#34d399" />
              </linearGradient>
              <filter id="neonSparkShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#22d3ee" floodOpacity="0.85" />
              </filter>
            </defs>
            <path
              d="M 2 26 Q 14 30, 24 18 T 46 16 T 62 6"
              fill="none"
              stroke="url(#cyanSparkGlow)"
              strokeWidth="3"
              strokeLinecap="round"
              filter="url(#neonSparkShadow)"
              className="transition-all duration-300 group-hover:stroke-[3.5]"
            />
          </svg>
        </div>
      </GlassCard3D>

      {/* 2. Assessments Card (Clickable 3D Glass Card) */}
      <GlassCard3D
        clickable
        onClick={() => onOpenModal?.('assessments')}
        glowColor="purple"
        className="relative p-4.5 min-h-[118px] overflow-hidden"
        contentClassName="flex items-center justify-between gap-3 h-full"
      >
        <div className="flex items-start gap-3.5">
          <div className="size-11 rounded-2xl bg-purple-500/20 border border-purple-400/35 flex items-center justify-center shadow-[0_0_15px_rgba(168,85,247,0.3)] shrink-0 transition-transform duration-300 group-hover:scale-110">
            <FileText className="size-5.5 text-purple-300 transition-transform duration-300 group-hover:rotate-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-foreground tracking-tight leading-none">{assessmentCount}</div>
            <div className="text-xs text-muted-foreground font-medium mt-1">Assessments</div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400 mt-0.5">
              <span>↑ {assessmentCountDelta}</span>
            </div>
          </div>
        </div>

        {/* 2. 4-Bar Chart Indicator: 3D Purple Glowing Bars (54x38px) */}
        <div className="self-end ml-auto shrink-0 flex items-end gap-1.5 h-[38px] px-1 pb-0.5">
          <motion.div
            animate={{ height: ['12px', '18px', '12px'] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="w-2.5 rounded-full bg-purple-400/50 shadow-[0_0_6px_rgba(192,132,252,0.4)]"
          />
          <motion.div
            animate={{ height: ['18px', '25px', '18px'] }}
            transition={{ duration: 2.2, delay: 0.2, repeat: Infinity, ease: 'easeInOut' }}
            className="w-2.5 rounded-full bg-purple-400/70 shadow-[0_0_8px_rgba(192,132,252,0.6)]"
          />
          <motion.div
            animate={{ height: ['25px', '32px', '25px'] }}
            transition={{ duration: 2.2, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }}
            className="w-2.5 rounded-full bg-purple-400/90 shadow-[0_0_10px_rgba(192,132,252,0.8)]"
          />
          <motion.div
            animate={{ height: ['32px', '38px', '32px'] }}
            transition={{ duration: 2.2, delay: 0.6, repeat: Infinity, ease: 'easeInOut' }}
            className="w-2.5 rounded-full bg-purple-300 shadow-[0_0_14px_rgba(192,132,252,0.95),inset_0_1px_1px_rgba(255,255,255,0.7)]"
          />
        </div>
      </GlassCard3D>

      {/* 3. Last Checkup Card */}
      <GlassCard3D
        glowColor="cyan"
        className="relative p-4.5 min-h-[118px] overflow-hidden"
        contentClassName="flex items-center justify-between gap-3 h-full"
      >
        <div className="flex items-start gap-3.5">
          <div className="size-11 rounded-2xl bg-primary/20 border border-primary/35 flex items-center justify-center shadow-[0_0_15px_oklch(0.62_0.24_262/28%)] shrink-0 transition-transform duration-300 group-hover:scale-110">
            <Calendar className="size-5.5 text-primary transition-transform duration-300 group-hover:-rotate-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold text-foreground tracking-tight leading-none">{lastCheckup}</div>
            <div className="text-xs text-muted-foreground font-medium mt-1">Last Checkup</div>
          </div>
        </div>

        {/* 3. Clock Indicator: 3D Glass Disc */}
        <div className="self-end ml-auto shrink-0 size-10 rounded-full bg-gradient-to-br from-primary/25 to-accent/20 border border-primary/40 flex items-center justify-center text-primary shadow-[0_0_16px_oklch(0.62_0.24_262/30%),inset_0_1px_2px_rgba(255,255,255,0.25)] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12 pb-0.5">
          <Clock className="size-5 animate-[spin_10s_linear_infinite]" />
        </div>
      </GlassCard3D>

      {/* 4. Hospitals Nearby Card */}
      <GlassCard3D
        glowColor="teal"
        className="relative p-4.5 min-h-[118px] overflow-hidden"
        contentClassName="flex items-center justify-between gap-3 h-full"
      >
        <div className="flex items-start gap-3.5">
          <div className="size-11 rounded-2xl bg-purple-500/20 border border-purple-400/35 flex items-center justify-center shadow-[0_0_15px_rgba(168,85,247,0.3)] shrink-0 transition-transform duration-300 group-hover:scale-110">
            <Building2 className="size-5.5 text-purple-300 transition-transform duration-300 group-hover:scale-105" />
          </div>
          <div>
            <div className="text-2xl font-bold text-foreground tracking-tight leading-none">{hospitalsNearby}</div>
            <div className="text-xs text-muted-foreground font-medium mt-1">Hospitals Nearby</div>
          </div>
        </div>

        {/* 4. MapPin Indicator: 3D Glass Disc */}
        <div className="self-end ml-auto shrink-0 size-10 rounded-full bg-gradient-to-br from-primary/25 to-accent/20 border border-primary/40 flex items-center justify-center text-primary shadow-[0_0_16px_oklch(0.62_0.24_262/30%),inset_0_1px_2px_rgba(255,255,255,0.25)] transition-transform duration-300 group-hover:scale-110 pb-0.5">
          <motion.div
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <MapPin className="size-5" />
          </motion.div>
        </div>
      </GlassCard3D>
    </div>
  )
}
