import dynamic from 'next/dynamic'
import { SiteHeader } from '@/components/site-header'
import { HeroSection } from '@/components/hero-section'
import { AssessmentPreview } from '@/components/assessment-preview'
import { SiteFooter } from '@/components/site-footer'

const UnderstandingFlow = dynamic(() => import('@/components/understanding-flow').then((m) => m.UnderstandingFlow))
const ShapShowcase = dynamic(() => import('@/components/shap-showcase').then((m) => m.ShapShowcase))
const PassportTimeline = dynamic(() => import('@/components/passport-timeline').then((m) => m.PassportTimeline))
const AiCopilot = dynamic(() => import('@/components/ai-copilot').then((m) => m.AiCopilot))
const TrustCenter = dynamic(() => import('@/components/trust-center').then((m) => m.TrustCenter))
const InsightsRow = dynamic(() => import('@/components/insights-row').then((m) => m.InsightsRow))
const CtaSection = dynamic(() => import('@/components/cta-section').then((m) => m.CtaSection))
const CommandPalette = dynamic(() => import('@/components/command-palette').then((m) => m.CommandPalette))

export default function Page() {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <SiteHeader />
      <CommandPalette />
      <main>
        {/* S1: Navbar is SiteHeader */}
        {/* S2: AI Health Intelligence Core */}
        <HeroSection />
        {/* S3: Interactive Assessment Preview */}
        <AssessmentPreview />
        {/* S4: How AI CURE Understands Health (scroll-animated 10 nodes) */}
        <UnderstandingFlow />
        {/* S5: Explainable AI Showcase (SHAP dual display) */}
        <ShapShowcase />
        {/* S6: Health Passport Timeline (assessment journey) */}
        <PassportTimeline />
        {/* S7: AI Health Copilot (context-aware assistant) */}
        <AiCopilot />
        {/* S8: Trust & Privacy Center (6 premium cards) */}
        <TrustCenter />
        {/* S9: Interactive Risk Simulator + S10: Command Center + S11: Intelligence Map */}
        <InsightsRow />
        {/* S12: Premium CTA (neural signal network) */}
        <CtaSection />
      </main>
      {/* S13: Premium Footer */}
      <SiteFooter />
    </div>
  )
}
