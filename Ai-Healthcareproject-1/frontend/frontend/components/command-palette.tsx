'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Command,
  ClipboardList,
  IdCard,
  FileBarChart,
  MessageSquare,
  GitCompare,
  Search,
  type LucideIcon,
} from 'lucide-react'

const ITEMS: { icon: LucideIcon; label: string }[] = [
  { icon: ClipboardList, label: 'Start Assessment' },
  { icon: IdCard, label: 'Open Health Passport' },
  { icon: FileBarChart, label: 'View Reports' },
  { icon: MessageSquare, label: 'Ask AI Assistant' },
  { icon: GitCompare, label: 'Compare Reports' },
]

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const filtered = ITEMS.filter((i) => i.label.toLowerCase().includes(query.toLowerCase()))

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[100] flex items-start justify-center bg-background/70 px-4 pt-[18vh] backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-popover shadow-[0_30px_80px_-20px_oklch(0.62_0.24_262/60%)]"
          >
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              <Search className="size-4 text-muted-foreground" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActive(0)
                }}
                placeholder="Search commands…"
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                Esc
              </kbd>
            </div>
            <ul className="max-h-72 overflow-y-auto p-2">
              {filtered.length === 0 && (
                <li className="px-3 py-6 text-center text-xs text-muted-foreground">
                  No commands found.
                </li>
              )}
              {filtered.map((item, i) => (
                <li key={item.label}>
                  <button
                    onMouseEnter={() => setActive(i)}
                    className="relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm"
                  >
                    {active === i && (
                      <motion.span
                        layoutId="palette-active"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-primary/15 ring-1 ring-inset ring-primary/25"
                      />
                    )}
                    <item.icon className="relative z-10 size-4 text-primary" />
                    <span className="relative z-10 font-medium">{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-border px-4 py-2 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <Command className="size-3" /> AI Command Center
              </span>
              <span>↑ ↓ to navigate</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
