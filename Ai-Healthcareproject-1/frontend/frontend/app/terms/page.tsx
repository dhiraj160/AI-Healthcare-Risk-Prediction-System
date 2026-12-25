import Link from 'next/link'
import { ArrowLeft, FileText } from 'lucide-react'

export default function TermsOfServicePage() {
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
          <FileText className="size-6 text-primary" />
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Terms of Service</h1>
        </div>
        <p className="text-xs text-muted-foreground">Last updated: December 2026</p>

        <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-semibold text-foreground">1. Clinical Decision-Support Only</h2>
          <p>
            AI CURE provides informational health risk estimates and educational guidance. It is not
            a substitute for professional medical advice, diagnosis, or emergency care.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-semibold text-foreground">2. Emergency Situations</h2>
          <p>
            If you experience chest pain, difficulty breathing, sudden numbness, or any medical
            emergency, call your local emergency services (911 / 112) immediately.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-semibold text-foreground">3. Acceptable Use</h2>
          <p>
            Automated scraping, rate-limit circumvention, or unauthorized probing of AI endpoints
            is prohibited.
          </p>
        </section>
      </div>
    </div>
  )
}
