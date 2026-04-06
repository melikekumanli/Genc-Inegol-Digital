import { Link } from 'react-router-dom'
import type { MatchResult, StudentProfile, User } from '../types'
import { useAuth } from '../hooks/AuthContext'
import { canRevealUserContactFields } from '../services/contactVisibility'
import { Link2, Mail, Phone, Shield, X } from 'lucide-react'
import { MatchScoreCard } from './MatchScoreCard'
import {
  availabilityLabel,
  skillLevelLabel,
  weekdayLabel,
  workSiteLabel,
  WEEKDAY_ORDER,
} from '../utils/labels'
import { PublicRatingDisplay } from './PublicRatingDisplay'

export function StudentProfileModal({
  user,
  profile,
  match,
  onClose,
}: {
  user: User
  profile: StudentProfile
  match?: MatchResult | null
  onClose: () => void
}) {
  const { user: viewer } = useAuth()
  const showContact = canRevealUserContactFields(viewer ?? null, user.id)

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-profile-title"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Kapat"
        onClick={onClose}
      />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-3">
          <h2 id="student-profile-title" className="font-display text-lg font-bold text-slate-900">
            Öğrenci profili
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4 p-5">
          <div>
            <p className="font-semibold text-slate-900">{user.name}</p>
            <p className="mt-1 text-sm text-slate-600">
              {profile.department} · {profile.classYear}. sınıf
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {showContact
                ? 'Eşleşme onaylandı; iletişim bilgileri aşağıdadır.'
                : 'E-posta ve telefon eşleşme öncesi gizlenir. Tam geçmiş için genel profili açın.'}
            </p>
            {showContact && (
              <div className="mt-3 space-y-2 rounded-xl border border-teal-100 bg-teal-50/60 px-3 py-3 text-sm text-teal-950">
                <p className="flex items-center gap-2 text-xs font-semibold text-teal-900">
                  <Shield className="h-3.5 w-3.5" aria-hidden />
                  Onaylı iletişim
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 opacity-70" aria-hidden />
                  <a href={`mailto:${user.email}`} className="font-medium underline">
                    {user.email}
                  </a>
                </p>
                {user.phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 opacity-70" aria-hidden />
                    <a href={`tel:${user.phone.replace(/\s/g, '')}`} className="font-medium">
                      {user.phone}
                    </a>
                  </p>
                )}
                {user.linkedin && (
                  <p className="flex items-center gap-2">
                    <Link2 className="h-4 w-4 shrink-0 opacity-70" aria-hidden />
                    <a
                      href={user.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-teal-800 underline"
                    >
                      LinkedIn profili
                    </a>
                  </p>
                )}
              </div>
            )}
            <Link
              to={`/profile/student/${user.id}`}
              className="mt-2 inline-flex text-sm font-semibold text-teal-700 hover:underline"
            >
              Genel profil ve proje geçmişi →
            </Link>
            <div className="mt-3">
              <PublicRatingDisplay userId={user.id} variant="student" />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Çalışma yeri tercihi</p>
            <p className="text-sm text-slate-800">{workSiteLabel[profile.workSitePreference]}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Çalışma modelleri</p>
            <p className="text-sm text-slate-800">
              {profile.availabilities.map((a) => availabilityLabel[a]).join(', ')}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Müsait günler</p>
            <p className="text-sm text-slate-800">
              {profile.availableDays.length
                ? WEEKDAY_ORDER.filter((d) => profile.availableDays.includes(d))
                    .map((d) => weekdayLabel[d])
                    .join(', ')
                : 'Belirtilmedi'}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Beceriler</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {profile.skills.map((s) => (
                <li
                  key={s.name}
                  className="rounded-lg bg-teal-50 px-2 py-1 text-xs font-medium text-teal-900"
                >
                  {s.name} · {skillLevelLabel[s.level]}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">İlgi alanları</p>
            <p className="text-sm text-slate-800">{profile.interests.join(', ') || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Biyografi</p>
            <p className="text-sm leading-relaxed text-slate-700">{profile.bio}</p>
          </div>
          {profile.portfolioLink && (
            <a
              href={profile.portfolioLink}
              target="_blank"
              rel="noreferrer"
              className="inline-block text-sm font-semibold text-teal-700 hover:underline"
            >
              Portfolyo linki
            </a>
          )}

          {match && (
            <div className="border-t border-slate-100 pt-4">
              <MatchScoreCard match={match} title="Bu ilan için AI uyumu" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
