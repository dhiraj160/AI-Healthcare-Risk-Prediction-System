'use client'

import React, { useState, useEffect } from 'react'
import { Search, Bell, ChevronDown, Activity, Menu } from 'lucide-react'

interface DashboardHeaderProps {
  userName?: string
  avatarUrl?: string
  notificationCount?: number
  searchValue?: string
  onSearchChange?: (val: string) => void
  onOpenMobileMenu?: () => void
}

export function DashboardHeader({
  userName = 'Patient',
  avatarUrl,
  notificationCount = 2,
  searchValue = '',
  onSearchChange,
  onOpenMobileMenu,
}: DashboardHeaderProps) {
  const [internalSearch, setInternalSearch] = useState('')
  const [backendStatus, setBackendStatus] = useState<{ online: boolean; model?: string }>({ online: false })
  const currentSearch = searchValue !== undefined ? searchValue : internalSearch

  useEffect(() => {
    const CACHE_KEY = 'aicure_backend_status_v1'
    try {
      const raw = sessionStorage.getItem(CACHE_KEY)
      if (raw) {
        const cached = JSON.parse(raw)
        if (cached && typeof cached.ts === 'number' && Date.now() - cached.ts < 15_000) {
          setBackendStatus(cached.data)
          return
        }
      }
    } catch {
      // Ignore storage errors
    }

    fetch('/api/backend-status')
      .then((res) => res.json())
      .then((data) => {
        setBackendStatus(data)
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }))
        } catch {
          // Ignore quota errors
        }
      })
      .catch(() => setBackendStatus({ online: false }))
  }, [])

  const handleChange = (val: string) => {
    setInternalSearch(val)
    onSearchChange?.(val)
  }

  return (
    <header className="w-full flex flex-col md:flex-row items-start md:items-center justify-between gap-4 py-4 px-4 sm:px-6 md:px-8 border-b border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_4px_24px_rgba(0,0,0,0.3),inset_0_1px_0_0_rgba(255,255,255,0.08)] relative z-20">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      {/* Left: Mobile Toggle & Search Bar */}
      <div className="flex items-center gap-3 w-full md:w-auto">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="p-2 rounded-xl border border-white/10 bg-white/5 text-muted-foreground hover:text-foreground md:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="size-5" />
          </button>
        )}

        <div className="relative flex-1 md:w-80 group">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            value={currentSearch}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="Search anything..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-full bg-white/[0.04] backdrop-blur-md border border-white/10 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 shadow-[inset_0_1px_1px_rgba(0,0,0,0.3)] transition-all"
          />
        </div>
      </div>

      {/* Right: Health Banner + Notification + User Profile */}
      <div className="flex items-center justify-between md:justify-end gap-3 sm:gap-4 w-full md:w-auto">
        {/* Glowing Healthcare Banner Pill */}
        <div className="hidden lg:flex items-center gap-3.5 px-4 py-2 rounded-2xl bg-gradient-to-r from-primary/15 via-background/60 to-accent/15 border border-primary/25 shadow-[0_4px_20px_oklch(0.62_0.24_262/15%),inset_0_1px_1px_rgba(255,255,255,0.12)] backdrop-blur-xl relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          <div className="size-8 rounded-xl bg-primary/20 border border-primary/40 flex items-center justify-center shrink-0 shadow-[0_0_12px_oklch(0.62_0.24_262/30%)]">
            <Activity className="size-4 text-primary" />
          </div>
          <div className="text-left pr-2">
            <div className="flex items-center gap-1.5">
              <span className={`inline-block size-2 rounded-full ${backendStatus.online ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]' : 'bg-primary'}`} />
              <p className="text-xs font-semibold text-foreground leading-tight">
                {backendStatus.online ? 'Backend AI Synchronized' : 'Take care of your health.'}
              </p>
            </div>
            <p className="text-[11px] text-muted-foreground leading-tight font-medium">
              {backendStatus.online ? `Flask Engine · ${backendStatus.model || 'V4_SCORING_ENGINE'}` : 'A healthier tomorrow starts today.'}
            </p>
          </div>
          {/* Medical Cross Graphic on the far right */}
          <div className="size-8 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0 text-primary shadow-[0_0_10px_oklch(0.62_0.24_262/25%)] font-bold text-lg">
            +
          </div>
        </div>

        {/* Notifications Bell */}
        <button
          className="relative size-10 rounded-full border border-white/10 bg-white/[0.04] backdrop-blur-md flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.08] hover:border-white/20 transition-all shadow-[0_4px_12px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]"
          aria-label="Notifications"
        >
          <Bell className="size-4.5" />
          {notificationCount > 0 && (
            <span className="absolute top-1.5 right-1.5 size-4 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-background shadow-[0_0_8px_#f43f5e]">
              {notificationCount}
            </span>
          )}
        </button>

        {/* User Profile Pill */}
        <div className="flex items-center gap-2.5 pl-2 cursor-pointer group">
          <div className="relative size-9 rounded-full ring-2 ring-primary/40 overflow-hidden bg-card/80 shadow-[0_0_10px_oklch(0.62_0.24_262/30%)]">
            <img
              src={avatarUrl || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80'}
              alt={userName}
              decoding="async"
              className="size-full object-cover"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">Hello, {userName}</span>
            <ChevronDown className="size-3.5 text-muted-foreground transition-transform group-hover:translate-y-0.5" />
          </div>
        </div>
      </div>
    </header>
  )
}
