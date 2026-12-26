'use client'

import React, { useState } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'motion/react'
import {
  BarChart2,
  ShieldCheck,
  Zap,
  FileText,
  SlidersHorizontal,
  Search,
  Sparkles,
  HeartPulse,
  Stethoscope,
  MessageSquareText,
  MapPin,
  User,
  ArrowRight,
} from 'lucide-react'
import { DashboardSidebar } from '@/components/dashboard/dashboard-sidebar'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { MetricCards } from '@/components/dashboard/metric-cards'
import { HealthTrendsChart } from '@/components/dashboard/health-trends-chart'
import { HealthRiskOverview } from '@/components/dashboard/health-risk-overview'
import { QuickActions } from '@/components/dashboard/quick-actions'
import { RecentReports } from '@/components/dashboard/recent-reports'
import { HealthTip } from '@/components/dashboard/health-tip'
import type { ModalType } from '@/components/dashboard/expanded-card-modal'
import { useUserProfile } from '@/lib/user-profile'
import { cn } from '@/lib/utils'

const TabLoadingFallback = () => (
  <div className="min-h-[360px] rounded-3xl border border-white/10 bg-background/60 backdrop-blur-xl flex items-center justify-center text-xs font-mono text-muted-foreground">
    Loading module...
  </div>
)

const ExpandedCardModal = dynamic(
  () => import('@/components/dashboard/expanded-card-modal').then((m) => m.ExpandedCardModal),
  { ssr: false }
)
const ProfileCompletionModal = dynamic(
  () => import('@/components/dashboard/profile-completion-modal').then((m) => m.ProfileCompletionModal),
  { ssr: false }
)
const AiHealthCopilotView = dynamic(
  () => import('@/components/dashboard/ai-health-copilot-view').then((m) => m.AiHealthCopilotView),
  { ssr: false, loading: TabLoadingFallback }
)
const HospitalLocatorView = dynamic(
  () => import('@/components/dashboard/hospital-locator-view').then((m) => m.HospitalLocatorView),
  { ssr: false, loading: TabLoadingFallback }
)
const ClinicalReportsView = dynamic(
  () => import('@/components/dashboard/clinical-reports-view').then((m) => m.ClinicalReportsView),
  { ssr: false, loading: TabLoadingFallback }
)
const DiseasePredictionView = dynamic(
  () => import('@/components/dashboard/disease-prediction-view').then((m) => m.DiseasePredictionView),
  { ssr: false, loading: TabLoadingFallback }
)
const ProfilePassportView = dynamic(
  () => import('@/components/dashboard/profile-passport-view').then((m) => m.ProfilePassportView),
  { ssr: false, loading: TabLoadingFallback }
)

type FilterCategory = 'all' | 'vitals' | 'trends' | 'risk' | 'actions' | 'reports'

const CATEGORIES: { id: FilterCategory; label: string; icon: React.ElementType }[] = [
  { id: 'all', label: 'All Features', icon: SlidersHorizontal },
  { id: 'vitals', label: 'Vitals & Metrics', icon: HeartPulse },
  { id: 'trends', label: 'Health Trends', icon: BarChart2 },
  { id: 'risk', label: 'Risk Analysis', icon: ShieldCheck },
  { id: 'actions', label: 'Quick Actions', icon: Zap },
  { id: 'reports', label: 'Recent Reports', icon: FileText },
]

export default function DashboardPage() {
  const { profile, needsOnboarding } = useUserProfile()
  const [onboardingDismissed, setOnboardingDismissed] = useState(false)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [modalType, setModalType] = useState<ModalType>(null)
  const [modalData, setModalData] = useState<any>(null)

  const openModal = (type: ModalType, data?: any) => {
    setModalType(type)
    setModalData(data)
  }

  const closeModal = () => {
    setModalType(null)
    setModalData(null)
  }

  const matchesSearch = (text: string) => {
    if (!searchQuery.trim()) return true
    return text.toLowerCase().includes(searchQuery.toLowerCase().trim())
  }

  const showVitals = (activeCategory === 'all' || activeCategory === 'vitals') &&
    (matchesSearch('score') || matchesSearch('assessment') || matchesSearch('vital') || matchesSearch('checkup') || matchesSearch('hospital') || matchesSearch('heart'))

  const showTrends = (activeCategory === 'all' || activeCategory === 'trends') &&
    (matchesSearch('trend') || matchesSearch('score') || matchesSearch('activity') || matchesSearch('chart') || matchesSearch('graph'))

  const showRisk = (activeCategory === 'all' || activeCategory === 'risk') &&
    (matchesSearch('risk') || matchesSearch('overview') || matchesSearch('health') || matchesSearch('lifestyle'))

  const showActions = (activeCategory === 'all' || activeCategory === 'actions') &&
    (matchesSearch('action') || matchesSearch('scan') || matchesSearch('assistant') || matchesSearch('hospital') || matchesSearch('quick'))

  const showReports = (activeCategory === 'all' || activeCategory === 'reports') &&
    (matchesSearch('report') || matchesSearch('history') || matchesSearch('assessment') || matchesSearch('summary'))

  const showTip = (activeCategory === 'all' || activeCategory === 'actions') &&
    (matchesSearch('tip') || matchesSearch('water') || matchesSearch('hydration') || matchesSearch('kidney'))

  return (
    <div className="min-h-screen bg-background relative overflow-x-hidden text-foreground flex">
      {/* ── Landing-matched background, grid, and ambient glow ── */}
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
      <div className="bg-grid pointer-events-none absolute inset-0 -z-10 mask-fade-b opacity-40" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-background to-transparent -z-10" />

      {/* ── DESKTOP SIDEBAR (Fixed top-to-bottom so it never stops early) ── */}
      <div className="hidden lg:block fixed inset-y-0 left-0 w-64 h-screen min-h-screen z-30 shrink-0">
        <DashboardSidebar activeTab={activeTab} onSelectTab={setActiveTab} />
      </div>

      {/* ── MOBILE SIDEBAR DRAWER ── */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 250 }}
              className="fixed inset-y-0 left-0 z-50 lg:hidden shadow-2xl h-screen min-h-screen"
            >
              <DashboardSidebar
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                onCloseMobile={() => setMobileMenuOpen(false)}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── MAIN CONTENT AREA (Padded by lg:pl-64 for fixed sidebar) ── */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Header with Live Search Filter (Feature 07) */}
        <DashboardHeader
          userName={profile.name || 'Patient'}
          avatarUrl={profile.avatar || undefined}
          notificationCount={2}
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        {/* Dashboard Main Workspace */}
        <main className="flex-1 px-4 sm:px-6 md:px-8 py-6 space-y-6 max-w-[1600px] w-full mx-auto">
          {/* Greeting Area + Category Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                  OVERVIEW // 01
                </span>
                <span className="size-1 rounded-full bg-primary animate-ping" />
                <span className="text-xs text-muted-foreground">Health Profile Synchronized</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2 mt-1">
                <span>Good Morning{profile.name ? `, ${profile.name.split(' ')[0]}` : ''}!</span>
                <span className="inline-block animate-wave origin-[70%_70%]">👋</span>
              </h1>
              <p className="text-sm text-muted-foreground font-medium">
                Here's your personal health intelligence overview for today.
              </p>
            </div>

            {/* ── Category Filter Pills (Marked as comment per user annotation - preserved in codebase) ──
            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-background/60 backdrop-blur-xl border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)] overflow-x-auto max-w-full">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon
                const isSelected = activeCategory === cat.id
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={cn(
                      'relative flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 group',
                      isSelected
                        ? 'text-foreground shadow-[0_0_15px_oklch(0.62_0.24_262/35%)]'
                        : 'text-muted-foreground hover:text-foreground hover:bg-white/[0.04]'
                    )}
                  >
                    {isSelected && (
                      <motion.div
                        layoutId="activeCategoryPill"
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary/25 to-accent/25 border border-primary/40 backdrop-blur-md"
                      />
                    )}
                    <Icon className={cn('size-3.5 relative z-10 transition-transform group-hover:scale-110', isSelected ? 'text-primary' : 'text-muted-foreground')} />
                    <span className="relative z-10">{cat.label}</span>
                  </button>
                )
              })}
            </div>
            ── */}
          </div>

          {/* Feature 06: Smooth Section Navigation Transitions via AnimatePresence */}
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div
                key="tab-dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="space-y-6"
              >
                {/* Row 1: Top Metric Cards (Feature 01 Clickable 3D Glass, Feature 02 Glow, Feature 03 Animated Reactions, Feature 05 Expandable) */}
                {showVitals && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <MetricCards onOpenModal={(t) => openModal(t)} />
                  </motion.div>
                )}

                {/* Row 2: Health Trends (2/3) + Health Risk Overview (1/3) */}
                {(showTrends || showRisk) && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    {showTrends && (
                      <div className={cn(showRisk ? 'lg:col-span-7 xl:col-span-8' : 'lg:col-span-12', 'flex flex-col')}>
                        <HealthTrendsChart />
                      </div>
                    )}
                    {showRisk && (
                      <div className={cn(showTrends ? 'lg:col-span-5 xl:col-span-4' : 'lg:col-span-12', 'flex flex-col')}>
                        <HealthRiskOverview onOpenModal={(t) => openModal(t)} />
                      </div>
                    )}
                  </div>
                )}

                {/* Row 3: Quick Actions + Recent Reports + AI Health Tip (Equal height & alignment) */}
                {(showActions || showReports || showTip) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 items-stretch">
                    {showActions && (
                      <div className="lg:col-span-5 xl:col-span-5 flex flex-col">
                        <QuickActions onSelectTab={setActiveTab} />
                      </div>
                    )}
                    {showReports && (
                      <div className="lg:col-span-4 xl:col-span-4 flex flex-col">
                        <RecentReports onOpenModal={(t, d) => openModal(t, d)} onSelectTab={setActiveTab} />
                      </div>
                    )}
                    {showTip && (
                      <div className="md:col-span-2 lg:col-span-3 xl:col-span-3 flex flex-col">
                        <HealthTip onOpenModal={(t) => openModal(t)} />
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* Other sidebar views rendered with polished transitions */}
            {activeTab === 'prediction' && (
              <motion.div
                key="tab-prediction"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <DiseasePredictionView
                  onOpenModal={(t) => openModal(t as ModalType)}
                  onSelectTab={setActiveTab}
                />
              </motion.div>
            )}

            {activeTab === 'assistant' && (
              <motion.div
                key="tab-assistant"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <AiHealthCopilotView onOpenModal={(t) => openModal(t)} onSelectTab={setActiveTab} />
              </motion.div>
            )}

            {activeTab === 'hospitals' && (
              <motion.div
                key="tab-hospitals"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <HospitalLocatorView />
              </motion.div>
            )}

            {activeTab === 'reports' && (
              <motion.div
                key="tab-reports"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <ClinicalReportsView />
              </motion.div>
            )}

            {activeTab === 'profile' && (
              <motion.div
                key="tab-profile"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <ProfilePassportView />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Feature 05: Expandable Cards Interactive Modal */}
      <ExpandedCardModal type={modalType} data={modalData} onClose={closeModal} />

      <ProfileCompletionModal
        open={needsOnboarding && !onboardingDismissed}
        profile={profile}
        onComplete={() => setOnboardingDismissed(true)}
      />
    </div>
  )
}
