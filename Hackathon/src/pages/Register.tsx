import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import type { SkillEntry, SkillLevel, StudentAvailability } from '../types'
import { registerAccount } from '../services/registerUser'
import { useAuth } from '../hooks/AuthContext'
import { skillLevelLabel, availabilityLabel } from '../utils/labels'
import { Plus, X } from 'lucide-react'

const LEVELS: SkillLevel[] = ['baslangic', 'orta', 'ileri', 'uzman']
const WORK_MODELS = Object.keys(availabilityLabel) as StudentAvailability[]

type RegisterTab = 'student' | 'business' | 'university'

export function Register() {
  const nav = useNavigate()
  const loc = useLocation()
  const { refresh } = useAuth()

  const tabFromState = (loc.state as { tab?: string } | null)?.tab
  const initialTab: RegisterTab =
    tabFromState === 'business' ? 'business' : tabFromState === 'university' ? 'university' : 'student'

  const [tab, setTab] = useState<RegisterTab>(initialTab)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regLinkedin, setRegLinkedin] = useState('')
  const [error, setError] = useState('')

  const [department, setDepartment] = useState('')
  const [classYear, setClassYear] = useState(2)
  const [availabilities, setAvailabilities] = useState<StudentAvailability[]>(['proje-bazli'])
  const [bio, setBio] = useState('')
  const [portfolioSummary, setPortfolioSummary] = useState('')
  const [portfolioLink, setPortfolioLink] = useState('')
  const [interests, setInterests] = useState<string[]>([])
  const [interestDraft, setInterestDraft] = useState('')
  const [skills, setSkills] = useState<SkillEntry[]>([{ name: '', level: 'orta' }])

  const [companyName, setCompanyName] = useState('')
  const [sector, setSector] = useState('')
  const [description, setDescription] = useState('')
  const [locationBiz, setLocationBiz] = useState('İnegöl')
  const [contactName, setContactName] = useState('')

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

  function addSkillRow() {
    setSkills((prev) => [...prev, { name: '', level: 'orta' }])
  }

  function updateSkill(i: number, patch: Partial<SkillEntry>) {
    setSkills((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)))
  }

  function removeSkillRow(i: number) {
    setSkills((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== i)))
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password.length < 4) {
      setError('Şifre en az 4 karakter olmalıdır.')
      return
    }
    try {
      if (tab === 'student') {
        const cleanedSkills = skills
          .map((s) => ({ name: s.name.trim(), level: s.level }))
          .filter((s) => s.name.length > 0)
        if (cleanedSkills.length === 0) {
          setError('En az bir beceri adı girin veya + ile satır ekleyin.')
          return
        }
        if (availabilities.length === 0) {
          setError('En az bir çalışma modeli seçin.')
          return
        }
        registerAccount({
          role: 'student',
          name,
          email,
          password,
          phone: regPhone.trim() || undefined,
          linkedin: regLinkedin.trim() || undefined,
          student: {
            department: department || 'Genel',
            classYear: Math.min(4, Math.max(1, classYear)),
            skills: cleanedSkills,
            interests,
            availabilities,
            portfolioSummary: portfolioSummary || 'Kısa portfolyo özeti eklenecek.',
            portfolioLink: portfolioLink.trim(),
            previousProjectTags: [],
            bio: bio || 'Merhaba, platform üzerinden projelere katılmak istiyorum.',
            workSitePreference: 'esnek',
            availableDays: [],
          },
        })
        refresh()
        nav('/dashboard/student', { replace: true })
        return
      }
      if (tab === 'university') {
        registerAccount({
          role: 'university',
          name,
          email,
          password,
        })
        refresh()
        nav('/dashboard/university', { replace: true })
        return
      }
      registerAccount({
        role: 'business',
        name: contactName || name,
        email,
        password,
        phone: regPhone.trim() || undefined,
        linkedin: regLinkedin.trim() || undefined,
        business: {
          companyName: companyName || 'Şirketim',
          sector: sector || 'Hizmet',
          description: description || 'Yerel işletme',
          location: locationBiz,
          contactName: contactName || name,
          operatingDays: [],
        },
      })
      refresh()
      nav('/dashboard/business', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt başarısız')
    }
  }

  const tabs: { id: RegisterTab; label: string }[] = [
    { id: 'student', label: 'Öğrenci' },
    { id: 'business', label: 'İşletme' },
    { id: 'university', label: 'Üniversite' },
  ]

  return (
    <div className="mx-auto max-w-lg">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="font-display text-2xl font-bold text-slate-900">Kayıt ol</h1>
        <p className="mt-2 text-sm text-slate-600">
          Rolünüzü seçin ve temel bilgileri doldurun. Üniversite hesabı öğrenci başvurularını onaylamak içindir.
        </p>

        <div className="mt-6 flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-w-0 flex-1 rounded-lg py-2.5 text-xs font-semibold transition sm:text-sm ${
                tab === id ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <div>
            <label className="text-sm font-medium text-slate-700">Ad Soyad</label>
            <input
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-500/30"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">E-posta</label>
            <input
              required
              type="email"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-500/30"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Şifre</label>
            <input
              required
              type="password"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-500/30"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {(tab === 'student' || tab === 'business') && (
            <>
              <div>
                <label className="text-sm font-medium text-slate-700">
                  Telefon <span className="font-normal text-slate-500">(isteğe bağlı, eşleşme sonrası)</span>
                </label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+90 ..."
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">
                  LinkedIn <span className="font-normal text-slate-500">(isteğe bağlı)</span>
                </label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  value={regLinkedin}
                  onChange={(e) => setRegLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                />
              </div>
            </>
          )}

          {tab === 'student' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-slate-700">Bölüm</label>
                  <input
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Sınıf (1-4)</label>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    value={classYear}
                    onChange={(e) => setClassYear(Number(e.target.value))}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Uygun olduğunuz çalışma modelleri (birden fazla seçebilirsiniz)
                </label>
                <div className="mt-2 flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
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

              <div>
                <label className="text-sm font-medium text-slate-700">Öne çıkan beceriler</label>
                <p className="mt-0.5 text-xs text-slate-500">Her satırda beceri adı ve seviye; + ile yeni satır.</p>
                <div className="mt-2 space-y-2">
                  {skills.map((s, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-2">
                      <input
                        placeholder="örn. React"
                        className="min-w-[100px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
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
                        onClick={() => removeSkillRow(i)}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600"
                        title="Satırı kaldır"
                        aria-label="Satırı kaldır"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addSkillRow}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
                  >
                    <Plus className="h-4 w-4" />
                    Beceri ekle
                  </button>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">İlgi alanları</label>
                <p className="mt-0.5 text-xs text-slate-500">Yazıp Enter veya Ekle ile ekleyin; rozetten kaldırabilirsiniz.</p>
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
                    placeholder="örn. Web geliştirme"
                    value={interestDraft}
                    onChange={(e) => setInterestDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addInterest()
                      }
                    }}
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

              <div>
                <label className="text-sm font-medium text-slate-700">Portfolyo özeti</label>
                <textarea
                  rows={2}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  value={portfolioSummary}
                  onChange={(e) => setPortfolioSummary(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Portfolyo linki (opsiyonel)</label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  value={portfolioLink}
                  onChange={(e) => setPortfolioLink(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Kısa biyografi</label>
                <textarea
                  rows={2}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
            </>
          )}

          {tab === 'university' && (
            <p className="rounded-xl border border-violet-100 bg-violet-50/80 p-3 text-sm text-violet-900">
              Bu kayıt türü staj / proje onayı veren kurum temsilcileri içindir. Ek profil alanı gerekmez.
            </p>
          )}

          {tab === 'business' && (
            <>
              <div>
                <label className="text-sm font-medium text-slate-700">Şirket ünvanı</label>
                <input
                  required
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Sektör</label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Yetkili kişi</label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Konum</label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  value={locationBiz}
                  onChange={(e) => setLocationBiz(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Şirket açıklaması</label>
                <textarea
                  rows={3}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </>
          )}

          {error && <p className="text-sm font-medium text-red-600">{error}</p>}

          <button
            type="submit"
            className="w-full rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Hesap oluştur
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Zaten hesabın var mı?{' '}
          <Link to="/login" className="font-semibold text-teal-700">
            Giriş yap
          </Link>
        </p>
      </div>
    </div>
  )
}
