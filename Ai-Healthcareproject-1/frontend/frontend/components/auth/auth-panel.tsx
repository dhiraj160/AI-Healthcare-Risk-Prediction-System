'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Mail, Lock, User as UserIcon, Eye, EyeOff,
  ArrowRight, Loader2, ShieldCheck, BrainCircuit, AlertCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { EngineState, ActiveNode } from './ai-engine-visual'
import { TurnstileWidget } from './turnstile-widget'
import { saveUserProfile } from '@/lib/user-profile'

interface AuthPanelProps {
  engineState: EngineState
  setActiveNode: (node: ActiveNode) => void
  onSuccess: (mode: 'login' | 'register') => void
}
type AuthMode = 'login' | 'register'

// ─── Dormant state ───────────────────────────────────────────────────────────
function DormantPlaceholder() {
  return (
    <div className="w-full max-w-[440px] mx-auto flex flex-col items-center justify-center min-h-[320px]">
      <motion.div
        className="text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.28 }}
        transition={{ duration: 1 }}
      >
        <div className="flex items-center justify-center gap-2 mb-3">
          <HBIcon className="w-6 h-6 text-primary" />
          <span className="text-xl font-bold tracking-wider text-foreground">AI CURE</span>
        </div>
        <p className="text-xs font-medium tracking-wide text-muted-foreground">
          Activate your AI Health Intelligence System to continue
        </p>
      </motion.div>
    </div>
  )
}

// ─── Main panel ──────────────────────────────────────────────────────────────
export function AuthPanel({ engineState, setActiveNode, onSuccess }: AuthPanelProps) {
  const [mode, setMode]               = useState<AuthMode>('login')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading]     = useState(false)
  const [turnstileToken, setTurnstileToken] = useState<string>('')
  const [authError, setAuthError]     = useState<string | null>(null)
  const [formData, setFormData]       = useState({
    name: '', email: '', password: '', confirmPassword: '',
  })

  const switchMode = (next: AuthMode) => {
    if (next === mode) return
    setMode(next)
    setAuthError(null)
    setActiveNode(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setAuthError(null)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          turnstileToken,
          mode,
        }),
      })

      const data = await res.json()
      if (res.ok && data.status === 'success') {
        if (data.user && typeof window !== 'undefined') {
          sessionStorage.setItem('aicure_user_session', JSON.stringify(data.user))
          saveUserProfile({
            id: data.user.id,
            name: data.user.name || formData.name || '',
            email: data.user.email || formData.email,
            avatar: data.user.avatar || '',
            provider: 'local',
          })
        }
        onSuccess(mode)
      } else {
        setAuthError(data.message || 'Authentication failed. Please verify credentials.')
      }
    } catch {
      setAuthError('Unable to reach authentication service. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (engineState !== 'active') return <DormantPlaceholder />

  const isRegister = mode === 'register'

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, delay: 0.3, ease: [0.23, 1, 0.32, 1] }}
      className="w-full max-w-[440px] mx-auto relative group"
    >
      {/* Outer glow */}
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-600/8 to-purple-600/8 blur-xl opacity-60 transition-all duration-500 group-hover:blur-2xl pointer-events-none" />

      <div className="relative backdrop-blur-2xl bg-background/60 border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        {/* Top shimmer line */}
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent pointer-events-none" />

        <div className="px-8 pt-8 pb-7 flex flex-col gap-5">

          {/* ── Header: inline icon + title ── */}
          <div className="flex items-center gap-3">
            <HBIcon
              className="w-5 h-5 shrink-0 text-primary"
              style={{ filter: 'drop-shadow(0 0 6px oklch(0.62 0.24 262 / 0.7))' }}
            />
            <div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.h2
                  key={mode}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="text-base font-bold text-foreground tracking-wide leading-none"
                >
                  {isRegister ? 'Create Identity' : 'Welcome Back'}
                </motion.h2>
              </AnimatePresence>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                AI Health Intelligence System
              </p>
            </div>
          </div>

          {/* ── Segmented control ── */}
          <div
            className="relative flex rounded-lg p-0.5"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            {/* Sliding thumb */}
            {(['login', 'register'] as AuthMode[]).map((tab) => (
              <div key={tab} className="relative flex-1">
                {mode === tab && (
                  <motion.div
                    layoutId="segThumb"
                    className="absolute inset-0 rounded-md"
                    transition={{ type: 'spring', stiffness: 500, damping: 42 }}
                    style={{
                      background: 'linear-gradient(135deg, oklch(0.62 0.24 262 / 0.22) 0%, oklch(0.68 0.2 210 / 0.14) 100%)',
                      border: '1px solid oklch(0.62 0.24 262 / 0.40)',
                      boxShadow: '0 0 12px oklch(0.62 0.24 262 / 0.18), inset 0 1px 0 rgba(255,255,255,0.06)',
                    }}
                  />
                )}
                <button
                  type="button"
                  onClick={() => switchMode(tab)}
                  className={cn(
                    'relative z-10 w-full py-1.5 text-xs font-semibold tracking-wider uppercase transition-colors duration-200 rounded-md',
                    mode === tab ? 'text-primary' : 'text-muted-foreground hover:text-foreground/60',
                  )}
                >
                  {tab === 'login' ? 'Login' : 'Register'}
                </button>
              </div>
            ))}
          </div>

          {/* ── Unified form — Email/Password never move ── */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-2">

            {/* Full Name — slides in from top for Register only */}
            <AnimatePresence initial={false}>
              {isRegister && (
                <motion.div
                  key="full-name"
                  initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                  animate={{ opacity: 1, height: 46, marginBottom: 0 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
                  style={{ overflow: 'hidden' }}
                >
                  <Field
                    icon={<UserIcon className="w-3.5 h-3.5" />}
                    type="text"
                    placeholder="Full Name"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    onFocus={() => setActiveNode('profile')}
                    onBlur={() => setActiveNode(null)}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick Demo Credentials Autofill Helper */}
            {!isRegister && (
              <div className="flex items-center justify-between text-[11px] text-foreground/90 bg-primary/10 border border-primary/25 rounded-lg px-3 py-1.5 mb-1 shadow-[0_0_12px_rgba(6,182,212,0.1)]">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                  <span>Demo: <strong className="text-foreground font-mono">patient@aicure.local</strong></span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFormData({
                      ...formData,
                      email: 'patient@aicure.local',
                      password: 'DemoPassword123!',
                    })
                    setAuthError(null)
                  }}
                  className="px-2 py-0.5 rounded bg-primary/20 hover:bg-primary/35 text-primary hover:text-foreground font-medium cursor-pointer transition-colors"
                >
                  Auto-fill
                </button>
              </div>
            )}

            {/* Email — always present, never moves */}
            <Field
              icon={<Mail className="w-3.5 h-3.5" />}
              type="email"
              placeholder="Email address"
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
              onFocus={() => setActiveNode(isRegister ? 'profile' : null)}
              onBlur={() => setActiveNode(null)}
            />

            {/* Password — always present, never moves */}
            <div className="relative">
              <Field
                icon={<Lock className="w-3.5 h-3.5" />}
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                onFocus={() => setActiveNode(null)}
                onBlur={() => setActiveNode(null)}
                paddingRight
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground/70 transition-colors"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {showPassword ? (
                    <motion.span key="on"
                      initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} exit={{ scaleY: 0 }}
                      transition={{ duration: 0.12 }} style={{ display: 'block' }}>
                      <Eye className="w-3.5 h-3.5" />
                    </motion.span>
                  ) : (
                    <motion.span key="off"
                      initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} exit={{ scaleY: 0 }}
                      transition={{ duration: 0.12 }} style={{ display: 'block' }}>
                      <EyeOff className="w-3.5 h-3.5" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            </div>

            {/* Confirm Password — slides in from bottom for Register only */}
            <AnimatePresence initial={false}>
              {isRegister && (
                <motion.div
                  key="confirm-password"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 46 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
                  style={{ overflow: 'hidden' }}
                >
                  <Field
                    icon={<ShieldCheck className="w-3.5 h-3.5" />}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Confirm password"
                    value={formData.confirmPassword}
                    onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                    onFocus={() => setActiveNode(null)}
                    onBlur={() => setActiveNode(null)}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Remember me / Forgot — Login only */}
            <AnimatePresence initial={false}>
              {!isRegister && (
                <motion.div
                  key="remember"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 22 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  style={{ overflow: 'hidden' }}
                  className="flex items-center justify-between"
                >
                  <label className="flex items-center gap-1.5 cursor-pointer select-none group/chk">
                    <input
                      type="checkbox"
                      className="rounded border-blue-500/30 bg-blue-950/30 text-primary focus:ring-0 w-3 h-3"
                    />
                    <span className="text-[11px] text-muted-foreground group-hover/chk:text-foreground/60 transition-colors">
                      Remember me
                    </span>
                  </label>
                  <a href="#" className="text-[11px] text-primary/80 hover:text-primary transition-colors">
                    Forgot password?
                  </a>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error Feedback */}
            {authError && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </motion.div>
            )}

            {/* Cloudflare Turnstile Bot Protection */}
            <TurnstileWidget
              onVerify={(token) => setTurnstileToken(token)}
              onExpire={() => setTurnstileToken('')}
            />

            {/* ── Primary CTA ── */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-1 bg-gradient-to-r from-primary to-accent hover:opacity-90 text-foreground text-sm font-semibold py-2.5 rounded-lg flex items-center justify-center gap-2 transition-all group/btn shadow-[0_0_18px_oklch(0.62 0.24 262 / 0.30)] hover:shadow-[0_0_26px_oklch(0.62 0.24 262 / 0.45)] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>{isRegister ? 'Create Account' : 'Sign In'}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>

            {/* ── Divider ── */}
            <div className="relative flex items-center gap-3 my-0.5">
              <div className="flex-grow h-px bg-white/8" />
              <span className="text-[10px] text-muted-foreground/70 shrink-0">or</span>
              <div className="flex-grow h-px bg-white/8" />
            </div>

            {/* ── Google OAuth ── */}
            <button
              type="button"
              onClick={() => {
                const backendBase = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:5000'
                window.location.href = `${backendBase}/auth/google`
              }}
              className="w-full border border-white/8 hover:border-white/16 text-muted-foreground hover:text-foreground text-xs font-medium py-2 rounded-lg flex items-center justify-center gap-2.5 transition-all duration-200 bg-transparent hover:bg-white/[0.03] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="currentColor">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Continue with Google
            </button>

            {/* ── Trust row — single compact line ── */}
            <div className="flex items-center justify-center gap-3 pt-1">
              <TrustPill icon={<Lock className="w-3 h-3" />} label="Encrypted" />
              <span className="text-foreground/15 text-[10px]">•</span>
              <TrustPill icon={<ShieldCheck className="w-3 h-3" />} label="Private" />
              <span className="text-foreground/15 text-[10px]">•</span>
              <TrustPill icon={<BrainCircuit className="w-3 h-3" />} label="Explainable" />
            </div>

          </form>
        </div>
      </div>
    </motion.div>
  )
}

// ─── Field ───────────────────────────────────────────────────────────────────
interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon: React.ReactNode
  paddingRight?: boolean
}
function Field({ icon, onFocus, onBlur, paddingRight, ...props }: FieldProps) {
  const [focused, setFocused] = useState(false)

  return (
    <div className="relative overflow-hidden rounded-lg h-[46px]">
      {/* Focus sweep */}
      <AnimatePresence>
        {focused && (
          <motion.div
            key="sweep"
            initial={{ left: '-60%' }}
            animate={{ left: '160%' }}
            transition={{ duration: 0.65, ease: 'easeInOut' }}
            className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-primary/25 to-transparent pointer-events-none z-10"
          />
        )}
      </AnimatePresence>
      <div className={cn(
        'flex items-center h-full px-3 bg-white/[0.04] border rounded-lg transition-all duration-200 relative z-20',
        focused
          ? 'border-primary/50 bg-white/[0.07]'
          : 'border-white/[0.08] hover:border-white/[0.14]',
      )}>
        <span className={cn(
          'shrink-0 transition-colors duration-200',
          focused ? 'text-primary' : 'text-muted-foreground/60',
        )}>
          {icon}
        </span>
        <input
          {...props}
          onFocus={e => { setFocused(true); onFocus?.(e) }}
          onBlur={e => { setFocused(false); onBlur?.(e) }}
          className={cn(
            'w-full bg-transparent border-none outline-none text-foreground text-[13px] ml-2.5 placeholder:text-muted-foreground/50 focus:ring-0',
            paddingRight && 'pr-7',
          )}
        />
      </div>
    </div>
  )
}

// ─── Trust pill ───────────────────────────────────────────────────────────────
function TrustPill({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="flex items-center gap-1 text-[10px] text-muted-foreground/50">
      <span className="text-primary/60">{icon}</span>
      {label}
    </span>
  )
}

// ─── Heartbeat icon ───────────────────────────────────────────────────────────
function HBIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" {...props}>
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  )
}
