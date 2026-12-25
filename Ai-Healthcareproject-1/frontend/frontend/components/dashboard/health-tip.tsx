'use client'

import React from 'react'
import { Lightbulb, ArrowRight } from 'lucide-react'

interface HealthTipProps {
  onOpenModal?: (type: 'hydration-guide') => void
}

export function HealthTip({ onOpenModal }: HealthTipProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl p-5 bg-background/60 backdrop-blur-2xl border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-primary/40 hover:shadow-[0_8px_32px_0_rgba(0,0,0,0.37),0_0_25px_-4px_oklch(0.62_0.24_262/25%)] flex flex-col justify-between h-full group transition-all duration-300">
      {/* Top hairline matching sidebar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      <div className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-amber-500/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Header */}
      <div className="flex items-center gap-2 mb-3 relative z-10">
        <div className="size-7 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 transition-transform group-hover:scale-110">
          <Lightbulb className="size-4" />
        </div>
        <h3 className="text-base font-bold text-white tracking-wide">AI Health Tip</h3>
      </div>

      {/* Main Content & Visual */}
      <div className="flex items-center justify-between gap-4 relative z-10">
        {/* Copy & CTA */}
        <div className="flex-1 space-y-3">
          <p className="text-xs text-slate-300 leading-relaxed max-w-[210px]">
            Drink enough water. It helps maintain healthy kidneys and supports overall health.
          </p>
          <button
            onClick={() => onOpenModal?.('hydration-guide')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-xs font-semibold text-cyan-300 hover:bg-cyan-500 hover:text-white transition-all shadow-[0_0_12px_rgba(6,182,212,0.2)] group"
          >
            <span>Learn More</span>
            <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        {/* Realistic Glass of Water Illustration / Graphic */}
        <div className="relative size-24 shrink-0 flex items-center justify-center">
          {/* Ambient Aqua Glow */}
          <div className="absolute inset-0 rounded-full bg-cyan-400/15 blur-xl pointer-events-none" />

          {/* Rendered Stylized Water Glass with Fresh Mint */}
          <svg viewBox="0 0 100 120" className="w-full h-full drop-shadow-[0_4px_16px_rgba(34,211,238,0.35)] overflow-visible">
            <defs>
              <linearGradient id="glassGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
                <stop offset="20%" stopColor="#22d3ee" stopOpacity="0.1" />
                <stop offset="80%" stopColor="#06b6d4" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.5" />
              </linearGradient>
              <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0.85" />
              </linearGradient>
            </defs>

            {/* Fresh Green Mint Leaves behind/beside glass */}
            <path
              d="M 68 85 C 85 75, 95 90, 85 105 C 75 105, 68 95, 68 85 Z"
              fill="#22c55e"
              opacity="0.9"
            />
            <path
              d="M 72 82 C 85 68, 98 78, 90 92 C 80 92, 75 85, 72 82 Z"
              fill="#16a34a"
              opacity="0.85"
            />
            <path
              d="M 15 90 C 5 80, 2 95, 12 105 C 22 105, 25 95, 15 90 Z"
              fill="#22c55e"
              opacity="0.85"
            />

            {/* Water body inside glass */}
            <path
              d="M 28 45 L 34 105 Q 50 110, 66 105 L 72 45 Q 50 48, 28 45 Z"
              fill="url(#waterGrad)"
            />

            {/* Glass Outer Rim & Body */}
            <path
              d="M 24 30 L 32 108 Q 50 115, 68 108 L 76 30 Q 50 34, 24 30 Z"
              fill="url(#glassGrad)"
              stroke="rgba(255,255,255,0.6)"
              strokeWidth="1.5"
            />

            {/* Water Surface Wave / Ellipse */}
            <ellipse
              cx="50"
              cy="45"
              rx="22"
              ry="4"
              fill="#bae6fd"
              opacity="0.6"
            />

            {/* Glass Rim Top Ellipse */}
            <ellipse
              cx="50"
              cy="30"
              rx="26"
              ry="5"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.5"
              opacity="0.75"
            />

            {/* Light reflection highlight on glass */}
            <path
              d="M 28 35 L 34 102"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.5"
            />
          </svg>
        </div>
      </div>
    </div>
  )
}
