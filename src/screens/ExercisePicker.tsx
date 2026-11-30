import { useState, type ReactNode } from 'react'
import { createExercise } from '../data/repo'
import type { Exercise, ExerciseKind } from '../data/types'
import { Button, Sheet } from '../ui/components'

export function ExerciseFields({
  value, onChange,
}: {
  value: Pick<Exercise, 'name' | 'notes' | 'kind' | 'perHand' | 'timed'>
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
  const [creating, setCreating] = useState<Pick<Exercise, 'name' | 'notes' | 'kind' | 'perHand' | 'timed'> | null>(null)
  const matches = [...exercises.values()]
    .filter((e) => !e.deletedAt && e.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name))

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
            <Button key={e.id} className="w-full text-left" disabled={disabled} onClick={() => onPick(e.id)}>
              {e.name}
            </Button>
          ))}
        </>
      )}
    </Sheet>
  )
}
