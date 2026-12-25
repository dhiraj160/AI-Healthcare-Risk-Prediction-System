/**
 * AI CURE — Edge-Compatible Rate Limiter for Next.js API Routes
 * Sliding Window Token-Bucket rate limiter enforcing per-IP throttle protection.
 */

interface RateLimitRecord {
  count: number
  resetTime: number
}

// In-memory sliding window cache per IP (bounded to prevent memory exhaustion)
const MAX_RATE_LIMIT_ENTRIES = 10000
const rateLimitStore = new Map<string, RateLimitRecord>()

// Cleanup stale entries every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now()
    for (const [key, value] of rateLimitStore.entries()) {
      if (now > value.resetTime) {
        rateLimitStore.delete(key)
      }
    }
  }, 300000)
}

export interface RateLimitOptions {
  limit?: number // Max allowed requests in interval
  windowMs?: number // Time window in milliseconds
}

export interface RateLimitResult {
  success: boolean
  limit: number
  remaining: number
  reset: number
}

/**
 * Check if a request identifier exceeds rate limit
 * @param identifier - Unique client ID (e.g., client IP)
 * @param prefix - Route namespace (e.g., "auth_login", "chat")
 * @param options - Limit and window configuration
 */
export function checkRateLimit(
  identifier: string,
  prefix = 'default',
  options: RateLimitOptions = {}
): RateLimitResult {
  const limit = options.limit || 10
  const windowMs = options.windowMs || 60000 // 1 minute default
  const now = Date.now()
  const key = `${prefix}:${identifier}`

  const current = rateLimitStore.get(key)

  if (!current || now > current.resetTime) {
    if (rateLimitStore.size >= MAX_RATE_LIMIT_ENTRIES) {
      const oldestKey = rateLimitStore.keys().next().value
      if (oldestKey) rateLimitStore.delete(oldestKey)
    }
    // New or expired window
    rateLimitStore.set(key, {
      count: 1,
      resetTime: now + windowMs,
    })
    return {
      success: true,
      limit,
      remaining: limit - 1,
      reset: Math.ceil((now + windowMs) / 1000),
    }
  }

  if (current.count >= limit) {
    return {
      success: false,
      limit,
      remaining: 0,
      reset: Math.ceil(current.resetTime / 1000),
    }
  }

  current.count += 1
  return {
    success: true,
    limit,
    remaining: limit - current.count,
    reset: Math.ceil(current.resetTime / 1000),
  }
}

/**
 * Safely extract client IP from Next.js request headers
 */
export function getClientIp(request: Request): string {
  // Only trust proxy forwarding headers when explicitly behind a trusted reverse proxy
  if (process.env.TRUST_PROXY === 'true') {
    const cfConnectingIp = request.headers.get('cf-connecting-ip')
    if (cfConnectingIp) return cfConnectingIp.trim()

    const xRealIp = request.headers.get('x-real-ip')
    if (xRealIp) return xRealIp.trim()

    const xForwardedFor = request.headers.get('x-forwarded-for')
    if (xForwardedFor) {
      const ips = xForwardedFor.split(',').map((ip) => ip.trim()).filter(Boolean)
      // Rightmost IP is appended by the trusted proxy edge
      if (ips.length > 0) return ips[ips.length - 1]
    }
  }

  return '127.0.0.1'
}
