'use client'

import { motion, type Variants } from 'motion/react'
import type { ReactNode } from 'react'
import { fadeUp, revealViewport } from '@/lib/motion'
import { cn } from '@/lib/utils'

export function Reveal({
  children,
  className,
  variants = fadeUp,
  delay = 0,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  variants?: Variants
  delay?: number
  as?: 'div' | 'section' | 'li' | 'span'
}) {
  const MotionTag = motion[as]
  return (
    <MotionTag
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={revealViewport}
      transition={delay ? { delay } : undefined}
    >
      {children}
    </MotionTag>
  )
}

export function SectionLabel({
  index,
  children,
  className,
}: {
  index: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <span className="flex size-6 items-center justify-center rounded-full border border-primary/40 bg-primary/10 font-mono text-[10px] font-semibold text-primary">
        {index}
      </span>
      <span className="font-mono text-xs uppercase tracking-[0.2em] text-primary/80">
        {children}
      </span>
    </div>
  )
}
