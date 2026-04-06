import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'

export function HeroSection({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string
  title: string
  subtitle: string
  children?: ReactNode
}) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-br from-white via-teal-50/35 to-slate-50/90 px-6 py-14 shadow-md shadow-slate-900/[0.04] ring-1 ring-white/60 md:px-12 md:py-16">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-slate-200/35 blur-3xl" />
      <div className="relative max-w-3xl">
        {eyebrow && (
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-teal-800 shadow-sm shadow-teal-900/5 ring-1 ring-teal-100/80">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" aria-hidden />
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-balance text-3xl font-bold tracking-tight text-slate-900 md:text-4xl lg:text-5xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-slate-600">{subtitle}</p>
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  )
}
