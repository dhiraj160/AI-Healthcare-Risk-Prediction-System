'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'motion/react'
import { Activity, Command, Menu, X, User, Search } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV = ['Home', 'How It Works', 'Intelligence', 'Health Passport', 'AI Copilot', 'About']

export function SiteHeader() {
  const [active, setActive] = useState('Home')
  const [scrolled, setScrolled] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 24))

  function openPalette() {
    window.dispatchEvent(new CustomEvent('open-command-palette'))
  }

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4"
    >
      <div
        className={cn(
          'relative flex w-full max-w-7xl items-center justify-between gap-4 rounded-2xl border px-4 py-3 transition-all duration-500',
          scrolled
            ? 'border-white/10 bg-background/60 shadow-[0_8px_40px_-12px_oklch(0.62_0.24_262/45%)] backdrop-blur-2xl'
            : 'border-white/5 bg-background/25 backdrop-blur-xl',
        )}
      >
        {/* liquid glass sheen */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
          <div className="absolute -top-1/2 left-1/4 h-[200%] w-1/3 -rotate-12 bg-gradient-to-b from-white/[0.06] to-transparent" />
        </div>

        {/* Brand */}
        <a href="#top" className="relative flex items-center gap-2.5">
          <span className="relative flex size-9 items-center justify-center rounded-xl bg-primary/15">
            <span className="absolute inset-0 animate-[pulse-ring_3s_ease-in-out_infinite] rounded-xl bg-primary/20" />
            <Activity className="relative size-5 text-primary" strokeWidth={2.5} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-sm font-bold tracking-tight">AI CURE</span>
            <span className="text-[10px] text-muted-foreground">Clinical Health Intelligence</span>
          </span>
        </a>

        {/* Nav — liquid hover + glow active */}
        <nav
          className="relative hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1 lg:flex"
          onMouseLeave={() => setHovered(null)}
        >
          {NAV.map((item) => (
            <button
              key={item}
              onClick={() => setActive(item)}
              onMouseEnter={() => setHovered(item)}
              className="relative rounded-full px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {hovered === item && (
                <motion.span
                  layoutId="nav-hover"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-white/[0.06]"
                />
              )}
              {active === item && (
                <motion.span
                  layoutId="nav-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-primary/15 shadow-[0_0_16px_-2px_oklch(0.62_0.24_262/70%)] ring-1 ring-inset ring-primary/40"
                />
              )}
              <span className={cn('relative z-10', active === item && 'text-foreground')}>{item}</span>
            </button>
          ))}
          <button
            onClick={openPalette}
            className="relative z-10 ml-1 flex items-center gap-1 rounded-full border border-white/10 px-2 py-1 font-mono text-[10px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <Command className="size-3" /> K
          </button>
        </nav>

        {/* CTAs */}
        <div className="relative flex items-center gap-2">
          <button
            onClick={openPalette}
            aria-label="Open smart search"
            className="flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-muted-foreground transition-colors hover:text-foreground sm:hidden"
          >
            <Search className="size-4" />
          </button>

          {/* Profile hover card */}
          <div
            className="relative hidden sm:block"
            onMouseEnter={() => setProfileOpen(true)}
            onMouseLeave={() => setProfileOpen(false)}
          >
            <button className="flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-muted-foreground transition-colors hover:text-foreground">
              <User className="size-4" />
            </button>
            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute right-0 top-11 w-56 rounded-2xl border border-white/10 bg-background/80 p-4 shadow-[0_20px_50px_-20px_oklch(0.62_0.24_262/60%)] backdrop-blur-2xl"
                >
                  <p className="text-xs text-muted-foreground">Welcome to</p>
                  <p className="text-sm font-semibold">AI CURE Intelligence</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Sign in to access your Health Profile and track risk assessments over time.
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Link href="/auth" className="rounded-lg border border-white/10 py-1.5 text-xs font-semibold text-center hover:bg-white/5 transition-colors">
                      Login
                    </Link>
                    <Link href="/auth" className="rounded-lg bg-primary py-1.5 text-xs font-semibold text-primary-foreground text-center hover:brightness-110 transition-all">
                      Register
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link href="/auth" className="hidden rounded-full px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:text-primary md:block">
            Login
          </Link>
          <Link href="/auth">
            <MagneticButton>Register</MagneticButton>
          </Link>

          {/* Mobile toggle */}
          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-foreground lg:hidden"
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.nav
              initial={{ opacity: 0, y: -12, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -12, height: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-x-0 top-full mt-2 overflow-hidden rounded-2xl border border-white/10 bg-background/80 p-2 backdrop-blur-2xl lg:hidden"
            >
              {NAV.map((item, i) => (
                <motion.button
                  key={item}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => {
                    setActive(item)
                    setMenuOpen(false)
                  }}
                  className={cn(
                    'block w-full rounded-xl px-4 py-2.5 text-left text-sm font-medium transition-colors',
                    active === item ? 'bg-primary/15 text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {item}
                </motion.button>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  )
}

function MagneticButton({ children }: { children: React.ReactNode }) {
  const [hover, setHover] = useState(false)
  return (
    <motion.button
      onHoverStart={() => setHover(true)}
      onHoverEnd={() => setHover(false)}
      whileTap={{ scale: 0.96 }}
      className="relative overflow-hidden rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-[0_4px_20px_-4px_oklch(0.62_0.24_262/80%)]"
    >
      <AnimatePresence>
        {hover && (
          <motion.span
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1.4 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 bg-accent/40 blur-md"
          />
        )}
      </AnimatePresence>
      <span className="relative">{children}</span>
    </motion.button>
  )
}
