import { Plus, Trash2 } from 'lucide-react'
import type { TeamRoleSlot } from '../../types'

type Props = {
  value: TeamRoleSlot[]
  onChange: (next: TeamRoleSlot[]) => void
}

export function TeamStructureBuilder({ value, onChange }: Props) {
  function addRow() {
    onChange([...value, { role: '', requiredCount: 1 }])
  }

  function updateRow(i: number, patch: Partial<TeamRoleSlot>) {
    onChange(value.map((row, idx) => (idx === i ? { ...row, ...patch } : row)))
  }

  function removeRow(i: number) {
    onChange(value.filter((_, idx) => idx !== i))
  }

  const total = value.reduce((s, r) => s + Math.max(1, r.requiredCount), 0)

  return (
    <div className="rounded-xl border border-violet-100 bg-gradient-to-br from-violet-50/50 to-white p-4 ring-1 ring-violet-100/80">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900">Ekip yapısı</p>
          <p className="text-xs text-slate-600">
            Boş bırakırsanız tekil başvuru (klasik) akışı kullanılır. En az iki toplam pozisyon ekip modunu açar.
          </p>
        </div>
        <span className="rounded-lg bg-white px-2 py-1 text-xs font-medium text-violet-900 ring-1 ring-violet-200">
          Toplam {total || 1} kişi (yaklaşık)
        </span>
      </div>

      <div className="mt-3 space-y-2">
        {value.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/80 px-3 py-4 text-center text-xs text-slate-600">
            Henüz rol eklenmedi — ilan tek öğrenci ile doldurulabilir.
          </p>
        ) : (
          value.map((row, i) => (
            <div key={i} className="flex flex-wrap items-end gap-2 rounded-lg border border-slate-200 bg-white p-2">
              <div className="min-w-[160px] flex-1">
                <label className="text-[10px] font-semibold uppercase text-slate-500">Rol adı</label>
                <input
                  className="mt-0.5 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                  placeholder="örn. Frontend Developer"
                  value={row.role}
                  onChange={(e) => updateRow(i, { role: e.target.value })}
                />
              </div>
              <div className="w-24">
                <label className="text-[10px] font-semibold uppercase text-slate-500">Kişi</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                  value={row.requiredCount}
                  onChange={(e) => updateRow(i, { requiredCount: Math.max(1, Number(e.target.value) || 1) })}
                />
              </div>
              <button
                type="button"
                onClick={() => removeRow(i)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600"
                aria-label="Satırı kaldır"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <button
        type="button"
        onClick={addRow}
        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-50"
      >
        <Plus className="h-4 w-4" />
        Rol ekle
      </button>
    </div>
  )
}
