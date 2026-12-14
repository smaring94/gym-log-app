import { useState, type ReactNode } from 'react'
import { LIBRARY, type LibraryGroup } from '../data/library'
import { muscleLabel, musclesOf } from '../data/muscles'
import { createExercise } from '../data/repo'
import type { Exercise, ExerciseKind, ExerciseMuscles } from '../data/types'
import { BodyModel } from '../ui/BodyModel'
import { Button, Sheet } from '../ui/components'
import { describeMuscles, exerciseLevels, MusclePicker } from '../ui/MuscleParts'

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

const GROUPS: LibraryGroup[] = ['Chest', 'Shoulders', 'Arms', 'Back', 'Legs', 'Core']

/** One exercise in the list, with a small muscle figure. */
function Row({
  name, detail, muscles, disabled, onClick,
}: { name: string; detail?: string; muscles: ExerciseMuscles; disabled: boolean; onClick: () => void }) {
  const main = muscles.primary.map(muscleLabel).join(', ') || 'No muscles set'
  return (
    <button
      type="button"
      className="flex w-full items-center gap-3 rounded-xl bg-zinc-800 p-2 text-left active:bg-zinc-700 disabled:opacity-40"
      disabled={disabled}
      onClick={onClick}
    >
      <span className="shrink-0 rounded-lg bg-zinc-950/60 p-1">
        <BodyModel size="small" levels={exerciseLevels(muscles)} label={describeMuscles(muscles)} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{name}</span>
        <span className="block text-xs font-normal text-zinc-400">{detail ? `${detail} · ${main}` : main}</span>
      </span>
    </button>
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
  const [group, setGroup] = useState<'All' | LibraryGroup>('All')
  const matches = [...exercises.values()]
    .filter((e) => !e.deletedAt && e.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name))
  const have = new Set([...exercises.values()].filter((e) => !e.deletedAt).map((e) => e.name.trim().toLowerCase()))
  const q = search.trim().toLowerCase()
  const fromLibrary = LIBRARY.filter(
    (e) => !have.has(e.name.toLowerCase()) && (group === 'All' || e.group === group) &&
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
          <input className="w-full" aria-label="Search exercises" placeholder="Search by name or muscle" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Button variant="primary" className="w-full" onClick={() => setCreating({ name: search, notes: '', kind: 'weighted', perHand: false })}>
            + Create a new exercise
          </Button>
          {matches.length > 0 && <h3 className="pt-1 text-sm font-bold text-zinc-300">Your exercises</h3>}
          {matches.map((e) => (
            <Row
              key={e.id}
              name={e.name}
              muscles={musclesOf(e)}
              disabled={disabled}
              onClick={() => onPick(e.id)}
            />
          ))}
          <h3 className="pt-1 text-sm font-bold text-zinc-300">Exercise library</h3>
          <p className="text-xs text-zinc-400">
            Common exercises, with their muscles checked against two sources. Tap one to add it.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(['All', ...GROUPS] as const).map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={group === g}
                className={`min-h-10 rounded-full px-3 text-sm font-semibold ${group === g ? 'bg-lime-400 text-zinc-950' : 'bg-zinc-800 text-zinc-300'}`}
                onClick={() => setGroup(g)}
              >
                {g}
              </button>
            ))}
          </div>
          {fromLibrary.length === 0 && <p className="text-sm text-zinc-500">Nothing in the library matches.</p>}
          {fromLibrary.map((e) => (
            <Row
              key={e.name}
              name={e.name}
              detail={e.group}
              muscles={e.muscles}
              disabled={disabled}
              onClick={async () =>
                onPick(await createExercise({
                  name: e.name, notes: '', kind: e.kind, perHand: e.perHand ?? false, timed: e.timed, muscles: e.muscles,
                }))
              }
            />
          ))}
        </>
      )}
    </Sheet>
  )
}
