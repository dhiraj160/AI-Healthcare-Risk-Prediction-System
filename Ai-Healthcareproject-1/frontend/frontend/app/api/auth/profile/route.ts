import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { BACKEND_URL } from '@/lib/api-client'

async function resolveAuthHeader(request: Request): Promise<string | null> {
  const explicit = request.headers.get('Authorization')
  if (explicit) return explicit
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('aicure_session')?.value
  return sessionToken ? `Bearer ${sessionToken}` : null
}

/**
 * Exchanges a one-time Google OAuth code for an HttpOnly session cookie.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const code = typeof body?.code === 'string' ? body.code.trim() : ''
    if (!code) {
      return NextResponse.json({ status: 'error', message: 'Missing exchange code' }, { status: 400 })
    }

    const res = await fetch(`${BACKEND_URL}/auth/google/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
      cache: 'no-store',
    })
    const data = await res.json()
    if (!res.ok || data?.status !== 'success' || !data?.token) {
      return NextResponse.json(
        { status: 'error', message: data?.message || 'Google exchange failed' },
        { status: res.status || 401 }
      )
    }

    const response = NextResponse.json(
      { status: 'success', user: data.user },
      { status: 200 }
    )
    response.cookies.set('aicure_session', data.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    })
    return response
  } catch (err) {
    console.error('[Auth Profile POST] Error:', err)
    return NextResponse.json({ status: 'error', message: 'Backend unreachable' }, { status: 502 })
  }
}

export async function GET(request: Request) {
  try {
    const authHeader = await resolveAuthHeader(request)
    if (!authHeader) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }

    const res = await fetch(`${BACKEND_URL}/auth/me`, {
      method: 'GET',
      headers: { Authorization: authHeader },
      cache: 'no-store',
    })
    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (err) {
    console.error('[Auth Profile GET] Error:', err)
    return NextResponse.json({ status: 'error', message: 'Backend unreachable' }, { status: 502 })
  }
}

export async function PUT(request: Request) {
  try {
    const authHeader = await resolveAuthHeader(request)
    if (!authHeader) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }
    const body = await request.json()

    const res = await fetch(`${BACKEND_URL}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (err) {
    console.error('[Auth Profile PUT] Error:', err)
    return NextResponse.json({ status: 'error', message: 'Backend unreachable' }, { status: 502 })
  }
}
