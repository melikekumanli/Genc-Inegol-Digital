import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import { ProfileSummaryCard } from '../components/ProfileSummaryCard'
import { SectionHeader } from '../components/SectionHeader'
import { MatchScoreCard } from '../components/MatchScoreCard'
import { ProjectCard } from '../components/ProjectCard'
import { EmptyState } from '../components/EmptyState'
import { StatCard } from '../components/StatCard'
import { ApplicationCard } from '../components/ApplicationCard'
import { getStudentProfileByUserId, upsertStudentProfile } from '../services/studentProfiles'
import { updateUser } from '../services/users'
import { getBusinessProfileByUserId } from '../services/businessProfiles'
import { getProjectById, getProjects } from '../services/projects'
import { getApplicationsByStudent } from '../services/applications'
import {
  calculateStudentProjectMatch,
} from '../utils/aiMatchEngine'
import type {
  MatchResult,
  Project,
  SkillEntry,
  SkillLevel,
  StudentAvailability,
  Weekday,
  WorkSiteMode,
} from '../types'
import {
  availabilityLabel,
  skillLevelLabel,
  weekdayLabel,
  workSiteLabel,
  WEEKDAY_ORDER,
} from '../utils/labels'
import { BarChart3, Briefcase, Plus, Sparkles, X } from 'lucide-react'
import { RatingPanel } from '../components/RatingPanel'
import { PublicRatingDisplay } from '../components/PublicRatingDisplay'

const LEVELS: SkillLevel[] = ['baslangic', 'orta', 'ileri', 'uzman']
const WORK_MODELS = Object.keys(availabilityLabel) as StudentAvailability[]
const WORK_SITES = Object.keys(workSiteLabel) as WorkSiteMode[]

function topSkillsFromProjects(limit: number): { name: string; count: number }[] {
  const map = new Map<string, number>()
  for (const p of getProjects()) {
    for (const s of p.requiredSkills) {
      const k = s.name
      map.set(k, (map.get(k) ?? 0) + 1)
    }
  }
  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

export function StudentDashboard() {
  const { user, refresh: refreshAuthSession } = useAuth()
  const [rev, setRev] = useState(0)
  const refresh = () => setRev((x) => x + 1)

  const profile = user ? getStudentProfileByUserId(user.id) : undefined

  const [department, setDepartment] = useState(profile?.department ?? '')
  const [classYear, setClassYear] = useState(profile?.classYear ?? 2)
  const [availabilities, setAvailabilities] = useState<StudentAvailability[]>(
    profile?.availabilities ?? ['proje-bazli'],
  )
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [portfolioSummary, setPortfolioSummary] = useState(profile?.portfolioSummary ?? '')
  const [portfolioLink, setPortfolioLink] = useState(profile?.portfolioLink ?? '')
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? [])
  const [interestDraft, setInterestDraft] = useState('')
  const [tagsStr, setTagsStr] = useState(
    profile?.previousProjectTags?.length ? profile.previousProjectTags.join(', ') : '',
  )

  const [skills, setSkills] = useState<SkillEntry[]>(profile?.skills ?? [{ name: 'React', level: 'orta' }])
  const [workSitePreference, setWorkSitePreference] = useState<WorkSiteMode>(
    profile?.workSitePreference ?? 'esnek',
  )
  const [availableDays, setAvailableDays] = useState<Weekday[]>(profile?.availableDays ?? [])
  const [saveOk, setSaveOk] = useState(false)
  const [stuPhone, setStuPhone] = useState(user?.phone ?? '')
  const [stuLinkedin, setStuLinkedin] = useState(user?.linkedin ?? '')

  useEffect(() => {
    if (!user) return
    setStuPhone(user.phone ?? '')
    setStuLinkedin(user.linkedin ?? '')
  }, [user?.id, user?.phone, user?.linkedin, rev])

  useEffect(() => {
    if (!user) return
    const p = getStudentProfileByUserId(user.id)
    if (!p) return
    setDepartment(p.department)
    setClassYear(p.classYear)
    setAvailabilities([...p.availabilities])
    setBio(p.bio)
    setPortfolioSummary(p.portfolioSummary)
    setPortfolioLink(p.portfolioLink)
    setInterests([...p.interests])
    setTagsStr(p.previousProjectTags.join(', '))
    setSkills(p.skills.length ? [...p.skills] : [{ name: '', level: 'orta' }])
    setWorkSitePreference(p.workSitePreference)
    setAvailableDays([...p.availableDays])
  }, [user?.id, rev])

  const [recommended, setRecommended] = useState<{ project: Project; match: MatchResult }[]>([])

  useEffect(() => {
    if (!profile) {
      setRecommended([])
      return
    }
    let cancelled = false
    ;(async () => {
      const active = getProjects().filter((p) => p.status === 'active')
      const rows: { project: Project; match: MatchResult }[] = []
      for (const p of active) {
        const b = getBusinessProfileByUserId(p.businessUserId)
        rows.push({ project: p, match: await calculateStudentProjectMatch(profile, p, b) })
      }
      rows.sort((a, b) => b.match.score - a.match.score)
      if (!cancelled) setRecommended(rows.slice(0, 4))
    })()
    return () => {
      cancelled = true
    }
  }, [profile, rev])

  const applications = useMemo(() => {
    if (!user) return []
    return getApplicationsByStudent(user.id).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
  }, [user, rev])

  const topSkills = useMemo(() => topSkillsFromProjects(6), [rev])

  if (!user || !profile) {
    return (
      <EmptyState
        icon={Briefcase}
        title="Öğrenci profili bulunamadı"
        description="Hesabınız öğrenci rolünde değil veya profil eksik. Lütfen destek ile iletişime geçin veya yeniden kayıt olun."
      />
    )
  }

  function saveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!profile) return
    const cleanedSkills = skills
      .map((s) => ({ ...s, name: s.name.trim() }))
      .filter((s) => s.name.length > 0)
    upsertStudentProfile({
      userId: profile.userId,
      department: department || profile.department,
      classYear: Math.min(4, Math.max(1, classYear)),
      availabilities: availabilities.length ? availabilities : profile.availabilities,
      workSitePreference,
      availableDays,
      bio: bio || profile.bio,
      portfolioSummary: portfolioSummary || profile.portfolioSummary,
      portfolioLink: portfolioLink.trim(),
      interests,
      previousProjectTags: tagsStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      skills: cleanedSkills,
    })
    updateUser(profile.userId, {
      phone: stuPhone.trim() || undefined,
      linkedin: stuLinkedin.trim() || undefined,
    })
    refreshAuthSession()
    setSaveOk(true)
    setTimeout(() => setSaveOk(false), 4000)
    refresh()
  }

  function updateSkill(i: number, patch: Partial<SkillEntry>) {
    setSkills((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)))
  }

  function addSkill() {
    setSkills((prev) => [...prev, { name: 'Yeni beceri', level: 'orta' }])
  }

  function removeSkill(i: number) {
    setSkills((prev) => prev.filter((_, idx) => idx !== i))
  }

  function toggleAvailability(key: StudentAvailability) {
    setAvailabilities((prev) => {
      if (prev.includes(key)) {
        if (prev.length <= 1) return prev
        return prev.filter((x) => x !== key)
      }
      return [...prev, key]
    })
  }

  function addInterest() {
    const t = interestDraft.trim()
    if (!t) return
    if (interests.some((i) => i.toLowerCase() === t.toLowerCase())) {
      setInterestDraft('')
      return
    }
    setInterests((prev) => [...prev, t])
    setInterestDraft('')
  }

  function removeInterest(i: number) {
    setInterests((prev) => prev.filter((_, idx) => idx !== i))
  }

  function toggleDay(d: Weekday) {
    setAvailableDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d],
    )
  }

  return (
    <div className="space-y-10">
      <ProfileSummaryCard
        title={user.name}
        subtitle={`${profile.department} · ${profile.classYear}. sınıf`}
        email={user.email}
        badge={
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900 ring-1 ring-teal-100">
            Öğrenci
          </span>
        }
      >
        <div className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 md:col-span-2">
          <p className="text-sm font-medium text-indigo-950">Herkese açık güven özeti</p>
          <p className="mt-1 text-xs text-indigo-900/80">
            İşletmeler ve ziyaretçiler aktif / tamamlanan projelerinizi bu sayfadan görebilir.
          </p>
          <Link
            to={`/profile/student/${user.id}`}
            className="mt-2 inline-flex text-sm font-semibold text-teal-800 hover:underline"
          >
            Genel profilimi görüntüle →
          </Link>
        </div>
        <div className="mb-4">
          <PublicRatingDisplay userId={user.id} variant="student" />
        </div>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={saveProfile}>
          {saveOk && (
            <div className="md:col-span-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900">
              Profil kaydedildi.
            </div>
          )}
          <div>
            <label className="text-sm font-medium text-slate-700">
              Telefon <span className="font-normal text-slate-500">(eşleşme sonrası paylaşılır)</span>
            </label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={stuPhone}
              onChange={(e) => setStuPhone(e.target.value)}
              placeholder="+90 ..."
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">
              LinkedIn <span className="font-normal text-slate-500">(isteğe bağlı)</span>
            </label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={stuLinkedin}
              onChange={(e) => setStuLinkedin(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">Bölüm</label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Sınıf</label>
            <input
              type="number"
              min={1}
              max={4}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={classYear}
              onChange={(e) => setClassYear(Number(e.target.value))}
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">
              Uygun olduğunuz çalışma modelleri (çoklu seçim)
            </label>
            <div className="mt-2 flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:grid sm:grid-cols-2">
              {WORK_MODELS.map((k) => (
                <label
                  key={k}
                  className="flex cursor-pointer items-center gap-2 text-sm text-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={availabilities.includes(k)}
                    onChange={() => toggleAvailability(k)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  {availabilityLabel[k]}
                </label>
              ))}
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">Çalışma yeri tercihi</label>
            <select
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={workSitePreference}
              onChange={(e) => setWorkSitePreference(e.target.value as WorkSiteMode)}
            >
              {WORK_SITES.map((k) => (
                <option key={k} value={k}>
                  {workSiteLabel[k]}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">Çalışabileceğiniz günler</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {WEEKDAY_ORDER.map((d) => (
                <label
                  key={d}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={availableDays.includes(d)}
                    onChange={() => toggleDay(d)}
                    className="rounded border-slate-300 text-teal-600"
                  />
                  {weekdayLabel[d]}
                </label>
              ))}
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">Beceriler</label>
            <div className="mt-2 space-y-2">
              {skills.map((s, i) => (
                <div key={i} className="flex flex-wrap gap-2">
                  <input
                    className="min-w-[120px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    value={s.name}
                    onChange={(e) => updateSkill(i, { name: e.target.value })}
                  />
                  <select
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    value={s.level}
                    onChange={(e) => updateSkill(i, { level: e.target.value as SkillLevel })}
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {skillLevelLabel[l]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeSkill(i)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    aria-label="Satırı kaldır"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addSkill}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
              >
                <Plus className="h-4 w-4" />
                Beceri ekle
              </button>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">İlgi alanları</label>
            <p className="mt-0.5 text-xs text-slate-500">Enter veya Ekle ile ekleyin.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {interests.map((it, i) => (
                <span
                  key={`${it}-${i}`}
                  className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900 ring-1 ring-teal-100"
                >
                  {it}
                  <button
                    type="button"
                    onClick={() => removeInterest(i)}
                    className="rounded-full p-0.5 hover:bg-teal-100"
                    aria-label="Kaldır"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                value={interestDraft}
                onChange={(e) => setInterestDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addInterest()
                  }
                }}
                placeholder="İlgi alanı yazın"
              />
              <button
                type="button"
                onClick={addInterest}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-100"
              >
                <Plus className="h-4 w-4" />
                Ekle
              </button>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">Önceki proje etiketleri</label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={tagsStr}
              onChange={(e) => setTagsStr(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">Portfolyo özeti</label>
            <textarea
              rows={2}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={portfolioSummary}
              onChange={(e) => setPortfolioSummary(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">Portfolyo linki</label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={portfolioLink}
              onChange={(e) => setPortfolioLink(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">Biyografi</label>
            <textarea
              rows={2}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Profili kaydet
            </button>
          </div>
        </form>
      </ProfileSummaryCard>

      <div>
        <SectionHeader
          title="Pazar özeti"
          subtitle="İlanlarda en çok talep gören beceriler (demo analiz)."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topSkills.map((s) => (
            <StatCard
              key={s.name}
              icon={BarChart3}
              label={s.name}
              value={s.count}
              hint="Bu beceri geçen ilan sayısı"
            />
          ))}
        </div>
      </div>

      <div>
        <SectionHeader
          title="Sana en uygun fırsatlar"
          subtitle="AI Match Engine ile aktif ilanlar arasından öne çıkanlar."
          action={
            <Link to="/projects" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
              Tümünü gör
            </Link>
          }
        />
        {recommended.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="Öneri yok"
            description="Aktif ilan kalmadıysa projeler sayfasından yeni ilanları kontrol edin."
          />
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {recommended.map(({ project, match }) => (
              <div key={project.id} className="flex flex-col gap-3">
                <ProjectCard project={project} matchPercent={match.score} matchLabel={match.label} />
                <MatchScoreCard match={match} compact />
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <SectionHeader title="Başvurduğum projeler" />
        {applications.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="Henüz başvuru yok"
            description="Projeler sayfasından ilanlara göz atın ve başvuru yapın."
            action={
              <Link
                to="/projects"
                className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Projeleri keşfet
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {applications.map((a) => {
              const proj = getProjectById(a.projectId)
              const bizUid = proj?.businessUserId
              return (
                <div key={a.id} className="space-y-3">
                  <ApplicationCard app={a} />
                  {a.status === 'approved' && user && bizUid && (
                    <RatingPanel
                      fromUserId={user.id}
                      toUserId={bizUid}
                      projectId={a.projectId}
                      title="İşletmeyi puanlayın (1–5)"
                      onSaved={refresh}
                    />
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
