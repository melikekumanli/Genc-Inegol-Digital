import { useEffect, useMemo, useState } from 'react'
import { SectionHeader } from '../components/SectionHeader'
import { FilterBar, defaultProjectFilters, type ProjectFilters } from '../components/FilterBar'
import { ProjectCard } from '../components/ProjectCard'
import { EmptyState } from '../components/EmptyState'
import { FolderOpen } from 'lucide-react'
import { getProjects } from '../services/projects'
import { getBusinessProfileByUserId } from '../services/businessProfiles'
import { useAuth } from '../hooks/AuthContext'
import { getStudentProfileByUserId } from '../services/studentProfiles'
import type { MatchResult } from '../types'
import { calculateStudentProjectMatch } from '../utils/aiMatchEngine'

function matchesFilters(p: ReturnType<typeof getProjects>[number], f: ProjectFilters): boolean {
  if (f.status !== 'all' && p.status !== f.status) return false
  if (f.workModel !== 'all' && p.workModel !== f.workModel) return false
  if (f.projectType !== 'all' && p.projectType !== f.projectType) return false
  if (f.skill !== 'all') {
    const has = p.requiredSkills.some((s) => s.name.toLowerCase() === f.skill.toLowerCase())
    if (!has) return false
  }
  if (f.query.trim()) {
    const q = f.query.toLowerCase()
    const biz = getBusinessProfileByUserId(p.businessUserId)
    const blob = `${p.title} ${p.description} ${p.tags.join(' ')} ${biz?.companyName ?? ''}`.toLowerCase()
    if (!blob.includes(q)) return false
  }
  return true
}

export function Projects() {
  const { user } = useAuth()
  const [filters, setFilters] = useState<ProjectFilters>(defaultProjectFilters)
  const studentProfile = user?.role === 'student' ? getStudentProfileByUserId(user.id) : undefined

  const list = useMemo(() => {
    return getProjects()
      .filter((p) => matchesFilters(p, filters))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [filters])

  const [matches, setMatches] = useState<Record<string, MatchResult>>({})
  const listIds = list.map((p) => p.id).join(',')

  useEffect(() => {
    if (!studentProfile || !listIds) {
      setMatches({})
      return
    }
    let cancelled = false
    ;(async () => {
      const next: Record<string, MatchResult> = {}
      for (const p of list) {
        const b = getBusinessProfileByUserId(p.businessUserId)
        next[p.id] = await calculateStudentProjectMatch(studentProfile, p, b)
      }
      if (!cancelled) setMatches(next)
    })()
    return () => {
      cancelled = true
    }
  }, [studentProfile, listIds])

  return (
    <div>
      <SectionHeader
        title="Projeler"
        subtitle="Açık ilanları arayın, filtreleyin ve detay sayfasından başvurun."
      />
      <FilterBar value={filters} onChange={setFilters} />

      <div className="mt-8 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
        {list.map((p) => {
          const m = studentProfile ? matches[p.id] : undefined
          const matchPercent = m?.score
          const matchLabel = m?.label
          return (
            <ProjectCard key={p.id} project={p} matchPercent={matchPercent} matchLabel={matchLabel} />
          )
        })}
      </div>

      {list.length === 0 && (
        <div className="mt-10">
          <EmptyState
            icon={FolderOpen}
            title="Sonuç bulunamadı"
            description="Filtreleri gevşetmeyi veya arama terimini değiştirmeyi deneyin."
          />
        </div>
      )}
    </div>
  )
}
