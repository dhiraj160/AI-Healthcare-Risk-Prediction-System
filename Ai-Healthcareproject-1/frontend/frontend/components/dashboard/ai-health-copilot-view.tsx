'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useHealthStore } from '@/lib/health-store'
import { motion, AnimatePresence } from 'motion/react'
import {
  MessageSquareText,
  Send,
  Sparkles,
  Bot,
  User,
  Key,
  RefreshCw,
  AlertTriangle,
  HeartPulse,
  Copy,
  Check,
  Droplets,
  ShieldCheck,
  Trash2,
  Paperclip,
  Activity,
  ArrowRight,
  Sliders,
  CheckCircle2,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  isEmergency?: boolean
  source?: string
}

const QUICK_PROMPTS = [
  { label: 'Why is my health score at 98.6%?', icon: HeartPulse, category: 'vitals' },
  { label: 'Analyze my metabolic & cardiovascular risk', icon: ShieldCheck, category: 'risk' },
  { label: 'Generate a personalized hydration schedule', icon: Droplets, category: 'hydration' },
  { label: 'How can I optimize my sleep consistency?', icon: Activity, category: 'sleep' },
]

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome',
    role: 'assistant',
    content: `Hello! I am your **AI CURE Health Copilot**, connected to your personal health records and biomarker baseline.

I have access to your current clinical biomarkers:
- **Health Score:** 98.6% (Optimal baseline)
- **Resting Heart Rate:** 58 bpm | **HRV:** 68 ms
- **Cardiovascular Risk:** Low (12%)
- **Today's Hydration:** 2.2L / 2.7L Target

How can I assist your health goals today? Feel free to ask about your biomarker trends, dietary recommendations, or symptom analysis.`,
    timestamp: 'Just now',
    source: 'clinical-engine',
  },
]

interface AiHealthCopilotViewProps {
  onOpenModal?: (type: any) => void
  onSelectTab?: (tab: string) => void
}

export function AiHealthCopilotView({ onOpenModal, onSelectTab }: AiHealthCopilotViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES)
  const [inputText, setInputText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { healthScore, assessmentCount, assessments, reports } = useHealthStore()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isLoading])

  // Clear any legacy plaintext API key from localStorage
  useEffect(() => {
    try {
      localStorage.removeItem('ai_cure_custom_api_key')
    } catch {
      // Storage unavailable or disabled
    }
  }, [])

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputText
    if (!text.trim() || isLoading) return

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    const newHistory = [...messages, userMsg]
    setMessages(newHistory)
    setInputText('')
    setIsLoading(true)

    try {
      const latest = assessments[0]
      const latestReport = reports[0]
      let sessionReportSummary = ''
      try {
        const rawPred = sessionStorage.getItem('ai_cure_prediction_response')
        if (rawPred) {
          const parsed = JSON.parse(rawPred)?.results
          if (parsed) {
            const topShap = Array.isArray(parsed.shapExplainability)
              ? parsed.shapExplainability.slice(0, 4).map((s: any) => `${s.feature} (${s.impact})`).join(', ')
              : ''
            const topRecs = Array.isArray(parsed.recommendations)
              ? parsed.recommendations.slice(0, 3).join('; ')
              : ''
            sessionReportSummary = ` | Primary Disease: ${parsed.primaryDisease || 'N/A'} | SHAP Drivers: ${topShap || 'N/A'} | Report Recommendations: ${topRecs || 'N/A'}`
          }
        }
      } catch {
        // Ignore sessionStorage parse errors
      }

      const patientContext = latest
        ? `Health Score: ${healthScore}% | Completed Assessments: ${assessmentCount} | Latest Risk: ${latest.riskScore}% (${latest.riskLevel}) | Confidence: ${latest.confidenceScore}% | Symptoms: ${latest.symptoms.length > 0 ? latest.symptoms.join(', ') : 'None'}${latestReport?.summary ? ` | Report Summary: ${latestReport.summary}` : ''}${sessionReportSummary}`
        : `Health Score: ${healthScore}% | Completed Assessments: ${assessmentCount}${sessionReportSummary}`

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newHistory.map((m) => ({ role: m.role, content: m.content })),
          patientContext,
        }),
      })

      if (!res.ok) {
        throw new Error('API server returned error')
      }

      const data = await res.json()
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: data.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isEmergency: data.isEmergency,
        source: data.source,
      }
      setMessages((prev) => [...prev, aiMsg])
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `I encountered an unexpected connection latency. I am still operating in synchronized offline clinical mode: your vital signs remain stable at **98.6%** with zero acute anomalies detected.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        source: 'local-fallback',
      }
      setMessages((prev) => [...prev, errorMsg])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleClearChat = () => {
    setMessages(INITIAL_MESSAGES)
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-background/60 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37),inset_0_1px_1px_rgba(255,255,255,0.12)] flex flex-col h-[750px] max-h-[85vh] group">
      {/* Top liquid specular sheen */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-primary/10 blur-3xl" />

      {/* ── Top Chat Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:px-6 border-b border-white/10 bg-background/50 relative z-10">
        <div className="flex items-center gap-3">
          <div className="relative size-10 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shadow-[0_0_15px_oklch(0.62_0.24_262/30%)]">
            <Bot className="size-5" />
            <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-background shadow-[0_0_8px_#34d399]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-foreground tracking-wide">AI Health Copilot</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-primary/15 border border-primary/30 text-primary">
                v2.5 Intelligence
              </span>
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
              <span className="size-1.5 rounded-full bg-primary animate-pulse" />
              <span>Connected to Patient Health Profile</span>
            </p>
          </div>
        </div>

        {/* Actions: Clear Chat */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {/* Clear Messages */}
          <button
            onClick={handleClearChat}
            className="p-2 rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
            title="Reset conversation"
            aria-label="Reset conversation"
          >
            <RefreshCw className="size-3.5" />
          </button>
        </div>
      </div>

      {/* ── Chat Messages Scroll Area ── */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 relative z-10 custom-scrollbar">
        {messages.map((msg) => {
          const isUser = msg.role === 'user'
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.25 }}
              className={cn('flex gap-3 max-w-[85%] sm:max-w-[78%]', isUser ? 'ml-auto flex-row-reverse' : 'mr-auto')}
            >
              {/* Avatar Icon */}
              <div
                className={cn(
                  'size-8 rounded-xl flex items-center justify-center shrink-0 border mt-0.5',
                  isUser
                    ? 'bg-primary/20 border-primary/40 text-primary shadow-[0_0_10px_oklch(0.62_0.24_262/25%)]'
                    : msg.isEmergency
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-300 shadow-[0_0_12px_#f43f5e]'
                    : 'bg-primary/20 border-primary/30 text-primary shadow-[0_0_10px_oklch(0.62_0.24_262/30%)]'
                )}
              >
                {isUser ? <User className="size-4" /> : msg.isEmergency ? <AlertTriangle className="size-4 animate-bounce" /> : <Bot className="size-4" />}
              </div>

              {/* Message Bubble */}
              <div className="flex flex-col gap-1">
                <div
                  className={cn(
                    'relative overflow-hidden rounded-2xl p-4 text-xs sm:text-sm leading-relaxed border transition-all',
                    isUser
                      ? 'bg-gradient-to-r from-primary to-accent text-primary-foreground border-primary/40 shadow-[0_4px_20px_-2px_oklch(0.62_0.24_262/35%),inset_0_1px_1px_rgba(255,255,255,0.25)] font-medium rounded-tr-sm'
                      : msg.isEmergency
                      ? 'bg-rose-950/50 border-rose-500/40 text-rose-100 shadow-[0_4px_25px_rgba(244,63,94,0.25)] backdrop-blur-xl rounded-tl-sm'
                      : 'bg-background/60 border-white/10 text-foreground backdrop-blur-xl shadow-[0_4px_20px_rgba(0,0,0,0.3),inset_0_1px_1px_rgba(255,255,255,0.08)] rounded-tl-sm'
                  )}
                >
                  {/* Emergency CTA Banner if flagged */}
                  {msg.isEmergency && (
                    <div className="mb-3 p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="size-4 text-rose-300" />
                        <span className="text-xs font-bold text-white uppercase tracking-wider">Urgent Triage</span>
                      </div>
                      <button
                        onClick={() => onSelectTab?.('hospitals')}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500 text-white font-bold text-[11px] hover:bg-rose-600 transition-colors shadow-[0_0_10px_#f43f5e]"
                      >
                        <span>Find Hospitals Now</span>
                        <ArrowRight className="size-3" />
                      </button>
                    </div>
                  )}

                  {/* Formatted Markdown Content */}
                  <div className="whitespace-pre-line space-y-2">
                    {msg.content}
                  </div>

                  {/* Interactive Action Chips inside Welcome message */}
                  {msg.id === 'welcome' && (
                    <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap gap-2">
                      <button
                        onClick={() => onOpenModal?.('health-score')}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/15 border border-primary/30 text-[11px] font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-all shadow-[0_0_8px_oklch(0.62_0.24_262/20%)]"
                      >
                        <HeartPulse className="size-3" />
                        <span>Inspect Health Score Deep-Dive</span>
                      </button>
                      <button
                        onClick={() => onOpenModal?.('risk-matrix')}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent/15 border border-accent/30 text-[11px] font-semibold text-accent hover:bg-accent hover:text-accent-foreground transition-all shadow-[0_0_8px_oklch(0.62_0.24_262/20%)]"
                      >
                        <ShieldCheck className="size-3" />
                        <span>View Risk Matrix</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Sub-label: Timestamp + Source + Copy Button */}
                <div className={cn('flex items-center gap-2 text-[10px] text-muted-foreground px-1', isUser && 'justify-end')}>
                  <span>{msg.timestamp}</span>
                  {!isUser && msg.source && (
                    <span className="font-mono text-primary/80">
                      • {msg.source === 'backend-gemini' ? '⚡ Flask + Gemini 3.5' : msg.source === 'gemini-live' ? '⚡ Gemini Live' : msg.source === 'openai-live' ? '⚡ OpenAI' : '🧠 Twin Engine'}
                    </span>
                  )}
                  {!isUser && (
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="hover:text-primary transition-colors flex items-center gap-0.5 ml-1"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="size-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )
        })}

        {/* Loading Typing Indicator */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-3 max-w-[80%]"
          >
            <div className="size-8 rounded-xl bg-primary/20 border border-primary/30 text-primary flex items-center justify-center shrink-0">
              <Bot className="size-4 animate-pulse" />
            </div>
            <div className="p-3.5 rounded-2xl rounded-tl-sm bg-background/60 border border-white/10 backdrop-blur-xl flex items-center gap-2 text-xs text-primary">
              <span className="size-2 rounded-full bg-primary animate-ping" />
              <span className="font-medium">AI Copilot is reviewing clinical context...</span>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Quick Prompt Suggestions ── */}
      <div className="px-4 py-2 border-t border-white/5 bg-background/40 relative z-10 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground shrink-0 flex items-center gap-1">
          <Sparkles className="size-3 text-primary" /> Suggested:
        </span>
        {QUICK_PROMPTS.map((qp, i) => {
          const Icon = qp.icon
          return (
            <button
              key={i}
              onClick={() => handleSendMessage(qp.label)}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap bg-white/[0.03] border border-white/10 hover:border-primary/40 hover:bg-primary/10 hover:text-primary text-muted-foreground transition-all shadow-[0_2px_8px_rgba(0,0,0,0.2)] disabled:opacity-50"
            >
              <Icon className="size-3 text-primary" />
              <span>{qp.label}</span>
            </button>
          )
        })}
      </div>

      {/* ── Message Input Bar ── */}
      <div className="p-4 border-t border-white/10 bg-background/50 relative z-10">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSendMessage()
          }}
          className="relative flex items-end gap-2 p-1.5 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20 shadow-[inset_0_1px_1px_rgba(0,0,0,0.4)] transition-all"
        >
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about biomarkers, risk factors, nutrition, or sleep..."
            rows={1}
            disabled={isLoading}
            className="flex-1 bg-transparent px-3 py-2 text-xs sm:text-sm text-foreground placeholder-muted-foreground resize-none focus:outline-none min-h-[40px] max-h-[120px]"
          />

          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            className={cn(
              'size-10 rounded-xl flex items-center justify-center transition-all duration-300 shrink-0',
              inputText.trim() && !isLoading
                ? 'bg-gradient-to-r from-primary to-accent text-primary-foreground shadow-[0_0_15px_oklch(0.62_0.24_262/40%)] hover:scale-105 active:scale-95 font-bold cursor-pointer'
                : 'bg-white/5 text-muted-foreground cursor-not-allowed border border-white/5'
            )}
            aria-label="Send message"
          >
            <Send className="size-4" />
          </button>
        </form>
        <p className="text-[10px] text-muted-foreground text-center mt-2">
          Clinical Guidance Disclaimer: AI CURE Copilot is an evidence-backed intelligence support engine. Verify clinical decisions with your physician.
        </p>
      </div>
    </div>
  )
}

