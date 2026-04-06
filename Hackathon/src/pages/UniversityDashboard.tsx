import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import { SectionHeader } from '../components/SectionHeader'
import { ApplicationStatusBadge } from '../components/TimelineStatusBadge'
import { EmptyState } from '../components/EmptyState'
import { getApplications, updateApplicationStatus } from '../services/applications'
import { getProjectById } from '../services/projects'
import { getUserById } from '../services/users'
import { getBusinessProfileByUserId } from '../services/businessProfiles'
import { pushActivity } from '../services/activity'
import { School } from 'lucide-react'

export function UniversityDashboard() {
  const { user } = useAuth()
  const [rev, setRev] = useState(0)
  const refresh = () => setRev((x) => x + 1)

  const queue = useMemo(() => {
    return getApplications()
      .filter((a) => a.status === 'awaiting_university')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [rev])

  if (!user || user.role !== 'university') {
    return (
      <EmptyState
        icon={School}
        title="Yetkisiz"
        description="Bu alan yalnızca üniversite rolü içindir."
      />
    )
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Üniversite paneli</h1>
        <p className="mt-1 text-sm text-slate-600">
          Öğrenci başvuruları önce burada onaylanır; onaylananlar işletme paneline düşer. Reddedilenler işletmeye
          iletilmez.
        </p>
      </div>

      <div>
        <SectionHeader
          title="Onay bekleyen başvurular"
          subtitle="Üniversite onayı sonrası başvuru işletmeye iletilir."
        />
        {queue.length === 0 ? (
          <EmptyState
            icon={School}
            title="Bekleyen başvuru yok"
            description="Öğrenciler projelere başvurduğunda kayıtlar burada listelenir."
          />
        ) : (
          <div className="space-y-3">
            {queue.map((a) => {
              const proj = getProjectById(a.projectId)
              const stu = getUserById(a.studentUserId)
              const biz = proj ? getBusinessProfileByUserId(proj.businessUserId) : undefined
              return (
                <div
                  key={a.id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between"
                >
                  <div className="min-w-0">
                    <ApplicationStatusBadge status={a.status} />
                    <p className="mt-2 font-medium text-slate-900">{proj?.title ?? 'Proje'}</p>
                    <p className="text-sm text-slate-600">
                      {stu ? (
                        <Link
                          to={`/profile/student/${a.studentUserId}`}
                          className="font-medium text-teal-800 hover:underline"
                        >
                          {stu.name}
                        </Link>
                      ) : (
                        'Öğrenci'
                      )}
                      {biz?.companyName ? (
                        <>
                          {' '}
                          ·{' '}
                          <Link
                            to={`/profile/business/${proj?.businessUserId}`}
                            className="text-slate-500 hover:text-teal-800 hover:underline"
                          >
                            {biz.companyName}
                          </Link>
                        </>
                      ) : null}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">{a.coverNote}</p>
                  </div>
                  <div className="flex flex-shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        updateApplicationStatus(a.id, 'awaiting_business')
                        pushActivity(
                          `Üniversite, ${stu?.name ?? 'öğrenci'} başvurusunu işletmeye iletti (“${proj?.title ?? 'proje'}”).`,
                          'application',
                        )
                        refresh()
                      }}
                      className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white ring-1 ring-violet-600 hover:bg-violet-700"
                    >
                      İşletmeye ilet
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateApplicationStatus(a.id, 'university_rejected')
                        pushActivity(
                          `Üniversite, ${stu?.name ?? 'öğrenci'} başvurusunu reddetti (“${proj?.title ?? 'proje'}”).`,
                          'application',
                        )
                        refresh()
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Reddet
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
