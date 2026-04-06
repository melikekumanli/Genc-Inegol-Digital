import { GoogleGenerativeAI } from '@google/generative-ai'
import type {
  CollaborationMode,
  EngagementProjectType,
  ProjectDifficulty,
  SkillEntry,
  SkillLevel,
  StudentAvailability,
  WorkSiteMode,
} from '../types'
import {
  collaborationToWorkSite,
  ENGAGEMENT_LABEL,
  PROJECT_DRAFT_CATEGORIES,
  type AiProjectDraft,
  type ProjectCategory,
} from './aiProjectAssistant'
import { GEMINI_MATCH_MODEL, getGeminiApiKey } from './geminiStudentMatch'

const ENGAGEMENT_KEYS: EngagementProjectType[] = [
  'mikro-staj',
  'part-time',
  'proje-bazli',
  'yeni-mezun-aday',
]

const COLLAB_MODES: CollaborationMode[] = ['uzaktan', 'hibrit', 'yerinde']

const WORK_MODELS: StudentAvailability[] = ['staj', 'part-time', 'proje-bazli', 'tam-zamanli-aday']

const WORK_SITES: WorkSiteMode[] = ['yuz-yuze', 'uzaktan', 'esnek']

const DIFFICULTIES: ProjectDifficulty[] = ['kolay', 'orta', 'ileri']

const SKILL_LEVELS: SkillLevel[] = ['baslangic', 'orta', 'ileri', 'uzman']

function isProjectCategory(s: string): s is ProjectCategory {
  return (PROJECT_DRAFT_CATEGORIES as readonly string[]).includes(s)
}

/** Model bazen kategori yazımını bozar veya İngilizce döner; whitelist + mobil/web ayrımı. */
function normalizeGeminiCategory(raw: string): ProjectCategory | null {
  const t = raw.trim()
  if (!t) return null
  if (isProjectCategory(t)) return t
  const lower = t.toLocaleLowerCase('tr-TR')
  for (const c of PROJECT_DRAFT_CATEGORIES) {
    if (c.toLocaleLowerCase('tr-TR') === lower) return c
  }
  const compact = lower.replace(/\s+/g, '')
  if (compact === 'mobiluygulama' || /^mobil(e)?(uygulama|app|application)?$/.test(compact)) {
    return 'Mobil Uygulama'
  }
  if (/mobil|mobile/.test(lower)) {
    if (
      /web|website|taray|browser|responsive|uyumlu\s*web|web\s*uyum/.test(lower)
    ) {
      return null
    }
    return 'Mobil Uygulama'
  }
  return null
}

function ensureString(v: unknown, fallback: string, maxLen: number): string {
  if (typeof v !== 'string') return fallback
  const t = v.trim()
  if (!t) return fallback
  return t.length > maxLen ? `${t.slice(0, maxLen - 1)}…` : t
}

function ensureStringArray(v: unknown, max: number, fallback: string[]): string[] {
  if (!Array.isArray(v)) return fallback
  const out = v
    .filter((x): x is string => typeof x === 'string')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max)
  return out.length ? out : fallback
}

function parseEngagementKey(v: unknown): EngagementProjectType | null {
  if (typeof v !== 'string') return null
  const k = v.trim() as EngagementProjectType
  return ENGAGEMENT_KEYS.includes(k) ? k : null
}

function parseCollaboration(v: unknown): CollaborationMode | null {
  if (typeof v !== 'string') return null
  const k = v.trim() as CollaborationMode
  return COLLAB_MODES.includes(k) ? k : null
}

function parseWorkModel(v: unknown): StudentAvailability | null {
  if (typeof v !== 'string') return null
  const k = v.trim() as StudentAvailability
  return WORK_MODELS.includes(k) ? k : null
}

function parseWorkSite(v: unknown): WorkSiteMode | null {
  if (typeof v !== 'string') return null
  const k = v.trim() as WorkSiteMode
  return WORK_SITES.includes(k) ? k : null
}

function parseDifficulty(v: unknown): ProjectDifficulty | null {
  if (typeof v !== 'string') return null
  const k = v.trim() as ProjectDifficulty
  return DIFFICULTIES.includes(k) ? k : null
}

function parseSkillLevel(v: unknown): SkillLevel | null {
  if (typeof v !== 'string') return null
  const k = v.trim() as SkillLevel
  return SKILL_LEVELS.includes(k) ? k : null
}

function parseSkills(v: unknown, fallback: SkillEntry[]): SkillEntry[] {
  if (!Array.isArray(v)) return fallback
  const out: SkillEntry[] = []
  for (const item of v) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    const name = typeof o.name === 'string' ? o.name.trim() : ''
    const level = parseSkillLevel(o.level)
    if (!name || !level) continue
    out.push({ name: name.slice(0, 80), level })
    if (out.length >= 8) break
  }
  return out.length ? out : fallback
}

function parseTeamStructure(
  v: unknown,
  fallback: AiProjectDraft['teamStructure'],
): AiProjectDraft['teamStructure'] {
  if (!Array.isArray(v)) return fallback
  const out: AiProjectDraft['teamStructure'] = []
  for (const item of v) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    const role = typeof o.role === 'string' ? o.role.trim() : ''
    const rc = o.requiredCount
    const n = typeof rc === 'number' && Number.isFinite(rc) ? Math.floor(rc) : 1
    const requiredCount = Math.min(20, Math.max(1, n))
    if (!role) continue
    out.push({ role: role.slice(0, 120), requiredCount })
    if (out.length >= 8) break
  }
  return out.length ? out : fallback
}

export function mergeGeminiProjectDraft(raw: unknown, fallback: AiProjectDraft): AiProjectDraft {
  if (!raw || typeof raw !== 'object') return fallback
  const o = raw as Record<string, unknown>

  const engagementKey = parseEngagementKey(o.engagementKey) ?? fallback.engagementKey
  const collaborationMode = parseCollaboration(o.collaborationMode) ?? fallback.collaborationMode
  const workModel = parseWorkModel(o.workModel) ?? fallback.workModel
  const workSite = parseWorkSite(o.workSite) ?? collaborationToWorkSite(collaborationMode)

  const difficulty = parseDifficulty(o.difficulty) ?? fallback.difficulty
  const expectedLevel = parseSkillLevel(o.expectedLevel) ?? fallback.expectedLevel

  let category = fallback.category
  if (typeof o.category === 'string') {
    const norm = normalizeGeminiCategory(o.category)
    if (norm) category = norm
  }

  const projectTypeFromModel =
    typeof o.projectType === 'string' && o.projectType.trim().length > 0
      ? o.projectType.trim()
      : ENGAGEMENT_LABEL[engagementKey]

  return {
    title: ensureString(o.title, fallback.title, 200),
    summary: ensureString(o.summary, fallback.summary, 600),
    description: ensureString(o.description, fallback.description, 4000),
    technicalDescription: ensureString(o.technicalDescription, fallback.technicalDescription, 6000),
    category,
    projectType: projectTypeFromModel.slice(0, 120),
    workModel,
    collaborationMode,
    workSite,
    requiredSkills: parseSkills(o.requiredSkills, fallback.requiredSkills),
    suggestedRoles: ensureStringArray(o.suggestedRoles, 8, fallback.suggestedRoles),
    teamStructure: parseTeamStructure(o.teamStructure, fallback.teamStructure),
    tags: ensureStringArray(o.tags, 8, fallback.tags),
    difficulty,
    estimatedDuration: ensureString(o.estimatedDuration, fallback.estimatedDuration, 80),
    expectedLevel,
    engagementKey,
  }
}

const DRAFT_SYSTEM = `Sen Türkiye'de üniversite öğrencileriyle işletmeleri buluşturan bir platform için proje ilanı asistanısın.
İşletmenin Türkiye Türkçesi ihtiyaç metnini alırsın. Çıktı olarak YALNIZCA geçerli bir JSON nesnesi üret; markdown veya açıklama ekleme.

PLATFORM (çok önemli):
- Kullanıcı "mobil", "telefon uygulaması", "iOS", "Android", "app", "uygulama", "Flutter", "Play Store / App Store" vb. diyorsa ve açıkça yalnızca "mobil uyumlu web sitesi", "responsive web", "tarayıcıda açılan site" demiyorsa category alanını "Mobil Uygulama" yap.
- Başlık, summary, description ve technicalDescription alanlarında çözümü mobil uygulama (mağaza dağıtımı, push bildirim, cihaz API’leri, çapraz platform vb.) olarak anlat; kurumsal web sitesi diline düşme.
- Yalnızca kullanıcı gerçekten web sitesi / landing / tarayıcı / kurumsal site istediğinde "Web Sitesi" kategorisini kullan.

Zorunlu çıktı şeması (tüm anahtarlar bulunmalı):
{
  "title": string (kısa, net ilan başlığı, Türkçe),
  "summary": string (1-2 cümle iş odaklı özet),
  "description": string (işletmeye yönelik detaylı açıklama; kullanıcı metnini genişleterek profesyonel dil),
  "technicalDescription": string (aday/teknik okuyucu için gereksinim, akış, ekranlar, mobil uyum vb.),
  "category": string (TAM olarak şu listelerden biri): ${PROJECT_DRAFT_CATEGORIES.join(' | ')},
  "engagementKey": "mikro-staj" | "part-time" | "proje-bazli" | "yeni-mezun-aday",
  "projectType": string (Türkçe görünen etiket; örn. "Proje bazlı", "Mikro-staj"),
  "collaborationMode": "uzaktan" | "hibrit" | "yerinde",
  "workModel": "staj" | "part-time" | "proje-bazli" | "tam-zamanli-aday" (engagementKey ile tutarlı),
  "workSite": "yuz-yuze" | "uzaktan" | "esnek" (collaborationMode ile tutarlı: uzaktan→uzaktan, yerinde→yuz-yuze, hibrit→esnek tercih),
  "requiredSkills": { "name": string, "level": "baslangic"|"orta"|"ileri"|"uzman" }[] (3-8 arası),
  "suggestedRoles": string[] (Türkçe rol adları, en fazla 6),
  "teamStructure": { "role": string, "requiredCount": number }[] (her rol için en az 1 kişi; toplam 1-6 pozisyon),
  "tags": string[] (kısa etiketler, slug tarzı, en fazla 8),
  "difficulty": "kolay" | "orta" | "ileri",
  "estimatedDuration": string (örn. "2-4 hafta", "1-2 ay"),
  "expectedLevel": "baslangic" | "orta" | "ileri" | "uzman"
}

Metni olduğu gibi kopyalamak yerine yapılandırılmış ilan üret. Türkçe yaz.`

export async function fetchGeminiProjectDraft(
  input: string,
  fallback: AiProjectDraft,
): Promise<AiProjectDraft> {
  const apiKey = getGeminiApiKey()
  if (!apiKey || !input) return fallback

  const prompt = `${DRAFT_SYSTEM}

İşletme ihtiyacı (ham metin):
"""
${input.slice(0, 8000)}
"""`

  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({
      model: GEMINI_MATCH_MODEL,
      generationConfig: {
        temperature: 0.35,
        responseMimeType: 'application/json',
      },
    })

    const result = await model.generateContent(prompt)
    const text = result.response.text()
    if (!text?.trim()) return fallback

    let parsed: unknown
    try {
      parsed = JSON.parse(text.trim())
    } catch {
      return fallback
    }

    return mergeGeminiProjectDraft(parsed, fallback)
  } catch {
    return fallback
  }
}
