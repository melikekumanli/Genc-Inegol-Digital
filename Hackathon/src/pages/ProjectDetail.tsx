import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { TimelineStatusBadge } from '../components/TimelineStatusBadge'
import { MatchScoreCard } from '../components/MatchScoreCard'
import {
  applicationStatusLabel,
  availabilityLabel,
  collaborationModeLabel,
  projectDifficultyLabel,
  skillLevelLabel,
  weekdayLabel,
  workSiteLabel,
  WEEKDAY_ORDER,
} from '../utils/labels'
import { getProjectById } from '../services/projects'
import { getBusinessProfileByUserId } from '../services/businessProfiles'
import { useAuth } from '../hooks/AuthContext'
import { getStudentProfileByUserId } from '../services/studentProfiles'
import type { MatchResult } from '../types'
import { calculateStudentProjectMatch } from '../utils/aiMatchEngine'
import {
  addApplication,
  hasApplication,
  getApplicationsByStudent,
} from '../services/applications'
import { pushActivity } from '../services/activity'
import { BrainCircuit, Building2, ChevronLeft, Link2, Mail, Phone, Shield, Users } from 'lucide-react'
import { getUserById } from '../services/users'
import { canViewContact } from '../services/contactVisibility'
import {
  budgetDisplayTone,
  formatAiBudgetRange,
  formatBudget,
  resolvedAiBudget,
} from '../utils/projectBudget'
import { expandTeamSlots, isTeamProject, slotLabel, totalRequiredTeamMembers } from '../utils/teamProject'
import { ProjectTeamSection } from '../components/team/ProjectTeamSection'
import { PublicRatingDisplay } from '../components/PublicRatingDisplay'

export function ProjectDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const project = id ? getProjectById(id) : undefined
  const biz = project ? getBusinessProfileByUserId(project.businessUserId) : undefined
  const studentProfile = user?.role === 'student' ? getStudentProfileByUserId(user.id) : undefined

  const [match, setMatch] = useState<MatchResult | null>(null)

  useEffect(() => {
    if (!project || !studentProfile) {
      setMatch(null)
      return
    }
    let cancelled = false
    calculateStudentProjectMatch(studentProfile, project, biz).then((m) => {
      if (!cancelled) setMatch(m)
    })
    return () => {
      cancelled = true
    }
  }, [project, studentProfile, biz])

  const [note, setNote] = useState('')
  const [msg, setMsg] = useState('')
  const [applySlotKey, setApplySlotKey] = useState('')

  const applySlots = useMemo(() => (project ? expandTeamSlots(project) : []), [project])

  useEffect(() => {
    setApplySlotKey(applySlots[0]?.slotKey ?? '')
  }, [project?.id, applySlots])

  const apply = useCallback(async () => {
    if (!project) return
    if (!user || user.role !== 'student') {
      nav('/login')
      return
    }
    const sp = getStudentProfileByUserId(user.id)
    if (!sp) {
      setMsg('Önce öğrenci profilinizi tamamlayın.')
      return
    }
    if (hasApplication(user.id, project.id)) {
      setMsg('Bu projeye zaten başvurdunuz.')
      return
    }
    if (project.status !== 'active') {
      setMsg('Bu ilan şu an başvuruya kapalı.')
      return
    }
    const bz = getBusinessProfileByUserId(project.businessUserId)
    const m = await calculateStudentProjectMatch(sp, project, bz)
    const slot = applySlots.find((s) => s.slotKey === applySlotKey) ?? applySlots[0]
    if (!slot) {
      setMsg('Pozisyon seçilemedi; sayfayı yenileyin.')
      return
    }
    addApplication({
      id: `app-${Date.now()}`,
      projectId: project.id,
      studentUserId: user.id,
      coverNote: note.trim() || 'Platform üzerinden başvuru.',
      aiScore: m.score,
      aiLabel: m.label,
      aiReasons: m.reasons,
      status: 'awaiting_university',
      createdAt: new Date().toISOString(),
      appliedRole: slot.role,
      appliedSlotKey: applySlots.length > 1 ? slot.slotKey : undefined,
    })
    pushActivity(`${user.name}, “${project.title}” ilanına başvurdu.`, 'application')
    setMsg(
      'Başvurunuz kaydedildi. Önce üniversite onayından geçecek; onay sonrası işletmeye iletilecek.',
    )
    setNote('')
  }, [user, nav, project, applySlotKey, applySlots, note])

  if (!project) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="font-medium text-slate-700">Proje bulunamadı.</p>
        <Link to="/projects" className="mt-4 inline-block text-teal-700">
          Projeler listesine dön
        </Link>
      </div>
    )
  }

  const currentProject = project

  const already =
    user?.role === 'student' && hasApplication(user.id, currentProject.id)
      ? getApplicationsByStudent(user.id).find((a) => a.projectId === currentProject.id)
      : undefined

  const businessAccount = currentProject ? getUserById(currentProject.businessUserId) : undefined
  const showBusinessContact =
    !!user &&
    !!already &&
    canViewContact(user, already) &&
    !!businessAccount

  const budgetTone = budgetDisplayTone(currentProject)
  const budgetBadgeClass =
    budgetTone === 'free'
      ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200'
      : budgetTone === 'paid'
        ? 'bg-sky-50 text-sky-900 ring-1 ring-sky-200'
        : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
  const aiBudget = resolvedAiBudget(currentProject)

  return (
    <div className="space-y-8">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
      >
        <ChevronLeft className="h-4 w-4" />
        Projeler
      </Link>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <TimelineStatusBadge status={project.status} />
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                {project.category}
              </span>
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 md:text-3xl">
              {project.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${budgetBadgeClass}`}
              >
                {formatBudget(project)}
              </span>
              <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-900 ring-1 ring-violet-100">
                AI önerilen bütçe: {formatAiBudgetRange(aiBudget.min, aiBudget.max)} TL
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-600">
              <Building2 className="h-4 w-4 shrink-0" aria-hidden />
              <Link
                to={`/profile/business/${project.businessUserId}`}
                className="font-medium text-teal-800 hover:underline"
              >
                {biz?.companyName ?? 'İşletme'}
              </Link>
              <PublicRatingDisplay userId={project.businessUserId} variant="business" compact />
              <span className="text-slate-300">|</span>
              {availabilityLabel[project.workModel]}
              <span className="text-slate-300">|</span>
              {workSiteLabel[project.workSite]}
              <span className="text-slate-300">|</span>
              {collaborationModeLabel[project.collaborationMode]}
              <span className="text-slate-300">|</span>
              {projectDifficultyLabel[project.difficulty]}
              <span className="text-slate-300">|</span>
              {project.duration}
            </div>
            {project.projectDays.length > 0 && (
              <p className="mt-2 text-sm text-slate-600">
                Tercih edilen çalışma günleri:{' '}
                {WEEKDAY_ORDER.filter((d) => project.projectDays.includes(d))
                  .map((d) => weekdayLabel[d])
                  .join(', ')}
              </p>
            )}
            {project.summary && (
              <p className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm font-medium leading-relaxed text-slate-800">
                {project.summary}
              </p>
            )}
            <p className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {project.description}
            </p>

            {project.technicalDescription && (
              <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
                <h2 className="font-display text-lg font-semibold text-slate-900">Teknik açıklama</h2>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {project.technicalDescription}
                </p>
              </div>
            )}

            {project.suggestedRoles.length > 0 && (
              <div className="mt-8">
                <h2 className="font-display text-lg font-semibold text-slate-900">Önerilen roller</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {project.suggestedRoles.map((r) => (
                    <li
                      key={r}
                      className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-900 ring-1 ring-indigo-100"
                    >
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {isTeamProject(currentProject) && (
              <div className="mt-8 rounded-2xl border border-violet-100 bg-violet-50/40 p-5 ring-1 ring-violet-100/60">
                <p className="flex items-center gap-2 text-sm font-bold text-violet-900">
                  <Users className="h-5 w-5" aria-hidden />
                  Ekip ile yürütülecek proje
                </p>
                <p className="mt-1 text-sm text-violet-950/90">
                  Bu ilan <strong>{totalRequiredTeamMembers(currentProject)} kişilik</strong> ekip için açıldı.
                  Başvuruda hangi pozisyon için geldiğinizi seçin.
                </p>
              </div>
            )}

            <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-display text-lg font-semibold text-slate-900">Proje ekibi</h2>
              <p className="mt-1 text-sm text-slate-600">
                Onaylanan öğrenciler ve rolleri. Henüz kimse atanmadıysa alan boş kalır.
              </p>
              <div className="mt-4">
                <ProjectTeamSection project={currentProject} />
              </div>
            </div>

            <div className="mt-8">
              <h2 className="font-display text-lg font-semibold text-slate-900">Gerekli beceriler</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {project.requiredSkills.map((s) => (
                  <li
                    key={s.name}
                    className="rounded-xl bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-900 ring-1 ring-teal-100"
                  >
                    {s.name} · {skillLevelLabel[s.level]}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6">
              <p className="text-sm font-medium text-slate-700">
                Beklenen genel seviye:{' '}
                <span className="text-teal-800">{skillLevelLabel[project.expectedLevel]}</span>
              </p>
              <p className="mt-2 text-sm text-slate-600">Proje tipi: {project.projectType}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {project.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-6 ring-1 ring-indigo-100">
            <p className="flex items-center gap-2 text-sm font-semibold text-indigo-900">
              <BrainCircuit className="h-5 w-5" />
              AI öneri notu
            </p>
            <p className="mt-2 text-sm leading-relaxed text-indigo-950/90">
              Bu ilan, beceri seti net tanımlı ve teslim süresi gerçekçi görünüyor. Öğrenci tarafında çalışma modeli
              uyumu ve portfolyo etiketleri skoru belirgin şekilde etkiler.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-sm">
            <p className="flex items-center gap-2 font-semibold text-slate-900">
              <Shield className="h-4 w-4 text-slate-500" aria-hidden />
              Güvenli iletişim
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Güvenliğiniz için iletişim bilgileri yalnızca karşılıklı onay sonrası paylaşılır (üniversite ve işletme
              onayından sonra işletme başvurunuzu onayladığında).
            </p>
          </div>

          {user?.role === 'student' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="font-display text-sm font-semibold text-slate-900">İşletme iletişimi</h2>
              {showBusinessContact && businessAccount ? (
                <div className="mt-3 space-y-2 rounded-xl border border-teal-100 bg-teal-50/50 px-3 py-3 text-sm">
                  <p className="text-xs font-semibold text-teal-900">Onaylı eşleşme — iletişim açık</p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 shrink-0 text-teal-700" aria-hidden />
                    <a href={`mailto:${businessAccount.email}`} className="font-medium text-teal-800 underline">
                      {businessAccount.email}
                    </a>
                  </p>
                  {businessAccount.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0 text-teal-700" aria-hidden />
                      <a href={`tel:${businessAccount.phone.replace(/\s/g, '')}`} className="font-medium">
                        {businessAccount.phone}
                      </a>
                    </p>
                  )}
                  {businessAccount.linkedin && (
                    <p className="flex items-center gap-2">
                      <Link2 className="h-4 w-4 shrink-0 text-teal-700" aria-hidden />
                      <a
                        href={businessAccount.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-teal-800 underline"
                      >
                        LinkedIn
                      </a>
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-600">
                  İletişim bilgileri eşleşme sonrası açılır. Başvurunuz onaylandığında e-posta, telefon ve LinkedIn
                  burada görünür.
                </p>
              )}
            </div>
          )}

          {match && <MatchScoreCard match={match} title="Senin uyum skorun" />}

          {user?.role === 'student' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-display text-lg font-semibold text-slate-900">Başvuru</h2>
              <p className="mt-1 text-sm text-slate-600">Kısa bir not ekleyebilirsiniz.</p>
              {already ? (
                <p className="text-sm text-slate-600">
                  Başvuru durumu:{' '}
                  <strong>{applicationStatusLabel[already.status]}</strong> — AI skoru %{already.aiScore}
                  {already.appliedRole && (
                    <span className="mt-2 block text-violet-800">
                      Başvurulan pozisyon: <strong>{already.appliedRole}</strong>
                    </span>
                  )}
                </p>
              ) : (
                <>
                  {(applySlots.length > 1 || applySlots[0]?.slotKey !== 'legacy') && (
                    <div className="mb-3">
                      <label className="text-sm font-medium text-slate-700">Başvuru pozisyonu</label>
                      {applySlots.length > 1 ? (
                        <select
                          className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          value={applySlotKey}
                          onChange={(e) => setApplySlotKey(e.target.value)}
                        >
                          {applySlots.map((s) => (
                            <option key={s.slotKey} value={s.slotKey}>
                              {slotLabel(s, currentProject)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <p className="mt-1 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">
                          {applySlots[0]?.role}
                        </p>
                      )}
                    </div>
                  )}
                  <textarea
                    rows={4}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    placeholder="Kendinizi ve ilgili deneyiminizi özetleyin..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                  {msg && <p className="mt-2 text-sm text-teal-800">{msg}</p>}
                  <button
                    type="button"
                    onClick={apply}
                    disabled={project.status !== 'active'}
                    className="mt-4 w-full rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Başvur
                  </button>
                  {project.status !== 'active' && (
                    <p className="mt-2 text-xs text-slate-500">
                      Yalnızca aktif ilanlara başvurulabilir.
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {!user && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm">
              Başvurmak için{' '}
              <Link to="/login" className="font-semibold text-teal-700">
                giriş yapın
              </Link>
              .
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
