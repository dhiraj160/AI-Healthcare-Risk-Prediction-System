import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { fetchBackendChat } from '@/lib/api-client'
import { checkRateLimit, getClientIp } from '@/lib/rate-limiter'
import { verifyTurnstileToken } from '@/lib/turnstile'

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
}

// Patient Baseline Biomarkers & Health Profile
const PATIENT_HEALTH_CONTEXT = `
Patient: Sarah Jenkins (Sample Patient Profile)
Age: 32 | Gender: Female
Overall Health Score: 98.6% (+2.4% trend)
Resting Heart Rate: 58 bpm (Normal)
Heart Rate Variability (HRV): 68 ms (Normal)
Blood Oxygen (SpO2): 99% (Normal)
Metabolic Risk Index: 9% (Low Risk)
Cardiovascular Risk: 12% (Low Risk)
Inflammatory Marker Index: 6% (Low Risk)
Sleep Duration: 7.4 hrs/night (Consistent)
Hydration Intake: 2.2L / 2.7L Target
Completed Assessments: 3 Baseline Assessments
Known Allergies: Penicillin (Mild sensitivity)
Family History: Type 2 Diabetes (Maternal)
`

// Emergency red flag terms
const EMERGENCY_KEYWORDS = [
  'chest pain',
  'heart attack',
  'cannot breathe',
  'shortness of breath',
  'stroke',
  'severe bleeding',
  'unconscious',
  'overdose',
  'suicide',
  'choking',
]

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request)

    // 1. Edge Rate Limiting: 15 queries per 60 seconds per IP
    const rateCheck = checkRateLimit(clientIp, 'chat_ai', {
      limit: 15,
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
          error: 'Rate limit exceeded. Please wait 60 seconds before sending more health queries.',
          retry_after: 60,
        },
        { status: 429, headers: { ...rateHeaders, 'Retry-After': '60' } }
      )
    }

    const body = await request.json()
    const { messages, userApiKey, turnstileToken, patientContext, userToken } = body

    // 2. Cloudflare Turnstile verification (if token or secret is configured)
    if (turnstileToken || process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY) {
      const turnstileCheck = await verifyTurnstileToken(turnstileToken, clientIp)
      if (!turnstileCheck.success) {
        return NextResponse.json(
          { error: turnstileCheck.message || 'Bot challenge verification failed.' },
          { status: 403, headers: rateHeaders }
        )
      }
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Messages array is required.' }, { status: 400, headers: rateHeaders })
    }

    const latestMessage = messages[messages.length - 1]?.content?.toLowerCase() || ''

    // 1. Check for Emergency Triage conditions
    const isEmergency = EMERGENCY_KEYWORDS.some((kw) => latestMessage.includes(kw))
    if (isEmergency) {
      return NextResponse.json({
        role: 'assistant',
        content: `🚨 **EMERGENCY WARNING DETECTED**

Your query mentions symptoms that may indicate an immediate medical emergency. 

**Immediate Recommendations:**
1. **Call Emergency Services (911 / 112) immediately.** Do not wait or drive yourself.
2. Locate the nearest trauma center: **Apex Heart & Trauma Center** is **0.8 miles away** with an estimated ER wait time of **8 minutes**.
3. Rest quietly in a comfortable position and unlock your front door for emergency responders.

*Disclaimer: AI CURE is an intelligence decision-support tool, not an emergency replacement.*`,
        isEmergency: true,
        source: 'clinical-triage',
      })
    }

    // 2. Primary Route: Connect to Python Flask Backend with Gemini
    const latestRawMessage = messages[messages.length - 1]?.content || ''
    const resolvedContext =
      typeof patientContext === 'string' && patientContext.trim()
        ? patientContext.trim().slice(0, 2000)
        : PATIENT_HEALTH_CONTEXT
    try {
      const cookieStore = await cookies()
      const sessionToken = cookieStore.get('aicure_session')?.value
      const effectiveToken =
        typeof userToken === 'string' && userToken.trim() ? userToken.trim() : sessionToken
      const isolatedGuestId = `guest_${crypto.randomUUID()}`
      const backendRes = await fetchBackendChat(
        {
          message: latestRawMessage,
          patient_context: resolvedContext,
        },
        effectiveToken,
        isolatedGuestId
      )

      if (backendRes && backendRes.response && backendRes.response.response) {
        return NextResponse.json({
          role: 'assistant',
          content: backendRes.response.response,
          source: 'backend-gemini',
          isEmergency: backendRes.is_emergency || false,
          configured: true,
        })
      }
    } catch (backendErr) {
      console.warn('Flask backend chat unreachable, continuing to fallback handlers:', backendErr)
    }

    // 3. Fallback: Check for Direct Cloud API Key (Gemini or OpenAI)
    const geminiKey = userApiKey || process.env.GEMINI_API_KEY
    const openaiKey = process.env.OPENAI_API_KEY

    // Try Gemini API if key is present
    if (geminiKey) {
      try {
        const systemPrompt = `You are AI CURE Copilot, a clinical health assistant.
Provide empathetic, evidence-based, clear, and practical health guidance.
Ground answers in the patient's health profile and vitals:
${PATIENT_HEALTH_CONTEXT}

Format responses in clean markdown with structured points. Include a brief medical disclaimer advising consultation with a licensed physician.`

        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`
        
        // Format prompt history for Gemini
        const contents = [
          { role: 'user', parts: [{ text: systemPrompt }] },
          { role: 'model', parts: [{ text: "Understood. I am AI CURE Copilot, ready to assist with clinical guidance and patient education." }] },
          ...messages.map((m: Message) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
        ]

        const apiRes = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents }),
        })

        if (apiRes.ok) {
          const apiData = await apiRes.json()
          const replyText = apiData?.candidates?.[0]?.content?.parts?.[0]?.text
          if (replyText) {
            return NextResponse.json({
              role: 'assistant',
              content: replyText,
              source: 'gemini-live',
              configured: true,
            })
          }
        }
      } catch (err) {
        console.warn('Gemini API call failed, falling back to clinical rule engine:', err)
      }
    }

    // Try OpenAI API if key is present
    if (openaiKey) {
      try {
        const systemMessage = {
          role: 'system',
          content: `You are AI CURE Copilot, a clinical health assistant.
Patient Health Profile:
${PATIENT_HEALTH_CONTEXT}
Keep answers actionable, evidence-based, structured in markdown, and clinically grounded. Include a disclaimer.`,
        }

        const openAiRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [systemMessage, ...messages],
            temperature: 0.3,
          }),
        })

        if (openAiRes.ok) {
          const data = await openAiRes.json()
          const replyText = data?.choices?.[0]?.message?.content
          if (replyText) {
            return NextResponse.json({
              role: 'assistant',
              content: replyText,
              source: 'openai-live',
              configured: true,
            })
          }
        }
      } catch (err) {
        console.warn('OpenAI API call failed, falling back to clinical engine:', err)
      }
    }

    // 4. Fallback: Clinical Assessment Rule Engine
    const simulatedReply = generateTwinClinicalResponse(latestMessage)
    return NextResponse.json({
      role: 'assistant',
      content: simulatedReply,
      source: 'clinical-engine',
      configured: Boolean(geminiKey || openaiKey),
    })
  } catch (error) {
    console.error('Chat API Error:', error)
    return NextResponse.json(
      { error: 'Internal Server Error occurred while generating AI response.' },
      { status: 500 }
    )
  }
}

function generateTwinClinicalResponse(query: string): string {
  const q = query.toLowerCase()

  if (q.includes('score') || q.includes('98.6') || q.includes('why')) {
    return `### 🩺 Health Score & Biomarker Analysis (98.6%)

Your **98.6% Health Score** reflects healthy cardiovascular stability and sustained physiological recovery across your recent assessments.

**Contributing Biomarkers:**
- **Autonomic Tone (HRV 68 ms):** Indicates healthy parasympathetic recovery and low chronic physiological stress.
- **Cardiovascular Efficiency (Resting HR 58 bpm):** Healthy baseline with normal stroke volume.
- **Blood Oxygen (SpO2 99%):** Normal microvascular oxygen saturation.
- **Sleep Quality (7.4 hrs avg):** Consistent restorative sleep cycles.

*Clinical Note:* Maintaining daily hydration (**2.7L/day**) and keeping sleep duration above 7 hours supports continued baseline health.`
  }

  if (q.includes('risk') || q.includes('cardio') || q.includes('metabolic')) {
    return `### 🛡️ Multi-Factor Biomarker Risk Overview

According to your latest assessment data, your overall clinical risk profile is classified as **Low Risk (12%)**.

**System Breakdown:**
1. **Cardiovascular System:** **12% Risk** (Low)  
   - Normal arterial pressure and high arterial compliance.
2. **Metabolic Health:** **9% Risk** (Low)  
   - Fasting insulin sensitivity and lipid balance fall within the top 5% of your demographic.
3. **Inflammatory Stress Index:** **6% Risk** (Minimal)  
   - Low systemic CRP markers.
4. **Sleep Disruption:** **14% Risk** (Low)  
   - Minimal sleep debt detected over the last 14 days.

*Recommendation:* Continue low-glycemic, polyphenol-rich nutrition to safeguard against the maternal family history of Type 2 Diabetes.`
  }

  if (q.includes('water') || q.includes('hydrat') || q.includes('kidney')) {
    return `### 💧 Personalized Renal Hydration Protocol

Your kidneys filter approximately 180 liters of fluid daily. Based on your active metabolic rate and body mass:

- **Daily Target:** **2.7 Liters**
- **Current Logged Intake:** **2.2 Liters** *(500 mL remaining for today)*
- **Kidney Filtration Efficiency:** **Optimal**

**Target Timeline:**
- **Morning (07:00 - 10:00):** 750 mL with a pinch of mineral electrolytes.
- **Midday (11:00 - 15:00):** 1,200 mL distributed evenly with meals.
- **Evening (16:00 - 19:30):** 750 mL to satisfy daily quota without disrupting nocturnal sleep cycles.`
  }

  if (q.includes('sleep') || q.includes('tired') || q.includes('fatigue')) {
    return `### 🌙 Circadian & Sleep Architecture Evaluation

Your sleep logs indicate an average of **7.4 hours/night** with high sleep architecture stability.

**Key Observations:**
- **Slow-Wave Sleep (Deep Sleep):** Adequate restorative phase detected.
- **Latency to Sleep:** Approximately 14 minutes (ideal threshold: 10–20 mins).
- **HRV Dip:** 12% nocturnal dip confirms cardiovascular relaxation during sleep.

*Optimization Tip:* Limiting blue-spectrum light exposure 60 minutes prior to bed will improve melatonin onset and raise your next morning HRV.`
  }

  if (q.includes('diet') || q.includes('food') || q.includes('nutrition')) {
    return `### 🥗 Personalized Precision Nutrition Guidance

Considering your maternal history of Type 2 Diabetes and current low metabolic risk (9%):

1. **Fiber Target:** 32g daily (soluble prebiotic fibers from oats, legumes, and ground flaxseed).
2. **Anti-Inflammatory Lipids:** Prioritize extra virgin olive oil, wild fatty fish, and walnuts to preserve endothelium flexibility.
3. **Hydration Integration:** Pair high-protein meals with adequate electrolytes to maintain optimal blood volume.`
  }

  // Default clinical guidance
  return `### 🩺 Clinical Health Summary

Thank you for your question. Here is an overview based on your current health assessment record (#HP-9842):

**Health Snapshot:**
- **Health Score:** 98.6%
- **Active Risk Index:** Low Risk (12%)
- **Recorded Assessments:** 3 Complete

**Clinical Guidance:**
Your recorded vitals demonstrate steady baseline stability. Feel free to ask about specific biomarker trends, risk mitigation strategies, or lifestyle recommendations.

*Disclaimer: This information is for decision-support and educational guidance. For medical diagnoses or prescriptions, consult a licensed healthcare professional.*`
}

