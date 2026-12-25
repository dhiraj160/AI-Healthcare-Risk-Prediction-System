import { NextResponse } from 'next/server'
import { BACKEND_URL } from '@/lib/api-client'
import { checkRateLimit, getClientIp } from '@/lib/rate-limiter'
import { verifyTurnstileToken } from '@/lib/turnstile'

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request)

    // 1. Edge/Server Rate Limiting: 10 attempts per 60 seconds per IP
    const rateCheck = checkRateLimit(clientIp, 'auth_login', {
      limit: 10,
      windowMs: 60000,
    })

    const rateHeaders = {
      'X-RateLimit-Limit': String(rateCheck.limit),
      'X-RateLimit-Remaining': String(rateCheck.remaining),
      'X-RateLimit-Reset': String(rateCheck.reset),
    }

    if (!rateCheck.success) {
      return NextResponse.json(
        {
          status: 'error',
          message: 'Too many authentication attempts. Please wait 60 seconds.',
          retry_after: 60,
        },
        {
          status: 429,
          headers: {
            ...rateHeaders,
            'Retry-After': '60',
          },
        }
      )
    }

    const body = await request.json()
    const { email, password, turnstileToken, mode } = body

    // 2. Cloudflare Turnstile Bot Challenge Verification
    const turnstileCheck = await verifyTurnstileToken(turnstileToken, clientIp)
    if (!turnstileCheck.success) {
      return NextResponse.json(
        {
          status: 'error',
          message: turnstileCheck.message || 'Bot challenge verification failed.',
          error_codes: turnstileCheck.error_codes,
        },
        { status: 403, headers: rateHeaders }
      )
    }

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return NextResponse.json(
        { status: 'error', message: 'Valid email and password are required.' },
        { status: 400, headers: rateHeaders }
      )
    }

    const rawEmail = email.trim()
    const rawPassword = password.trim()

    // Canonical demo credential normalization (development/local testing only)
    let cleanEmail = rawEmail.toLowerCase()
    let cleanPassword = rawPassword

    if (
      process.env.NODE_ENV !== 'production' &&
      (cleanEmail === 'patient' ||
        cleanEmail === 'patient@aicure.com' ||
        cleanEmail === 'patient@aicure.local' ||
        cleanEmail === 'demo' ||
        cleanEmail === 'demo@aicure.local' ||
        cleanEmail === 'admin' ||
        cleanEmail === 'admin@aicure.local')
    ) {
      cleanEmail = 'patient@aicure.local'
      if (
        cleanPassword.toLowerCase() === 'demopassword123!' ||
        cleanPassword.toLowerCase() === 'demopassword123' ||
        cleanPassword === 'password123' ||
        cleanPassword === 'admin123'
      ) {
        cleanPassword = 'DemoPassword123!'
      }
    }

    // 3. Authenticate with Python Flask Backend
    try {
      const res = await fetch(`${BACKEND_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': clientIp,
        },
        body: JSON.stringify({ email: cleanEmail, password: cleanPassword }),
      })

      const data = await res.json()
      if (res.ok && data.status === 'success') {
        const response = NextResponse.json(
          {
            status: 'success',
            message: 'Login successful',
            user: data.user,
          },
          { headers: rateHeaders }
        )
        if (data.token) {
          response.cookies.set('aicure_session', data.token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24,
          })
        }
        return response
      }
    } catch (backendErr) {
      console.warn('Flask backend /auth/login connection note:', backendErr)
    }

    // 4. Local / Demo fallback ONLY in non-production when MongoDB/auth_bp is offline
    if (
      process.env.NODE_ENV !== 'production' &&
      cleanEmail === 'patient@aicure.local' &&
      (cleanPassword === 'DemoPassword123!' || cleanPassword.toLowerCase() === 'demopassword123!')
    ) {
      const demoResp = NextResponse.json(
        {
          status: 'success',
          message: 'Login successful',
          user: {
            id: 'usr_demo_patient_01',
            email: 'patient@aicure.local',
          },
        },
        { headers: rateHeaders }
      )
      demoResp.cookies.set('aicure_session', 'demo_session_active', {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24,
      })
      return demoResp
    }

    console.warn(`[Security Event] Failed login attempt ip=${clientIp} email_domain=${cleanEmail.split('@')[1] || 'unknown'}`)
    return NextResponse.json(
      {
        status: 'error',
        message: 'Invalid email or credentials.',
      },
      { status: 401, headers: rateHeaders }
    )
  } catch (err: any) {
    return NextResponse.json(
      { status: 'error', message: err.message || 'Login failed' },
      { status: 500 }
    )
  }
}
