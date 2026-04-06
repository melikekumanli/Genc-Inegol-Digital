import { Link } from 'react-router-dom'
import { HeroSection } from '../components/HeroSection'
import {
  ArrowRight,
  BrainCircuit,
  Building2,
  CheckCircle2,
  GraduationCap,
  LineChart,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'

export function Landing() {
  return (
    <div className="space-y-20 pb-20 md:space-y-24 md:pb-24">
      <HeroSection
        eyebrow="İnegöl × Üniversite × Dijital"
        title="Mikro-staj ve proje pazaryeri: Genç İnegöl Dijital"
        subtitle="İşletmelerin dijital ihtiyaçları ile üniversite öğrencilerini, akademik denetim altında güvenli biçimde buluşturuyoruz. Gerçek projeler, ölçülebilir uyum ve şeffaf süreç."
      >
        <Link
          to="/register"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-teal-600 to-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-900/20 ring-1 ring-white/15 transition hover:from-teal-700 hover:to-teal-800"
        >
          Öğrenci Olarak Katıl
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to="/register"
          state={{ tab: 'business' }}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-md shadow-slate-900/[0.04] ring-1 ring-slate-100 transition hover:border-slate-300 hover:bg-slate-50/80"
        >
          İşletme Olarak Katıl
        </Link>
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 rounded-lg px-1 py-1 text-sm font-semibold text-teal-800 transition hover:bg-teal-50/60 hover:text-teal-900"
        >
          Projeleri Keşfet
          <ArrowRight className="h-4 w-4" />
        </Link>
      </HeroSection>

      <section>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">Nasıl çalışır?</h2>
        <p className="mt-3 max-w-2xl text-pretty text-slate-600">
          Üç adımda ilandan eşleşmeye: ilan yayınlanır, AI uyum skoru ile adaylar sıralanır, akademik onay ile süreç
          güvence altına alınır.
        </p>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Profil ve ilan',
              text: 'Öğrenci yetkinliklerini girer; işletme ihtiyacını ilan olarak tanımlar.',
            },
            {
              step: '02',
              title: 'AI Match Engine',
              text: 'Kural tabanlı skor; beceri, deneyim, ilgi, çalışma modeli ve portfolyo uyumu şeffaflaşır.',
            },
            {
              step: '03',
              title: 'Akademik denetim',
              text: 'Yönetim projeyi onaylar; başvurular izlenir, durumlar tek ekranda takip edilir.',
            },
          ].map((s) => (
            <li
              key={s.step}
              className="relative rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm shadow-slate-900/[0.03] ring-1 ring-slate-100/80 transition hover:-translate-y-0.5 hover:border-teal-100 hover:shadow-md hover:shadow-teal-900/[0.04]"
            >
              <span className="font-display text-sm font-bold tabular-nums text-teal-600">{s.step}</span>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl border border-teal-100/90 bg-gradient-to-br from-teal-50/70 via-white to-teal-50/30 p-8 shadow-md shadow-teal-900/[0.04] ring-1 ring-white/50 md:p-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800">
              <BrainCircuit className="h-5 w-5" />
              AI Match Engine
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
              Açıklanabilir uyum skoru — kara kutu değil
            </h2>
            <p className="mt-3 text-slate-600">
              Beceri eşleşmesi, deneyim seviyesi, ilgi alanları, çalışma modeli, proje tipi ve portfolyo benzerliği
              ağırlıklı olarak hesaplanır. Her skorun altında “neden?” maddeleri üretilir; jüriye anlatması kolaydır.
            </p>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-3 text-sm">
            {[
              ['Beceri', '%40'],
              ['Deneyim', '%20'],
              ['İlgi', '%10'],
              ['Çalışma modeli', '%10'],
              ['Proje tipi', '%10'],
              ['Portfolyo', '%10'],
            ].map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl bg-white/95 px-4 py-3 shadow-sm shadow-slate-900/[0.03] ring-1 ring-teal-100/80"
              >
                <p className="text-xs font-medium text-slate-500">{k}</p>
                <p className="font-display text-lg font-bold text-teal-800">{v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">Üç paydaş, tek çatı</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: GraduationCap,
              title: 'Öğrenci',
              text: 'Gerçek iş problemlerinde çalışın; portfolyonuzu güçlendirin, başvurularınızı tek yerden yönetin.',
              color: 'from-teal-600 to-emerald-600',
            },
            {
              icon: Building2,
              title: 'İşletme',
              text: 'Dijital işleri üniversite kalitesinde ele alın; adayları AI skoru ile hızlı ön seçin.',
              color: 'from-slate-800 to-slate-900',
            },
            {
              icon: ShieldCheck,
              title: 'Akademik yönetim',
              text: 'Onay/red, süreç durumları ve şeffaf kayıtlar ile ekosisteme güven verin.',
              color: 'from-indigo-600 to-violet-600',
            },
          ].map((c) => (
            <div
              key={c.title}
              className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm shadow-slate-900/[0.03] ring-1 ring-slate-100/80 transition hover:-translate-y-1 hover:border-slate-200 hover:shadow-lg hover:shadow-slate-900/[0.06]"
            >
              <span
                className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${c.color} text-white shadow-lg shadow-slate-900/15 ring-1 ring-white/20`}
              >
                <c.icon className="h-6 w-6" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{c.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">Öne çıkan özellikler</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Sparkles, t: 'Akıllı öneriler', d: 'Öğrenciye uygun ilanlar; işletmeye sıralı aday listesi.' },
            { icon: LineChart, t: 'Durum takibi', d: 'Taslaktan tamamlanana kadar proje yaşam döngüsü.' },
            { icon: Users, t: 'Başvuru yönetimi', d: 'Notlar, durum güncellemeleri ve hızlı karşılaştırma.' },
            { icon: CheckCircle2, t: 'Kurumsal güven', d: 'Açık tema, erişilebilir kartlar ve tutarlı tipografi.' },
          ].map((f) => (
            <div
              key={f.t}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/[0.03] ring-1 ring-slate-50 transition hover:border-teal-100/80 hover:shadow-md"
            >
              <f.icon className="h-6 w-6 text-teal-600" aria-hidden />
              <p className="mt-3 font-semibold text-slate-900">{f.t}</p>
              <p className="mt-2 text-sm text-slate-600">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 px-6 py-10 text-slate-300 shadow-lg shadow-slate-900/20 ring-1 ring-white/5 md:px-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="font-display text-lg font-semibold text-white">Genç İnegöl Dijital</p>
            <p className="mt-2 max-w-md text-sm leading-relaxed">
              Bu sürüm hackathon MVP’sidir; veriler tarayıcıda saklanır. Üretim için backend ve kimlik doğrulama
              eklenmelidir.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link to="/projects" className="hover:text-white">
              Projeler
            </Link>
            <Link to="/login" className="hover:text-white">
              Giriş
            </Link>
            <Link to="/register" className="hover:text-white">
              Kayıt
            </Link>
          </div>
        </div>
        <p className="mt-8 border-t border-slate-700 pt-6 text-xs text-slate-500">
          © {new Date().getFullYear()} Genç İnegöl Dijital — İnegöl iş dünyası ve üniversite iş birliği için tasarlandı.
        </p>
      </footer>
    </div>
  )
}
