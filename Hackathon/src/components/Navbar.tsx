import { Link, NavLink, useNavigate } from 'react-router-dom'
import { GraduationCap, LayoutDashboard, LogIn, LogOut, Menu, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../hooks/AuthContext'

function navClass(active: boolean): string {
  return `${
    active
      ? 'bg-teal-50/90 text-teal-800 shadow-sm shadow-teal-900/5'
      : 'text-slate-600 hover:bg-slate-50 hover:text-teal-700'
  } rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors`
}

export function Navbar() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)

  const dash =
    user?.role === 'student'
      ? '/dashboard/student'
      : user?.role === 'business'
        ? '/dashboard/business'
        : user?.role === 'university'
          ? '/dashboard/university'
          : '/dashboard/admin'

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/85 shadow-sm shadow-slate-900/[0.03] backdrop-blur-md backdrop-saturate-150">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-5">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 font-display text-lg font-semibold tracking-tight text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-teal-700 text-white shadow-md shadow-teal-900/15 ring-1 ring-white/20">
              <GraduationCap className="h-5 w-5" aria-hidden />
            </span>
            <span className="hidden sm:inline">Genç İnegöl Dijital</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={({ isActive }) => navClass(isActive)}>
              Ana Sayfa
            </NavLink>
            <NavLink to="/projects" className={({ isActive }) => navClass(isActive)}>
              Projeler
            </NavLink>
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <NavLink to={dash} className={({ isActive }) => navClass(isActive)}>
                Panel
              </NavLink>
              <button
                type="button"
                onClick={() => {
                  logout()
                  nav('/')
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm shadow-slate-900/5 hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4" />
                Çıkış
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-50/80 hover:text-teal-800"
              >
                <LogIn className="h-4 w-4" />
                Giriş
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-teal-600 to-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-teal-900/20 ring-1 ring-white/15 hover:from-teal-700 hover:to-teal-800"
              >
                <UserPlus className="h-4 w-4" />
                Kayıt Ol
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-xl border border-slate-200/90 bg-white p-2 shadow-sm shadow-slate-900/5 md:hidden"
          aria-label="Menü"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-100/80 bg-white/95 px-4 py-3 shadow-inner shadow-slate-900/[0.02] md:hidden">
          <div className="flex flex-col gap-1">
            <Link
              to="/"
              className="rounded-lg py-2.5 pl-2 font-medium text-slate-800 hover:bg-teal-50/60"
              onClick={() => setOpen(false)}
            >
              Ana Sayfa
            </Link>
            <Link
              to="/projects"
              className="rounded-lg py-2.5 pl-2 font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => setOpen(false)}
            >
              Projeler
            </Link>
            {user ? (
              <>
                <Link to={dash} className="py-2 font-medium text-slate-700" onClick={() => setOpen(false)}>
                  <LayoutDashboard className="mr-2 inline h-4 w-4" />
                  Panel
                </Link>
                <button
                  type="button"
                  className="py-2 text-left font-medium text-red-600"
                  onClick={() => {
                    logout()
                    setOpen(false)
                    nav('/')
                  }}
                >
                  Çıkış
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="py-2 font-medium text-teal-700" onClick={() => setOpen(false)}>
                  Giriş
                </Link>
                <Link
                  to="/register"
                  className="py-2 font-medium text-teal-700"
                  onClick={() => setOpen(false)}
                >
                  Kayıt Ol
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
