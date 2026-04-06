import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import type { UserRole } from '../types'
import { GraduationCap, Building2, Shield, School } from 'lucide-react'

export function Login() {
  const { loginWithEmail, demoLogin } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const from = (loc.state as { from?: string } | null)?.from ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  function redirectByRole(role: UserRole) {
    if (role === 'student') nav('/dashboard/student', { replace: true })
    else if (role === 'business') nav('/dashboard/business', { replace: true })
    else if (role === 'university') nav('/dashboard/university', { replace: true })
    else nav('/dashboard/admin', { replace: true })
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const res = loginWithEmail(email, password)
    if (!res.ok) {
      setError(res.error)
      return
    }
    redirectByRole(res.user.role)
  }

  function quick(role: UserRole) {
    setError('')
    const u = demoLogin(role)
    if (u) redirectByRole(role)
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="font-display text-2xl font-bold text-slate-900">Giriş yap</h1>
        <p className="mt-2 text-sm text-slate-600">
          Demo için hızlı giriş kullanabilir veya kayıtlı e-posta ile giriş yapabilirsiniz.
        </p>

        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="email">
              E-posta
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500/20 focus:ring-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="password">
              Şifre
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none ring-teal-500/20 focus:ring-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p className="text-sm font-medium text-red-600">{error}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Giriş yap
          </button>
        </form>

        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Hızlı demo giriş</p>
          <div className="mt-3 grid gap-2">
            <button
              type="button"
              onClick={() => quick('student')}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <GraduationCap className="h-4 w-4 text-teal-600" />
              Demo Öğrenci
            </button>
            <button
              type="button"
              onClick={() => quick('business')}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <Building2 className="h-4 w-4 text-slate-700" />
              Demo İşletme
            </button>
            <button
              type="button"
              onClick={() => quick('university')}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <School className="h-4 w-4 text-violet-600" />
              Demo Üniversite
            </button>
            <button
              type="button"
              onClick={() => quick('admin')}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <Shield className="h-4 w-4 text-indigo-600" />
              Demo Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          Hesabın yok mu?{' '}
          <Link to="/register" className="font-semibold text-teal-700 hover:text-teal-800">
            Kayıt ol
          </Link>
        </p>
        <p className="mt-2 text-center text-sm">
          <Link to={from === '/login' ? '/' : from} className="text-slate-500 hover:text-slate-700">
            Ana sayfaya dön
          </Link>
        </p>
      </div>
    </div>
  )
}
