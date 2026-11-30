import { formatSets, formatTarget, lastSets } from '../data/logic'
import { Button, Card, Page } from '../ui/components'
import { go } from '../ui/router'
import type { Data } from '../ui/useData'
import { useStart } from './Home'

export function RoutineDetail({ data, id }: { data: Data; id: string }) {
  const start = useStart(data)
  const routine = data.routines.find((r) => r.id === id)
  if (!routine) return <Page title="Routine not found" back="">{null}</Page>

  return (
    <Page title={routine.name} back="" action={<Button onClick={() => go(`edit/${id}`)}>Edit</Button>}>
      {routine.items.map((item, index) => {
        const exercise = data.exercises.get(item.exerciseId)
        const inSuperset = item.supersetWithNext || routine.items[index - 1]?.supersetWithNext
        return (
          <Card key={item.id}>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-bold">{exercise?.name}</h2>
              <span className="shrink-0 text-sm text-zinc-400">{formatTarget(item.targetSets, item.targetReps, exercise?.timed)}</span>
            </div>
            {inSuperset && <div className="text-xs font-semibold uppercase text-lime-400">Superset</div>}
            {exercise?.notes && <p className="text-sm text-zinc-500">{exercise.notes}</p>}
            <dl className="mt-2 space-y-1">
              {data.people.map((p) => (
                <div key={p.id} className="flex gap-2 text-sm">
                  <dt className="w-14 shrink-0 text-zinc-400">{p.name}</dt>
                  <dd>{formatSets(lastSets(data.sessions, item.exerciseId, p.id) ?? [], exercise)}</dd>
                </div>
              ))}
            </dl>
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
