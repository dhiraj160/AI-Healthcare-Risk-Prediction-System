'use client'

import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { clearUserProfile } from '@/lib/user-profile'
import {
  LayoutDashboard,
  HeartPulse,
  Stethoscope,
  MessageSquareText,
  MapPin,
  FileText,
  User,
  Settings,
  LogOut,
  ShieldCheck,
  Hexagon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface DashboardSidebarProps {
  activeTab?: string
  onSelectTab?: (tab: string) => void
  onCloseMobile?: () => void
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'prediction', label: 'Disease Prediction', icon: Stethoscope },
  { id: 'assistant', label: 'AI Health Assistant', icon: MessageSquareText },
  { id: 'hospitals', label: 'Hospital Locator', icon: MapPin },
  { id: 'reports', label: 'Reports & History', icon: FileText },
  { id: 'profile', label: 'My Profile', icon: User },
]

export function DashboardSidebar({
  activeTab = 'dashboard',
  onSelectTab,
  onCloseMobile,
}: DashboardSidebarProps) {
  const router = useRouter()

  const handleNavClick = (id: string) => {
    if (onSelectTab) {
      onSelectTab(id)
    }
    if (onCloseMobile) {
      onCloseMobile()
    }
  }

  const handleLogout = () => {
    // Optimistic UI: clear local state and navigate immediately while server invalidates session
    clearUserProfile()
    router.push('/auth')
    void fetch('/api/auth/logout', { method: 'POST', keepalive: true }).catch(() => {
      // Session cookie expires naturally if offline
    })
  }

  return (
    <aside className="w-64 flex flex-col justify-between h-full min-h-screen bg-background/60 backdrop-blur-2xl border-r border-white/10 p-5 select-none z-30 shadow-[4px_0_24px_0_rgba(0,0,0,0.4),inset_-1px_0_0_0_rgba(255,255,255,0.06)] relative overflow-y-auto overflow-x-hidden">
      {/* Top hairline matching landing navbar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      {/* Top Branding matching Landing Navbar */}
      <div className="relative z-10">
        <Link href="/" className="flex items-center gap-3 mb-8 group">
          <div className="size-10 rounded-2xl bg-primary/15 border border-primary/35 flex items-center justify-center shadow-[0_0_16px_oklch(0.62_0.24_262/40%)] shrink-0 transition-transform group-hover:scale-105">
            <HeartPulse className="size-5.5 text-primary animate-pulse" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-extrabold tracking-wide text-foreground">AI CURE</span>
            <span className="text-[10px] text-muted-foreground tracking-wide font-sans">AI Healthcare Agent</span>
          </div>
        </Link>

        {/* Navigation Items matching landing navbar glass styling */}
        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={cn(
                  'w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 text-left relative overflow-hidden group',
                  isActive
                    ? 'bg-gradient-to-r from-primary/25 via-accent/15 to-transparent text-foreground border border-primary/40 shadow-[0_8px_30px_-12px_oklch(0.62_0.24_262/50%),inset_0_1px_1px_rgba(255,255,255,0.16)] font-semibold backdrop-blur-md'
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/[0.06] hover:border hover:border-white/10'
                )}
              >
                {isActive && (
                  <>
                    <div className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 rounded-r-full bg-primary shadow-[0_0_14px_oklch(0.62_0.24_262/80%)]" />
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
                  </>
                )}
                <Icon className={cn('size-4.5 transition-all duration-300', isActive ? 'text-primary scale-110' : 'text-muted-foreground group-hover:text-accent group-hover:scale-110')} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* Bottom Section */}
      <div className="space-y-4 pt-6 border-t border-white/10 relative z-10">
        <div className="space-y-1">
          <button
            onClick={() => handleNavClick('settings')}
            className={cn(
              'w-full flex items-center gap-3.5 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 text-left',
              activeTab === 'settings'
                ? 'bg-white/10 text-foreground border border-white/15'
                : 'text-muted-foreground hover:text-foreground hover:bg-white/[0.05]'
            )}
          >
            <Settings className="size-4.5 text-muted-foreground" />
            <span>Settings</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3.5 px-4 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-200 text-left"
          >
            <LogOut className="size-4.5 text-muted-foreground" />
            <span>Logout</span>
          </button>
        </div>

        {/* Priority Promo Card matching landing navbar palette */}
        <div className="relative overflow-hidden rounded-2xl p-4 bg-background/60 backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.12)] group">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          
          <div className="relative z-10 flex items-start gap-3">
            <div className="size-8 rounded-lg bg-primary/15 border border-primary/35 flex items-center justify-center shrink-0">
              <ShieldCheck className="size-4.5 text-primary" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground leading-tight tracking-wide">Your Health</p>
              <p className="text-xs font-bold text-foreground leading-tight tracking-wide">Our Priority</p>
              <p className="text-[10px] text-muted-foreground mt-1 leading-snug">Powered by Advanced AI Technology</p>
            </div>
          </div>
          <div className="absolute -bottom-6 left-0 right-0 h-12 bg-gradient-to-t from-primary/20 to-transparent blur-md pointer-events-none" />
        </div>
      </div>
    </aside>
  )
}
