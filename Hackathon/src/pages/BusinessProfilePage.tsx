import { Link, useParams } from 'react-router-dom'
import { Link2, Mail, Phone, Shield } from 'lucide-react'
import { useAuth } from '../hooks/AuthContext'
import { canRevealUserContactFields } from '../services/contactVisibility'
import { Building2, CheckCircle2, FolderOpen, Users } from 'lucide-react'
import { ProfileHeaderCard } from '../components/profile/ProfileHeaderCard'
import { ExperienceStatCard } from '../components/profile/ExperienceStatCard'
import {
  BusinessActiveShowcaseCard,
  BusinessCompletedShowcaseCard,
} from '../components/profile/BusinessProjectShowcaseCard'
import { BusinessTimelineList } from '../components/profile/BusinessTimelineList'
import { StudentMiniCard } from '../components/profile/StudentMiniCard'
import { PublicRatingDisplay } from '../components/PublicRatingDisplay'
import { SectionHeader } from '../components/SectionHeader'
import { getBusinessProfileByUserId } from '../services/businessProfiles'
import { getUserById } from '../services/users'
import {
  getBusinessActiveProjects,
  getBusinessCollaboratedStudents,
  getBusinessCompletedProjects,
  getBusinessProjectStats,
  getBusinessProjectsAll,
} from '../services/profileExperience'

export function BusinessProfilePage() {
  const { id } = useParams()
  const { user: viewer } = useAuth()
  const user = id ? getUserById(id) : undefined
  const biz = id ? getBusinessProfileByUserId(id) : undefined
  const showContact = user ? canRevealUserContactFields(viewer ?? null, user.id) : false

  if (!user || user.role !== 'business' || !biz) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <Building2 className="mx-auto h-12 w-12 text-slate-300" aria-hidden />
        <p className="mt-4 font-medium text-slate-800">İşletme profili bulunamadı.</p>
        <Link to="/projects" className="mt-4 inline-block text-sm font-semibold text-teal-700">
          Projelere dön
        </Link>
      </div>
    )
  }

  const stats = getBusinessProjectStats(user.id)
  const active = getBusinessActiveProjects(user.id)
  const completed = getBusinessCompletedProjects(user.id)
  const allProjects = getBusinessProjectsAll(user.id)
  const students = getBusinessCollaboratedStudents(user.id)

  return (
    <div className="space-y-10 pb-16">
      <Link to="/projects" className="inline-flex text-sm font-semibold text-teal-700 hover:text-teal-900">
        ← Projeler
      </Link>

      <ProfileHeaderCard
        title={biz.companyName}
        subtitle={`${biz.sector} · ${biz.location} · Yetkili: ${biz.contactName}.${
          showContact
            ? ' Onaylı iş birliğiniz var; aşağıda iletişim bilgileri yer alır.'
            : ' İletişim bilgileri eşleşme öncesi gizlenir; teklifler ilan ve başvuru akışı üzerinden yürür.'
        }`}
        belowSubtitle={<PublicRatingDisplay userId={user.id} variant="business" />}
        badge={
          <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
            İşletme · Ekosistem geçmişi
          </span>
        }
      >
        <div className="max-w-md rounded-xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-700 shadow-sm">
          <p className="font-semibold text-slate-900">Özet</p>
          <p className="mt-1 leading-relaxed">{biz.description}</p>
        </div>
      </ProfileHeaderCard>

      {showContact && user && (
        <section className="rounded-2xl border border-sky-200 bg-sky-50/40 p-6 shadow-sm ring-1 ring-sky-100">
          <div className="flex items-center gap-2 text-sm font-semibold text-sky-900">
            <Shield className="h-5 w-5" aria-hidden />
            İletişim (eşleşme onaylı)
          </div>
          <div className="mt-4 space-y-2 text-sm text-sky-950">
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
                  className="font-semibold text-sky-900 underline"
                >
                  LinkedIn
                </a>
              </p>
            )}
          </div>
        </section>
      )}

      <section>
        <SectionHeader title="Proje istatistikleri" subtitle="Yayınlanan ve sonuçlanan işler." />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ExperienceStatCard icon={FolderOpen} value={stats.totalOpened} label="Toplam açılan proje" />
          <ExperienceStatCard icon={Building2} value={stats.activeCount} label="Aktif proje" />
          <ExperienceStatCard icon={CheckCircle2} value={stats.completedCount} label="Tamamlanan proje" />
          <ExperienceStatCard icon={Users} value={stats.distinctStudents} label="Çalışılan öğrenci" />
        </div>
        <p className="mt-4 rounded-xl border border-teal-100 bg-teal-50/50 px-4 py-3 text-sm text-teal-950">
          <strong>{stats.totalOpened}</strong> proje yayınladı · <strong>{stats.completedCount}</strong> başarıyla
          tamamlandı · <strong>{stats.distinctStudents}</strong> öğrenci ile çalışıldı
        </p>
      </section>

      <section>
        <SectionHeader title="Aktif projeler" subtitle="Yürüyen ilanlar ve atanmış öğrenciler." />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {active.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center text-sm text-slate-600 md:col-span-2">
              Şu anda aktif proje bulunmuyor.
            </p>
          ) : (
            active.map((row) => <BusinessActiveShowcaseCard key={row.project.id} row={row} />)
          )}
        </div>
      </section>

      <section>
        <SectionHeader title="Tamamlanan projeler" subtitle="Teslim alınan çıktılar ve öğrenci bağlantıları." />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {completed.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center text-sm text-slate-600 md:col-span-2">
              Bu işletme henüz bir öğrenciyle proje tamamlamamış görünüyor.
            </p>
          ) : (
            completed.map((row) => <BusinessCompletedShowcaseCard key={row.project.id} row={row} />)
          )}
        </div>
      </section>

      <section>
        <SectionHeader title="Çalışılan öğrenciler" subtitle="Atama geçmişine göre derlenmiştir." />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {students.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center text-sm text-slate-600 sm:col-span-2 lg:col-span-3">
              Henüz kayıtlı öğrenci iş birliği yok.
            </p>
          ) : (
            students.map((s) => <StudentMiniCard key={s.user.id} row={s} />)
          )}
        </div>
      </section>

      <section>
        <SectionHeader title="Tüm proje geçmişi" subtitle="Taslaktan tamamlanmaya zaman çizelgesi." />
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <BusinessTimelineList projects={allProjects} />
        </div>
      </section>
    </div>
  )
}
