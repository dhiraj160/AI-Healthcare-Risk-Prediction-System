'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { Zap, Stethoscope, MessageSquareText, MapPin, FileText } from 'lucide-react'

interface QuickActionsProps {
  onSelectTab?: (tab: string) => void
}

export function QuickActions({ onSelectTab }: QuickActionsProps) {
  const router = useRouter()

  const actions = [
    {
      id: 'scan',
      label: 'Start Health Scan',
      icon: Stethoscope,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10 hover:bg-cyan-500/20',
      border: 'border-cyan-500/20 hover:border-cyan-400/50',
      shadow: 'hover:shadow-[0_0_20px_rgba(6,182,212,0.25)]',
      onClick: () => router.push('/assessment'),
    },
    {
      id: 'assistant',
      label: 'Talk to AI Assistant',
      icon: MessageSquareText,
      color: 'text-purple-400',
      bg: 'bg-primary/10 hover:bg-primary/20',
      border: 'border-primary/20 hover:border-primary/50',
      shadow: 'hover:shadow-[0_0_20px_oklch(0.62_0.24_262/30%)]',
      onClick: () => onSelectTab?.('assistant'),
    },
    {
      id: 'hospitals',
      label: 'Find Nearby Hospitals',
      icon: MapPin,
      color: 'text-teal-400',
      bg: 'bg-teal-500/10 hover:bg-teal-500/20',
      border: 'border-teal-500/20 hover:border-teal-400/50',
      shadow: 'hover:shadow-[0_0_20px_rgba(45,212,191,0.25)]',
      onClick: () => onSelectTab?.('hospitals'),
    },
    {
      id: 'reports',
      label: 'View Reports',
      icon: FileText,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10 hover:bg-blue-500/20',
      border: 'border-blue-500/20 hover:border-blue-400/50',
      shadow: 'hover:shadow-[0_0_20px_rgba(59,130,246,0.25)]',
      onClick: () => onSelectTab?.('reports'),
    },
  ]

  return (
    <div className="relative overflow-hidden rounded-2xl p-5 bg-background/60 backdrop-blur-2xl border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-primary/40 transition-all duration-300 flex flex-col justify-between h-full group">
      {/* Top hairline matching sidebar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      <div className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-cyan-500/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Header */}
      <div className="flex items-center gap-2 mb-4 relative z-10">
        <Zap className="size-4 text-amber-400 fill-amber-400" />
        <h3 className="text-base font-bold text-white tracking-wide">Quick Actions</h3>
      </div>

      {/* 2x2 Action Tiles (flex-1 to distribute height nicely) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-3 relative z-10 flex-1 items-center">
        {actions.map((act) => {
          const Icon = act.icon
          return (
            <motion.button
              key={act.id}
              onClick={act.onClick}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className={`flex flex-col items-center justify-center p-3 sm:p-4 rounded-xl border text-center transition-all duration-300 ${act.bg} ${act.border} ${act.shadow} backdrop-blur-md group h-full`}
            >
              <div className="mb-2 size-9 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110">
                <Icon className={`size-5 ${act.color}`} />
              </div>
              <span className="text-xs font-semibold text-slate-200 group-hover:text-white leading-tight">
                {act.label}
              </span>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
