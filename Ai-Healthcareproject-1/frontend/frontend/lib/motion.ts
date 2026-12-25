import type { Variants, Transition } from 'motion/react'

// Premium easing curves
export const easeOutExpo: Transition['ease'] = [0.16, 1, 0.3, 1]
export const easeInOutQuint: Transition['ease'] = [0.83, 0, 0.17, 1]
export const springSoft: Transition = { type: 'spring', stiffness: 120, damping: 18, mass: 0.8 }
export const springSnappy: Transition = { type: 'spring', stiffness: 320, damping: 24 }

// Fade + rise, the workhorse entrance
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28, filter: 'blur(6px)' },
  show: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.7, ease: easeOutExpo },
  },
}

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.8, ease: easeOutExpo } },
}

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.6, ease: easeOutExpo } },
}

// Stagger container — children reveal in a cascade
export const stagger = (staggerChildren = 0.08, delayChildren = 0): Variants => ({
  hidden: {},
  show: {
    transition: { staggerChildren, delayChildren },
  },
})

// Shared viewport config so sections reveal once, slightly before fully in view
export const revealViewport = { once: true, amount: 0.25, margin: '0px 0px -80px 0px' } as const
