'use client'

import { jsPDF } from 'jspdf'
import type { StoredReport } from './health-store'
import { getUserProfile } from './user-profile'

export interface AssessedDiseaseItem {
  disease: string
  predictionResult?: string
  riskLevel: string
  modelScore?: number | null
}

export interface InfluencingFactorItem {
  feature: string
  impact: number
  description: string
}

export interface LifestyleInsightItem {
  category: string
  status: string
  insight: string
}

export interface ClinicalReportData {
  reportId?: string
  title?: string
  date?: string
  generatedAt?: string
  assessmentCategory?: string
  patientName?: string
  patientAge?: number
  patientGender?: string
  patientHeightCm?: number
  patientWeightKg?: number
  healthHistory?: string
  // Real ML / Assessment Prediction Data
  primaryDisease?: string | null
  predictionResult?: string
  riskLevel?: string
  modelScore?: number | null
  modelVersion?: string | null
  dataSource?: string
  assessedDiseases?: AssessedDiseaseItem[]
  // Real Patient Inputs
  reportedSymptoms?: string[]
  symptomDurations?: Record<string, number>
  matchedSymptoms?: string[]
  lifestyle?: {
    physicalActivity?: string
    smoking?: string
    alcohol?: string
    sleepHours?: number
    dietQuality?: string
  }
  completionPercent?: number | null
  // Real Explainability & Recommendations
  influencingFactors?: InfluencingFactorItem[]
  hasGenuineShap?: boolean
  lifestyleInsights?: LifestyleInsightItem[]
  recommendations?: string[]
  requestId?: string | null
}

const DISEASE_DISPLAY_NAMES: Record<string, string> = {
  diabetes: 'Diabetes',
  heart: 'Heart Disease',
  hypertension: 'Hypertension',
  kidney: 'Kidney Disease',
  liver: 'Liver Disease',
  obesity: 'Obesity',
}

const DISEASE_PLAIN_DESCRIPTIONS: Record<string, string> = {
  diabetes:
    'Diabetes screening evaluates patterns linked to blood sugar regulation, thirst, urination frequency, and energy levels.',
  heart:
    'Heart disease screening evaluates symptoms and lifestyle signals associated with cardiovascular strain and circulation.',
  hypertension:
    'Hypertension screening evaluates patterns related to blood pressure strain, headaches, dizziness, and visual changes.',
  kidney:
    'Kidney disease screening evaluates fluid balance, urination changes, swelling, and fatigue-related signals.',
  liver:
    'Liver disease screening evaluates digestive, appetite, skin, and abdominal symptom patterns.',
  obesity:
    'Obesity and metabolic screening evaluates weight-related, sleep, joint, and breathing patterns.',
}

function formatDiseaseLabel(raw?: string | null): string {
  if (!raw) return 'Assessment Result Unavailable'
  const key = raw.toLowerCase().trim()
  return (
    DISEASE_DISPLAY_NAMES[key] ||
    raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  )
}

function getDiseaseDescription(raw?: string | null): string {
  if (!raw) return ''
  const key = raw.toLowerCase().trim()
  for (const [k, desc] of Object.entries(DISEASE_PLAIN_DESCRIPTIONS)) {
    if (key.includes(k)) return desc
  }
  return 'This screening evaluates symptom and lifestyle patterns associated with this condition.'
}

function getRiskPalette(level?: string | null): {
  valid: boolean
  label: string
  rgb: [number, number, number]
  bgRgb: [number, number, number]
} {
  const norm = (level || '').toLowerCase().trim()
  if (!norm) {
    return {
      valid: false,
      label: 'Unavailable',
      rgb: [100, 116, 139],
      bgRgb: [241, 245, 249],
    }
  }
  if (norm.includes('high') || norm.includes('elevated')) {
    return {
      valid: true,
      label: norm.includes('elevated') ? 'Elevated Risk' : 'High Risk',
      rgb: [220, 38, 38],
      bgRgb: [254, 226, 226],
    }
  }
  if (norm.includes('mod')) {
    return {
      valid: true,
      label: 'Moderate Risk',
      rgb: [217, 119, 6],
      bgRgb: [254, 243, 199],
    }
  }
  if (norm.includes('low')) {
    return {
      valid: true,
      label: 'Low Risk',
      rgb: [22, 163, 74],
      bgRgb: [220, 252, 231],
    }
  }
  return {
    valid: false,
    label: 'Unavailable',
    rgb: [100, 116, 139],
    bgRgb: [241, 245, 249],
  }
}

function formatModelScore(score?: number | null): string {
  if (typeof score !== 'number' || Number.isNaN(score)) return 'Not available'
  if (score >= 0 && score <= 1) return score.toFixed(2)
  return `${Math.round(score)}%`
}

function toBarPercent(score?: number | null): number | null {
  if (typeof score !== 'number' || Number.isNaN(score)) return null
  if (score >= 0 && score <= 1) return Math.max(0, Math.min(100, Math.round(score * 100)))
  return Math.max(0, Math.min(100, Math.round(score)))
}

// ── Exact Reference Vector Graphics ──
function drawHeartPulseLogo(doc: jsPDF, cx: number, cy: number) {
  // Soft cyan glow behind heart
  doc.setFillColor(224, 242, 254)
  doc.circle(cx, cy, 8.2, 'F')

  // Heart outline in teal/cyan
  doc.setDrawColor(14, 116, 144)
  doc.setLineWidth(1.0)
  // Left lobe, right lobe, bottom point
  doc.circle(cx - 3.1, cy - 2.1, 3.3, 'S')
  doc.circle(cx + 3.1, cy - 2.1, 3.3, 'S')
  // Mask inner overlap with soft fill & redraw clean V-bottom
  doc.setFillColor(224, 242, 254)
  doc.triangle(cx - 6.1, cy - 0.5, cx + 6.1, cy - 0.5, cx, cy + 6.8, 'F')
  doc.setDrawColor(14, 116, 144)
  doc.line(cx - 6.1, cy - 0.5, cx, cy + 6.8)
  doc.line(cx + 6.1, cy - 0.5, cx, cy + 6.8)

  // Inner ECG heartbeat line
  doc.setDrawColor(15, 23, 42)
  doc.setLineWidth(0.75)
  doc.line(cx - 5.2, cy + 0.3, cx - 2.5, cy + 0.3)
  doc.line(cx - 2.5, cy + 0.3, cx - 1.1, cy - 2.8)
  doc.line(cx - 1.1, cy - 2.8, cx + 0.8, cy + 3.0)
  doc.line(cx + 0.8, cy + 3.0, cx + 2.1, cy - 1.0)
  doc.line(cx + 2.1, cy - 1.0, cx + 5.2, cy + 0.3)
}

function drawSmallSectionIcon(
  doc: jsPDF,
  type: 'user' | 'summary' | 'dna' | 'chart' | 'bulb' | 'stethoscope' | 'heart' | 'gear' | 'warn' | 'clock' | 'pulse' | 'doc',
  cx: number,
  cy: number,
  light = false
) {
  const stroke: [number, number, number] = light ? [255, 255, 255] : [13, 148, 136]
  doc.setDrawColor(stroke[0], stroke[1], stroke[2])
  doc.setFillColor(stroke[0], stroke[1], stroke[2])
  doc.setLineWidth(0.45)

  if (type === 'user') {
    doc.circle(cx, cy - 1.2, 1.1, 'S')
    doc.line(cx - 1.8, cy + 1.8, cx + 1.8, cy + 1.8)
  } else if (type === 'summary' || type === 'dna' || type === 'doc') {
    doc.rect(cx - 1.6, cy - 1.8, 3.2, 3.6, 'S')
    doc.line(cx - 0.9, cy - 0.4, cx + 0.9, cy - 0.4)
    doc.line(cx - 0.9, cy + 0.8, cx + 0.9, cy + 0.8)
  } else if (type === 'chart') {
    doc.rect(cx - 1.8, cy + 0.2, 0.9, 1.6, 'F')
    doc.rect(cx - 0.4, cy - 0.8, 0.9, 2.6, 'F')
    doc.rect(cx + 1.0, cy - 1.6, 0.9, 3.4, 'F')
  } else if (type === 'bulb') {
    doc.setDrawColor(217, 119, 6)
    doc.circle(cx, cy - 0.5, 1.4, 'S')
    doc.line(cx - 0.8, cy + 1.5, cx + 0.8, cy + 1.5)
  } else if (type === 'stethoscope' || type === 'heart' || type === 'pulse') {
    doc.circle(cx, cy, 1.8, 'S')
    doc.line(cx - 1.1, cy, cx + 1.1, cy)
  } else if (type === 'clock') {
    doc.circle(cx, cy, 1.7, 'S')
    doc.line(cx, cy, cx, cy - 1.0)
    doc.line(cx, cy, cx + 0.9, cy + 0.5)
  } else if (type === 'gear') {
    doc.circle(cx, cy, 1.6, 'S')
    doc.circle(cx, cy, 0.6, 'F')
  } else if (type === 'warn') {
    doc.setDrawColor(180, 83, 9)
    doc.setFillColor(245, 158, 11)
    doc.triangle(cx, cy - 2.2, cx - 2.2, cy + 1.8, cx + 2.2, cy + 1.8, 'FD')
  }
}

function drawCheckBadge(doc: jsPDF, cx: number, cy: number) {
  doc.setFillColor(13, 148, 136)
  doc.circle(cx, cy, 1.7, 'F')
  doc.setDrawColor(255, 255, 255)
  doc.setLineWidth(0.45)
  doc.line(cx - 0.8, cy + 0.1, cx - 0.2, cy + 0.7)
  doc.line(cx - 0.2, cy + 0.7, cx + 0.9, cy - 0.6)
}

function drawConditionBadgeIllustration(doc: jsPDF, cx: number, cy: number, diseaseLabel: string) {
  // Clean vector medical badge matching reference aesthetic (no fabricated numeric readings)
  doc.setFillColor(224, 242, 254)
  doc.setDrawColor(125, 211, 252)
  doc.setLineWidth(0.5)
  doc.circle(cx, cy, 11.5, 'FD')

  doc.setFillColor(255, 255, 255)
  doc.circle(cx, cy, 8.5, 'F')

  const key = diseaseLabel.toLowerCase()
  doc.setDrawColor(13, 148, 136)
  doc.setFillColor(13, 148, 136)
  doc.setLineWidth(0.7)

  if (key.includes('diabetes')) {
    // Medical droplet
    doc.triangle(cx, cy - 5, cx - 3.5, cy + 1, cx + 3.5, cy + 1, 'F')
    doc.circle(cx, cy + 1.5, 3.5, 'F')
  } else if (key.includes('heart') || key.includes('hypertension')) {
    // ECG wave
    doc.line(cx - 6, cy, cx - 2.5, cy)
    doc.line(cx - 2.5, cy, cx - 1, cy - 3.5)
    doc.line(cx - 1, cy - 3.5, cx + 1, cy + 3.5)
    doc.line(cx + 1, cy + 3.5, cx + 2.5, cy - 1.2)
    doc.line(cx + 2.5, cy - 1.2, cx + 6, cy)
  } else {
    // Medical cross
    doc.rect(cx - 1.4, cy - 4.5, 2.8, 9, 'F')
    doc.rect(cx - 4.5, cy - 1.4, 9, 2.8, 'F')
  }
}

/**
 * Generates the two-page A4 AI CURE Health Screening Report matching the exact visual reference
 * while strictly using genuine application prediction and assessment data.
 */
export function generateClinicalReportPdf(customData?: Partial<ClinicalReportData>): jsPDF {
  const data: ClinicalReportData = { ...customData }
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  const pageWidth = 210
  const pageHeight = 297
  const margin = 12
  const contentWidth = pageWidth - margin * 2
  const footerTopY = pageHeight - 14
  let curY = 10

  const reportId = data.reportId || `AIC-${Date.now().toString().slice(-6)}`
  const assessmentDate =
    data.date ||
    new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  const generatedTimestamp = data.generatedAt
    ? new Date(data.generatedAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })

  const hasValidPrediction =
    Boolean(data.primaryDisease) ||
    Boolean(data.assessedDiseases && data.assessedDiseases.length > 0)
  const primaryDiseaseDisplay = hasValidPrediction
    ? formatDiseaseLabel(data.primaryDisease || data.assessedDiseases?.[0]?.disease)
    : 'Assessment Result Unavailable'
  const riskPalette = hasValidPrediction
    ? getRiskPalette(data.riskLevel || data.assessedDiseases?.[0]?.riskLevel)
    : getRiskPalette(null)
  const modelScoreDisplay = hasValidPrediction ? formatModelScore(data.modelScore) : 'Not available'

  const drawPageBackdropAndHeader = (isFirstPage: boolean) => {
    // Soft outer clinical sky-blue backdrop + rounded white inner sheet
    doc.setFillColor(240, 249, 255)
    doc.rect(0, 0, pageWidth, pageHeight, 'F')
    doc.setFillColor(255, 255, 255)
    doc.setDrawColor(186, 230, 253)
    doc.setLineWidth(0.5)
    doc.roundedRect(5, 4, pageWidth - 10, pageHeight - 8, 4, 4, 'FD')

    // Curved light-cyan/teal header wave at top
    const hdrH = isFirstPage ? 29 : 21
    doc.setFillColor(224, 242, 254)
    doc.roundedRect(5, 4, pageWidth - 10, hdrH, 4, 4, 'F')
    doc.rect(5, 12, pageWidth - 10, hdrH - 8, 'F')
    // Decorative right wave accent
    doc.setFillColor(204, 251, 241)
    doc.ellipse(pageWidth - 35, 10, 42, 12, 'F')

    drawHeartPulseLogo(doc, margin + 8, isFirstPage ? 15.5 : 13.5)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(isFirstPage ? 16.5 : 13.5)
    doc.setTextColor(15, 23, 42)
    doc.text('AI CURE', margin + 20, isFirstPage ? 13.5 : 12.5)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(isFirstPage ? 8.5 : 7.5)
    doc.setTextColor(15, 23, 42)
    doc.text('AI-ASSISTED HEALTH', margin + 20, isFirstPage ? 18.2 : 17)
    if (isFirstPage) {
      doc.text('SCREENING REPORT', margin + 20, 22.2)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.8)
      doc.setTextColor(71, 85, 105)
      doc.text(
        'Patient-Friendly Screening Summary • Informational Decision Support',
        margin + 2,
        28.8
      )
    }

    // Right meta card
    const metaX = 135
    const metaW = pageWidth - margin - metaX
    doc.setFillColor(255, 255, 255)
    doc.setDrawColor(186, 230, 253)
    doc.roundedRect(metaX, 6.5, metaW, isFirstPage ? 22.5 : 14, 2.5, 2.5, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.2)
    doc.setTextColor(51, 65, 85)
    doc.text('Report ID:', metaX + 3, 11.2)
    doc.setTextColor(15, 23, 42)
    doc.text(reportId, metaX + 19, 11.2)

    doc.setTextColor(51, 65, 85)
    doc.text('Date:', metaX + 3, 15.6)
    doc.setTextColor(15, 23, 42)
    doc.text(assessmentDate, metaX + 19, 15.6)

    if (isFirstPage) {
      doc.setFillColor(204, 251, 241)
      doc.setDrawColor(94, 234, 212)
      doc.roundedRect(metaX + 3, 18.2, metaW - 6, 8.5, 2, 2, 'FD')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(6.2)
      doc.setTextColor(15, 23, 42)
      doc.text('Status: AI Generated –', metaX + metaW / 2, 21.8, { align: 'center' })
      doc.text('Pending Clinical Review', metaX + metaW / 2, 25.1, { align: 'center' })
    }

    curY = isFirstPage ? 35.5 : 28.5
  }

  const ensureSpace = (neededMm: number) => {
    if (curY + neededMm > footerTopY - 3) {
      doc.addPage()
      drawPageBackdropAndHeader(false)
    }
  }

  const drawNavyHeader = (
    title: string,
    icon: 'user' | 'summary' | 'dna' | 'chart' | 'bulb' | 'stethoscope' | 'heart' | 'gear'
  ) => {
    ensureSpace(16)
    doc.setFillColor(15, 23, 42)
    doc.roundedRect(margin, curY, contentWidth, 7.8, 2, 2, 'F')
    doc.rect(margin, curY + 4.2, contentWidth, 3.6, 'F')
    // Subtle teal wave accent on right side of navy header
    doc.setFillColor(14, 116, 144)
    doc.rect(pageWidth - margin - 34, curY, 34, 7.8, 'F')
    doc.setFillColor(15, 23, 42)
    doc.triangle(
      pageWidth - margin - 34,
      curY,
      pageWidth - margin - 20,
      curY,
      pageWidth - margin - 34,
      curY + 7.8,
      'F'
    )

    drawSmallSectionIcon(doc, icon, margin + 5, curY + 3.9, true)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.2)
    doc.setTextColor(255, 255, 255)
    doc.text(title, margin + 10, curY + 5.3)
    curY += 7.8
  }

  const drawLightHeader = (
    title: string,
    icon: 'user' | 'summary' | 'dna' | 'chart' | 'bulb'
  ) => {
    ensureSpace(14)
    doc.setFillColor(224, 242, 254)
    doc.roundedRect(margin, curY, contentWidth, 7.2, 2, 2, 'F')
    doc.rect(margin, curY + 3.8, contentWidth, 3.4, 'F')
    drawSmallSectionIcon(doc, icon, margin + 5, curY + 3.6, false)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(15, 23, 42)
    doc.text(title, margin + 10, curY + 4.9)
    curY += 7.2
  }

  // ============================================================================
  // PAGE 1 — PATIENT SCREENING RESULTS
  // ============================================================================
  drawPageBackdropAndHeader(true)

  // ── Section 1: Patient Information ──
  drawLightHeader('Patient Information', 'user')

  const patientName = data.patientName?.trim() || getUserProfile().name?.trim() || 'Not provided'
  const ageGender =
    typeof data.patientAge === 'number' || data.patientGender
      ? `${data.patientAge ?? 'Not provided'} / ${data.patientGender || 'Not provided'}`
      : 'Not provided'
  const assessmentType = data.assessmentCategory || 'Multi-Disease Health Screening'
  const heightText = typeof data.patientHeightCm === 'number' ? `${data.patientHeightCm} cm` : 'Not provided'
  const weightText = typeof data.patientWeightKg === 'number' ? `${data.patientWeightKg} kg` : 'Not provided'
  const bmiText =
    typeof data.patientHeightCm === 'number' &&
    data.patientHeightCm > 0 &&
    typeof data.patientWeightKg === 'number' &&
    data.patientWeightKg > 0
      ? `${(data.patientWeightKg / Math.pow(data.patientHeightCm / 100, 2)).toFixed(1)} kg/m²`
      : 'Not provided'

  const pInfoH = 18.5
  doc.setFillColor(248, 252, 255)
  doc.setDrawColor(186, 230, 253)
  doc.roundedRect(margin, curY, contentWidth, pInfoH, 2, 2, 'FD')
  doc.rect(margin, curY, contentWidth, 2.5, 'F')

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.8)
  doc.setTextColor(71, 85, 105)
  doc.text('Patient Name:', margin + 4, curY + 5.3)
  doc.text('Age / Gender:', margin + 4, curY + 10.7)
  doc.text('Assessment Type:', margin + 4, curY + 16.1)

  doc.setFont('helvetica', 'bold')
  doc.setTextColor(15, 23, 42)
  doc.text(doc.splitTextToSize(patientName, 56)[0], margin + 36, curY + 5.3)
  doc.setFont('helvetica', 'normal')
  doc.text(doc.splitTextToSize(ageGender, 56)[0], margin + 36, curY + 10.7)
  doc.text(doc.splitTextToSize(assessmentType, 56)[0], margin + 36, curY + 16.1)

  // Right column: Height, Weight, BMI from this assessment
  const rightColX = margin + 98
  doc.setTextColor(71, 85, 105)
  doc.text('Height:', rightColX, curY + 5.3)
  doc.text('Weight:', rightColX, curY + 10.7)
  doc.text('BMI:', rightColX, curY + 16.1)

  doc.setTextColor(15, 23, 42)
  doc.setFont('helvetica', 'bold')
  doc.text(heightText, rightColX + 22, curY + 5.3)
  doc.setFont('helvetica', 'normal')
  doc.text(weightText, rightColX + 22, curY + 10.7)
  doc.text(bmiText, rightColX + 22, curY + 16.1)

  curY += pInfoH + 3.5

  // ── Section 2: Assessment Summary ──
  drawLightHeader('Assessment Summary', 'summary')

  const meaningSummary = hasValidPrediction
    ? `You may have an ${riskPalette.label.toLowerCase()} profile for ${primaryDiseaseDisplay} based on the information provided. We recommend consulting a healthcare professional for proper evaluation.`
    : 'Assessment Result Unavailable. Valid ML prediction data was not received for this session.'
  const meaningLines = doc.splitTextToSize(meaningSummary, 86)
  const summaryBodyH = Math.max(26, meaningLines.length * 3.9 + 11)

  doc.setFillColor(255, 255, 255)
  doc.setDrawColor(186, 230, 253)
  doc.roundedRect(margin, curY, contentWidth, summaryBodyH, 2, 2, 'FD')

  const leftW = 86
  doc.setFillColor(riskPalette.bgRgb[0], riskPalette.bgRgb[1], riskPalette.bgRgb[2])
  doc.rect(margin + 1, curY + 1, leftW - 2, summaryBodyH - 2, 'F')

  doc.setFillColor(riskPalette.rgb[0], riskPalette.rgb[1], riskPalette.rgb[2])
  doc.triangle(margin + 11, curY + 7.5, margin + 5.5, curY + 17.5, margin + 16.5, curY + 17.5, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(255, 255, 255)
  doc.text('!', margin + 11, curY + 15.7, { align: 'center' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.2)
  doc.setTextColor(71, 85, 105)
  doc.text('Predicted Condition', margin + 21, curY + 7)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(hasValidPrediction ? 12 : 9.2)
  doc.setTextColor(15, 23, 42)
  doc.text(doc.splitTextToSize(primaryDiseaseDisplay, 60).slice(0, 2), margin + 21, curY + 12.5)

  if (hasValidPrediction && riskPalette.valid) {
    const badgeY = curY + 17.8
    doc.setFillColor(riskPalette.rgb[0], riskPalette.rgb[1], riskPalette.rgb[2])
    doc.roundedRect(margin + 21, badgeY, 33, 5.4, 2, 2, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.2)
    doc.setTextColor(255, 255, 255)
    doc.text(riskPalette.label, margin + 37.5, badgeY + 3.7, { align: 'center' })

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.9)
    doc.setTextColor(51, 65, 85)
    doc.text(`Score: ${modelScoreDisplay}`, margin + 57, badgeY + 3.7)
  }

  const rightX = margin + leftW + 4
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.2)
  doc.setTextColor(15, 23, 42)
  doc.text('What does this mean?', rightX, curY + 7)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(51, 65, 85)
  doc.text(meaningLines, rightX, curY + 11.8)

  curY += summaryBodyH + 3.5

  // ── Section 3: AI Disease Prediction Results ──
  drawNavyHeader('AI Disease Prediction Results', 'dna')

  const assessedDiseases = data.assessedDiseases || []
  const col = {
    disease: margin,
    result: margin + 54,
    risk: margin + 106,
    score: margin + 150,
  }

  doc.setFillColor(241, 245, 249)
  doc.setDrawColor(186, 230, 253)
  doc.rect(margin, curY, contentWidth, 6.2, 'FD')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.2)
  doc.setTextColor(15, 23, 42)
  doc.text('Disease / Condition', col.disease + 3, curY + 4.2)
  doc.text('Prediction Result', col.result + 3, curY + 4.2)
  doc.text('Risk Category', col.risk + 3, curY + 4.2)
  doc.text('Model Score', col.score + 3, curY + 4.2)
  curY += 6.2

  if (assessedDiseases.length === 0) {
    doc.setFillColor(255, 255, 255)
    doc.rect(margin, curY, contentWidth, 8, 'FD')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.8)
    doc.setTextColor(100, 116, 139)
    doc.text('Assessment Result Unavailable — no disease prediction output available.', margin + 3, curY + 5.2)
    curY += 8
  } else {
    assessedDiseases.forEach((item, i) => {
      const nameLines = doc.splitTextToSize(formatDiseaseLabel(item.disease), 48)
      const rowH = Math.max(7.2, nameLines.length * 3.8 + 2.8)
      ensureSpace(rowH)

      doc.setFillColor(i % 2 === 0 ? 255 : 248, i % 2 === 0 ? 255 : 252, 255)
      doc.setDrawColor(226, 232, 240)
      doc.rect(margin, curY, contentWidth, rowH, 'FD')

      const pal = getRiskPalette(item.riskLevel)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.7)
      doc.setTextColor(15, 23, 42)
      doc.text(nameLines, col.disease + 3, curY + 4.6)

      doc.setFont('helvetica', 'bold')
      doc.setTextColor(pal.rgb[0], pal.rgb[1], pal.rgb[2])
      doc.text(item.predictionResult || pal.label, col.result + 3, curY + 4.6)

      doc.setFillColor(pal.bgRgb[0], pal.bgRgb[1], pal.bgRgb[2])
      doc.roundedRect(col.risk + 2, curY + 1.2, 28, 4.6, 1.5, 1.5, 'F')
      doc.setFontSize(6.7)
      doc.setTextColor(pal.rgb[0], pal.rgb[1], pal.rgb[2])
      doc.text(pal.label, col.risk + 16, curY + 4.4, { align: 'center' })

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.7)
      doc.setTextColor(15, 23, 42)
      doc.text(formatModelScore(item.modelScore), col.score + 3, curY + 4.6)

      curY += rowH
    })
  }

  curY += 3.5

  // ── Section 4: Disease Risk Visualization ──
  drawLightHeader('Disease Risk Visualization', 'chart')

  if (assessedDiseases.length === 0) {
    doc.setFillColor(248, 252, 255)
    doc.setDrawColor(186, 230, 253)
    doc.roundedRect(margin, curY, contentWidth, 10, 2, 2, 'FD')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.6)
    doc.setTextColor(100, 116, 139)
    doc.text('Risk visualization unavailable — no assessed disease scores returned.', margin + 4, curY + 6.2)
    curY += 13.5
  } else {
    const vizH = assessedDiseases.length * 8.2 + 4
    ensureSpace(vizH)
    doc.setFillColor(248, 252, 255)
    doc.setDrawColor(186, 230, 253)
    doc.roundedRect(margin, curY, contentWidth, vizH, 2, 2, 'FD')

    let barY = curY + 3.5
    assessedDiseases.forEach((item) => {
      const pal = getRiskPalette(item.riskLevel)
      const pct = toBarPercent(item.modelScore)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.7)
      doc.setTextColor(15, 23, 42)
      doc.text(formatDiseaseLabel(item.disease), margin + 4, barY + 3)

      const trackX = margin + 46
      const trackW = 86
      doc.setFillColor(226, 232, 240)
      doc.roundedRect(trackX, barY + 0.5, trackW, 3.1, 1.5, 1.5, 'F')

      if (pct !== null && pct > 0) {
        doc.setFillColor(pal.rgb[0], pal.rgb[1], pal.rgb[2])
        doc.roundedRect(trackX, barY + 0.5, Math.max(4, (trackW * pct) / 100), 3.1, 1.5, 1.5, 'F')
      }

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.4)
      doc.setTextColor(15, 23, 42)
      doc.text(pct !== null ? `${pct}%` : 'N/A', trackX + trackW + 4, barY + 3)

      doc.setFillColor(pal.bgRgb[0], pal.bgRgb[1], pal.bgRgb[2])
      doc.roundedRect(pageWidth - margin - 30, barY - 0.3, 26, 4.5, 1.5, 1.5, 'F')
      doc.setFontSize(6.7)
      doc.setTextColor(pal.rgb[0], pal.rgb[1], pal.rgb[2])
      doc.text(pal.label, pageWidth - margin - 17, barY + 2.8, { align: 'center' })

      barY += 8.2
    })
    curY += vizH + 3.5
  }

  // ── Section 5: Patient Assessment Overview ──
  drawLightHeader('Patient Assessment Overview', 'user')

  const reportedSymptomsList = data.reportedSymptoms || []
  const symptomDurations = data.symptomDurations || {}
  const durationEntries = Object.entries(symptomDurations)
  const durationText =
    durationEntries.length > 0
      ? durationEntries.map(([k, v]) => `${k}: ${v} day${v === 1 ? '' : 's'}`).join(', ')
      : 'Not provided'

  const lifestyleParts: string[] = []
  if (data.lifestyle?.physicalActivity) lifestyleParts.push(`Activity: ${data.lifestyle.physicalActivity}`)
  if (typeof data.lifestyle?.sleepHours === 'number') lifestyleParts.push(`Sleep: ${data.lifestyle.sleepHours} hrs`)
  if (data.lifestyle?.dietQuality) lifestyleParts.push(`Diet: ${data.lifestyle.dietQuality}`)
  if (data.lifestyle?.smoking) lifestyleParts.push(`Smoking: ${data.lifestyle.smoking}`)
  if (data.lifestyle?.alcohol) lifestyleParts.push(`Alcohol: ${data.lifestyle.alcohol}`)

  const overviewRows: Array<{ label: string; value: string; icon: 'pulse' | 'clock' | 'heart' | 'doc' }> = [
    { label: 'Reported Symptoms', value: reportedSymptomsList.length > 0 ? reportedSymptomsList.join(', ') : 'Not provided', icon: 'pulse' },
    { label: 'Symptom Duration', value: durationText, icon: 'clock' },
    { label: 'Lifestyle Information', value: lifestyleParts.length > 0 ? lifestyleParts.join(' • ') : 'Not provided', icon: 'heart' },
    { label: 'Relevant Health History', value: data.healthHistory?.trim() || 'Not provided', icon: 'doc' },
  ]

  overviewRows.forEach((row, idx) => {
    const infoLines = doc.splitTextToSize(row.value, contentWidth - 56)
    const rowH = Math.max(6.6, infoLines.length * 3.7 + 2.6)
    ensureSpace(rowH)

    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 252, 255)
    doc.setDrawColor(186, 230, 253)
    doc.rect(margin, curY, contentWidth, rowH, 'FD')

    drawSmallSectionIcon(doc, row.icon, margin + 5, curY + 3.6, false)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    doc.setTextColor(15, 23, 42)
    doc.text(row.label, margin + 9.5, curY + 4.4)

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(51, 65, 85)
    doc.text(infoLines, margin + 52, curY + 4.4)

    curY += rowH
  })

  curY += 3.5

  // ── Section 6: What Influenced Your Assessment? ──
  drawLightHeader('What Influenced Your Assessment?', 'bulb')

  const factors = data.influencingFactors || []
  const factorBullets: string[] = []
  if (data.hasGenuineShap && factors.length > 0) {
    factors.slice(0, 3).forEach((f) => {
      const dir = f.impact > 0 ? 'increased screening score' : f.impact < 0 ? 'lowered screening score' : 'evaluated'
      factorBullets.push(`${f.feature.replace(/_/g, ' ')}: ${dir}${f.description ? ` (${f.description})` : ''}`)
    })
  } else {
    if (reportedSymptomsList.length > 0) {
      factorBullets.push(`Reported symptoms (patient input): ${reportedSymptomsList.slice(0, 4).join(', ')}`)
    }
    if (durationText !== 'Not provided') {
      factorBullets.push(`Symptom duration (patient input): ${durationText}`)
    }
    if (lifestyleParts.length > 0) {
      factorBullets.push(`Lifestyle factor (patient input): ${lifestyleParts.slice(0, 3).join(', ')}`)
    }
    if (factorBullets.length === 0) {
      factorBullets.push('No explainability or patient input factors were available for this assessment.')
    }
  }

  const wrappedBullets = factorBullets.map((b) => doc.splitTextToSize(b, contentWidth - 14))
  const bulletTotalLines = wrappedBullets.reduce((sum, l) => sum + l.length, 0)
  const infH = bulletTotalLines * 3.9 + 9.5
  ensureSpace(infH)

  doc.setFillColor(248, 252, 255)
  doc.setDrawColor(186, 230, 253)
  doc.roundedRect(margin, curY, contentWidth, infH, 2, 2, 'FD')

  let bY = curY + 4.4
  wrappedBullets.forEach((lines) => {
    drawCheckBadge(doc, margin + 5.5, bY - 0.8)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(30, 41, 59)
    doc.text(lines, margin + 10, bY)
    bY += lines.length * 3.9
  })

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(6.9)
  doc.setTextColor(71, 85, 105)
  doc.text('Note: This is an AI-assisted analysis and not a definitive diagnosis.', margin + 4, curY + infH - 2.3)

  // ============================================================================
  // PAGE 2 — EXPLANATION AND RECOMMENDATIONS
  // ============================================================================
  doc.addPage()
  drawPageBackdropAndHeader(false)

  // ── Section 7: Patient-Friendly Prediction Explanation ──
  drawNavyHeader('Patient-Friendly Prediction Explanation', 'stethoscope')

  const explanationText = hasValidPrediction
    ? `Your symptoms and lifestyle information suggest a ${riskPalette.label.toLowerCase()} profile for ${primaryDiseaseDisplay}. ${getDiseaseDescription(primaryDiseaseDisplay)} This does not mean you have the disease, but it indicates you should review these results with a qualified doctor.`
    : 'Assessment Result Unavailable. No valid prediction output was available to generate a condition-specific explanation. Please complete a new screening assessment or consult a healthcare professional.'
  const expLines = doc.splitTextToSize(explanationText, contentWidth - 38)
  const expH = Math.max(28, expLines.length * 4.2 + 10)
  ensureSpace(expH)

  doc.setFillColor(248, 252, 255)
  doc.setDrawColor(186, 230, 253)
  doc.roundedRect(margin, curY, contentWidth, expH, 2, 2, 'FD')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.2)
  doc.setTextColor(30, 41, 59)
  doc.text(expLines, margin + 5, curY + 7)

  if (hasValidPrediction) {
    drawConditionBadgeIllustration(doc, pageWidth - margin - 16, curY + expH / 2, primaryDiseaseDisplay)
  }
  curY += expH + 5

  // ── Section 8: Your Recommended Next Steps ──
  drawNavyHeader('Your Recommended Next Steps', 'heart')

  const recs =
    data.recommendations && data.recommendations.length > 0
      ? [...data.recommendations]
      : ['Consult a qualified healthcare professional to review your symptoms and screening results.']

  const wrappedRecs = recs.map((rText) => doc.splitTextToSize(rText, contentWidth - 16))
  const recLineTotal = wrappedRecs.reduce((acc, l) => acc + l.length, 0)
  const recBoxH = recLineTotal * 4.3 + 15
  ensureSpace(recBoxH)

  doc.setFillColor(255, 255, 255)
  doc.setDrawColor(186, 230, 253)
  doc.roundedRect(margin, curY, contentWidth, recBoxH, 2, 2, 'FD')

  let rY = curY + 5.5
  wrappedRecs.forEach((lines) => {
    drawCheckBadge(doc, margin + 6, rY - 0.9)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(15, 23, 42)
    doc.text(lines, margin + 11, rY)
    rY += lines.length * 4.3 + 0.6
  })

  doc.setFillColor(240, 249, 255)
  doc.roundedRect(margin + 4, curY + recBoxH - 8, contentWidth - 8, 6, 1.5, 1.5, 'F')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.2)
  doc.setTextColor(12, 74, 110)
  doc.text('i   This report is not a substitute for professional medical advice.', margin + 7, curY + recBoxH - 4)

  curY += recBoxH + 5

  // ── Section 9: Summary for Your Doctor ──
  drawNavyHeader('Summary for Your Doctor', 'user')

  const doctorResultText = hasValidPrediction
    ? `${primaryDiseaseDisplay} – ${riskPalette.label} (Score: ${modelScoreDisplay})`
    : 'Assessment Result Unavailable'
  const keyFactorsShort =
    factorBullets.length > 0 ? factorBullets.slice(0, 2).join('; ') : 'Not available'
  const discussionText = hasValidPrediction
    ? `Discuss ${primaryDiseaseDisplay.toLowerCase()} screening result and whether clinical evaluation or lab testing is appropriate.`
    : 'Review patient-reported symptoms and determine appropriate clinical evaluation.'

  const docRows: Array<[string, string]> = [
    ['Reason for Assessment', 'Patient-initiated AI-assisted multi-disease health screening'],
    ['Reported Symptoms & Duration', durationText !== 'Not provided' ? durationText : 'Not provided'],
    ['Relevant Health History', data.healthHistory?.trim() || 'Not provided'],
    ['AI Prediction Result', doctorResultText],
    ['Key Contributing Factors', keyFactorsShort],
    ['Suggested Discussion Points', discussionText],
  ]

  docRows.forEach(([label, val], idx) => {
    const valLines = doc.splitTextToSize(val, contentWidth - 54)
    const rowH = Math.max(7, valLines.length * 4 + 3)
    ensureSpace(rowH)

    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 252, 255)
    doc.setDrawColor(186, 230, 253)
    doc.rect(margin, curY, contentWidth, rowH, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.6)
    doc.setTextColor(15, 23, 42)
    doc.text(label, margin + 3.5, curY + 4.5)

    doc.setFont('helvetica', idx === 3 ? 'bold' : 'normal')
    doc.setTextColor(51, 65, 85)
    doc.text(valLines, margin + 50, curY + 4.5)

    curY += rowH
  })

  curY += 5

  // ── Section 10: Model & Report Information ──
  drawNavyHeader('Model & Report Information', 'gear')

  const modelRows: Array<[string, string]> = [
    ['Platform', 'AI CURE'],
    ['Model Version', data.modelVersion || 'Not available'],
    ['Data Source', data.dataSource || 'Patient Self-Reported Assessment'],
    ['Report ID', reportId],
    ['Assessment Date', assessmentDate],
    ['Report Generated', generatedTimestamp],
  ]
  const mBoxH = modelRows.length * 5.2 + 5
  ensureSpace(mBoxH)

  doc.setFillColor(248, 252, 255)
  doc.setDrawColor(186, 230, 253)
  doc.roundedRect(margin, curY, contentWidth, mBoxH, 2, 2, 'FD')

  let mY = curY + 5
  modelRows.forEach(([k, v]) => {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.6)
    doc.setTextColor(51, 65, 85)
    doc.text(`${k}:`, margin + 4, mY)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(15, 23, 42)
    doc.text(v, margin + 42, mY)
    mY += 5.2
  })

  curY += mBoxH + 5

  // ── Section 11: Medical Disclaimer ──
  const disclaimerText =
    'This report provides AI-assisted health screening information based on the data supplied by the patient. It is not a confirmed medical diagnosis and should not replace professional medical evaluation. Consult a qualified healthcare professional for interpretation of the results and appropriate medical advice.'
  const disclaimerLines = doc.splitTextToSize(disclaimerText, contentWidth - 16)
  const disclaimerH = disclaimerLines.length * 4 + 10
  ensureSpace(disclaimerH)

  doc.setFillColor(255, 251, 235)
  doc.setDrawColor(252, 211, 77)
  doc.roundedRect(margin, curY, contentWidth, disclaimerH, 2.5, 2.5, 'FD')

  drawSmallSectionIcon(doc, 'warn', margin + 6.5, curY + 6.5, false)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.2)
  doc.setTextColor(146, 64, 14)
  doc.text('MEDICAL DISCLAIMER', margin + 11, curY + 6)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.6)
  doc.setTextColor(120, 53, 15)
  doc.text(disclaimerLines, margin + 11, curY + 10.5)

  // ── Curved Navy/Teal Footer on ALL Pages ──
  const totalPages = doc.getNumberOfPages()
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p)
    doc.setFillColor(14, 116, 144)
    doc.rect(0, pageHeight - 12, pageWidth, 12, 'F')
    doc.setFillColor(15, 23, 42)
    doc.triangle(0, pageHeight, pageWidth, pageHeight, pageWidth, pageHeight - 12, 'F')

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.2)
    doc.setTextColor(255, 255, 255)
    if (p === 1) {
      doc.text(`Report ID: ${reportId}  |  Generated: ${generatedTimestamp}`, margin, pageHeight - 4.2)
    } else {
      doc.text('AI CURE  |  AI-Assisted Screening – Not a Medical Diagnosis', margin, pageHeight - 4.2)
    }
    doc.setFont('helvetica', 'bold')
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 4.2, { align: 'right' })
  }

  return doc
}

/**
 * Maps a persisted StoredReport into ClinicalReportData without inventing fields.
 */
export function storedReportToPdfData(r: StoredReport): Partial<ClinicalReportData> {
  const hasValid = Boolean(r.primaryDisease)
  return {
    reportId: r.reportNumber.replace('#', ''),
    title: r.title,
    date: r.date,
    generatedAt: r.generatedAt,
    assessmentCategory: r.category || 'Multi-Disease Health Screening',
    patientName: r.patientName || getUserProfile().name || undefined,
    patientAge: r.patientAge,
    patientGender: r.patientGender,
    patientHeightCm: r.patientHeightCm,
    patientWeightKg: r.patientWeightKg,
    primaryDisease: hasValid ? r.primaryDisease : null,
    riskLevel: hasValid ? r.riskLevel : undefined,
    modelScore: hasValid && typeof r.rawModelScore === 'number' ? r.rawModelScore : null,
    modelVersion: r.modelVersion,
    dataSource: r.dataSource,
    requestId: r.requestId,
    assessedDiseases:
      hasValid && r.primaryDisease
        ? [
            {
              disease: r.primaryDisease,
              predictionResult: `${r.riskLevel || 'Screened'} Risk`,
              riskLevel: r.riskLevel || '',
              modelScore: typeof r.rawModelScore === 'number' ? r.rawModelScore : null,
            },
          ]
        : [],
    reportedSymptoms: r.reportedSymptoms || [],
    symptomDurations: r.symptomDurations || {},
    matchedSymptoms: r.matchedSymptoms || [],
    lifestyle: r.lifestyle,
    influencingFactors: r.shapExplainability || [],
    hasGenuineShap: r.dataSource === 'flask-ml-engine',
    lifestyleInsights: r.lifestyleInsights || [],
    recommendations: r.recommendations || [],
  }
}

/**
 * Downloads the clinical report directly as a high-fidelity PDF file.
 */
export function downloadClinicalReportPdf(customData?: Partial<ClinicalReportData>, fileName?: string) {
  const doc = generateClinicalReportPdf(customData)
  const safePatient = (customData?.patientName || 'Patient').replace(/\s+/g, '_')
  const safeId = (customData?.reportId || 'Report').replace(/[^a-zA-Z0-9_-]/g, '')
  const name = fileName || `AI_CURE_Screening_Report_${safePatient}_${safeId}.pdf`
  doc.save(name)
}
