import { formatSets, formatTarget, lastSets } from '../data/logic'
import { MUSCLES, musclesOf, routineVolume, sets } from '../data/muscles'
import { BodyModel, type Levels, type Notes } from '../ui/BodyModel'
import { Button, Card, Page } from '../ui/components'
import { MuscleChips, MuscleThumb } from '../ui/MuscleParts'
import { go } from '../ui/router'
import type { Data } from '../ui/useData'
import { useStart } from './Home'

export function RoutineDetail({ data, id }: { data: Data; id: string }) {
  const start = useStart(data)
  const routine = data.routines.find((r) => r.id === id)
  if (!routine) return <Page title="Routine not found" back="">{null}</Page>

  // How much each muscle gets in one go through this routine.
  const volume = routineVolume(routine.items, data.exercises)
  const most = Math.max(0, ...Object.values(volume))
  const worked = MUSCLES.filter((m) => volume[m.id] > 0).sort((a, b) => volume[b.id] - volume[a.id])
  const levels: Levels = Object.fromEntries(worked.map((m) => [m.id, volume[m.id] / most]))
  const notes: Notes = Object.fromEntries(worked.map((m) => [m.id, `${sets(volume[m.id])} sets`]))

  return (
    <Page title={routine.name} back="" action={<Button onClick={() => go(`edit/${id}`)}>Edit</Button>}>
      {worked.length > 0 && (
        <Card className="space-y-3">
          <h2 className="font-bold">Muscles worked</h2>
          <BodyModel levels={levels} notes={notes} label={`Muscles worked in ${routine.name}: ${worked.map((m) => m.label).join(', ')}`} />
          <ul className="flex flex-wrap gap-1.5">
            {worked.map((m) => (
              <li key={m.id} className="rounded-full bg-zinc-800 px-3 py-1 text-sm">
                {m.label} <b className="text-lime-400">{sets(volume[m.id])}</b>
              </li>
            ))}
          </ul>
          <p className="text-xs text-zinc-500">
            Sets per workout. Helper muscles count as half a set. Red means the most work, yellow a little.
          </p>
        </Card>
      )}
      {routine.items.map((item, index) => {
        const exercise = data.exercises.get(item.exerciseId)
        const inSuperset = item.supersetWithNext || routine.items[index - 1]?.supersetWithNext
        return (
          <Card key={item.id} className="flex gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-bold">{exercise?.name}</h2>
                <span className="shrink-0 text-sm text-zinc-400">{formatTarget(item.targetSets, item.targetReps, exercise?.timed)}</span>
              </div>
              {inSuperset && <div className="text-xs font-semibold uppercase text-lime-400">Superset</div>}
              <MuscleChips muscles={musclesOf(exercise)} />
              {exercise?.notes && <p className="text-sm text-zinc-500">{exercise.notes}</p>}
              <dl className="mt-2 space-y-1">
                {data.people.map((p) => (
                  <div key={p.id} className="flex gap-2 text-sm">
                    <dt className="w-14 shrink-0 text-zinc-400">{p.name}</dt>
                    <dd>{formatSets(lastSets(data.sessions, item.exerciseId, p.id) ?? [], exercise)}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <MuscleThumb exercise={exercise} />
          </Card>
        )
      })}
      {!routine.items.length && <p className="text-zinc-400">No exercises yet. Tap Edit to add some.</p>}
      <Button variant="primary" className="min-h-14 w-full text-lg" disabled={!routine.items.length} onClick={() => start(id)}>
        Start
      </Button>
    </Page>
  )
}
