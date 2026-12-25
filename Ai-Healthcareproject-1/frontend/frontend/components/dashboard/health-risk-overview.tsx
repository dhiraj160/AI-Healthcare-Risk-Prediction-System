'use client'

import React from 'react'
import { ShieldCheck, Check, ArrowRight } from 'lucide-react'

const RISK_BREAKDOWN = [
  { label: 'Lifestyle Score', value: '92%', color: '#22c55e' },
  { label: 'Activity Level', value: '85%', color: '#06b6d4' },
  { label: 'Diet Quality', value: '78%', color: '#f97316' },
  { label: 'Hydration Level', value: '88%', color: '#a855f7' },
]

interface HealthRiskOverviewProps {
  onOpenModal?: (type: 'risk-matrix') => void
}

export function HealthRiskOverview({ onOpenModal }: HealthRiskOverviewProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl p-5 bg-background/60 backdrop-blur-2xl border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-primary/40 hover:shadow-[0_8px_32px_0_rgba(0,0,0,0.37),0_0_25px_-4px_oklch(0.62_0.24_262/25%)] transition-all duration-300 flex flex-col justify-between h-full group">
      {/* Top hairline matching sidebar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      <div className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-teal-500/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Header */}
      <div className="flex items-center gap-2.5 mb-4 relative z-10">
        <div className="size-8 rounded-lg bg-teal-500/15 border border-teal-400/30 flex items-center justify-center text-teal-400 shadow-[0_0_12px_rgba(45,212,191,0.2)] transition-transform duration-300 group-hover:scale-110">
          <ShieldCheck className="size-4.5" />
        </div>
        <h3 className="text-base font-bold text-white tracking-wide">Health Risk Overview</h3>
      </div>

      {/* Content: Donut Chart on Left, Checklist on Right */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center relative z-10">
        {/* Donut Chart with glowing center */}
        <div className="relative size-40 sm:size-44 mx-auto flex items-center justify-center">
          <svg className="size-full -rotate-90" viewBox="0 0 120 120">
            {/* Background ring */}
            <circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="12"
            />
            {/* Teal/Emerald Segment (~65%) */}
            <circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke="#2dd4bf"
              strokeWidth="12"
              strokeDasharray="301.6"
              strokeDashoffset="105"
              strokeLinecap="round"
              className="drop-shadow-[0_0_8px_rgba(45,212,191,0.5)]"
            />
            {/* Amber Segment (~25%) */}
            <circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="12"
              strokeDasharray="301.6"
              strokeDashoffset="225"
              strokeLinecap="round"
              className="drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]"
            />
            {/* Indigo/Blue Segment (~10%) */}
            <circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke="oklch(0.62 0.24 262)"
              strokeWidth="12"
              strokeDasharray="301.6"
              strokeDashoffset="272"
              strokeLinecap="round"
              className="drop-shadow-[0_0_6px_oklch(0.62_0.24_262/60%)]"
            />
          </svg>

          {/* Center Label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-black text-white tracking-tight leading-none font-sans">Low</span>
            <span className="text-xs font-semibold text-teal-400 mt-0.5 tracking-wider uppercase font-mono">Risk</span>
          </div>
        </div>

        {/* Right side: 4 metric percentages with dot indicators matching the reference image */}
        <div className="space-y-2.5">
          {RISK_BREAKDOWN.map((item) => (
            <div key={item.label} className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="size-2.5 rounded-full shrink-0 shadow-[0_0_8px]"
                  style={{
                    backgroundColor: item.color,
                    boxShadow: `0 0 8px ${item.color}80`,
                  }}
                />
                <span className="text-slate-300 font-medium">{item.label}</span>
              </div>
              <span className="font-mono font-bold text-white text-xs">{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Health Risk Callout Pill matching Reference Image */}
      <div className="mt-4 pt-3 border-t border-white/10 relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 flex-1">
          <span className="text-amber-400 text-sm">💡</span>
          <p className="text-[11px] text-emerald-300/90 leading-tight">
            Your overall health risk is <span className="font-bold text-emerald-300">low</span>. Keep following a healthy lifestyle!
          </p>
        </div>
        <button
          onClick={() => onOpenModal?.('risk-matrix')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.04] text-[11px] font-semibold text-slate-300 hover:bg-teal-500/15 hover:border-teal-400/40 hover:text-white transition-all shrink-0"
        >
          <span>Details</span>
          <ArrowRight className="size-3 text-teal-400" />
        </button>
      </div>
    </div>
  )
}
