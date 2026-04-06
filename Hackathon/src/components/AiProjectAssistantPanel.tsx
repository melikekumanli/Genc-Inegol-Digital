import { useState } from 'react'
import { Brain, Loader2, Sparkles, Wand2, RefreshCw, FileText } from 'lucide-react'
import { buildProjectDraftFromPrompt, type AiProjectDraft } from '../utils/aiProjectAssistant'
import { hasGeminiApiKey } from '../utils/geminiStudentMatch'
import {
  availabilityLabel,
  collaborationModeLabel,
  projectDifficultyLabel,
  workSiteLabel,
} from '../utils/labels'

const PLACEHOLDER =
  'Örneğin: Mobilya ürünlerimizi sergileyebileceğimiz, sipariş toplayabileceğimiz modern bir web sitesi istiyoruz.'

const SAMPLE_PROMPT =
  'Mobilya mağazam için ürünlerimi sergileyebileceğim ve sipariş alabileceğim bir site istiyorum. Müşteriler telefondan da rahatça gezinsin.'

type Props = {
  onApplyDraft: (draft: AiProjectDraft) => void
}

export function AiProjectAssistantPanel({ onApplyDraft }: Props) {
  const [prompt, setPrompt] = useState('')
  const [lastDraft, setLastDraft] = useState<AiProjectDraft | null>(null)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function runGenerate() {
    setError('')
    const trimmed = prompt.trim()
    if (trimmed.length < 12) {
      setError('Lütfen ihtiyacınızı birkaç cümleyle anlatın (en az ~12 karakter).')
      setSuccess(false)
      setLastDraft(null)
      return
    }
    setLoading(true)
    try {
      const draft = await buildProjectDraftFromPrompt(trimmed)
      setLastDraft(draft)
      onApplyDraft(draft)
      setSuccess(true)
    } catch {
      setError('Taslak oluşturulurken bir sorun oluştu. Lütfen tekrar deneyin.')
      setSuccess(false)
    } finally {
      setLoading(false)
    }
  }

  function loadSample() {
    setPrompt(SAMPLE_PROMPT)
    setError('')
    setSuccess(false)
    setLastDraft(null)
  }

  function regenerate() {
    if (!prompt.trim()) {
      setError('Önce bir metin yazın veya örnek metin getirin.')
      return
    }
    runGenerate()
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/90 via-white to-teal-50/50 shadow-md ring-1 ring-violet-100">
      <div className="border-b border-violet-100/80 bg-white/60 px-5 py-4 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-teal-600 text-white shadow-md">
            <Brain className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">AI Proje Asistanı</h2>
            <p className="text-xs text-slate-600">
              İhtiyacınızı yazın;{' '}
              {hasGeminiApiKey()
                ? 'Gemini ile yapılandırılmış taslak üretilir (bağlantı/anahtar sorununda otomatik kural tabanlı yedek).'
                : 'API anahtarı yoksa kural tabanlı analiz ile taslak oluşturulur (VITE_GEMINI_API_KEY ile Gemini açılır).'}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div>
          <label htmlFor="ai-prompt" className="text-sm font-semibold text-slate-800">
            Ne istiyorsunuz? Kısaca anlatın.
          </label>
          <textarea
            id="ai-prompt"
            rows={5}
            placeholder={PLACEHOLDER}
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value)
              setSuccess(false)
            }}
            className="mt-2 w-full resize-y rounded-xl border border-violet-200/90 bg-white/90 px-4 py-3 text-sm leading-relaxed text-slate-800 shadow-inner placeholder:text-slate-400 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void runGenerate()}
            className="inline-flex flex-1 min-w-[200px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:from-violet-700 hover:to-indigo-700 hover:shadow-violet-500/35 disabled:pointer-events-none disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
            ) : (
              <Wand2 className="h-4 w-4 shrink-0" aria-hidden />
            )}
            {loading ? 'Oluşturuluyor…' : 'AI ile Proje Taslağı Oluştur'}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={regenerate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
            Tekrar üret
          </button>
          <button
            type="button"
            onClick={loadSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-sm font-semibold text-teal-900 hover:bg-teal-50"
          >
            <FileText className="h-4 w-4" aria-hidden />
            Örnek metin getir
          </button>
        </div>

        {error && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{error}</p>
        )}

        {success && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/90 px-4 py-3 text-sm font-medium text-teal-900">
            <Sparkles className="h-5 w-5 shrink-0 text-teal-600" aria-hidden />
            AI önerisi oluşturuldu — aşağıdaki form alanlarını kontrol edip düzenleyebilirsiniz.
          </div>
        )}

        {lastDraft && (
          <div className="rounded-xl border border-slate-200/80 bg-white/80 p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Özet önizleme</p>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Başlık</dt>
                <dd className="font-medium text-slate-900">{lastDraft.title}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Kategori</dt>
                <dd className="font-medium text-slate-900">{lastDraft.category}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Proje tipi</dt>
                <dd className="font-medium text-slate-900">{lastDraft.projectType}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Çalışma modeli</dt>
                <dd className="font-medium text-slate-900">{collaborationModeLabel[lastDraft.collaborationMode]}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Eşleşme (platform)</dt>
                <dd className="font-medium text-slate-900">
                  {availabilityLabel[lastDraft.workModel]} · {workSiteLabel[lastDraft.workSite]}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Zorluk / süre</dt>
                <dd className="font-medium text-slate-900">
                  {projectDifficultyLabel[lastDraft.difficulty]} · {lastDraft.estimatedDuration}
                </dd>
              </div>
              {lastDraft.teamStructure?.length ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500">Önerilen ekip yapısı</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {lastDraft.teamStructure.map((t, i) => (
                      <span
                        key={i}
                        className="rounded-lg bg-violet-50 px-2 py-1 text-xs font-medium text-violet-900 ring-1 ring-violet-100"
                      >
                        {t.role} ×{t.requiredCount}
                      </span>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        )}
      </div>
    </div>
  )
}
