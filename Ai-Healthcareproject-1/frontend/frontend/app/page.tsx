import { SiteHeader } from '@/components/site-header'
import { HeroSection } from '@/components/hero-section'
import { AssessmentPreview } from '@/components/assessment-preview'
import { UnderstandingFlow } from '@/components/understanding-flow'
import { ShapShowcase } from '@/components/shap-showcase'
import { PassportTimeline } from '@/components/passport-timeline'
import { AiCopilot } from '@/components/ai-copilot'
import { TrustCenter } from '@/components/trust-center'
import { InsightsRow } from '@/components/insights-row'
import { CtaSection } from '@/components/cta-section'
import { SiteFooter } from '@/components/site-footer'
import { CommandPalette } from '@/components/command-palette'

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
