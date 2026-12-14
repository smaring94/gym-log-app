import { useState, type ReactNode } from 'react'
import { LIBRARY } from '../data/library'
import { muscleLabel, musclesOf } from '../data/muscles'
import { createExercise } from '../data/repo'
import type { Exercise, ExerciseKind } from '../data/types'
import { Button, Sheet } from '../ui/components'
import { MusclePicker } from '../ui/MuscleParts'

type Editable = Pick<Exercise, 'name' | 'notes' | 'kind' | 'perHand' | 'timed' | 'muscles'>

export function ExerciseFields({
  value, onChange,
}: {
  value: Editable & { id?: string }
  onChange: (patch: Partial<Exercise>) => void
}) {
  return (
    <div className="space-y-2">
      <input className="w-full" aria-label="Exercise name" placeholder="Exercise name" value={value.name} onChange={(e) => onChange({ name: e.target.value })} />
      <select className="w-full" aria-label="Type" value={value.kind} onChange={(e) => onChange({ kind: e.target.value as ExerciseKind })}>
        <option value="weighted">Weights</option>
        <option value="bodyweight">Bodyweight (+ added weight)</option>
      </select>
      <label className="flex min-h-12 items-center gap-3">
        <input type="checkbox" className="!min-h-0 h-6 w-6" checked={value.perHand} onChange={(e) => onChange({ perHand: e.target.checked })} />
        Weight is per hand
      </label>
      <label className="flex min-h-12 items-center gap-3">
        <input type="checkbox" className="!min-h-0 h-6 w-6" checked={value.timed ?? false} onChange={(e) => onChange({ timed: e.target.checked })} />
        Timed (seconds instead of reps)
      </label>
      <input className="w-full" aria-label="Notes" placeholder="Notes (optional)" value={value.notes} onChange={(e) => onChange({ notes: e.target.value })} />
      <MusclePicker value={musclesOf(value)} onChange={(muscles) => onChange({ muscles })} />
    </div>
  )
}

/** Choose an existing exercise or create a new one. */
export function ExercisePicker({
  title, exercises, onPick, onClose, extra, disabled = false,
}: {
  title: string
  exercises: Map<string, Exercise>
  onPick: (exerciseId: string) => void
  onClose: () => void
  extra?: ReactNode
  disabled?: boolean
}) {
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState<Editable | null>(null)
  const matches = [...exercises.values()]
    .filter((e) => !e.deletedAt && e.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name))
  const have = new Set([...exercises.values()].filter((e) => !e.deletedAt).map((e) => e.name.trim().toLowerCase()))
  const q = search.trim().toLowerCase()
  const fromLibrary = LIBRARY.filter(
    (e) => !have.has(e.name.toLowerCase()) &&
      (e.name.toLowerCase().includes(q) || e.group.toLowerCase().includes(q) ||
        e.muscles.primary.some((id) => muscleLabel(id).toLowerCase().includes(q))),
  )

  return (
    <Sheet title={title} onClose={onClose}>
      {extra}
      {creating ? (
        <>
          <ExerciseFields value={creating} onChange={(patch) => setCreating({ ...creating, ...patch })} />
          <Button
            variant="primary"
            className="w-full"
            disabled={disabled || !creating.name.trim()}
            onClick={async () => onPick(await createExercise({ ...creating, name: creating.name.trim() }))}
          >
            Create and add
          </Button>
          <Button className="w-full" onClick={() => setCreating(null)}>Back to list</Button>
        </>
      ) : (
        <>
          <input className="w-full" aria-label="Search exercises" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Button className="w-full" onClick={() => setCreating({ name: search, notes: '', kind: 'weighted', perHand: false })}>
            + New exercise
          </Button>
          {matches.map((e) => (
            <Button key={e.id} className="w-full py-2 text-left" disabled={disabled} onClick={() => onPick(e.id)}>
              <span className="block">{e.name}</span>
              <span className="block text-xs font-normal text-zinc-400">
                {musclesOf(e).primary.map(muscleLabel).join(', ') || 'No muscles set'}
              </span>
            </Button>
          ))}
          {fromLibrary.length > 0 && (
            <>
              <h3 className="pt-2 text-sm font-bold text-zinc-300">Exercise library</h3>
              <p className="text-xs text-zinc-400">
                Common exercises with their muscles checked against two sources. Tap one to add it to your list.
              </p>
              {fromLibrary.map((e) => (
                <Button
                  key={e.name}
                  className="w-full py-2 text-left"
                  disabled={disabled}
                  onClick={async () =>
                    onPick(await createExercise({
                      name: e.name, notes: '', kind: e.kind, perHand: e.perHand ?? false, timed: e.timed, muscles: e.muscles,
                    }))
                  }
                >
                  <span className="block">{e.name}</span>
                  <span className="block text-xs font-normal text-zinc-400">
                    {e.group} · {e.muscles.primary.map(muscleLabel).join(', ')}
                  </span>
                </Button>
              ))}
            </>
          )}
        </>
      )}
    </Sheet>
  )
}
