/**
 * AI CURE — Centralized Backend API Client
 * Connects Next.js Frontend to Python Flask Backend (Port 5000)
 */

export const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'http://127.0.0.1:5000'

export interface BackendPredictionPayload {
  user_id?: string
  age: number
  symptoms: Record<string, number>
  lifestyle?: {
    smoking?: number | boolean
    alcohol?: number | boolean
    physical_activity?: number
    sleep_hours?: number
  }
}

export interface BackendPredictionResponse {
  status: string
  request_id: string
  api_version: string
  prediction: {
    disease: string
    confidence: number
    risk_level: string
    matched_symptoms: string[]
    explanation: Record<string, number>
  }
  meta?: {
    time_ms: number
  }
  report?: {
    report_id?: string
    user_id?: string
    prediction?: {
      engine?: string
      disease?: string
      confidence?: number
      risk_level?: string
      severity?: string
    }
    model_metrics?: Record<string, any>
    recommendations?: string[]
  }
}

export interface BackendChatPayload {
  message: string
  patient_context?: string
  context?: string
}

export interface BackendChatResponse {
  status: string
  request_id: string
  timestamp: string
  user_id: string
  is_emergency?: boolean
  response: {
    response: string
    timestamp: string
    source?: string
  }
}

/**
 * Call Flask backend disease risk prediction engine
 */
export async function fetchBackendPrediction(
  payload: BackendPredictionPayload,
  userToken?: string,
  guestId = 'patient_web_user',
  timeoutMs = 15000
): Promise<BackendPredictionResponse | null> {
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    if (userToken) {
      headers['Authorization'] = `Bearer ${userToken}`
    } else {
      headers['X-Guest-ID'] = guestId
    }

    const res = await fetch(`${BACKEND_URL}/api/predict`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    clearTimeout(id)
    if (!res.ok) {
      console.warn(`[Backend] /api/predict returned status ${res.status}`)
      return null
    }

    return await res.json()
  } catch (err) {
    console.warn('[Backend] /api/predict unreachable:', err)
    return null
  }
}

/**
 * Call Flask backend Gemini Clinical Assistant endpoint
 */
export async function fetchBackendChat(
  payload: BackendChatPayload,
  userToken?: string,
  guestId = 'patient_web_user',
  timeoutMs = 60000
): Promise<BackendChatResponse | null> {
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    if (userToken) {
      headers['Authorization'] = `Bearer ${userToken}`
    } else {
      headers['X-Guest-ID'] = guestId
    }

    const res = await fetch(`${BACKEND_URL}/api/chatbot/ask`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    clearTimeout(id)
    if (!res.ok) {
      console.warn(`[Backend] /api/chatbot/ask returned status ${res.status}`)
      return null
    }

    return await res.json()
  } catch (err) {
    console.warn('[Backend] /api/chatbot/ask unreachable:', err)
    return null
  }
}

/**
 * Check Flask backend health & operational status
 */
export async function checkBackendStatus(timeoutMs = 5000): Promise<{
  online: boolean
  service?: string
  model?: string
}> {
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(`${BACKEND_URL}/api/chatbot/status`, {
      signal: controller.signal,
    })
    if (res.ok) {
      clearTimeout(id)
      const data = await res.json()
      return {
        online: true,
        service: data.service || 'AI Healthcare V4',
        model: data.model || data.engine || 'V4_SCORING_ENGINE',
      }
    }

    const healthRes = await fetch(`${BACKEND_URL}/api/health`, {
      signal: controller.signal,
    })
    clearTimeout(id)
    if (healthRes.ok) {
      const healthData = await healthRes.json()
      return {
        online: true,
        service: 'AI Healthcare V4',
        model: healthData.engine || 'V4_SCORING_ENGINE',
      }
    }
    return { online: false }
  } catch {
    clearTimeout(id)
    return { online: false }
  }
}
