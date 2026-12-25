'use client'

import React, { useRef, useState, useEffect } from 'react'
import { motion, useMotionValue, useSpring, useTransform, type HTMLMotionProps } from 'motion/react'
import { cn } from '@/lib/utils'

interface GlassCard3DProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode
  className?: string
  contentClassName?: string
  clickable?: boolean
  onClick?: () => void
  tiltIntensity?: number
  glowColor?: 'cyan' | 'teal' | 'purple' | 'amber'
}

export function GlassCard3D({
  children,
  className,
  contentClassName,
  clickable = false,
  onClick,
  tiltIntensity = 6,
  glowColor = 'cyan',
  ...props
}: GlassCard3DProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [isHovered, setIsHovered] = useState(false)
  const [canTilt, setCanTilt] = useState(false)

  // Disable tilt on touch devices or if prefers-reduced-motion
  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setCanTilt(!isTouch && !prefersReducedMotion)
  }, [])

  const x = useMotionValue(0)
  const y = useMotionValue(0)

  const mouseXSpring = useSpring(x, { stiffness: 200, damping: 20 })
  const mouseYSpring = useSpring(y, { stiffness: 200, damping: 20 })

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], [tiltIntensity, -tiltIntensity])
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], [-tiltIntensity, tiltIntensity])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canTilt || !cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    const width = rect.width
    const height = rect.height
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top
    const xPct = mouseX / width - 0.5
    const yPct = mouseY / height - 0.5
    x.set(xPct)
    y.set(yPct)
  }

  const handleMouseEnter = () => {
    setIsHovered(true)
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    x.set(0)
    y.set(0)
  }

  const glowClasses = {
    cyan: 'hover:border-primary/50 hover:shadow-[0_8px_32px_0_rgba(0,0,0,0.37),0_0_25px_-4px_oklch(0.62_0.24_262/25%),inset_0_1px_1px_rgba(255,255,255,0.15)] focus-visible:ring-primary',
    teal: 'hover:border-primary/50 hover:shadow-[0_8px_32px_0_rgba(0,0,0,0.37),0_0_25px_-4px_oklch(0.62_0.24_262/25%),inset_0_1px_1px_rgba(255,255,255,0.15)] focus-visible:ring-primary',
    purple: 'hover:border-primary/50 hover:shadow-[0_8px_32px_0_rgba(0,0,0,0.37),0_0_25px_-4px_oklch(0.62_0.24_262/30%),inset_0_1px_1px_rgba(255,255,255,0.15)] focus-visible:ring-primary',
    amber: 'hover:border-primary/50 hover:shadow-[0_8px_32px_0_rgba(0,0,0,0.37),0_0_25px_-4px_oklch(0.62_0.24_262/25%),inset_0_1px_1px_rgba(255,255,255,0.15)] focus-visible:ring-primary',
  }

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{
        rotateX: canTilt ? rotateX : 0,
        rotateY: canTilt ? rotateY : 0,
        transformStyle: 'preserve-3d',
      }}
      tabIndex={clickable ? 0 : undefined}
      role={clickable ? 'button' : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick?.()
              }
            }
          : undefined
      }
      className={cn(
        'relative overflow-hidden rounded-2xl p-5',
        'bg-background/60 backdrop-blur-2xl border border-white/10',
        'shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)]',
        'transition-all duration-300 group',
        glowClasses[glowColor],
        clickable && 'cursor-pointer select-none active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2',
        className
      )}
      {...props}
    >
      {/* Top liquid specular sheen line */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      {/* Dynamic specular lighting following cursor on hover */}
      {isHovered && canTilt && (
        <div
          className="pointer-events-none absolute -inset-px rounded-2xl opacity-40 transition-opacity duration-300"
          style={{
            background: `radial-gradient(400px circle at calc(50% + ${x.get() * 200}px) calc(50% + ${y.get() * 200}px), oklch(0.62 0.24 262 / 15%), transparent 70%)`,
          }}
        />
      )}

      {/* Card Content with 3D Depth */}
      <div
        style={{ transform: canTilt ? 'translateZ(15px)' : 'none' }}
        className={cn('relative z-10 size-full', contentClassName)}
      >
        {children}
      </div>
    </motion.div>
  )
}
