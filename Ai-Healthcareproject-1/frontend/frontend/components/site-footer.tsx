'use client'

import { motion } from 'motion/react'
import { Activity, ArrowRight, AtSign, Link2, GitBranch, Camera } from 'lucide-react'

const COLS = [
  {
    title: 'Product',
    links: [
      { label: 'Assessment', href: '/assessment' },
      { label: 'Health Passport', href: '#' },
      { label: 'Reports', href: '#' },
      { label: 'AI Assistant', href: '#' },
      { label: 'How It Works', href: '#' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Blog', href: '#' },
      { label: 'Research', href: '#' },
      { label: 'Help Center', href: '#' },
      { label: 'API Docs', href: '#' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Contact', href: '#' },
      { label: 'Security', href: '#' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="relative border-t border-white/10 bg-slate-950/60 backdrop-blur-2xl">
      {/* Top glow line */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-64 w-[600px] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px]" />

      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-14 md:grid-cols-5">
        {/* Brand */}
        <div className="col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 shadow-[0_0_12px_oklch(0.62_0.24_262/40%)]">
              <Activity className="size-5 text-primary" strokeWidth={2.5} />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-sm font-bold">AI CURE</span>
              <span className="text-[10px] text-muted-foreground">Clinical Health Intelligence</span>
            </span>
          </div>
          <p className="mt-4 max-w-xs text-xs leading-relaxed text-muted-foreground">
            Personal Clinical Health Decision Support Platform — transforming vital signals into
            explainable disease risk intelligence.
          </p>
          <div className="mt-4 flex gap-2">
            {[AtSign, Link2, GitBranch, Camera].map((Icon, i) => (
              <a
                key={i}
                href="#"
                className="flex size-8 items-center justify-center rounded-lg border border-border bg-card/50 text-muted-foreground backdrop-blur-sm transition-all duration-200 hover:border-primary/40 hover:text-primary hover:shadow-[0_0_10px_oklch(0.62_0.24_262/30%)]"
              >
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>

        {COLS.map((col) => (
          <div key={col.title}>
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
              {col.title}
            </p>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    className="text-xs text-muted-foreground transition-colors hover:text-primary"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Newsletter */}
      <div className="mx-auto max-w-7xl px-4 pb-10">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40 p-5 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] md:flex md:items-center md:justify-between group">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
          {/* Subtle glow */}
          <div className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative">
            <p className="text-sm font-semibold">Stay Updated</p>
            <p className="text-xs text-muted-foreground">
              Get the latest health insights and product updates.
            </p>
          </div>
          <form
            onSubmit={(e) => e.preventDefault()}
            className="relative mt-3 flex gap-2 md:mt-0"
          >
            <input
              type="email"
              placeholder="Enter your email"
              className="w-full rounded-lg border border-border bg-secondary/60 px-3 py-2 text-xs outline-none backdrop-blur-sm focus:border-primary md:w-56"
            />
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="submit"
              className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-[0_0_12px_oklch(0.62_0.24_262/40%)]"
            >
              <ArrowRight className="size-4" />
            </motion.button>
          </form>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          © 2026 AI CURE. All rights reserved. Built with ❤️ for better health.
        </p>
      </div>
    </footer>
  )
}
