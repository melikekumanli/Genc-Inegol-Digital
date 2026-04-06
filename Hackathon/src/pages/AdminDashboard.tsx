import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import { SectionHeader } from '../components/SectionHeader'
import { StatCard } from '../components/StatCard'
import { ApplicationStatusBadge, TimelineStatusBadge } from '../components/TimelineStatusBadge'
import { EmptyState } from '../components/EmptyState'
import { getUsers } from '../services/users'
import { getProjects, updateProjectStatus } from '../services/projects'
import { getApplications, updateApplicationStatus } from '../services/applications'
import { onApplicationApproved } from '../services/experienceWorkflow'
import { getActivity } from '../services/activity'
import { getUserById } from '../services/users'
import { getProjectById } from '../services/projects'
import { getBusinessProfileByUserId } from '../services/businessProfiles'
import { pushActivity } from '../services/activity'
import type { ProjectStatus } from '../types'
import {
  Users,
  Building2,
  FolderKanban,
  Activity,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react'

export function AdminDashboard() {
  const { user } = useAuth()
  const [rev, setRev] = useState(0)
  const refresh = () => setRev((x) => x + 1)

  const stats = useMemo(() => {
    const users = getUsers()
    const projects = getProjects()
    return {
      students: users.filter((u) => u.role === 'student').length,
      businesses: users.filter((u) => u.role === 'business').length,
      staff: users.filter((u) => u.role === 'admin').length,
      projects: projects.length,
      active: projects.filter((p) => p.status === 'active').length,
      pending: projects.filter((p) => p.status === 'pending').length,
    }
  }, [rev])

  const projects = useMemo(
    () => getProjects().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [rev],
  )

  const applications = useMemo(
    () => getApplications().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [rev],
  )

  const activity = useMemo(() => getActivity().slice(0, 12), [rev])

  if (!user || user.role !== 'admin') {
    return (
      <EmptyState
        icon={Activity}
        title="Yetkisiz"
        description="Bu alan yalnızca admin rolü içindir."
      />
    )
  }

  function setProjectStatus(id: string, status: ProjectStatus) {
    updateProjectStatus(id, status)
    const p = getProjectById(id)
    pushActivity(
      `Yönetim, “${p?.title ?? 'Proje'}” durumunu ${status} olarak güncelledi.`,
      'admin',
    )
    refresh()
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Admin paneli</h1>
        <p className="mt-1 text-sm text-slate-600">
          Platform yöneticisi: tüm projeler, başvurular ve özetler — demo verisi localStorage üzerindedir.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard icon={Users} label="Toplam öğrenci" value={stats.students} />
        <StatCard icon={Building2} label="Toplam işletme" value={stats.businesses} />
        <StatCard
          icon={ShieldCheck}
          label="Admin kullanıcıları"
          value={stats.staff}
          hint="Platform yönetim rolü"
        />
        <StatCard icon={FolderKanban} label="Toplam proje" value={stats.projects} />
        <StatCard icon={CheckCircle2} label="Aktif proje" value={stats.active} tone="accent" />
        <StatCard icon={Clock} label="Onay bekleyen" value={stats.pending} tone="warn" />
      </div>

      <div>
        <SectionHeader
          title="Tüm projeler"
          subtitle="Taslak, onay bekleyen, aktif, tamamlanan ve reddedilen ilanlar."
        />
        <div className="space-y-3">
          {projects.map((p) => {
            const biz = getBusinessProfileByUserId(p.businessUserId)
            return (
              <div
                key={p.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{p.title}</p>
                  <Link
                    to={`/profile/business/${p.businessUserId}`}
                    className="text-sm text-slate-500 hover:text-teal-800 hover:underline"
                  >
                    {biz?.companyName}
                  </Link>
                  <div className="mt-2">
                    <TimelineStatusBadge status={p.status} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['draft', 'Taslak'],
                      ['pending', 'Onay Bekliyor'],
                      ['active', 'Aktif'],
                      ['completed', 'Tamamlandı'],
                      ['rejected', 'Reddedildi'],
                    ] as const
                  ).map(([st, lab]) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setProjectStatus(p.id, st)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 ${
                        p.status === st
                          ? 'bg-teal-600 text-white ring-teal-600'
                          : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {lab}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div>
        <SectionHeader title="Öğrenci başvuruları" subtitle="Durum güncellemesi işletme sürecini destekler." />
        <div className="space-y-3">
          {applications.map((a) => {
            const proj = getProjectById(a.projectId)
            const stu = getUserById(a.studentUserId)
            return (
              <div
                key={a.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <ApplicationStatusBadge status={a.status} />
                  <p className="mt-2 font-medium text-slate-900">{proj?.title}</p>
                  <p className="text-sm text-slate-600">
                    {stu && a.studentUserId ? (
                      <Link to={`/profile/student/${a.studentUserId}`} className="font-medium hover:underline">
                        {stu.name}
                      </Link>
                    ) : (
                      stu?.name
                    )}{' '}
                    · AI %{a.aiScore} · {a.aiLabel}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{a.coverNote}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['awaiting_university', 'Üniv. onayı'],
                      ['university_rejected', 'Üniv. red'],
                      ['awaiting_business', 'İşletmeye'],
                      ['reviewing', 'İncelemede'],
                      ['approved', 'Onaylı'],
                      ['rejected', 'İşletme red'],
                    ] as const
                  ).map(([st, lab]) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        if (st === 'approved') {
                          onApplicationApproved(a)
                        } else {
                          updateApplicationStatus(a.id, st)
                        }
                        pushActivity(`Yönetim, ${stu?.name} başvurusunu ${lab} yaptı.`, 'admin')
                        refresh()
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 ${
                        a.status === st
                          ? 'bg-indigo-600 text-white ring-indigo-600'
                          : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {lab}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div>
        <SectionHeader title="Son işlemler" />
        {activity.length === 0 ? (
          <p className="text-sm text-slate-500">Kayıt yok.</p>
        ) : (
          <ul className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            {activity.map((a) => (
              <li key={a.id} className="flex gap-3 border-b border-slate-100 pb-2 text-sm last:border-0 last:pb-0">
                <span className="text-xs text-slate-400">
                  {new Date(a.at).toLocaleString('tr-TR')}
                </span>
                <span className="text-slate-700">{a.message}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
