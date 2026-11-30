import { useState } from 'react'
import { buildFormExercise, formatSets, formatTarget, lastSets } from '../data/logic'
import type { FormExercise, FormPerson, WorkoutForm } from '../data/types'
import { Button, Card } from '../ui/components'
import type { Data } from '../ui/useData'
import { ExercisePicker } from './ExercisePicker'
import { PersonSets } from './PersonSets'

/** `swapKey` is set when replacing an exercise, empty when adding one. */
type Picking = { swapKey?: string; who: string[] }

/** The cards used both for the active workout and for editing a past one. */
export function WorkoutEditor({
  data, form, showLast, onChange,
}: {
  data: Data
  form: WorkoutForm
  showLast: boolean
  onChange: (form: WorkoutForm) => void
}) {
  const [picking, setPicking] = useState<Picking | null>(null)
  const present = data.people.filter((p) => form.present.includes(p.id))

  const togglePresent = (id: string) =>
    onChange({
      ...form,
      present: form.present.includes(id) ? form.present.filter((x) => x !== id) : [...form.present, id],
    })

  const patchPerson = (key: string, personId: string, patch: Partial<FormPerson>) =>
    onChange({
      ...form,
      exercises: form.exercises.map((ex) =>
        ex.key === key
          ? { ...ex, people: { ...ex.people, [personId]: { ...ex.people[personId], ...patch } } }
          : ex,
      ),
    })

  const pick = (exerciseId: string) => {
    if (!picking) return
    const old = form.exercises.find((ex) => ex.key === picking.swapKey)
    const added = buildFormExercise(
      data.sessions, data.people, exerciseId,
      old?.targetSets ?? 3, old ? old.targetReps : 8, false, picking.who,
    )
    let exercises: FormExercise[]
    if (old) {
      const people = { ...old.people }
      for (const id of picking.who) people[id] = { ...people[id], on: false }
      const stillUsed = Object.values(people).some((p) => p.on)
      exercises = form.exercises.flatMap((ex) =>
        ex.key !== old.key ? [ex] : stillUsed ? [{ ...old, people }, added] : [added],
      )
    } else {
      exercises = [...form.exercises, added]
    }
    onChange({ ...form, exercises })
    setPicking(null)
  }

  return (
    <>
      <div className="flex gap-2">
        {data.people.map((p) => {
          const on = form.present.includes(p.id)
          return (
            <Button key={p.id} aria-pressed={on} variant={on ? 'primary' : 'secondary'} className="flex-1" onClick={() => togglePresent(p.id)}>
              {p.name} {on ? '✓' : '(away)'}
            </Button>
          )
        })}
      </div>

      {form.exercises.map((ex, index) => {
        const exercise = data.exercises.get(ex.exerciseId)
        const name = exercise?.name ?? 'Exercise'
        const superset = ex.supersetWithNext || form.exercises[index - 1]?.supersetWithNext
        return (
          <Card key={ex.key} className="!p-2">
            <div className="mb-2 flex items-start gap-2 px-1">
              <div className="min-w-0 flex-1">
                <h2 className="font-bold">{name}</h2>
                <div className="text-sm text-zinc-400">
                  {showLast && formatTarget(ex.targetSets, ex.targetReps, exercise?.timed)}
                  {superset && <span className="ml-2 font-semibold uppercase text-lime-400">Superset</span>}
                </div>
                {exercise?.notes && <p className="text-xs text-zinc-500">{exercise.notes}</p>}
              </div>
              <Button aria-label={`Swap ${name}`} className="!min-h-10 text-sm" onClick={() => setPicking({ swapKey: ex.key, who: form.present })}>
                Swap
              </Button>
            </div>
            <div className={`grid gap-2 ${present.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {present.map((p) => {
                const person = ex.people[p.id]
                if (!person) return null
                const last = showLast ? lastSets(data.sessions, ex.exerciseId, p.id) : undefined
                return (
                  <div key={p.id} className="min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-1 px-1">
                      <span className="truncate font-semibold">{p.name}</span>
                      <Button
                        aria-label={`${person.on ? 'Skip' : 'Add'} ${name} for ${p.name}`}
                        className="!min-h-10 !px-3 text-sm"
                        onClick={() => patchPerson(ex.key, p.id, { on: !person.on })}
                      >
                        {person.on ? 'Skip' : 'Add'}
                      </Button>
                    </div>
                    {showLast && (
                      <div className="px-1 text-xs text-zinc-500">Last: {formatSets(last ?? [], exercise)}</div>
                    )}
                    {person.on ? (
                      <PersonSets
                        label={`${p.name} ${name}`}
                        sets={person.sets}
                        bodyweight={exercise?.kind === 'bodyweight'}
                        perHand={exercise?.perHand ?? false}
                        timed={exercise?.timed ?? false}
                        onChange={(sets) => patchPerson(ex.key, p.id, { sets })}
                      />
                    ) : (
                      <p className="px-1 py-3 text-sm text-zinc-500">Skipped</p>
                    )}
                  </div>
                )
              })}
            </div>
          </Card>
        )
      })}

      <Button className="w-full" onClick={() => setPicking({ who: form.present })}>+ Add exercise</Button>

      {picking && (
        <ExercisePicker
          title={picking.swapKey ? 'Swap exercise' : 'Add exercise'}
          exercises={data.exercises}
          disabled={!picking.who.length}
          onClose={() => setPicking(null)}
          onPick={pick}
          extra={
            <div className="space-y-1">
              <div className="text-sm text-zinc-400">For who? (today only, the routine stays the same)</div>
              <div className="flex gap-2">
                {present.map((p) => {
                  const on = picking.who.includes(p.id)
                  return (
                    <Button
                      key={p.id}
                      aria-pressed={on}
                      variant={on ? 'primary' : 'secondary'}
                      className="flex-1"
                      onClick={() => setPicking({ ...picking, who: on ? picking.who.filter((x) => x !== p.id) : [...picking.who, p.id] })}
                    >
                      {p.name}
                    </Button>
                  )
                })}
              </div>
            </div>
          }
        />
      )}
    </>
  )
}
