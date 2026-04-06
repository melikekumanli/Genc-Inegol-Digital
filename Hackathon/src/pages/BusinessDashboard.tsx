import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import { ProfileSummaryCard } from '../components/ProfileSummaryCard'
import { SectionHeader } from '../components/SectionHeader'
import { TimelineStatusBadge } from '../components/TimelineStatusBadge'
import { EmptyState } from '../components/EmptyState'
import { StudentProfileModal } from '../components/StudentProfileModal'
import { PublicRatingDisplay } from '../components/PublicRatingDisplay'
import { getBusinessProfileByUserId, upsertBusinessProfile } from '../services/businessProfiles'
import {
  addProject,
  getProjectById,
  getProjects,
  removeProject,
  updateProject,
} from '../services/projects'
import { removeApplicationsForProject } from '../services/applications'
import { removeTeamMembersForProject } from '../services/projectTeamMembers'
import { removeAssignmentsForProject } from '../services/projectAssignments'
import { removeRatingsForProject } from '../services/ratings'
import { getStudentProfileByUserId } from '../services/studentProfiles'
import { getUserById, getUsers, updateUser } from '../services/users'
import { calculateStudentProjectMatch, rankCandidatesForProject } from '../utils/aiMatchEngine'
import {
  collaborationToWorkSite,
  estimateProjectBudget,
  type AiProjectDraft,
} from '../utils/aiProjectAssistant'
import { formatAiBudgetRange, formatBudget } from '../utils/projectBudget'
import type {
  CollaborationMode,
  MatchResult,
  Project,
  ProjectBudgetType,
  ProjectDifficulty,
  ProjectStatus,
  RankedCandidate,
  SkillEntry,
  SkillLevel,
  StudentAvailability,
  TeamRoleSlot,
  Weekday,
  WorkSiteMode,
} from '../types'
import {
  availabilityLabel,
  collaborationModeLabel,
  projectDifficultyLabel,
  projectStatusLabel,
  skillLevelLabel,
  weekdayLabel,
  workSiteLabel,
  WEEKDAY_ORDER,
} from '../utils/labels'
import { AiProjectAssistantPanel } from '../components/AiProjectAssistantPanel'
import { TeamStructureBuilder } from '../components/team/TeamStructureBuilder'
import { BusinessTeamApplicationsSection } from '../components/team/BusinessTeamApplicationsSection'
import { pushActivity } from '../services/activity'
import { Building2, Pencil, Plus, Shield, Sparkles, Trash2, UserCircle, X } from 'lucide-react'

const LEVELS: SkillLevel[] = ['baslangic', 'orta', 'ileri', 'uzman']
const PROJECT_STATUSES = Object.keys(projectStatusLabel) as ProjectStatus[]
const WORK_SITES = Object.keys(workSiteLabel) as WorkSiteMode[]
const COLLAB_MODES = Object.keys(collaborationModeLabel) as CollaborationMode[]
const DIFFICULTIES = Object.keys(projectDifficultyLabel) as ProjectDifficulty[]
const BUDGET_TYPE_OPTIONS: { value: ProjectBudgetType; label: string }[] = [
  { value: 'not_specified', label: 'Belirtmek istemiyorum (AI öneri kullan)' },
  { value: 'free', label: 'Ücretsiz (Deneyim projesi)' },
  { value: 'range', label: 'Ücret aralığı gir' },
  { value: 'fixed', label: 'Sabit ücret gir' },
]

export function BusinessDashboard() {
  const { user, refresh: refreshAuthSession } = useAuth()
  const [rev, setRev] = useState(0)
  const refresh = () => setRev((x) => x + 1)

  const biz = user ? getBusinessProfileByUserId(user.id) : undefined

  const [companyName, setCompanyName] = useState(biz?.companyName ?? '')
  const [sector, setSector] = useState(biz?.sector ?? '')
  const [description, setDescription] = useState(biz?.description ?? '')
  const [location, setLocation] = useState(biz?.location ?? '')
  const [contactName, setContactName] = useState(biz?.contactName ?? '')
  const [operatingDays, setOperatingDays] = useState<Weekday[]>(biz?.operatingDays ?? [])
  const [bizPhone, setBizPhone] = useState(user?.phone ?? '')
  const [bizLinkedin, setBizLinkedin] = useState(user?.linkedin ?? '')

  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [projDesc, setProjDesc] = useState('')
  const [technicalDescription, setTechnicalDescription] = useState('')
  const [category, setCategory] = useState('Web Sitesi')
  const [projectType, setProjectType] = useState('Proje bazlı')
  const [workModel, setWorkModel] = useState<StudentAvailability>('proje-bazli')
  const [collaborationMode, setCollaborationMode] = useState<CollaborationMode>('hibrit')
  const [workSite, setWorkSite] = useState<WorkSiteMode>('esnek')
  const [projectDays, setProjectDays] = useState<Weekday[]>([])
  const [duration, setDuration] = useState('6-8 hafta')
  const [reqSkills, setReqSkills] = useState<SkillEntry[]>([{ name: '', level: 'orta' }])
  const [suggestedRolesText, setSuggestedRolesText] = useState('')
  const [tagList, setTagList] = useState<string[]>([])
  const [tagDraft, setTagDraft] = useState('')
  const [difficulty, setDifficulty] = useState<ProjectDifficulty>('orta')
  const [expectedLevel, setExpectedLevel] = useState<SkillLevel>('orta')
  const [listingStatus, setListingStatus] = useState<ProjectStatus>('active')
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null)
  const [teamStructureForm, setTeamStructureForm] = useState<TeamRoleSlot[]>([])
  const [budgetType, setBudgetType] = useState<ProjectBudgetType>('not_specified')
  const [budgetMinInput, setBudgetMinInput] = useState('')
  const [budgetMaxInput, setBudgetMaxInput] = useState('')
  const [budgetFixedInput, setBudgetFixedInput] = useState('')

  const [profileModal, setProfileModal] = useState<{ userId: string; projectId: string } | null>(null)
  const [rankedByProject, setRankedByProject] = useState<Record<string, RankedCandidate[]>>({})
  const [modalMatch, setModalMatch] = useState<MatchResult | null>(null)

  const myProjects = useMemo(() => {
    if (!user) return []
    return getProjects()
      .filter((p) => p.businessUserId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [user, rev])

  const myProjectIds = myProjects.map((p) => p.id).join(',')

  const draftForBudgetEstimate = useMemo(
    () => ({
      difficulty,
      duration,
      expectedLevel,
      teamStructure:
        teamStructureForm.length > 0
          ? teamStructureForm
              .map((r) => ({
                role: r.role.trim(),
                requiredCount: Math.max(1, r.requiredCount),
              }))
              .filter((r) => r.role.length > 0)
          : undefined,
      maxTeamSize:
        teamStructureForm.length > 0
          ? teamStructureForm.reduce((s, r) => s + Math.max(1, r.requiredCount), 0)
          : undefined,
    }),
    [difficulty, duration, expectedLevel, teamStructureForm],
  )

  const liveAiBudget = useMemo(
    () => estimateProjectBudget(draftForBudgetEstimate),
    [draftForBudgetEstimate],
  )

  useEffect(() => {
    if (!user) return
    setBizPhone(user.phone ?? '')
    setBizLinkedin(user.linkedin ?? '')
  }, [user?.id, user?.phone, user?.linkedin, rev])

  useEffect(() => {
    if (!user || !biz || !myProjectIds) {
      setRankedByProject({})
      return
    }
    let cancelled = false
    ;(async () => {
      const out: Record<string, RankedCandidate[]> = {}
      for (const project of myProjects) {
        const students = getUsers()
          .filter((u) => u.role === 'student')
          .map((u) => {
            const sp = getStudentProfileByUserId(u.id)
            return sp ? { userId: u.id, studentProfile: sp, user: u } : null
          })
          .filter(Boolean) as {
          userId: string
          studentProfile: NonNullable<ReturnType<typeof getStudentProfileByUserId>>
          user: NonNullable<ReturnType<typeof getUserById>>
        }[]
        const b = getBusinessProfileByUserId(project.businessUserId)
        const ranked = await rankCandidatesForProject(project, students, b)
        out[project.id] = ranked.slice(0, 5)
      }
      if (!cancelled) setRankedByProject(out)
    })()
    return () => {
      cancelled = true
    }
  }, [user, biz, myProjectIds, rev])

  useEffect(() => {
    if (!profileModal) {
      setModalMatch(null)
      return
    }
    const u = getUserById(profileModal.userId)
    const sp = getStudentProfileByUserId(profileModal.userId)
    const pr = getProjectById(profileModal.projectId)
    const bz = pr ? getBusinessProfileByUserId(pr.businessUserId) : undefined
    if (!u || !sp || !pr) {
      setModalMatch(null)
      return
    }
    let cancelled = false
    calculateStudentProjectMatch(sp, pr, bz).then((m) => {
      if (!cancelled) setModalMatch(m)
    })
    return () => {
      cancelled = true
    }
  }, [profileModal, rev])

  if (!user || !biz) {
    return (
      <EmptyState
        icon={Building2}
        title="İşletme profili yok"
        description="Bu hesap işletme rolünde değil veya profil eksik."
      />
    )
  }

  function toggleOpDay(d: Weekday) {
    setOperatingDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d],
    )
  }

  function toggleProjDay(d: Weekday) {
    setProjectDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d],
    )
  }

  function saveBiz(e: React.FormEvent) {
    e.preventDefault()
    if (!biz || !user) return
    upsertBusinessProfile({
      userId: biz.userId,
      companyName: companyName || biz.companyName,
      sector: sector || biz.sector,
      description: description || biz.description,
      location: location || biz.location,
      contactName: contactName || biz.contactName,
      operatingDays,
    })
    updateUser(user.id, {
      phone: bizPhone.trim() || undefined,
      linkedin: bizLinkedin.trim() || undefined,
    })
    refreshAuthSession()
    refresh()
  }

  function addTag() {
    const t = tagDraft.trim()
    if (!t || tagList.some((x) => x.toLowerCase() === t.toLowerCase())) {
      setTagDraft('')
      return
    }
    setTagList((prev) => [...prev, t])
    setTagDraft('')
  }

  function updateReqSkill(i: number, patch: Partial<SkillEntry>) {
    setReqSkills((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)))
  }

  function addReqSkillRow() {
    setReqSkills((prev) => [...prev, { name: '', level: 'orta' }])
  }

  function removeReqSkillRow(i: number) {
    setReqSkills((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== i)))
  }

  function applyAiDraft(d: AiProjectDraft) {
    setTitle(d.title)
    setSummary(d.summary)
    setProjDesc(d.description)
    setTechnicalDescription(d.technicalDescription)
    setCategory(d.category)
    setProjectType(d.projectType)
    setWorkModel(d.workModel)
    setCollaborationMode(d.collaborationMode)
    setWorkSite(d.workSite)
    setReqSkills(d.requiredSkills.length ? d.requiredSkills : [{ name: '', level: 'orta' }])
    setTagList(d.tags)
    setDuration(d.estimatedDuration)
    setExpectedLevel(d.expectedLevel)
    setDifficulty(d.difficulty)
    setSuggestedRolesText(d.suggestedRoles.join('\n'))
    setTeamStructureForm(d.teamStructure?.length ? [...d.teamStructure] : [])
  }

  function onCollaborationChange(mode: CollaborationMode) {
    setCollaborationMode(mode)
    setWorkSite(collaborationToWorkSite(mode))
  }

  function resetProjeForm() {
    setEditingProjectId(null)
    setListingStatus('active')
    setTitle('')
    setSummary('')
    setProjDesc('')
    setTechnicalDescription('')
    setSuggestedRolesText('')
    setTeamStructureForm([])
    setTagList([])
    setTagDraft('')
    setReqSkills([{ name: '', level: 'orta' }])
    setProjectDays([])
    setDifficulty('orta')
    setCollaborationMode('hibrit')
    setWorkSite('esnek')
    setWorkModel('proje-bazli')
    setCategory('Web Sitesi')
    setProjectType('Proje bazlı')
    setDuration('6-8 hafta')
    setExpectedLevel('orta')
    setBudgetType('not_specified')
    setBudgetMinInput('')
    setBudgetMaxInput('')
    setBudgetFixedInput('')
  }

  function loadProjectForEdit(p: Project) {
    if (!user || p.businessUserId !== user.id) return
    setEditingProjectId(p.id)
    setListingStatus(p.status)
    setTitle(p.title)
    setSummary(p.summary || p.title)
    setProjDesc(p.description)
    setTechnicalDescription(
      p.technicalDescription ||
        'Teknik kapsam ilan oluşturulduktan sonra aday ile netleştirilebilir.',
    )
    setCategory(p.category)
    setProjectType(p.projectType)
    setWorkModel(p.workModel)
    setCollaborationMode(p.collaborationMode)
    setWorkSite(p.workSite)
    setProjectDays([...p.projectDays])
    setDuration(p.duration)
    setReqSkills(p.requiredSkills.length ? p.requiredSkills.map((s) => ({ ...s })) : [{ name: '', level: 'orta' }])
    setTagList([...p.tags])
    setExpectedLevel(p.expectedLevel)
    setDifficulty(p.difficulty)
    setSuggestedRolesText(p.suggestedRoles.join('\n'))
    setTeamStructureForm(p.teamStructure ? [...p.teamStructure] : [])
    setBudgetType(p.budgetType ?? 'not_specified')
    setBudgetMinInput(p.budgetMin != null ? String(p.budgetMin) : '')
    setBudgetMaxInput(p.budgetMax != null ? String(p.budgetMax) : '')
    setBudgetFixedInput(p.budgetFixed != null ? String(p.budgetFixed) : '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleRemoveProject(projectId: string) {
    if (!user) return
    const p = getProjectById(projectId)
    if (!p || p.businessUserId !== user.id) return
    if (
      !window.confirm(
        `“${p.title}” ilanını kalıcı olarak kaldırmak istiyor musunuz? Bu ilana ait başvurular, atamalar ve proje puanları da silinir.`,
      )
    ) {
      return
    }
    removeApplicationsForProject(projectId)
    removeTeamMembersForProject(projectId)
    removeAssignmentsForProject(projectId)
    removeRatingsForProject(projectId)
    removeProject(projectId)
    if (editingProjectId === projectId) resetProjeForm()
    pushActivity(`“${p.title}” ilanı kaldırıldı.`, 'project')
    refresh()
  }

  function submitProjectForm(e: React.FormEvent) {
    e.preventDefault()
    if (!user || !title.trim()) return
    const cleanedSkills = reqSkills
      .map((s) => ({ name: s.name.trim(), level: s.level }))
      .filter((s) => s.name.length > 0)
    if (!cleanedSkills.length) return
    const suggestedRoles = suggestedRolesText
      .split(/\n/)
      .map((s) => s.trim())
      .filter(Boolean)
    const cleanedTeam = teamStructureForm
      .map((r) => ({
        role: r.role.trim(),
        requiredCount: Math.max(1, r.requiredCount),
      }))
      .filter((r) => r.role.length > 0)
    const teamStructure = cleanedTeam.length > 0 ? cleanedTeam : undefined
    const maxTeamSize =
      teamStructure?.reduce((s, r) => s + r.requiredCount, 0) ?? undefined
    const common = {
      title: title.trim(),
      summary: summary.trim() || title.trim(),
      description: projDesc.trim() || 'Açıklama eklenecek.',
      technicalDescription:
        technicalDescription.trim() ||
        'Teknik kapsam ilan oluşturulduktan sonra aday ile netleştirilebilir.',
      category,
      projectType,
      workModel,
      requiredSkills: cleanedSkills,
      tags: tagList,
      duration,
      expectedLevel,
      workSite,
      projectDays,
      collaborationMode,
      suggestedRoles,
      teamStructure,
      maxTeamSize,
      difficulty,
    }

    const aiBand = estimateProjectBudget(common)
    let budgetMin: number | undefined
    let budgetMax: number | undefined
    let budgetFixed: number | undefined
    if (budgetType === 'range') {
      const mn = Number(budgetMinInput.replace(',', '.'))
      const mx = Number(budgetMaxInput.replace(',', '.'))
      if (!Number.isFinite(mn) || !Number.isFinite(mx) || mn < 0 || mx < 0) {
        window.alert('Geçerli bir ücret aralığı girin (min / max, TL).')
        return
      }
      budgetMin = Math.round(mn)
      budgetMax = Math.round(mx)
    }
    if (budgetType === 'fixed') {
      const fx = Number(budgetFixedInput.replace(',', '.'))
      if (!Number.isFinite(fx) || fx < 0) {
        window.alert('Geçerli bir sabit ücret girin (TL).')
        return
      }
      budgetFixed = Math.round(fx)
    }

    const budgetPayload = {
      budgetType,
      aiSuggestedMin: aiBand.min,
      aiSuggestedMax: aiBand.max,
      budgetMin: budgetType === 'range' ? budgetMin : undefined,
      budgetMax: budgetType === 'range' ? budgetMax : undefined,
      budgetFixed: budgetType === 'fixed' ? budgetFixed : undefined,
    }

    if (editingProjectId) {
      const existing = getProjectById(editingProjectId)
      if (!existing || existing.businessUserId !== user.id) return
      updateProject(editingProjectId, { ...common, ...budgetPayload, status: listingStatus })
      pushActivity(`“${common.title}” ilanı güncellendi.`, 'project')
    } else {
      const p: Project = {
        id: `proj-${Date.now()}`,
        businessUserId: user.id,
        ...common,
        ...budgetPayload,
        status: 'active',
        createdAt: new Date().toISOString(),
      }
      addProject(p)
      pushActivity(`“${p.title}” ilanı yayına alındı (üniversite onayı gerekmez).`, 'project')
    }
    resetProjeForm()
    refresh()
  }

  const modalData = useMemo(() => {
    if (!profileModal) return null
    const u = getUserById(profileModal.userId)
    const sp = getStudentProfileByUserId(profileModal.userId)
    const pr = getProjectById(profileModal.projectId)
    if (!u || !sp || !pr) return null
    return { u, sp, pr }
  }, [profileModal])

  return (
    <div className="space-y-10">
      {modalData && (
        <StudentProfileModal
          user={modalData.u}
          profile={modalData.sp}
          match={modalMatch}
          onClose={() => setProfileModal(null)}
        />
      )}

      <ProfileSummaryCard
        title={biz.companyName}
        subtitle={`${biz.sector} · ${biz.location}`}
        email={user.email}
        badge={
          <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
            İşletme
          </span>
        }
      >
        <div className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 md:col-span-2">
          <p className="text-sm font-medium text-indigo-950">Herkese açık işletme geçmişi</p>
          <p className="mt-1 text-xs text-indigo-900/80">
            Öğrenciler ve ziyaretçiler proje istatistiklerinizi ve çalışma geçmişinizi buradan inceleyebilir.
          </p>
          <Link
            to={`/profile/business/${user.id}`}
            className="mt-2 inline-flex text-sm font-semibold text-teal-800 hover:underline"
          >
            Genel işletme profilini görüntüle →
          </Link>
        </div>
        <div className="mb-4">
          <PublicRatingDisplay userId={user.id} variant="business" />
        </div>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={saveBiz}>
          <div>
            <label className="text-sm font-medium text-slate-700">Şirket ünvanı</label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Sektör</label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">Açıklama</label>
            <textarea
              rows={2}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Konum</label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Yetkili</label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Telefon (eşleşme sonrası)</label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={bizPhone}
              onChange={(e) => setBizPhone(e.target.value)}
              placeholder="Onaylı adaylar görebilir"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">LinkedIn (eşleşme sonrası)</label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={bizLinkedin}
              onChange={(e) => setBizLinkedin(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-slate-700">
              Çalıştırmak / görüşmek istediğiniz günler
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {WEEKDAY_ORDER.map((d) => (
                <label
                  key={d}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={operatingDays.includes(d)}
                    onChange={() => toggleOpDay(d)}
                    className="rounded border-slate-300 text-teal-600"
                  />
                  {weekdayLabel[d]}
                </label>
              ))}
            </div>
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

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <SectionHeader
            title={editingProjectId ? 'İlanı düzenle' : 'Yeni proje ilanı'}
            subtitle={
              editingProjectId
                ? 'Alanları güncelleyip kaydedin; ilan durumunu (aktif, taslak vb.) değiştirebilirsiniz.'
                : 'İlan doğrudan aktif olur; üniversite onayı beklenmez.'
            }
            action={
              editingProjectId ? (
                <button
                  type="button"
                  onClick={resetProjeForm}
                  className="text-sm font-semibold text-slate-600 hover:text-slate-900"
                >
                  Düzenlemeyi iptal et
                </button>
              ) : undefined
            }
          />
          <div className="mb-6">
            <AiProjectAssistantPanel onApplyDraft={applyAiDraft} />
          </div>
          <form className="space-y-3" onSubmit={submitProjectForm}>
            <input
              required
              placeholder="Proje başlığı"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div>
              <label className="text-xs font-semibold text-slate-600">Kısa özet</label>
              <textarea
                rows={2}
                placeholder="1–2 cümlelik iş odaklı özet"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Detaylı açıklama</label>
              <textarea
                rows={4}
                placeholder="İş ihtiyacını anlatan açıklama"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Teknik açıklama</label>
              <textarea
                rows={5}
                placeholder="Teknik gereksinim özeti (adaylar için)"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                value={technicalDescription}
                onChange={(e) => setTechnicalDescription(e.target.value)}
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Proje kategorisi"
              />
              <input
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
                placeholder="Proje tipi (ör. Proje bazlı, Mikro-staj)"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div>
                <label className="text-xs font-medium text-slate-600">Öğrenci çalışma modeli</label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={workModel}
                  onChange={(e) => setWorkModel(e.target.value as StudentAvailability)}
                >
                  {(Object.keys(availabilityLabel) as StudentAvailability[]).map((k) => (
                    <option key={k} value={k}>
                      {availabilityLabel[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Çalışma modeli (iş birliği)</label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={collaborationMode}
                  onChange={(e) => onCollaborationChange(e.target.value as CollaborationMode)}
                >
                  {COLLAB_MODES.map((k) => (
                    <option key={k} value={k}>
                      {collaborationModeLabel[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Yer / uzaktan (platform)</label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={workSite}
                  onChange={(e) => setWorkSite(e.target.value as WorkSiteMode)}
                >
                  {WORK_SITES.map((k) => (
                    <option key={k} value={k}>
                      {workSiteLabel[k]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Projede çalışılacak günler</label>
              <div className="mt-1 flex flex-wrap gap-2">
                {WEEKDAY_ORDER.map((d) => (
                  <label
                    key={d}
                    className="flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={projectDays.includes(d)}
                      onChange={() => toggleProjDay(d)}
                      className="rounded border-slate-300 text-teal-600"
                    />
                    {weekdayLabel[d]}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-slate-600">Tahmini teslim süresi</label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Örn. 1-2 ay"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Tahmini zorluk</label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as ProjectDifficulty)}
                >
                  {DIFFICULTIES.map((k) => (
                    <option key={k} value={k}>
                      {projectDifficultyLabel[k]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className={`rounded-2xl border px-4 py-4 ${
                budgetType === 'not_specified'
                  ? 'border-amber-200 bg-gradient-to-br from-amber-50/90 to-white ring-1 ring-amber-100'
                  : 'border-slate-200 bg-slate-50/40'
              }`}
            >
              <div className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">Ücret bilgisi</p>
                  <p className="mt-1 text-xs text-slate-600">
                    Zorunlu değildir. Belirtmezseniz adaylara yalnızca AI tahmini gösterilir; siz yine de aralığı
                    formdan netleştirebilirsiniz.
                  </p>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {BUDGET_TYPE_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="flex cursor-pointer items-start gap-2 rounded-xl border border-transparent px-2 py-1.5 text-sm hover:bg-white/80"
                  >
                    <input
                      type="radio"
                      name="budgetType"
                      className="mt-1 border-slate-300 text-teal-600"
                      checked={budgetType === opt.value}
                      onChange={() => setBudgetType(opt.value)}
                    />
                    <span className="text-slate-800">{opt.label}</span>
                  </label>
                ))}
              </div>
              <div
                className={`mt-4 rounded-xl border px-3 py-3 text-sm ${
                  budgetType === 'not_specified'
                    ? 'border-amber-200 bg-white/90 text-amber-950'
                    : 'border-slate-200 bg-white text-slate-800'
                }`}
              >
                <p className="font-semibold">
                  AI önerisi: {formatAiBudgetRange(liveAiBudget.min, liveAiBudget.max)} TL
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Bu tahmin proje zorluğu, süresi, beklenen seviye ve ekip ihtiyacına göre oluşturulmuştur.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBudgetType('range')
                    setBudgetMinInput(String(liveAiBudget.min))
                    setBudgetMaxInput(String(liveAiBudget.max))
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  AI önerisini kullan
                </button>
              </div>
              {budgetType === 'range' && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-slate-600">Minimum (TL)</label>
                    <input
                      type="number"
                      min={0}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      value={budgetMinInput}
                      onChange={(e) => setBudgetMinInput(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">Maksimum (TL)</label>
                    <input
                      type="number"
                      min={0}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      value={budgetMaxInput}
                      onChange={(e) => setBudgetMaxInput(e.target.value)}
                    />
                  </div>
                </div>
              )}
              {budgetType === 'fixed' && (
                <div className="mt-3">
                  <label className="text-xs font-medium text-slate-600">Sabit ücret (TL)</label>
                  <input
                    type="number"
                    min={0}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    value={budgetFixedInput}
                    onChange={(e) => setBudgetFixedInput(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden />
              <span>
                Güvenliğiniz için iletişim bilgileri yalnızca karşılıklı onay (işletme tarafından başvuru onayı)
                sonrası paylaşılır.
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Önerilen roller (satır başına bir rol)</label>
              <textarea
                rows={3}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                value={suggestedRolesText}
                onChange={(e) => setSuggestedRolesText(e.target.value)}
                placeholder={'Frontend Geliştirici\nUI/UX Tasarımcı'}
              />
            </div>
            <div className="mt-2">
              <TeamStructureBuilder value={teamStructureForm} onChange={setTeamStructureForm} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Gerekli beceriler</label>
              <div className="mt-1 space-y-2">
                {reqSkills.map((s, i) => (
                  <div key={i} className="flex flex-wrap gap-2">
                    <input
                      placeholder="Beceri adı"
                      className="min-w-[100px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      value={s.name}
                      onChange={(e) => updateReqSkill(i, { name: e.target.value })}
                    />
                    <select
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      value={s.level}
                      onChange={(e) => updateReqSkill(i, { level: e.target.value as SkillLevel })}
                    >
                      {LEVELS.map((l) => (
                        <option key={l} value={l}>
                          {skillLevelLabel[l]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => removeReqSkillRow(i)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-red-50"
                      aria-label="Kaldır"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addReqSkillRow}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700"
                >
                  <Plus className="h-4 w-4" />
                  Beceri ekle
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Etiketler</label>
              <div className="mt-1 flex flex-wrap gap-2">
                {tagList.map((t, i) => (
                  <span
                    key={`${t}-${i}`}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium"
                  >
                    {t}
                    <button type="button" onClick={() => setTagList((p) => p.filter((_, j) => j !== i))}>
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addTag()
                    }
                  }}
                  placeholder="Etiket"
                />
                <button
                  type="button"
                  onClick={addTag}
                  className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-800"
                >
                  Ekle
                </button>
              </div>
            </div>
            <select
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={expectedLevel}
              onChange={(e) => setExpectedLevel(e.target.value as SkillLevel)}
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  Beklenen genel seviye: {skillLevelLabel[l]}
                </option>
              ))}
            </select>
            {editingProjectId && (
              <div>
                <label className="text-xs font-semibold text-slate-600">İlan durumu</label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={listingStatus}
                  onChange={(e) => setListingStatus(e.target.value as ProjectStatus)}
                >
                  {PROJECT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {projectStatusLabel[st]}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              {editingProjectId ? 'Değişiklikleri kaydet' : 'İlanı oluştur (aktif)'}
            </button>
          </form>
        </div>

        <div className="space-y-4">
          <SectionHeader title="Açtığım ilanlar" />
          {myProjects.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="Henüz ilan yok"
              description="Soldaki formdan yeni bir ilan oluşturun."
            />
          ) : (
            <ul className="space-y-3">
              {myProjects.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">{p.title}</p>
                    <TimelineStatusBadge status={p.status} />
                    <p className="mt-1 text-xs font-medium text-slate-600">{formatBudget(p)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadProjectForEdit(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                      Düzenle
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveProject(p.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Kaldır
                    </button>
                    <Link
                      to={`/projects/${p.id}`}
                      className="text-sm font-semibold text-teal-700 hover:text-teal-900"
                    >
                      Detay
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div>
        <SectionHeader
          title="En uygun adaylar (AI sıralı)"
          subtitle="Her ilan için öğrenci havuzundan ilk 5 aday; profil için butona tıklayın."
        />
        <div className="space-y-8">
          {myProjects.map((project) => {
            const ranked = rankedByProject[project.id] ?? []
            return (
              <div key={project.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="font-display font-semibold text-slate-900">{project.title}</p>
                <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {ranked.map((c) => (
                    <div key={c.userId} className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
                      <Link
                        to={`/profile/student/${c.userId}`}
                        className="font-semibold text-slate-900 hover:text-teal-800 hover:underline"
                      >
                        {c.user.name}
                      </Link>
                      <p className="text-xs text-slate-500">{c.studentProfile.department}</p>
                      <p className="mt-2 text-sm font-bold text-teal-800">%{c.match.score} uyum</p>
                      <p className="text-xs text-slate-600">{c.match.label}</p>
                      <button
                        type="button"
                        onClick={() => setProfileModal({ userId: c.userId, projectId: project.id })}
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-teal-200 bg-white py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                      >
                        <UserCircle className="h-4 w-4" />
                        Profili gör
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div>
        <BusinessTeamApplicationsSection businessUserId={user.id} rev={rev} refresh={refresh} />
      </div>
    </div>
  )
}
