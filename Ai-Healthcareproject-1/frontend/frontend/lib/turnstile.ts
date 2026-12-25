/**
 * AI CURE — Cloudflare Turnstile Server Verification Utility
 * Validates cf-turnstile-response tokens against Cloudflare API
 */

export interface TurnstileVerificationResult {
  success: boolean
  challenge_ts?: string
  hostname?: string
  error_codes?: string[]
  message?: string
}

/**
 * Verify Cloudflare Turnstile token on the server side
 * @param token - The cf-turnstile-response token from the client
 * @param remoteIp - Optional remote client IP address
 */
export async function verifyTurnstileToken(
  token?: string | null,
  remoteIp?: string | null
): Promise<TurnstileVerificationResult> {
  const secretKey = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY

  // In local development without secret key, allow graceful pass
  if (!secretKey) {
    if (process.env.NODE_ENV === 'production') {
      console.warn('[Security Alert] CLOUDFLARE_TURNSTILE_SECRET_KEY is not set in production!')
    }
    return {
      success: true,
      message: 'Turnstile bypassed: No secret key configured (dev mode).',
    }
  }

  // Cloudflare test tokens only pass in non-production environments
  if (
    process.env.NODE_ENV !== 'production' &&
    (token === 'XXXX.DUMMY.TOKEN.XXXX' || token === 'cf-test-token-pass')
  ) {
    return { success: true, message: 'Test token accepted (dev mode).' }
  }

  if (!token || typeof token !== 'string' || token.trim() === '') {
    return {
      success: false,
      error_codes: ['missing-input-response'],
      message: 'Cloudflare Turnstile token is required.',
    }
  }

  try {
    const formData = new URLSearchParams()
    formData.append('secret', secretKey)
    formData.append('response', token)
    if (remoteIp) {
      formData.append('remoteip', remoteIp)
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })

    const data = await res.json()

    if (data.success) {
      return {
        success: true,
        challenge_ts: data.challenge_ts,
        hostname: data.hostname,
      }
    } else {
      return {
        success: false,
        error_codes: data['error-codes'] || ['invalid-input-response'],
        message: 'Turnstile verification failed. Please try again.',
      }
    }
  } catch (err: any) {
    console.error('[Turnstile Error] Failed to contact Cloudflare siteverify endpoint:', err)
    // Fail closed in production for security, open in dev
    if (process.env.NODE_ENV === 'production') {
      return {
        success: false,
        message: 'Bot challenge validation service currently unavailable.',
      }
    }
    return { success: true, message: 'Turnstile network error bypassed in dev.' }
  }
}
