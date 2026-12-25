'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Hexagon, Shield, ArrowLeft } from 'lucide-react'
import { AiEngineVisual, EngineState, ActiveNode } from '@/components/auth/ai-engine-visual'
import { AuthPanel } from '@/components/auth/auth-panel'
import { saveUserProfile } from '@/lib/user-profile'

export default function AuthPage() {
  const router = useRouter()
  const [engineState, setEngineState] = useState<EngineState>('dormant')
  const [activeNode, setActiveNode] = useState<ActiveNode>(null)
  const [authSuccessMode, setAuthSuccessMode] = useState<'login' | 'register' | null>(null)
  const [googleError, setGoogleError] = useState<string | null>(null)
  
  // Register Success Sequence States
  const [registerSequenceStep, setRegisterSequenceStep] = useState(0)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const googleCode = params.get('google_code')
    const err = params.get('google_error')

    if (err) {
      window.history.replaceState({}, '', '/auth')
      setGoogleError(
        err === 'not_configured'
          ? 'Google Sign-In is not configured yet in backend/.env.'
          : 'Google Sign-In was cancelled or failed. Please try again.'
      )
      return
    }

    if (googleCode) {
      window.history.replaceState({}, '', '/auth')
      setEngineState('active')
      fetch('/api/auth/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: googleCode }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data?.status === 'success' && data.user) {
            saveUserProfile({
              id: data.user.id,
              name: data.user.name || '',
              email: data.user.email || '',
              avatar: data.user.avatar || '',
              provider: 'google',
              dob: data.user.dob || '',
              age: data.user.age ?? null,
              gender: data.user.gender || '',
              heightCm: data.user.heightCm ?? null,
              weightKg: data.user.weightKg ?? null,
            })
            handleSuccess('login')
          } else {
            setGoogleError('Unable to load your Google profile. Please try again.')
          }
        })
        .catch(() => {
          setGoogleError('Unable to reach authentication service.')
        })
    }
  }, [])

  const handleActivate = () => {
    setEngineState('activating')
    // Wait for staggering to finish, then go active to show panel
    setTimeout(() => {
      setEngineState('active')
    }, 2500) // Extended delay to allow progressive bootup animation
  }

  const handleSuccess = (mode: 'login' | 'register') => {
    setAuthSuccessMode(mode)
    
    if (mode === 'login') {
      // Login Success: One strong heartbeat pulse, then redirect
      setTimeout(() => {
        router.push('/dashboard')
      }, 1500)
    } else {
      // Register Success: Play sequence
      let step = 0
      const interval = setInterval(() => {
        step += 1
        setRegisterSequenceStep(step)
        if (step === 4) {
          clearInterval(interval)
          setTimeout(() => {
            router.push('/dashboard')
          }, 1500)
        }
      }, 800) // 800ms per step
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden flex flex-col items-center justify-center px-4 py-16 lg:px-8">
      {/* Homepage-matching ambient primary blur glow at top */}
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

      {/* Signature homepage grid background */}
      <div className="bg-grid pointer-events-none absolute inset-0 -z-10 mask-fade-b opacity-40" />

      {/* Central radial engine aura that intensifies on activation */}
      <div 
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_50%_50%,oklch(0.62_0.24_262/14%)_0%,rgba(0,0,0,0)_75%)] transition-opacity duration-1000"
        style={{ opacity: engineState === 'dormant' ? 0.35 : 1 }}
      />

      {/* Soft bottom fade to background */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-background to-transparent -z-10" />

      {/* Top Left Branding */}
      <Link href="/" className="group absolute top-6 left-8 flex items-center gap-3 transition-opacity hover:opacity-90 z-20">
        <div className="relative flex items-center justify-center">
          <Hexagon className="w-10 h-10 text-primary transition-transform group-hover:scale-105" strokeWidth={1} />
          <ActivityIcon className="w-5 h-5 text-primary absolute" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-widest text-foreground">AI CURE</h1>
          <p className="text-xs text-muted-foreground tracking-wide">Clinical Health Intelligence</p>
        </div>
      </Link>

      {/* Top Right Back Link */}
      <Link
        href="/"
        className="absolute top-6 right-8 z-20 hidden sm:flex items-center gap-2 rounded-full border border-white/10 bg-background/60 px-4 py-2 text-xs font-medium text-muted-foreground backdrop-blur-xl shadow-[0_4px_20px_rgba(0,0,0,0.3),inset_0_1px_1px_rgba(255,255,255,0.12)] transition-all hover:border-primary/50 hover:text-foreground hover:bg-background/80 hover:shadow-[0_0_15px_oklch(0.62_0.24_262/25%)]"
      >
        <ArrowLeft className="size-3.5" />
        <span>Back to Home</span>
      </Link>

      {googleError && (
        <div className="mb-4 z-20 max-w-md w-full rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-center text-xs text-rose-300">
          {googleError}
        </div>
      )}

      {/* Main Content Grid — engine + card share the same row height so centres align */}
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 relative z-10" style={{ minHeight: 520 }}>
        
        {/* Left: AI Engine — centred within a fixed-height column */}
        <div className="relative flex items-center justify-center" style={{ minHeight: 520 }}>
          {authSuccessMode === 'login' && (
            <motion.div 
              className="absolute inset-0 bg-primary/25 rounded-full blur-[100px] z-0"
              initial={{ scale: 1, opacity: 0 }}
              animate={{ scale: 1.5, opacity: [0, 0.8, 0] }}
              transition={{ duration: 1.5, ease: "easeOut" }}
            />
          )}
          
          <div className="relative z-10 w-full flex items-center justify-center">
            <AiEngineVisual 
              engineState={engineState} 
              activeNode={activeNode} 
              onActivate={handleActivate} 
            />
          </div>

          {/* Register Success Sequence Labels near Engine */}
          <AnimatePresence>
            {authSuccessMode === 'register' && registerSequenceStep > 0 && (
              <div className="absolute top-1/4 -right-12 flex flex-col gap-4 z-50">
                {[
                  { step: 1, text: "Account Created" },
                  { step: 2, text: "Health Identity Created" },
                  { step: 3, text: "AI Engine Activated" },
                  { step: 4, text: "Health Passport Unlocked" }
                ].map((item) => (
                  <AnimatePresence key={item.step}>
                    {registerSequenceStep >= item.step && (
                      <motion.div
                        initial={{ opacity: 0, x: -20, scale: 0.9 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        className="flex items-center gap-3 bg-background/60 border border-primary/30 px-4 py-2 rounded-lg backdrop-blur-md"
                      >
                        <motion.div 
                          className="w-2 h-2 rounded-full bg-primary"
                          animate={{ boxShadow: ['0 0 0px oklch(0.62 0.24 262 / 40%)', '0 0 10px oklch(0.62 0.24 262 / 80%)', '0 0 0px oklch(0.62 0.24 262 / 40%)'] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        />
                        <span className="text-sm font-medium text-foreground tracking-wide">{item.text}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Auth Panel — same minHeight as left so centres align */}
        <div className="relative flex items-center justify-center" style={{ minHeight: 520 }}>
          <AnimatePresence mode="wait">
            {!authSuccessMode && engineState === 'active' && (
              <motion.div 
                key="panel"
                className="w-full"
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9, filter: "blur(10px)" }}
                transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
              >
                <AuthPanel 
                  engineState={engineState}
                  setActiveNode={setActiveNode}
                  onSuccess={handleSuccess}
                />
              </motion.div>
            )}
            {authSuccessMode && (
              <motion.div
                key="success"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="w-full flex flex-col items-center justify-center text-center space-y-6"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", bounce: 0.5 }}
                  className="w-20 h-20 rounded-full bg-primary/20 border border-primary flex items-center justify-center"
                >
                  <Shield className="w-10 h-10 text-primary" />
                </motion.div>
                <div>
                  <h2 className="text-3xl font-bold text-foreground tracking-widest mb-2">
                    {authSuccessMode === 'login' ? 'IDENTITY VERIFIED' : 'IDENTITY SECURED'}
                  </h2>
                  <p className="text-muted-foreground">
                    Loading Clinical Health Dashboard...
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  )
}

function ActivityIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  )
}
