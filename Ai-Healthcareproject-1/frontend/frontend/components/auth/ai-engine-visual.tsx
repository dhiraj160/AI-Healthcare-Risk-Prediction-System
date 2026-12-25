'use client'

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { User, Activity, Stethoscope, Clock, HeartPulse, Clipboard } from 'lucide-react'
import { cn } from '@/lib/utils'

export type EngineState = 'dormant' | 'activating' | 'active'
export type ActiveNode = 'profile' | 'lifestyle' | 'symptoms' | 'duration' | 'severity' | 'health-history' | null

interface AiEngineVisualProps {
  engineState: EngineState
  activeNode: ActiveNode
  onActivate: () => void
}

// Color palette matched to homepage: cyan-teal-white glow system
const NODES = [
  { id: 'profile',        label: 'PROFILE',        icon: User,        color: '#22d3ee', glowColor: 'rgba(34,211,238,0.5)',   angle: -90,  delay: 0 },
  { id: 'lifestyle',      label: 'LIFESTYLE',       icon: Activity,    color: '#2dd4bf', glowColor: 'rgba(45,212,191,0.5)',   angle: -150, delay: 1 },
  { id: 'symptoms',       label: 'SYMPTOMS',        icon: Stethoscope, color: '#818cf8', glowColor: 'rgba(129,140,248,0.5)', angle: -30,  delay: 2 },
  { id: 'duration',       label: 'DURATION',        icon: Clock,       color: '#34d399', glowColor: 'rgba(52,211,153,0.5)',  angle: 150,  delay: 3 },
  { id: 'severity',       label: 'SEVERITY',        icon: HeartPulse,  color: '#f87171', glowColor: 'rgba(248,113,113,0.5)', angle: 30,   delay: 4 },
  { id: 'health-history', label: 'HEALTH HISTORY',  icon: Clipboard,   color: '#06b6d4', glowColor: 'rgba(6,182,212,0.5)',   angle: 90,   delay: 5 },
]

// Node and engine geometry (25% larger overall)
const NODE_RADIUS   = 185   // distance from center to node
const CORE_SIZE     = 200   // core circle diameter (40% larger than original 140)
const CONTAINER     = 420   // overall container size

// ─── Data Packet Component ──────────────────────────────────────────────────
function DataPacket({
  angle, color, isActive, delay,
}: {
  angle: number; color: string; isActive: boolean; delay: number
}) {
  if (!isActive) return null
  const dur = 1.8 + delay * 0.3
  return (
    <motion.div
      className="absolute rounded-full z-30 pointer-events-none"
      style={{
        width: 7, height: 7,
        background: color,
        boxShadow: `0 0 10px ${color}, 0 0 20px ${color}`,
        left: `calc(50% - 3.5px)`,
        top:  `calc(50% - 3.5px)`,
        offsetPath: `path('M 0 0')`,
      }}
      animate={{
        offsetDistance: ['0%', '100%'],
        opacity: [0, 1, 1, 0],
        scale:   [0.4, 1.2, 0.8, 0],
      }}
      transition={{
        duration: dur,
        repeat: Infinity,
        repeatDelay: 0.6,
        ease: 'easeInOut',
        times: [0, 0.1, 0.85, 1],
      }}
    />
  )
}

// ─── Animated Connection Line ───────────────────────────────────────────────
function ConnectionLine({
  angle, color, isNodeActive, isNodeFocused, engineState,
}: {
  angle: number; color: string; isNodeActive: boolean; isNodeFocused: boolean; engineState: EngineState
}) {
  const isOnline  = engineState !== 'dormant'
  // SVG viewport is CONTAINER×CONTAINER, center at CONTAINER/2
  const cx    = CONTAINER / 2
  const cy    = CONTAINER / 2
  const rad   = (angle * Math.PI) / 180
  const coreR = CORE_SIZE / 2
  const x1    = cx + Math.cos(rad) * (coreR + 8)
  const y1    = cy + Math.sin(rad) * (coreR + 8)
  const x2    = cx + Math.cos(rad) * (NODE_RADIUS - 28)
  const y2    = cy + Math.sin(rad) * (NODE_RADIUS - 28)

  const lineLen = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)

  return (
    <g>
      {/* Background glow trace */}
      <line
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={color}
        strokeWidth={isNodeFocused ? 3 : 1.5}
        opacity={isNodeActive ? (isNodeFocused ? 0.5 : 0.2) : (isOnline ? 0.06 : 0)}
        strokeLinecap="round"
        style={{ transition: 'all 0.6s ease' }}
      />
      {/* Animated flowing dash */}
      {isNodeActive && (
        <line
          x1={x1} y1={y1} x2={x2} y2={y2}
          stroke={color}
          strokeWidth={isNodeFocused ? 2.5 : 1.5}
          strokeLinecap="round"
          strokeDasharray="6 10"
          opacity={isNodeFocused ? 0.95 : 0.65}
          style={{
            animation: `dash-flow ${isNodeFocused ? 0.8 : 1.4}s linear infinite`,
            filter: `drop-shadow(0 0 4px ${color})`,
          }}
        />
      )}
      {/* Travelling data packet dot */}
      {isNodeActive && (
        <circle r={4} fill={color} opacity={0.9}
          style={{
            filter: `drop-shadow(0 0 6px ${color})`,
            animation: `packet-travel-${angle < 0 ? 'neg' : 'pos'} ${1.8}s ease-in-out infinite`,
          }}
        >
          <animateMotion
            dur={`${1.6 + Math.abs(angle) * 0.005}s`}
            repeatCount="indefinite"
            path={`M ${x1},${y1} L ${x2},${y2}`}
          />
        </circle>
      )}
    </g>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────────
export function AiEngineVisual({ engineState, activeNode, onActivate }: AiEngineVisualProps) {
  const [activatedNodes, setActivatedNodes] = useState<string[]>([])
  const [breathScale, setBreathScale]       = useState(1)

  // Staggered node activation
  useEffect(() => {
    if (engineState === 'activating') {
      const timeouts: NodeJS.Timeout[] = []
      NODES.forEach((node) => {
        const t = setTimeout(() => {
          setActivatedNodes((prev) => [...prev, node.id])
        }, node.delay * 250 + 400) // Delay by 400ms for core pulse, then 250ms per node
        timeouts.push(t)
      })
      return () => timeouts.forEach(clearTimeout)
    } else if (engineState === 'dormant') {
      setActivatedNodes([])
    } else if (engineState === 'active') {
      setActivatedNodes(NODES.map((n) => n.id))
    }
  }, [engineState])

  // Breathing pulse timer
  useEffect(() => {
    if (engineState === 'dormant') return
    const interval = setInterval(() => {
      setBreathScale(1.07)
      setTimeout(() => setBreathScale(1.03), 300)
      setTimeout(() => setBreathScale(1), 600)
    }, 3000)
    return () => clearInterval(interval)
  }, [engineState])

  const isOffline = engineState === 'dormant'
  const isOnline  = engineState !== 'dormant'
  const cx        = CONTAINER / 2
  const cy        = CONTAINER / 2

  return (
    <div className="relative flex items-center justify-center w-full">
      <div
        className="relative flex items-center justify-center"
        style={{ width: CONTAINER, height: CONTAINER }}
      >

        {/* ── Outer Boundary Ring with cyan glow ── */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            opacity: isOffline ? 0 : 1,
            border: '1px solid rgba(6,182,212,0.35)',
            boxShadow: '0 0 40px rgba(6,182,212,0.12), inset 0 0 40px rgba(6,182,212,0.05)',
            transition: 'opacity 1s ease 0.3s, box-shadow 1s ease',
          }}
        />

        {/* ── Ambient radial glow behind everything ── */}
        <motion.div
          className="absolute inset-8 rounded-full pointer-events-none"
          animate={{
            scale: [1, breathScale, 1],
            opacity: isOffline ? 0 : [0.3, 0.6, 0.3],
          }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            background: 'radial-gradient(circle, rgba(34,211,238,0.15) 0%, rgba(6,182,212,0.05) 60%, transparent 100%)',
            filter: 'blur(24px)',
          }}
        />

        {/* ── SVG layer for rings + connection lines ── */}
        <svg
          className="absolute inset-0 pointer-events-none overflow-visible"
          width={CONTAINER} height={CONTAINER}
          viewBox={`0 0 ${CONTAINER} ${CONTAINER}`}
        >
          {/* Outermost decorative ring (dashed, slow rotation via CSS) */}
          <circle
            cx={cx} cy={cy} r={CONTAINER / 2 - 4}
            fill="none"
            stroke="rgba(34,211,238,0.12)"
            strokeWidth="1"
            strokeDasharray="3 9"
            opacity={isOffline ? 0 : 1}
            style={{
              animation: isOnline ? 'spin-slow 20s linear infinite' : 'none',
              transformOrigin: `${cx}px ${cy}px`,
              transition: 'opacity 1.2s ease 0.5s',
            }}
          />

          {/* Ring 1 — fast counter-clockwise */}
          <circle
            cx={cx} cy={cy} r={NODE_RADIUS + 18}
            fill="none"
            stroke={'rgba(34,211,238,0.22)'}
            strokeWidth={1.5}
            strokeDasharray="12 6"
            opacity={isOffline ? 0 : 1}
            style={{
              animation: isOnline ? 'spin-slow 18s linear infinite' : 'none',
              transformOrigin: `${cx}px ${cy}px`,
              filter: isOnline ? 'drop-shadow(0 0 6px rgba(34,211,238,0.4))' : 'none',
              transition: 'opacity 1.2s ease 0.6s',
            }}
          />

          {/* Ring 2 — medium clockwise */}
          <circle
            cx={cx} cy={cy} r={CORE_SIZE / 2 + 28}
            fill="none"
            stroke={'rgba(45,212,191,0.28)'}
            strokeWidth={1.5}
            strokeDasharray="8 4"
            opacity={isOffline ? 0 : 1}
            style={{
              animation: isOnline ? 'spin-slow 15s linear infinite' : 'none',
              transformOrigin: `${cx}px ${cy}px`,
              filter: isOnline ? 'drop-shadow(0 0 6px rgba(45,212,191,0.35))' : 'none',
              transition: 'opacity 1.2s ease 0.7s',
            }}
          />

          {/* Ring 3 — slow reverse inside core */}
          <circle
            cx={cx} cy={cy} r={CORE_SIZE / 2 + 6}
            fill="none"
            stroke={'rgba(34,211,238,0.18)'}
            strokeWidth="1"
            strokeDasharray="4 8"
            opacity={isOffline ? 0 : 1}
            style={{
              animation: isOnline ? 'spin-reverse 12s linear infinite' : 'none',
              transformOrigin: `${cx}px ${cy}px`,
              transition: 'opacity 1.2s ease 0.8s',
            }}
          />
        </svg>

        {/* ── AI Engine Core ── */}
        <motion.div
          className="absolute z-20 rounded-full flex flex-col items-center justify-center cursor-default"
          style={{
            width: CORE_SIZE, height: CORE_SIZE,
            left: cx - CORE_SIZE / 2, top: cy - CORE_SIZE / 2,
            border: isOffline
              ? '1.5px solid transparent'
              : '2px solid rgba(34,211,238,0.7)',
            background: isOffline
              ? 'transparent'
              : 'radial-gradient(circle, rgba(34,211,238,0.14) 0%, rgba(6,182,212,0.06) 50%, rgba(2,6,23,0.85) 100%)',
            boxShadow: isOffline
              ? '0 0 0px transparent'
              : '0 0 60px rgba(34,211,238,0.22), 0 0 20px rgba(34,211,238,0.12), inset 0 0 30px rgba(34,211,238,0.06)',
            transition: 'all 0.8s ease',
          }}
          animate={{ scale: isOffline ? 1 : breathScale }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        >
          {/* Inner accent ring */}
          <div
            className="absolute rounded-full pointer-events-none"
            style={{
              inset: 20,
              border: '1px solid rgba(34,211,238,0.2)',
              opacity: isOffline ? 0 : 1,
              transition: 'opacity 0.8s ease 0.4s',
            }}
          />

          {/* ── Core content: morphs between dormant boot-screen and active display ── */}
          <AnimatePresence mode="wait">
            {isOffline ? (
              /* DORMANT: boot-screen layout with activate button */
              <motion.div
                key="dormant-core"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.88, filter: 'blur(4px)' }}
                transition={{ duration: 0.4 }}
                className="relative z-10 flex flex-col items-center gap-1 px-3 text-center mt-4"
              >
                <span className="text-[11px] font-semibold tracking-[0.2em] text-slate-500 mb-6 uppercase">
                  AI Intelligence Engine Offline
                </span>

                {/* ── Activate Button ── */}
                <button
                  onClick={onActivate}
                  className="group relative overflow-hidden rounded-lg px-4 py-2 text-[11px] font-bold tracking-[0.15em] transition-all duration-300"
                  style={{
                    background: 'linear-gradient(135deg, rgba(34,211,238,0.08) 0%, rgba(6,182,212,0.04) 100%)',
                    border: '1px solid rgba(34,211,238,0.3)',
                    color: 'rgba(34,211,238,0.85)',
                    boxShadow: '0 0 0px transparent',
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget
                    el.style.background = 'linear-gradient(135deg, rgba(34,211,238,0.18) 0%, rgba(6,182,212,0.10) 100%)'
                    el.style.borderColor = 'rgba(34,211,238,0.65)'
                    el.style.color = '#22d3ee'
                    el.style.boxShadow = '0 0 18px rgba(34,211,238,0.30), inset 0 0 12px rgba(34,211,238,0.08)'
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget
                    el.style.background = 'linear-gradient(135deg, rgba(34,211,238,0.08) 0%, rgba(6,182,212,0.04) 100%)'
                    el.style.borderColor = 'rgba(34,211,238,0.3)'
                    el.style.color = 'rgba(34,211,238,0.85)'
                    el.style.boxShadow = '0 0 0px transparent'
                  }}
                >
                  {/* scan line sweep on hover */}
                  <span
                    className="pointer-events-none absolute inset-y-0 -left-full w-full bg-gradient-to-r from-transparent via-cyan-400/20 to-transparent group-hover:left-full"
                    style={{ transition: 'left 0.55s ease' }}
                  />
                  <span className="relative z-10">⏻&nbsp; Activate AI Engine</span>
                </button>
              </motion.div>
            ) : (
              /* ACTIVE / ACTIVATING: glowing identity */
              <motion.div
                key="active-core"
                initial={{ opacity: 0, scale: 0.88, filter: 'blur(4px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="relative z-10 flex flex-col items-center gap-0.5"
              >
                <span
                  className="text-5xl font-black tracking-tight leading-none"
                  style={{
                    backgroundImage: 'linear-gradient(180deg, #ffffff 0%, #22d3ee 60%, #06b6d4 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    filter: 'drop-shadow(0 0 14px rgba(34,211,238,0.65))',
                  }}
                >
                  AI
                </span>
                <span
                  className="text-[11px] font-semibold tracking-[0.22em] mt-1"
                  style={{ color: 'rgba(34,211,238,0.9)' }}
                >
                  INTELLIGENCE
                </span>
                <span
                  className="text-[11px] font-semibold tracking-[0.22em]"
                  style={{ color: 'rgba(6,182,212,0.85)' }}
                >
                  ENGINE
                </span>

                {/* ONLINE status pill inside core */}
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-2 flex items-center gap-1.5"
                >
                  <motion.div
                    className="h-1.5 w-1.5 rounded-full bg-cyan-400"
                    animate={{ opacity: [1, 0.3, 1], scale: [1, 0.8, 1] }}
                    transition={{ duration: 1.6, repeat: Infinity }}
                    style={{ boxShadow: '0 0 6px rgba(34,211,238,0.9)' }}
                  />
                  <span className="text-[9px] font-bold tracking-[0.25em] text-cyan-400">
                    {engineState === 'activating' ? 'ACTIVATING...' : 'ONLINE'}
                  </span>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Initial boot-up strong pulse */}
          <AnimatePresence>
            {engineState === 'activating' && (
              <motion.div
                className="absolute inset-0 rounded-full pointer-events-none"
                initial={{ opacity: 0.8, scale: 0.8 }}
                animate={{ opacity: 0, scale: 1.4 }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.8) 0%, transparent 70%)' }}
              />
            )}
          </AnimatePresence>

          {/* Heartbeat pulse overlay — active only */}
          {isOnline && (
            <motion.div
              className="absolute inset-0 rounded-full pointer-events-none"
              animate={{ opacity: [0, 0.3, 0], scale: [1, 1.06, 1] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
              style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.3) 0%, transparent 70%)' }}
            />
          )}
        </motion.div>

        {/* ── Rotating Constellation: all 6 points and connection lines ── */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            animation: isOnline ? 'spin-slow 24s linear infinite' : 'none',
            transformOrigin: `${cx}px ${cy}px`,
          }}
        >
          {/* Connection lines & data packets */}
          <svg
            className="absolute inset-0 pointer-events-none overflow-visible"
            width={CONTAINER}
            height={CONTAINER}
            viewBox={`0 0 ${CONTAINER} ${CONTAINER}`}
          >
            {NODES.map((node) => (
              <ConnectionLine
                key={node.id}
                angle={node.angle}
                color={node.color}
                isNodeActive={activatedNodes.includes(node.id)}
                isNodeFocused={activeNode === node.id}
                engineState={engineState}
              />
            ))}
          </svg>

          {/* 6 Nodes orbiting the core */}
          {NODES.map((node) => {
            const rad          = (node.angle * Math.PI) / 180
            const nx           = cx + Math.cos(rad) * NODE_RADIUS
            const ny           = cy + Math.sin(rad) * NODE_RADIUS
            const isNodeActive = activatedNodes.includes(node.id)
            const isNodeFocused = activeNode === node.id

            return (
              <div
                key={node.id}
                className="absolute z-30 w-14 h-14 flex items-center justify-center pointer-events-auto"
                style={{ 
                  left: nx, 
                  top: ny, 
                  transform: 'translate(-50%, -50%)',
                  opacity: isOffline ? 0.35 : 1,
                  transition: 'opacity 0.6s ease',
                }}
              >
                {/* Counter-rotating wrapper to keep node icon & text upright */}
                <div
                  className="relative w-14 h-14 flex items-center justify-center"
                  style={{
                    animation: isOnline ? 'spin-reverse 24s linear infinite' : 'none',
                    transformOrigin: 'center center',
                  }}
                >
                  {/* Node circle */}
                  <motion.div
                    className="relative w-14 h-14 rounded-full flex items-center justify-center backdrop-blur-md"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ 
                      scale: isNodeActive ? (isNodeFocused ? 1.18 : 1) : (isOffline ? 0.85 : 0.9),
                      opacity: isOffline ? 0.45 : (isNodeActive ? 1 : 0.6)
                    }}
                    transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                    style={{
                      background: isNodeActive
                        ? `radial-gradient(circle, ${node.color}22 0%, rgba(2,6,23,0.85) 100%)`
                        : 'rgba(2,6,23,0.7)',
                      border: isNodeActive
                        ? `1.5px solid ${node.color}`
                        : '1.5px solid rgba(34,211,238,0.2)',
                      boxShadow: isNodeFocused
                        ? `0 0 28px ${node.glowColor}, 0 0 10px ${node.color}44, inset 0 0 12px ${node.color}22`
                        : isNodeActive
                          ? `0 0 14px ${node.color}44`
                          : 'none',
                    }}
                  >
                    {/* Ripple on focus */}
                    {isNodeFocused && (
                      <motion.div
                        className="absolute inset-0 rounded-full pointer-events-none"
                        animate={{ scale: [1, 1.6], opacity: [0.4, 0] }}
                        transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
                        style={{ border: `1px solid ${node.color}`, borderRadius: '50%' }}
                      />
                    )}
                    <node.icon
                      className="w-5 h-5 transition-all duration-400 relative z-10"
                      style={{
                        color: isNodeActive ? node.color : 'rgba(148,163,184,0.5)',
                        filter: isNodeActive ? `drop-shadow(0 0 4px ${node.color})` : 'none',
                      }}
                    />
                  </motion.div>

                  {/* Label */}
                  <motion.div 
                    className="absolute left-1/2 -translate-x-1/2 top-[60px] flex flex-col items-center pointer-events-none"
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: isOffline ? 0.5 : (isNodeActive ? 1 : 0.6), y: 0 }}
                    transition={{ duration: 0.4 }}
                  >
                    <span
                      className="text-[10px] font-bold tracking-[0.12em] whitespace-nowrap transition-colors duration-300"
                      style={{ color: isNodeActive ? '#f1f5f9' : 'rgba(148,163,184,0.7)' }}
                    >
                      {node.label}
                    </span>
                    <span
                      className="text-[9px] tracking-wider transition-colors duration-300"
                      style={{ color: isNodeActive ? node.color : 'rgba(71,85,105,0.7)' }}
                    >
                      {isNodeActive ? 'Active' : (isOffline ? 'Offline' : 'Standby')}
                    </span>
                  </motion.div>
                </div>
              </div>
            )
          })}
        </div>



      </div>
    </div>
  )
}
