import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApplicationStatusBadge } from '../TimelineStatusBadge'
import { MatchScoreCard } from '../MatchScoreCard'
import { RatingPanel } from '../RatingPanel'
import { EmptyState } from '../EmptyState'
import type { Application, MatchResult, Project } from '../../types'
import {
  getApplications,
  isApplicationVisibleToBusiness,
  updateApplicationStatus,
} from '../../services/applications'
import { getProjectById, getProjects } from '../../services/projects'
import { getBusinessProfileByUserId } from '../../services/businessProfiles'
import { getStudentProfileByUserId } from '../../services/studentProfiles'
import { getUserById } from '../../services/users'
import { calculateStudentProjectMatch } from '../../utils/aiMatchEngine'
import { calculateTeamFit, type TeamFitResult } from '../../utils/aiTeamFit'
import { expandTeamSlots, isTeamProject, slotLabel, totalRequiredTeamMembers } from '../../utils/teamProject'
import { finalizeProjectTeam } from '../../services/teamWorkflow'
import { onApplicationApproved, completeAssignmentForBusiness } from '../../services/experienceWorkflow'
import { getTeamMembersByProject } from '../../services/projectTeamMembers'
import { getAssignmentForProjectStudent } from '../../services/projectAssignments'
import { pushActivity } from '../../services/activity'
import { Users } from 'lucide-react'
import { SectionHeader } from '../SectionHeader'

type Props = {
  businessUserId: string
  rev: number
  refresh: () => void
}

function appsForSlot(_project: Project, apps: Application[], slotKey: string, role: string): Application[] {
  return apps.filter((a) => {
    if (a.appliedSlotKey && a.appliedSlotKey !== slotKey) return false
    if (a.appliedRole && a.appliedRole !== role) return false
    return true
  })
}

export function BusinessTeamApplicationsSection({ businessUserId, rev, refresh }: Props) {
  const [teamPicks, setTeamPicks] = useState<Record<string, Record<string, string>>>({})
  const [teamMsg, setTeamMsg] = useState<Record<string, string>>({})
  const [matchByAppId, setMatchByAppId] = useState<Record<string, MatchResult>>({})
  const [teamFitByProject, setTeamFitByProject] = useState<Record<string, TeamFitResult | null>>({})
  const picksKey = JSON.stringify(teamPicks)

  const { myProjects, incomingByProject, flatApps, anyIncoming } = useMemo(() => {
    const projects = getProjects().filter((p) => p.businessUserId === businessUserId)
    const ids = new Set(projects.map((p) => p.id))
    const apps = getApplications()
      .filter((a) => ids.has(a.projectId) && isApplicationVisibleToBusiness(a.status))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const byProject = new Map<string, Application[]>()
    for (const a of apps) {
      const list = byProject.get(a.projectId) ?? []
      list.push(a)
      byProject.set(a.projectId, list)
    }

    const singleApps = apps.filter((a) => {
      const p = getProjectById(a.projectId)
      if (!p) return false
      if (!isTeamProject(p)) return true
      return getTeamMembersByProject(p.id).length > 0
    })

    return {
      myProjects: projects,
      incomingByProject: byProject,
      flatApps: singleApps,
      anyIncoming: apps.length > 0,
    }
  }, [businessUserId, rev])

  const teamProjects = useMemo(
    () => myProjects.filter((p) => isTeamProject(p)),
    [myProjects, rev],
  )

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const ids = new Set(getProjects().filter((p) => p.businessUserId === businessUserId).map((p) => p.id))
      const apps = getApplications().filter(
        (a) => ids.has(a.projectId) && isApplicationVisibleToBusiness(a.status),
      )

      const matchNext: Record<string, MatchResult> = {}
      for (const app of apps) {
        const proj = getProjectById(app.projectId)
        const sp = getStudentProfileByUserId(app.studentUserId)
        if (!proj || !sp) continue
        const bz = getBusinessProfileByUserId(proj.businessUserId)
        matchNext[app.id] = await calculateStudentProjectMatch(sp, proj, bz)
      }

      const teamFitNext: Record<string, TeamFitResult | null> = {}
      for (const project of getProjects().filter(
        (p) => p.businessUserId === businessUserId && isTeamProject(p),
      )) {
        if (getTeamMembersByProject(project.id).length > 0) continue
        const slots = expandTeamSlots(project)
        const picks = teamPicks[project.id] ?? {}
        const projectApps = apps.filter((a) => a.projectId === project.id)
        const bz = getBusinessProfileByUserId(project.businessUserId)
        const selectedMembers = slots
          .map((s) => {
            const id = picks[s.slotKey]
            if (!id) return null
            const app = projectApps.find((a) => a.id === id)
            if (!app) return null
            const u = getUserById(app.studentUserId)
            const profile = getStudentProfileByUserId(app.studentUserId)
            if (!u || !profile) return null
            return { user: u, profile, role: s.role }
          })
          .filter(Boolean) as {
          user: NonNullable<ReturnType<typeof getUserById>>
          profile: NonNullable<ReturnType<typeof getStudentProfileByUserId>>
          role: string
        }[]

        if (selectedMembers.length !== slots.length) {
          teamFitNext[project.id] = null
        } else {
          teamFitNext[project.id] = await calculateTeamFit(project, bz ?? null, selectedMembers)
        }
      }

      if (!cancelled) {
        setMatchByAppId(matchNext)
        setTeamFitByProject(teamFitNext)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [rev, businessUserId, picksKey])

  function setPick(projectId: string, slotKey: string, applicationId: string | null) {
    setTeamPicks((prev) => {
      const cur = { ...(prev[projectId] ?? {}) }
      if (applicationId === null) delete cur[slotKey]
      else cur[slotKey] = applicationId
      return { ...prev, [projectId]: cur }
    })
  }

  function runFinalize(project: Project) {
    const slots = expandTeamSlots(project)
    const picks = teamPicks[project.id] ?? {}
    const payload = slots.map((s) => ({
      slotKey: s.slotKey,
      applicationId: picks[s.slotKey],
    }))
    if (payload.some((p) => !p.applicationId)) {
      setTeamMsg((m) => ({ ...m, [project.id]: 'Her pozisyon için bir aday seçin.' }))
      return
    }
    const res = finalizeProjectTeam(
      project.id,
      payload as { slotKey: string; applicationId: string }[],
    )
    if (!res.ok) {
      setTeamMsg((m) => ({ ...m, [project.id]: res.error }))
      return
    }
    setTeamMsg((m) => ({ ...m, [project.id]: '' }))
    setTeamPicks((p) => {
      const next = { ...p }
      delete next[project.id]
      return next
    })
    pushActivity(`“${project.title}” için ekip oluşturuldu ve proje aktifleştirildi.`, 'project')
    refresh()
  }

  return (
    <div>
      <SectionHeader
        title="Gelen başvurular"
        subtitle="Ekip ilanlarında roller için aday seçip Ekibi Oluşturun; tekil ilanlarda doğrudan onaylayın."
      />

      {teamProjects.map((project) => {
        const apps = incomingByProject.get(project.id) ?? []
        if (getTeamMembersByProject(project.id).length > 0) return null
        const slots = expandTeamSlots(project)
        const picks = teamPicks[project.id] ?? {}

        const teamFit = teamFitByProject[project.id] ?? null

        return (
          <div
            key={project.id}
            className="mb-6 rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/40 to-white p-5 shadow-sm ring-1 ring-violet-100"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase text-violet-800">Ekip ilanı</p>
                <h3 className="font-display text-lg font-bold text-slate-900">{project.title}</h3>
                <p className="text-xs text-slate-600">
                  {totalRequiredTeamMembers(project)} kişilik ekip · Pozisyon başına aday seçin
                </p>
              </div>
            </div>

            {teamFit && (
              <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/60 p-4 text-sm text-teal-950">
                <p className="font-bold text-teal-900">AI ekip uyumu · %{teamFit.overallScore}</p>
                <p className="mt-1 leading-relaxed">{teamFit.narrative}</p>
                <ul className="mt-2 space-y-1 text-xs">
                  {teamFit.roleScores.map((r) => (
                    <li key={r.studentUserId}>
                      <strong>%{r.score}</strong> — {r.role}: {r.note}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {slots.map((slot) => {
                const slotApps = appsForSlot(project, apps, slot.slotKey, slot.role)
                const selectedId = picks[slot.slotKey] ?? null
                return (
                  <div key={slot.slotKey} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                    <p className="text-sm font-bold text-slate-900">{slotLabel(slot, project)}</p>
                    <p className="text-[11px] text-slate-500">{slotApps.length} uygun başvuru</p>
                    <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                      {slotApps.map((app) => {
                        const stu = getUserById(app.studentUserId)
                        const sp = getStudentProfileByUserId(app.studentUserId)
                        const m = sp ? matchByAppId[app.id] : undefined
                        const takenElsewhere = Object.entries(picks).some(
                          ([k, v]) => k !== slot.slotKey && v === app.id,
                        )
                        return (
                          <li key={app.id}>
                            <button
                              type="button"
                              disabled={takenElsewhere && selectedId !== app.id}
                              onClick={() =>
                                setPick(project.id, slot.slotKey, selectedId === app.id ? null : app.id)
                              }
                              className={`w-full rounded-lg border px-2 py-2 text-left text-xs transition disabled:opacity-40 ${
                                selectedId === app.id
                                  ? 'border-teal-500 bg-teal-50'
                                  : 'border-slate-200 hover:border-teal-200'
                              }`}
                            >
                              <span className="font-semibold text-slate-900">{stu?.name ?? 'Öğrenci'}</span>
                              <span className="ml-2 font-bold text-teal-800">%{app.aiScore}</span>
                              {app.appliedRole && (
                                <span className="mt-1 block text-[10px] text-slate-500">Başvuru rolü: {app.appliedRole}</span>
                              )}
                            </button>
                            {m && selectedId === app.id && (
                              <div className="mt-1">
                                <MatchScoreCard match={m} compact title="Uyum" />
                              </div>
                            )}
                            {!m && selectedId === app.id && sp && (
                              <p className="mt-1 text-[10px] text-slate-500">Uyum hesaplanıyor…</p>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
              })}
            </div>

            {teamMsg[project.id] && (
              <p className="mt-3 text-sm font-medium text-red-600">{teamMsg[project.id]}</p>
            )}

            <button
              type="button"
              onClick={() => runFinalize(project)}
              className="mt-4 w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-bold text-white shadow-md hover:from-violet-700 hover:to-indigo-700 lg:w-auto lg:px-8"
            >
              Ekibi oluştur ve projeyi başlat
            </button>
          </div>
        )
      })}

      {!anyIncoming ? (
        <EmptyState
          icon={Users}
          title="Başvuru yok"
          description="Öğrenciler aktif ilanlara başvurduğunda burada listelenecek."
        />
      ) : (
        <div className="space-y-4">
          {flatApps.map((app) => {
            const proj = getProjectById(app.projectId)
            const stu = getUserById(app.studentUserId)
            const sp = app.studentUserId ? getStudentProfileByUserId(app.studentUserId) : undefined
            const fullMatch = proj && sp ? matchByAppId[app.id] : undefined
            return (
              <div
                key={app.id}
                className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-3"
              >
                <div className="lg:col-span-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <ApplicationStatusBadge status={app.status} />
                    <span className="text-sm font-semibold text-slate-900">{proj?.title}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">
                    {stu ? (
                      <Link
                        to={`/profile/student/${stu.id}`}
                        className="font-semibold text-teal-800 hover:underline"
                      >
                        {stu.name}
                      </Link>
                    ) : (
                      <strong>Aday</strong>
                    )}{' '}
                    — {app.coverNote}
                  </p>
                  {app.appliedRole && (
                    <p className="mt-1 text-xs font-medium text-violet-800">Başvurulan rol: {app.appliedRole}</p>
                  )}
                  {app.status === 'approved' && stu && businessUserId && proj && (
                    <div className="mt-3 max-w-md">
                      <RatingPanel
                        fromUserId={businessUserId}
                        toUserId={stu.id}
                        projectId={proj.id}
                        title="Öğrenciyi puanla (1–5)"
                        onSaved={refresh}
                      />
                    </div>
                  )}
                </div>
                <div>
                  {fullMatch ? (
                    <MatchScoreCard match={fullMatch} compact title="AI uyumu" />
                  ) : proj && sp ? (
                    <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-600">
                      Uyum hesaplanıyor…
                    </p>
                  ) : (
                    <MatchScoreCard
                      match={{
                        score: app.aiScore,
                        label: app.aiLabel,
                        reasons: app.aiReasons,
                        summary: `Bu aday bu proje için %${app.aiScore} uyumlu.`,
                        breakdown: {
                          skills: 0,
                          experience: 0,
                          interests: 0,
                          workModel: 0,
                          workSite: 0,
                          schedule: 0,
                          projectType: 0,
                          portfolio: 0,
                        },
                        insights: { strengths: [], partial: [], gaps: [] },
                      }}
                      compact
                      title="AI uyumu"
                    />
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(
                      [
                        ['awaiting_business', 'Yeni (bekliyor)'],
                        ['reviewing', 'İnceleniyor'],
                        ['approved', 'Onayla'],
                        ['rejected', 'Reddet'],
                      ] as const
                    ).map(([st, lab]) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          if (st === 'approved') {
                            onApplicationApproved(app)
                          } else {
                            updateApplicationStatus(app.id, st)
                          }
                          pushActivity(
                            `${stu?.name} başvurusu “${proj?.title}” için ${lab} olarak güncellendi.`,
                            'application',
                          )
                          refresh()
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 ${
                          app.status === st
                            ? 'bg-teal-600 text-white ring-teal-600'
                            : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {lab}
                      </button>
                    ))}
                  </div>
                  {proj &&
                    (() => {
                      const asg = getAssignmentForProjectStudent(proj.id, app.studentUserId)
                      return asg?.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => {
                            completeAssignmentForBusiness(asg.id)
                            pushActivity(
                              `“${proj.title}” projesi tamamlandı olarak işaretlendi (${stu?.name}).`,
                              'project',
                            )
                            refresh()
                          }}
                          className="mt-3 w-full rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                        >
                          Projeyi tamamla (öğrenci teslimi)
                        </button>
                      ) : null
                    })()}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
