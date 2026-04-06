import { Link, useParams } from 'react-router-dom'
import { Link2, Mail, Phone, Shield } from 'lucide-react'
import { useAuth } from '../hooks/AuthContext'
import { canRevealUserContactFields } from '../services/contactVisibility'
import {
  Award,
  Briefcase,
  ClipboardList,
  Layers,
  Sparkles,
  Target,
  UserCircle,
} from 'lucide-react'
import { ProfileHeaderCard } from '../components/profile/ProfileHeaderCard'
import { ExperienceStatCard } from '../components/profile/ExperienceStatCard'
import { StudentActiveProjectCard } from '../components/profile/StudentActiveProjectCard'
import { StudentCompletedProjectCard } from '../components/profile/StudentCompletedProjectCard'
import { StudentApplicationPipelineCard } from '../components/profile/StudentApplicationPipelineCard'
import { SectionHeader } from '../components/SectionHeader'
import { skillLevelLabel } from '../utils/labels'
import { getStudentProfileByUserId } from '../services/studentProfiles'
import { getUserById } from '../services/users'
import {
  getStudentActiveProjects,
  getStudentAppliedProjects,
  getStudentCompletedProjects,
  getStudentExperienceStats,
} from '../services/profileExperience'
import { PublicRatingDisplay } from '../components/PublicRatingDisplay'

export function StudentProfilePage() {
  const { id } = useParams()
  const { user: viewer } = useAuth()
  const user = id ? getUserById(id) : undefined
  const profile = id ? getStudentProfileByUserId(id) : undefined
  const showContact = user ? canRevealUserContactFields(viewer ?? null, user.id) : false

  if (!user || user.role !== 'student' || !profile) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <UserCircle className="mx-auto h-12 w-12 text-slate-300" aria-hidden />
        <p className="mt-4 font-medium text-slate-800">Öğrenci profili bulunamadı.</p>
        <Link to="/projects" className="mt-4 inline-block text-sm font-semibold text-teal-700">
          Projelere dön
        </Link>
      </div>
    )
  }

  const stats = getStudentExperienceStats(user.id)
  const active = getStudentActiveProjects(user.id)
  const completed = getStudentCompletedProjects(user.id)
  const applied = getStudentAppliedProjects(user.id)
  return (
    <div className="space-y-10 pb-16">
      <Link
        to="/projects"
        className="inline-flex text-sm font-semibold text-teal-700 hover:text-teal-900"
      >
        ← Projeler
      </Link>

      <ProfileHeaderCard
        title={user.name}
        subtitle={`${profile.department} · ${profile.classYear}. sınıf · Portfolyo ve proje geçmişi aşağıdadır.${
          showContact
            ? ' Onaylı iş birliğiniz var; iletişim bilgileri aşağıda.'
            : ' E-posta ve telefon eşleşme öncesi gösterilmez.'
        }`}
        belowSubtitle={<PublicRatingDisplay userId={user.id} variant="student" />}
        badge={
          <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
            Öğrenci · Güven özeti
          </span>
        }
      >
        <div className="rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-sm text-teal-950">
          <p className="font-semibold">Öne çıkan başarılar</p>
          <p className="mt-1 text-teal-900/90">
            <strong>{stats.completedCount}</strong> proje tamamladı · <strong>{stats.activeCount}</strong> aktif
            proje · <strong>{stats.distinctBusinessCount}</strong> farklı işletme ile çalıştı
          </p>
        </div>
      </ProfileHeaderCard>

      {showContact && (
        <section className="rounded-2xl border border-teal-200 bg-teal-50/40 p-6 shadow-sm ring-1 ring-teal-100">
          <div className="flex items-center gap-2 text-sm font-semibold text-teal-900">
            <Shield className="h-5 w-5" aria-hidden />
            İletişim (eşleşme onaylı)
          </div>
          <div className="mt-4 space-y-2 text-sm text-teal-950">
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
              <a href={`mailto:${user.email}`} className="font-medium underline">
                {user.email}
              </a>
            </p>
            {user.phone && (
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
                <a href={`tel:${user.phone.replace(/\s/g, '')}`} className="font-medium">
                  {user.phone}
                </a>
              </p>
            )}
            {user.linkedin && (
              <p className="flex items-center gap-2">
                <Link2 className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
                <a
                  href={user.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-teal-800 underline"
                >
                  LinkedIn
                </a>
              </p>
            )}
          </div>
        </section>
      )}

      <section>
        <SectionHeader title="Proje deneyim özeti" subtitle="Platform üzerinden doğrulanabilir görünürlük." />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ExperienceStatCard icon={Award} value={stats.completedCount} label="Tamamlanan proje" />
          <ExperienceStatCard icon={Briefcase} value={stats.activeCount} label="Aktif proje" />
          <ExperienceStatCard icon={ClipboardList} value={stats.totalApplications} label="Toplam başvuru" />
          <ExperienceStatCard
            icon={Target}
            value={stats.distinctBusinessCount}
            label="Çalışılan işletme"
            sub="Tamamlanan veya aktif atamalara göre"
          />
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <SectionHeader title="Yetkinlikler" />
          <ul className="mt-3 flex flex-wrap gap-2">
            {profile.skills.map((s) => (
              <li
                key={s.name}
                className="rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-800 ring-1 ring-slate-200"
              >
                {s.name} · {skillLevelLabel[s.level]}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <SectionHeader title="İlgi alanları" />
          <ul className="mt-3 flex flex-wrap gap-2">
            {profile.interests.map((t) => (
              <li
                key={t}
                className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-900 ring-1 ring-indigo-100"
              >
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {(profile.portfolioSummary || profile.portfolioLink) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" aria-hidden />
            <h2 className="font-display text-lg font-semibold text-slate-900">Portfolyo özeti</h2>
          </div>
          {profile.portfolioSummary && (
            <p className="mt-3 text-sm leading-relaxed text-slate-700">{profile.portfolioSummary}</p>
          )}
          {profile.portfolioLink && (
            <a
              href={profile.portfolioLink}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex text-sm font-semibold text-teal-700 hover:underline"
            >
              Portfolyo bağlantısı →
            </a>
          )}
        </section>
      )}

      <section>
        <SectionHeader title="Aktif projeler" subtitle="Şu anda yürütülen işler." />
        <div className="mt-4 space-y-4">
          {active.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center text-sm text-slate-600">
              Şu anda aktif proje bulunmuyor.
            </p>
          ) : (
            active.map((row) => <StudentActiveProjectCard key={row.assignment.id} row={row} />)
          )}
        </div>
      </section>

      <section>
        <SectionHeader title="Tamamlanan projeler" subtitle="Teslim edilmiş çıktılar ve işletme bağlamı." />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {completed.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center text-sm text-slate-600 md:col-span-2">
              Henüz tamamlanmış proje bulunmuyor.
            </p>
          ) : (
            completed.map((row) => <StudentCompletedProjectCard key={row.assignment.id} row={row} />)
          )}
        </div>
      </section>

      <section>
        <SectionHeader title="Başvuru geçmişi" subtitle="Devam eden veya sonuçlanan başvurular." />
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {applied.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center text-sm text-slate-600 md:col-span-2">
              Başvuru kaydı bulunmuyor.
            </p>
          ) : (
            applied.map((row) => <StudentApplicationPipelineCard key={row.application.id} row={row} />)
          )}
        </div>
      </section>

      {profile.bio && (
        <section className="rounded-2xl border border-slate-200 bg-slate-50/30 p-6">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-slate-500" aria-hidden />
            <h2 className="font-display text-lg font-semibold text-slate-900">Hakkında</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{profile.bio}</p>
        </section>
      )}
    </div>
  )
}
