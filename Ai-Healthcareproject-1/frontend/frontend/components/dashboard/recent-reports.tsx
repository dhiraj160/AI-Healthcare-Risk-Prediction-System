'use client'

import React from 'react'
import { FileText, Calendar, ArrowRight, Download } from 'lucide-react'
import { downloadClinicalReportPdf, storedReportToPdfData } from '@/lib/pdf-report-generator'
import { useHealthStore } from '@/lib/health-store'

interface RecentReportsProps {
  onOpenModal?: (type: 'report-detail', data?: any) => void
  onSelectTab?: (tab: string) => void
}

export function RecentReports({ onOpenModal, onSelectTab }: RecentReportsProps) {
  const { reports } = useHealthStore()
  const displayReports = reports.slice(0, 3)
  return (
    <div className="relative overflow-hidden rounded-2xl p-5 bg-background/60 backdrop-blur-2xl border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] hover:border-primary/40 hover:shadow-[0_8px_32px_0_rgba(0,0,0,0.37),0_0_25px_-4px_oklch(0.62_0.24_262/25%)] flex flex-col justify-between h-full group transition-all duration-300">
      {/* Top hairline matching sidebar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      <div className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-cyan-500/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Header */}
      <div className="flex items-center justify-between mb-3 relative z-10">
        <div className="flex items-center gap-2">
          <FileText className="size-4.5 text-cyan-400 transition-transform group-hover:scale-110" />
          <h3 className="text-base font-bold text-white tracking-wide">Recent Reports</h3>
        </div>
        <button
          onClick={() => {
            if (onSelectTab) {
              onSelectTab('reports')
            } else {
              onOpenModal?.('report-detail', displayReports[0])
            }
          }}
          className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-cyan-400 transition-colors group"
        >
          <span>View All</span>
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>

      {/* Reports List */}
      <div className="space-y-2 relative z-10 flex-1 flex flex-col justify-center">
        {displayReports.length === 0 ? (
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-1">
            <p className="text-xs font-semibold text-foreground">No clinical reports yet</p>
            <p className="text-[11px] text-muted-foreground">Complete a health assessment to generate your first report.</p>
          </div>
        ) : displayReports.map((rep) => (
          <div
            key={rep.id}
            onClick={() => onOpenModal?.('report-detail', rep)}
            className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5 hover:border-primary/40 hover:bg-white/[0.06] backdrop-blur-md transition-all cursor-pointer group/row"
          >
            <div className="flex items-center gap-3">
              <div className="size-8 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shrink-0 transition-transform group-hover/row:scale-110">
                <Calendar className="size-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground leading-tight group-hover/row:text-primary transition-colors">
                  {rep.primaryDisease ? `${rep.primaryDisease} Screening` : rep.title}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {rep.date}{rep.primaryDisease && rep.riskLevel ? ` • ${rep.riskLevel} Risk` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  downloadClinicalReportPdf(storedReportToPdfData(rep))
                }}
                className="p-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-muted-foreground hover:text-primary hover:bg-white/[0.08] transition-all"
                title="Download Screening PDF"
              >
                <Download className="size-3.5" />
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onOpenModal?.('report-detail', rep)
                }}
                className="px-3 py-1 rounded-lg bg-primary/15 border border-primary/30 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-all"
              >
                View
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

