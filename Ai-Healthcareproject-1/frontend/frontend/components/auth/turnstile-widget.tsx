'use client'

import React, { useEffect, useRef } from 'react'

interface TurnstileWidgetProps {
  onVerify: (token: string) => void
  onError?: (error: any) => void
  onExpire?: () => void
  theme?: 'light' | 'dark' | 'auto'
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        options: {
          sitekey: string
          callback: (token: string) => void
          'error-callback'?: (error: any) => void
          'expired-callback'?: () => void
          theme?: string
          size?: 'normal' | 'compact' | 'flexible'
        }
      ) => string
      reset: (widgetId: string) => void
      remove: (widgetId: string) => void
    }
    onloadTurnstileCallback?: () => void
  }
}

export function TurnstileWidget({
  onVerify,
  onError,
  onExpire,
  theme = 'dark',
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)

  // Cloudflare official always-passes test sitekey for local development
  const siteKey =
    process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY ||
    '1x00000000000000000000AA'

  useEffect(() => {
    // If no window or container, skip
    if (typeof window === 'undefined' || !containerRef.current) return

    // Load Cloudflare Turnstile script dynamically if not present
    const scriptId = 'cloudflare-turnstile-script'
    let script = document.getElementById(scriptId) as HTMLScriptElement | null

    const renderWidget = () => {
      if (window.turnstile && containerRef.current && !widgetIdRef.current) {
        try {
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: siteKey,
            callback: (token: string) => {
              onVerify(token)
            },
            'error-callback': (err: any) => {
              console.warn('[Turnstile Widget] Error:', err)
              if (onError) onError(err)
              // Dev fallback
              if (siteKey === '1x00000000000000000000AA') {
                onVerify('XXXX.DUMMY.TOKEN.XXXX')
              }
            },
            'expired-callback': () => {
              if (onExpire) onExpire()
            },
            theme,
            size: 'flexible',
          })
        } catch (e) {
          console.warn('[Turnstile] Render error:', e)
        }
      }
    }

    if (!script) {
      script = document.createElement('script')
      script.id = scriptId
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.defer = true
      script.onload = () => {
        renderWidget()
      }
      document.head.appendChild(script)
    } else {
      if (window.turnstile) {
        renderWidget()
      } else {
        script.addEventListener('load', renderWidget)
      }
    }

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current)
          widgetIdRef.current = null
        } catch {
          // Ignore unmount error
        }
      }
    }
  }, [siteKey, theme, onVerify, onError, onExpire])

  return (
    <div className="w-full my-2 flex justify-center">
      <div
        ref={containerRef}
        className="min-h-[65px] flex items-center justify-center text-xs text-slate-400"
      >
        <span className="opacity-60 text-[11px] flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          Cloudflare Turnstile Bot Shield Active
        </span>
      </div>
    </div>
  )
}
