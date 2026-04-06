import { GoogleGenerativeAI } from '@google/generative-ai'
import type { BusinessProfile, MatchInsights, MatchResult, Project, StudentProfile } from '../types'

export const GEMINI_MATCH_MODEL = 'gemini-2.5-flash'

export function getGeminiApiKey(): string {
  const fromEnv = typeof import.meta.env.VITE_GEMINI_API_KEY === 'string'
    ? import.meta.env.VITE_GEMINI_API_KEY.trim()
    : ''
  return fromEnv
}

/** API anahtarı yoksa istek atılmaz (fallback tetiklenir) */
export function hasGeminiApiKey(): boolean {
  return getGeminiApiKey().length > 0
}

function compactStudent(s: StudentProfile) {
  return {
    department: s.department,
    classYear: s.classYear,
    skills: s.skills,
    interests: s.interests,
    availabilities: s.availabilities,
    workSitePreference: s.workSitePreference,
    availableDays: s.availableDays,
    portfolioSummary: s.portfolioSummary,
    portfolioLink: s.portfolioLink,
    previousProjectTags: s.previousProjectTags,
    bio: s.bio,
  }
}

function compactProject(p: Project) {
  return {
    title: p.title,
    summary: p.summary,
    description: p.description,
    category: p.category,
    projectType: p.projectType,
    workModel: p.workModel,
    workSite: p.workSite,
    projectDays: p.projectDays,
    collaborationMode: p.collaborationMode,
    requiredSkills: p.requiredSkills,
    tags: p.tags,
    expectedLevel: p.expectedLevel,
    difficulty: p.difficulty,
    duration: p.duration,
    suggestedRoles: p.suggestedRoles,
    teamStructure: p.teamStructure,
  }
}

function compactBusiness(b: BusinessProfile | null | undefined) {
  if (!b) return null
  return {
    companyName: b.companyName,
    sector: b.sector,
    description: b.description,
    location: b.location,
    operatingDays: b.operatingDays,
  }
}

function ensureStringArray(v: unknown, max: number): string[] {
  if (!Array.isArray(v)) return []
  return v
    .filter((x): x is string => typeof x === 'string')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max)
}

function ensureInsights(v: unknown): MatchInsights | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  return {
    strengths: ensureStringArray(o.strengths, 10),
    partial: ensureStringArray(o.partial, 10),
    gaps: ensureStringArray(o.gaps, 10),
  }
}

function ensureBreakdown(v: unknown, fallback: MatchResult['breakdown']): MatchResult['breakdown'] {
  if (!v || typeof v !== 'object') return fallback
  const o = v as Record<string, unknown>
  const keys = [
    'skills',
    'experience',
    'interests',
    'workModel',
    'workSite',
    'schedule',
    'projectType',
    'portfolio',
  ] as const
  const out = { ...fallback }
  for (const k of keys) {
    const n = o[k]
    if (typeof n === 'number' && !Number.isNaN(n)) {
      out[k] = Math.round(Math.max(0, Math.min(100, n)) * 10) / 10
    }
  }
  return out
}

/**
 * Gemini JSON çıktısını doğrular; eksik alanları fallback ile tamamlar.
 */
export function mergeGeminiWithFallback(raw: unknown, fallback: MatchResult): MatchResult {
  if (!raw || typeof raw !== 'object') return fallback
  const o = raw as Record<string, unknown>

  let score = fallback.score
  if (typeof o.score === 'number' && !Number.isNaN(o.score)) {
    score = Math.max(0, Math.min(100, Math.round(o.score)))
  }

  const label =
    typeof o.label === 'string' && o.label.trim().length > 0 ? o.label.trim() : fallback.label

  const summary =
    typeof o.summary === 'string' && o.summary.trim().length > 0 ? o.summary.trim() : fallback.summary

  const reasons = ensureStringArray(o.reasons, 8)
  const finalReasons = reasons.length > 0 ? reasons : fallback.reasons

  const breakdown = ensureBreakdown(o.breakdown, fallback.breakdown)
  const ins = ensureInsights(o.insights)
  const insights = ins && (ins.strengths.length || ins.partial.length || ins.gaps.length) ? ins : fallback.insights

  return {
    score,
    label,
    reasons: finalReasons,
    summary,
    breakdown,
    insights,
  }
}

const SYSTEM_INSTRUCTION = `Sen Türkiye'de bir üniversite–işletme proje eşleştirme platformu için uzman asistanısın.
Girdi olarak öğrenci profili, iş ilanı ve isteğe bağlı işletme profili JSON alırsın.
Çıktı olarak YALNIZCA geçerli bir JSON nesnesi üret; markdown kod bloğu veya açıklama metni ekleme.

Zorunlu çıktı şeması (tüm anahtarlar bulunmalı):
{
  "score": number (0-100 arası tam sayı, toplam uyum),
  "label": string (kısa Türkçe etiket: örn. "Çok Uygun", "Uygun", "Geliştirilebilir Uyum", "Düşük Uyum"),
  "summary": string (2-3 cümle, profesyonel Türkçe),
  "reasons": string[] (3 ila 6 kısa madde, Türkçe),
  "breakdown": {
    "skills": number,
    "experience": number,
    "interests": number,
    "workModel": number,
    "workSite": number,
    "schedule": number,
    "projectType": number,
    "portfolio": number
  },
  "insights": {
    "strengths": string[] (en fazla 8),
    "partial": string[] (en fazla 6),
    "gaps": string[] (en fazla 8)
  }
}

breakdown alt puanları 0-40 (skills), 0-18 (experience), 0-8 (interests), 0-7 (workModel), 0-5 (workSite), 0-5 (schedule), 0-8 (projectType), 0-9 (portfolio) aralığına yakın tut; toplamları score ile tutarlı olsun.`

export async function fetchGeminiStudentProjectMatch(
  student: StudentProfile,
  project: Project,
  business: BusinessProfile | null | undefined,
  fallback: MatchResult,
): Promise<MatchResult> {
  const apiKey = getGeminiApiKey()
  if (!apiKey) return fallback

  const userPayload = {
    student: compactStudent(student),
    project: compactProject(project),
    business: compactBusiness(business ?? null),
  }

  const prompt = `${SYSTEM_INSTRUCTION}

Aşağıdaki veriyi analiz et ve yalnızca JSON döndür:

${JSON.stringify(userPayload, null, 0)}`

  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({
      model: GEMINI_MATCH_MODEL,
      generationConfig: {
        temperature: 0.25,
        responseMimeType: 'application/json',
      },
    })

    const result = await model.generateContent(prompt)
    const text = result.response.text()
    if (!text || !text.trim()) return fallback

    let parsed: unknown
    try {
      parsed = JSON.parse(text.trim())
    } catch {
      return fallback
    }

    return mergeGeminiWithFallback(parsed, fallback)
  } catch {
    return fallback
  }
}
