import Link from 'next/link'
import { ArrowLeft, Shield } from 'lucide-react'

export default function PrivacyPolicyPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground px-6 py-16">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
      <div className="bg-grid pointer-events-none absolute inset-0 -z-10 mask-fade-b opacity-40" />
      <div className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-white/10 bg-slate-900/50 p-8 backdrop-blur-xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs text-accent hover:text-primary"
        >
          <ArrowLeft className="size-3.5" />
          Back to AI CURE
        </Link>

        <div className="flex items-center gap-3">
          <Shield className="size-6 text-primary" />
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Privacy Policy</h1>
        </div>
        <p className="text-xs text-muted-foreground">Last updated: December 2026</p>

        <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-semibold text-foreground">1. Data We Collect</h2>
          <p>
            AI CURE collects age, self-reported symptoms, symptom durations, lifestyle indicators
            (sleep, activity, smoking, alcohol), and optional account email when you use the Health
            Assessment or AI Health Copilot.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-semibold text-foreground">2. How Data Is Processed</h2>
          <p>
            Symptom and lifestyle inputs are evaluated by our Flask XGBoost + clinical scoring engine
            to generate risk estimates. Chat queries sent to the AI Health Copilot may be processed
            by Google Gemini API without exposing your account credentials.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-semibold text-foreground">3. Retention & Deletion</h2>
          <p>
            Local assessment history stored in your browser can be cleared at any time from your
            Health Passport. For stored server records or privacy requests, contact{' '}
            <span className="text-cyan-300">privacy@aicure.local</span>.
          </p>
        </section>
      </div>
    </div>
  )
}
