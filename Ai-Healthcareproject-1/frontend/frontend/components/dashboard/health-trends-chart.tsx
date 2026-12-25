'use client'

import React, { useState } from 'react'
import { BarChart2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type TimeRange = '7D' | '30D' | '90D'

interface ChartDataPoint {
  label: string
  healthScore: number
  activityLevel: number
}

const DATA_7D: ChartDataPoint[] = [
  { label: 'Mon', healthScore: 62, activityLevel: 32 },
  { label: 'Tue', healthScore: 78, activityLevel: 46 },
  { label: 'Wed', healthScore: 72, activityLevel: 38 },
  { label: 'Thu', healthScore: 82, activityLevel: 52 },
  { label: 'Fri', healthScore: 78, activityLevel: 55 },
  { label: 'Sat', healthScore: 84, activityLevel: 50 },
  { label: 'Sun', healthScore: 98.6, activityLevel: 68 },
]

const DATA_30D: ChartDataPoint[] = [
  { label: 'W1', healthScore: 68, activityLevel: 40 },
  { label: 'W2', healthScore: 74, activityLevel: 45 },
  { label: 'W3', healthScore: 81, activityLevel: 58 },
  { label: 'W4', healthScore: 92, activityLevel: 65 },
]

const DATA_90D: ChartDataPoint[] = [
  { label: 'M1', healthScore: 58, activityLevel: 35 },
  { label: 'M2', healthScore: 76, activityLevel: 52 },
  { label: 'M3', healthScore: 94, activityLevel: 66 },
]

export function HealthTrendsChart() {
  const [range, setRange] = useState<TimeRange>('7D')
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const currentData = range === '7D' ? DATA_7D : range === '30D' ? DATA_30D : DATA_90D

  // SVG coordinate calculations
  const width = 600
  const height = 220
  const paddingLeft = 40
  const paddingRight = 20
  const paddingTop = 25
  const paddingBottom = 35

  const chartW = width - paddingLeft - paddingRight
  const chartH = height - paddingTop - paddingBottom

  const getX = (i: number) => paddingLeft + (i / (currentData.length - 1)) * chartW
  const getY = (val: number) => paddingTop + (1 - val / 100) * chartH

  // Generate smooth SVG Catmull-Rom or cubic Bezier path
  const makePath = (key: 'healthScore' | 'activityLevel') => {
    const points = currentData.map((d, i) => [getX(i), getY(d[key])])
    if (points.length < 2) return ''

    let d = `M ${points[0][0]} ${points[0][1]}`
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i === 0 ? i : i - 1]
      const p1 = points[i]
      const p2 = points[i + 1]
      const p3 = points[i + 2 < points.length ? i + 2 : i + 1]

      const cp1x = p1[0] + (p2[0] - p0[0]) / 6
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6

      d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2[0]} ${p2[1]}`
    }
    return d
  }

  const healthPath = makePath('healthScore')
  const activityPath = makePath('activityLevel')

  const yTicks = [100, 75, 50, 25, 0]

  return (
    <div className="relative overflow-hidden rounded-2xl p-5 bg-background/60 backdrop-blur-2xl border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-primary/40 transition-all duration-300 flex flex-col justify-between h-full group">
      {/* Top hairline matching sidebar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      <div className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-primary/10 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-lg bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-400">
            <BarChart2 className="size-4.5" />
          </div>
          <h3 className="text-base font-bold text-white tracking-wide">Health Trends</h3>
        </div>

        <div className="flex items-center flex-wrap gap-4">
          {/* Legend */}
          <div className="flex items-center gap-3.5 text-xs font-medium">
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="size-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#22d3ee]" />
              <span>Health Score</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="size-2 rounded-full bg-primary shadow-[0_0_6px_oklch(0.62_0.24_262/80%)]" />
              <span>Activity Level</span>
            </div>
          </div>

          {/* Time Filter Pills */}
          <div className="flex items-center p-1 rounded-full bg-white/[0.04] border border-white/10">
            {(['7D', '30D', '90D'] as TimeRange[]).map((t) => (
              <button
                key={t}
                onClick={() => setRange(t)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-semibold transition-all duration-200',
                  range === t
                    ? 'bg-gradient-to-r from-primary to-accent text-primary-foreground shadow-[0_0_12px_oklch(0.62_0.24_262/40%)]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive SVG Chart */}
      <div className="relative w-full h-[220px] z-10">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible select-none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="healthAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.0" />
            </linearGradient>
            <filter id="cyanGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="purpleGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {yTicks.map((tick) => {
            const y = getY(tick)
            return (
              <g key={tick}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={width - paddingRight}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray={tick === 0 ? '0' : '4 4'}
                  strokeWidth="1"
                />
                <text
                  x={paddingLeft - 10}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono font-medium"
                >
                  {tick}
                </text>
              </g>
            )
          })}

          {/* Area under health line */}
          <path
            d={`${healthPath} L ${getX(currentData.length - 1)} ${getY(0)} L ${getX(0)} ${getY(0)} Z`}
            fill="url(#healthAreaGrad)"
          />

          {/* Health Score Line */}
          <path
            d={healthPath}
            fill="none"
            stroke="#22d3ee"
            strokeWidth="3"
            strokeLinecap="round"
            filter="url(#cyanGlow)"
          />

          {/* Activity Level Line */}
          <path
            d={activityPath}
            fill="none"
            stroke="#a855f7"
            strokeWidth="2.5"
            strokeLinecap="round"
            filter="url(#purpleGlow)"
          />

          {/* Data Points & X-Axis Labels */}
          {currentData.map((d, i) => {
            const x = getX(i)
            const yHealth = getY(d.healthScore)
            const yActivity = getY(d.activityLevel)
            const isHovered = hoveredIdx === i

            return (
              <g key={d.label}>
                {/* X Axis Label */}
                <text
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  className={cn(
                    'text-[11px] font-medium transition-colors',
                    isHovered ? 'fill-cyan-300 font-bold' : 'fill-slate-400'
                  )}
                >
                  {d.label}
                </text>

                {/* Vertical hover guide bar */}
                {isHovered && (
                  <line
                    x1={x}
                    y1={paddingTop}
                    x2={x}
                    y2={height - paddingBottom}
                    stroke="rgba(34,211,238,0.25)"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Activity node dot */}
                <circle
                  cx={x}
                  cy={yActivity}
                  r={isHovered ? 6 : 4}
                  fill="#0e1626"
                  stroke="#c084fc"
                  strokeWidth="2"
                  className="transition-all duration-200"
                />

                {/* Health node dot */}
                <circle
                  cx={x}
                  cy={yHealth}
                  r={isHovered ? 6.5 : 4.5}
                  fill="#0e1626"
                  stroke="#22d3ee"
                  strokeWidth="2.5"
                  className="transition-all duration-200 shadow-lg"
                />

                {/* Transparent hover capture column */}
                <rect
                  x={x - chartW / (currentData.length * 2)}
                  y={paddingTop}
                  width={chartW / currentData.length}
                  height={chartH + paddingBottom}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            )
          })}
        </svg>

        {/* Hover Tooltip Overlay */}
        {hoveredIdx !== null && (
          <div
            className="absolute top-2 pointer-events-none transform -translate-x-1/2 rounded-xl px-3 py-2 bg-card/95 border border-cyan-500/40 shadow-[0_8px_30px_rgba(0,0,0,0.6)] backdrop-blur-md z-30"
            style={{
              left: `${(getX(hoveredIdx) / width) * 100}%`,
            }}
          >
            <div className="text-[10px] text-muted-foreground font-medium mb-1 border-b border-white/10 pb-0.5">
              {currentData[hoveredIdx].label} Overview
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <span className="size-1.5 rounded-full bg-cyan-400" />
              <span>Health: {currentData[hoveredIdx].healthScore}%</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-purple-300">
              <span className="size-1.5 rounded-full bg-primary" />
              <span>Activity: {currentData[hoveredIdx].activityLevel}%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
