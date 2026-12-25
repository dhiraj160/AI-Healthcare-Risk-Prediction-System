import { NextResponse } from 'next/server'
import { fetchBackendPrediction } from '@/lib/api-client'
import { checkRateLimit, getClientIp } from '@/lib/rate-limiter'

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request)

    // Rate limiting: 20 clinical assessments per 60 seconds per IP
    const rateCheck = checkRateLimit(clientIp, 'assessment', {
      limit: 20,
      windowMs: 60000,
    })

    if (!rateCheck.success) {
      return NextResponse.json(
        { error: 'Assessment rate limit reached. Please wait a moment before submitting again.' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': String(rateCheck.limit),
            'X-RateLimit-Remaining': '0',
            'Retry-After': '60',
          },
        }
      )
    }

    const body = await request.json()

    // Validate inputs
    const { personal, lifestyle, symptoms, symptomDurations, durationSeverity } = body

    if (!personal || typeof personal.age !== 'number' || !personal.gender || !personal.height || !personal.weight) {
      return NextResponse.json({ error: 'Missing or invalid personal information.' }, { status: 400 })
    }

    if (
      !lifestyle ||
      typeof lifestyle.physicalActivity !== 'string' ||
      typeof lifestyle.smoking !== 'string' ||
      typeof lifestyle.alcohol !== 'string' ||
      typeof lifestyle.sleepHours !== 'number' ||
      typeof lifestyle.dietQuality !== 'string'
    ) {
      return NextResponse.json({ error: 'Missing or invalid lifestyle information.' }, { status: 400 })
    }

    if (!Array.isArray(symptoms)) {
      return NextResponse.json({ error: 'Symptoms must be an array.' }, { status: 400 })
    }

    // Optional durationSeverity validation with backward compatibility
    const safeDuration = durationSeverity?.duration ?? 3
    const safeSeverity = durationSeverity?.severity ?? 'Moderate'
    const safeFrequency = durationSeverity?.frequency ?? 'Sometimes'

    // Map UI symptom labels to exact Flask backend DISEASE_RULES keys (with duration in days)
    const SYMPTOM_TO_BACKEND_KEY: Record<string, string> = {
      'Fatigue': 'fatigue_days',
      'Increased Thirst': 'excessive_thirst_days',
      'Frequent Urination': 'frequent_urination_days',
      'Blurred Vision': 'blurred_vision_days',
      'Headache': 'headache_days',
      'Slow Healing': 'slow_healing_wounds_days',
      'Weight Loss': 'weight_loss_days',
      'Nausea': 'nausea_days',
      'Muscle Pain': 'muscle_cramps_days',
      'Chest Pain': 'chest_pain_days',
      'Chest Pressure': 'chest_pressure_days',
      'Arm Pain': 'arm_pain_days',
      'Dizziness': 'dizziness_days',
      'Shortness of Breath': 'shortness_of_breath_days',
      'Joint Pain': 'joint_pain_days',
      'Insomnia': 'sleep_problem_days',
      'Abdominal Pain': 'abdominal_pain_days',
      'Heart Palpitations': 'palpitations_days',
      'Urination Change': 'urination_change_days',
      'Swelling in Legs': 'swelling_legs_days',
      'Jaundice (Yellowing)': 'jaundice_days',
      'Dark Urine': 'dark_urine_days',
      'Loss of Appetite': 'loss_of_appetite_days',
      'Itching': 'itching_days',
      'Snoring': 'snoring_days',
      'Overeating': 'overeating_days',
      'Nosebleeds': 'nosebleeds_days',
      'Visual Changes': 'visual_changes_days',
    }

    const backendSymptoms: Record<string, number> = {}
    symptoms.forEach((sym: string) => {
      const mappedKey =
        SYMPTOM_TO_BACKEND_KEY[sym] ||
        `${sym.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')}_days`
      const days =
        symptomDurations && typeof symptomDurations[sym] === 'number'
          ? Math.max(1, symptomDurations[sym])
          : Math.max(1, safeDuration)
      if (mappedKey && mappedKey !== '_days') {
        backendSymptoms[mappedKey] = days
      }
    })

    let backendPrediction = null
    try {
      backendPrediction = await fetchBackendPrediction({
        user_id: personal.name || 'patient_web_user',
        age: personal.age,
        symptoms: backendSymptoms,
        lifestyle: {
          smoking: lifestyle.smoking === 'Yes' ? 1 : 0,
          alcohol: lifestyle.alcohol === 'Yes' ? 1 : 0,
          physical_activity: lifestyle.physicalActivity === 'Sedentary' ? 0 : lifestyle.physicalActivity === 'Very Active' ? 2 : 1,
          sleep_hours: lifestyle.sleepHours,
        },
      })
    } catch (err) {
      console.warn('Flask backend prediction engine offline, using clinical rules:', err)
    }

    // Dynamic Rule-Based / SHAP Explainability Calculations
    let baseRisk = 12
    const shapExplainability: { feature: string; impact: number; description: string }[] = []
    const lifestyleInsights: { category: string; status: string; insight: string }[] = []
    const recommendations: string[] = []

    // Age calculation
    if (personal.age > 50) {
      baseRisk += 14
      shapExplainability.push({
        feature: 'Age Factor',
        impact: 0.14,
        description: `Age (${personal.age}) places you in a higher risk bracket.`,
      })
    } else {
      shapExplainability.push({
        feature: 'Age Factor',
        impact: -0.05,
        description: `Age (${personal.age}) has a protective effect.`,
      })
    }

    // Sleep Hours
    if (lifestyle.sleepHours < 7) {
      const SleepPenalty = (7 - lifestyle.sleepHours) * 8
      baseRisk += SleepPenalty
      shapExplainability.push({
        feature: 'Sleep Duration',
        impact: Number((SleepPenalty / 100).toFixed(2)),
        description: `Restricted sleep (${lifestyle.sleepHours}h) raises metabolic and cardiovascular load.`,
      })
      lifestyleInsights.push({
        category: 'Sleep Hygiene',
        status: 'Suboptimal',
        insight: `Sleeping ${lifestyle.sleepHours} hours is below the recommended 7-8 hours. It increases systemic fatigue and stress hormone production.`,
      })
      recommendations.push('Establish a pre-sleep routine to ensure at least 7.5 hours of uninterrupted sleep.')
    } else {
      baseRisk -= 4
      shapExplainability.push({
        feature: 'Sleep Duration',
        impact: -0.04,
        description: `Healthy sleep duration (${lifestyle.sleepHours}h) lowers systemic stress.`,
      })
      lifestyleInsights.push({
        category: 'Sleep Hygiene',
        status: 'Optimal',
        insight: `Consistently sleeping ${lifestyle.sleepHours} hours is supporting neurological and physical recovery.`,
      })
    }

    // Physical Activity
    if (lifestyle.physicalActivity === 'Sedentary') {
      baseRisk += 15
      shapExplainability.push({
        feature: 'Physical Activity',
        impact: 0.15,
        description: 'Sedentary lifestyle increases risk across all metabolic markers.',
      })
      lifestyleInsights.push({
        category: 'Physical Activity',
        status: 'Sedentary',
        insight: 'Lack of daily physical activity leads to reduced cardiovascular health and insulin sensitivity.',
      })
      recommendations.push('Introduce at least 150 minutes of moderate aerobic exercise (brisk walking, cycling) weekly.')
    } else if (lifestyle.physicalActivity === 'Very Active') {
      baseRisk -= 10
      shapExplainability.push({
        feature: 'Physical Activity',
        impact: -0.1,
        description: 'Vigorous physical activity patterns significantly lower risk factors.',
      })
      lifestyleInsights.push({
        category: 'Physical Activity',
        status: 'Optimal',
        insight: 'Highly active habits optimize metabolic functions and support heart rate variability.',
      })
    }

    // Smoking / Alcohol
    if (lifestyle.smoking === 'Yes') {
      baseRisk += 18
      shapExplainability.push({
        feature: 'Tobacco Usage',
        impact: 0.18,
        description: 'Active smoking increases vascular inflammation and cardiovascular risk.',
      })
      recommendations.push('Speak with a clinician about evidence-based smoking cessation programs.')
    }
    if (lifestyle.alcohol === 'Yes') {
      baseRisk += 8
      shapExplainability.push({
        feature: 'Alcohol Consumption',
        impact: 0.08,
        description: 'Regular alcohol usage impacts liver enzyme profiles and resting heart rate.',
      })
    }

    // Symptoms
    symptoms.forEach((sym) => {
      baseRisk += 8
      shapExplainability.push({
        feature: `Symptom: ${sym}`,
        impact: 0.08,
        description: `Presence of ${sym} indicates active physiological distress.`,
      })
    })

    if (symptoms.includes('Fatigue')) {
      recommendations.push('Evaluate nutritional biomarkers (Iron, Vitamin D, B12) to address ongoing fatigue.')
    }

    // Duration & Severity calculations
    const effectiveDuration = typeof durationSeverity?.duration === 'number' ? durationSeverity.duration : safeDuration
    if (effectiveDuration > 7) {
      const DurationPenalty = effectiveDuration * 0.4
      baseRisk += DurationPenalty
      shapExplainability.push({
        feature: 'Symptom Duration',
        impact: Number((DurationPenalty / 100).toFixed(2)),
        description: `Persistence of symptoms for ${effectiveDuration} days increases clinical urgency.`,
      })
    }
    if (safeSeverity === 'High') {
      baseRisk += 16
      shapExplainability.push({
        feature: 'Symptom Severity',
        impact: 0.16,
        description: 'High intensity severity indicates acute symptom manifestation.',
      })
      recommendations.push('Schedule a primary care appointment promptly to review acute symptom duration.')
    }

    // If Flask backend ML prediction succeeded, ground results with actual ML outputs
    const backendConfidence = backendPrediction?.prediction?.confidence
    const hasBackendPrediction = typeof backendConfidence === 'number' && !Number.isNaN(backendConfidence)

    const overallRisk = hasBackendPrediction
      ? Math.max(4, Math.min(96, Math.round(backendConfidence * 100)))
      : Math.max(4, Math.min(96, Math.round(baseRisk)))

    const level = backendPrediction?.prediction?.risk_level
      ? (backendPrediction.prediction.risk_level.charAt(0).toUpperCase() + backendPrediction.prediction.risk_level.slice(1))
      : (overallRisk < 30 ? 'Low' : overallRisk < 55 ? 'Moderate' : overallRisk < 75 ? 'Elevated' : 'High')

    const confidenceScore = hasBackendPrediction
      ? Math.min(98, Math.max(70, Math.round(80 + backendConfidence * 18)))
      : Math.min(97, 72 + symptoms.length * 4 + (effectiveDuration > 0 ? 4 : 0))

    // Map backend SHAP explanation dictionary into UI format when available
    const backendShap = backendPrediction?.prediction?.explanation
    if (backendShap && typeof backendShap === 'object' && Object.keys(backendShap).length > 0) {
      const backendShapEntries = Object.entries(backendShap)
        .filter(([, val]) => typeof val === 'number' && Math.abs(val) > 0.0001)
        .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
        .slice(0, 5)
        .map(([feature, impact]) => ({
          feature: feature.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          impact: Number(impact.toFixed(3)),
          description: `ML model SHAP attribution for ${feature.replace(/_/g, ' ')}.`,
        }))
      if (backendShapEntries.length > 0) {
        shapExplainability.splice(0, shapExplainability.length, ...backendShapEntries)
      }
    }

    const DISEASE_LABELS: Record<string, string> = {
      diabetes: 'Type 2 Diabetes',
      heart: 'Cardiovascular Disease',
      hypertension: 'Hypertension',
      kidney: 'Chronic Kidney Disease',
      liver: 'Liver Disease',
      obesity: 'Obesity / Metabolic Syndrome',
    }

    // Predicted Disease Risks Calculations
    const predictedDiseaseRisks = [
      {
        disease: 'Type 2 Diabetes',
        probability: Math.min(95, Math.max(5, Math.round(overallRisk * 0.9 + (symptoms.includes('Increased Thirst') || symptoms.includes('Frequent Urination') ? 22 : 0)))),
        level: 'Moderate',
      },
      {
        disease: 'Cardiovascular Anomalies',
        probability: Math.min(95, Math.max(5, Math.round(overallRisk * 0.8 + (lifestyle.smoking === 'Yes' ? 15 : 0)))),
        level: 'Low',
      },
      {
        disease: 'Chronic Fatigue Syndrome',
        probability: Math.min(95, Math.max(5, Math.round(overallRisk * 0.6 + (symptoms.includes('Fatigue') ? 35 : 0)))),
        level: 'Low',
      },
    ]

    if (hasBackendPrediction && backendPrediction?.prediction?.disease) {
      const primaryName =
        DISEASE_LABELS[backendPrediction.prediction.disease.toLowerCase()] ||
        backendPrediction.prediction.disease.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      const existingIdx = predictedDiseaseRisks.findIndex(
        (d) => d.disease.toLowerCase() === primaryName.toLowerCase()
      )
      if (existingIdx >= 0) {
        predictedDiseaseRisks[existingIdx].probability = overallRisk
        const [item] = predictedDiseaseRisks.splice(existingIdx, 1)
        predictedDiseaseRisks.unshift(item)
      } else {
        predictedDiseaseRisks.unshift({
          disease: primaryName,
          probability: overallRisk,
          level,
        })
      }
    }

    predictedDiseaseRisks.forEach((item) => {
      item.level = item.probability < 30 ? 'Low' : item.probability < 60 ? 'Moderate' : 'High'
    })

    const backendRecs = backendPrediction?.report?.recommendations
    if (Array.isArray(backendRecs) && backendRecs.length > 0) {
      backendRecs.forEach((rec) => {
        if (typeof rec === 'string' && !recommendations.includes(rec)) {
          recommendations.push(rec)
        }
      })
    }

    if (recommendations.length === 0) {
      recommendations.push('Continue checking in monthly to update your personal health record.')
      recommendations.push('Keep maintaining your optimal sleep and high exercise consistency.')
    }

    return NextResponse.json({
      success: true,
      source: hasBackendPrediction ? 'flask-ml-engine' : 'clinical-rule-engine',
      patientId: backendPrediction?.report?.user_id || personal.name || 'PT-2026-LOCAL',
      requestId: backendPrediction?.request_id || null,
      results: {
        riskScore: overallRisk,
        riskLevel: level,
        confidenceScore,
        primaryDisease: backendPrediction?.prediction?.disease || null,
        rawModelScore: typeof backendConfidence === 'number' ? backendConfidence : null,
        modelVersion: backendPrediction?.report?.prediction?.engine || backendPrediction?.api_version || null,
        matchedSymptoms: backendPrediction?.prediction?.matched_symptoms || [],
        predictedDiseaseRisks,
        shapExplainability,
        lifestyleInsights,
        recommendations,
      },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
