import { useState } from 'react'
import { newId } from '../data/id'
import { deleteRoutine, saveRoutine, updateExercise } from '../data/repo'
import type { Exercise, Routine, RoutineItem } from '../data/types'
import { Button, Card, Page, Sheet, useConfirm } from '../ui/components'
import { MuscleThumb } from '../ui/MuscleParts'
import { go } from '../ui/router'
import type { Data } from '../ui/useData'
import { ExerciseFields, ExercisePicker } from './ExercisePicker'

export function RoutineEdit({ data, id }: { data: Data; id: string }) {
  const stored = data.routines.find((r) => r.id === id)
  if (!stored) return <Page title="Routine not found" back="">{null}</Page>
  return <Editor key={id} data={data} stored={stored} />
}

// Changes are saved as you make them. Local state keeps typing smooth.
function Editor({ data, stored }: { data: Data; stored: Routine }) {
  const confirm = useConfirm()
  const [routine, setRoutine] = useState(stored)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Exercise | null>(null)

  const update = (next: Routine) => {
    setRoutine(next)
    if (next.name.trim()) void saveRoutine(next)
  }
  const setItems = (items: RoutineItem[]) => update({ ...routine, items })
  const patchItem = (index: number, patch: Partial<RoutineItem>) =>
    setItems(routine.items.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  const move = (index: number, by: number) => {
    const items = [...routine.items]
    const [item] = items.splice(index, 1)
    items.splice(index + by, 0, item)
    setItems(items)
  }
  const count = (text: string) => Math.min(999,Math.max(1, parseInt(text, 10) || 1))

  return (
    <Page title="Edit routine" back={`routine/${routine.id}`}>
      <input className="w-full" aria-label="Routine name" value={routine.name} onChange={(e) => update({ ...routine, name: e.target.value })} />
      {routine.items.map((item, index) => {
        const exercise = data.exercises.get(item.exerciseId)
        const name = exercise?.name ?? 'Exercise'
        return (
          <Card key={item.id} className="space-y-2">
            <div className="flex items-center gap-3">
              <MuscleThumb exercise={exercise} />
              <button type="button" className="min-h-10 min-w-0 flex-1 text-left font-bold" onClick={() => exercise && setEditing(exercise)}>
                {name} <span className="text-sm font-normal text-zinc-500">✎</span>
              </button>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 text-sm text-zinc-400">
                Sets
                <input type="number" inputMode="numeric" min={1} className="w-16" value={item.targetSets} onChange={(e) => patchItem(index, { targetSets: count(e.target.value) })} />
              </label>
              {item.targetReps !== null && (
                <label className="flex items-center gap-1 text-sm text-zinc-400">
                  {exercise?.timed ? 'Secs' : 'Reps'}
                  <input type="number" inputMode="numeric" min={1} className="w-16" value={item.targetReps} onChange={(e) => patchItem(index, { targetReps: count(e.target.value) })} />
                </label>
              )}
              <label className="ml-auto flex min-h-12 items-center gap-2 text-sm">
                <input type="checkbox" className="!min-h-0 h-6 w-6" checked={item.targetReps === null} onChange={(e) => patchItem(index, { targetReps: e.target.checked ? null : 8 })} />
                To failure
              </label>
            </div>
            {index < routine.items.length - 1 && (
              <label className="flex min-h-10 items-center gap-2 text-sm">
                <input type="checkbox" className="!min-h-0 h-6 w-6" checked={item.supersetWithNext} onChange={(e) => patchItem(index, { supersetWithNext: e.target.checked })} />
                Superset with next
              </label>
            )}
            <div className="flex gap-2">
              <Button aria-label={`Move ${name} up`} className="flex-1" disabled={index === 0} onClick={() => move(index, -1)}>↑</Button>
              <Button aria-label={`Move ${name} down`} className="flex-1" disabled={index === routine.items.length - 1} onClick={() => move(index, 1)}>↓</Button>
              <Button variant="danger" className="flex-1" onClick={() => setItems(routine.items.filter((_, i) => i !== index))}>Remove</Button>
            </div>
          </Card>
        )
      })}
      <Button className="w-full" onClick={() => setAdding(true)}>+ Add exercise</Button>
      <Button variant="primary" className="w-full" onClick={() => go(`routine/${routine.id}`)}>Done</Button>
      <Button
        variant="danger"
        className="w-full"
        onClick={async () => {
          const ok = await confirm({ message: `Delete routine "${routine.name}"? Past workouts are kept.`, confirm: 'Delete routine', danger: true })
          if (!ok) return
          await deleteRoutine(routine.id)
          go('')
        }}
      >
        Delete routine
      </Button>

      {adding && (
        <ExercisePicker
          title="Add exercise"
          exercises={data.exercises}
          onClose={() => setAdding(false)}
          onPick={(exerciseId) => {
            setItems([...routine.items, { id: newId(), exerciseId, targetSets: 3, targetReps: 8, supersetWithNext: false }])
            setAdding(false)
          }}
        />
      )}
      {editing && (
        <Sheet title="Edit exercise" onClose={() => setEditing(null)}>
          <ExerciseFields value={editing} onChange={(patch) => setEditing({ ...editing, ...patch })} />
          <Button
            variant="primary"
            className="w-full"
            disabled={!editing.name.trim()}
            onClick={async () => {
              await updateExercise(editing)
              setEditing(null)
            }}
          >
            Save exercise
          </Button>
        </Sheet>
      )}
    </Page>
  )
}
