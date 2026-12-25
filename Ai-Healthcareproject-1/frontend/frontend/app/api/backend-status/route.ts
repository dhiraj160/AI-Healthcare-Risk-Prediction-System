import { NextResponse } from 'next/server'
import { checkBackendStatus } from '@/lib/api-client'

export async function GET() {
  const status = await checkBackendStatus(4000)
  return NextResponse.json(status)
}
