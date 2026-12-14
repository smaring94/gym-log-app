import { useState } from 'react'
import { daysAgo, lastDone } from '../data/logic'
import { createRoutine, startWorkout } from '../data/repo'
import { Button, Card, Page, Sheet, useConfirm } from '../ui/components'
import { go } from '../ui/router'
import type { Data } from '../ui/useData'

export function useStart(data: Data) {
  const confirm = useConfirm()
  return async (routineId: string) => {
    if (data.draft) {
      const replace = await confirm({
        message: `A ${data.draft.routineName} workout is in progress. Discard it and start a new one?`,
        confirm: 'Discard and start new',
        danger: true,
      })
      if (!replace) return
    }
    await startWorkout(routineId)
    go('workout')
  }
}

export function Home({ data }: { data: Data }) {
  const start = useStart(data)
  const [name, setName] = useState<string | null>(null)

  const create = async () => {
    if (!name?.trim()) return
    const id = await createRoutine(name.trim())
    setName(null)
    go(`edit/${id}`)
  }

  return (
    <Page title="Gym Log">
      {data.draft && (
        <Button variant="primary" className="w-full py-4 text-lg" onClick={() => go('workout')}>
          Resume {data.draft.routineName}
        </Button>
      )}
      {data.routines.map((r) => {
        const last = lastDone(data.sessions, r.id)
        return (
          <Card key={r.id} className="flex items-center gap-3">
            <button type="button" className="min-h-14 min-w-0 flex-1 text-left" onClick={() => go(`routine/${r.id}`)}>
              <div className="truncate text-lg font-bold">{r.name}</div>
              <div className="text-sm text-zinc-400">
                {last ? `Last: ${daysAgo(last)}` : 'Not done yet'} · {r.items.length} exercises
              </div>
            </button>
            <Button
              variant={data.draft ? 'secondary' : 'primary'}
              className="min-h-14 w-24 text-lg"
              disabled={!r.items.length}
              onClick={() => start(r.id)}
            >
              Start
            </Button>
          </Card>
        )
      })}
      <Button className="w-full" onClick={() => setName('')}>+ New routine</Button>
      <Button className="w-full" onClick={() => go('muscles')}>Muscle balance</Button>
      {name !== null && (
        <Sheet title="New routine" onClose={() => setName(null)}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              void create()
            }}
          >
            <input autoFocus className="w-full" aria-label="Routine name" placeholder="e.g. Torso B" value={name} onChange={(e) => setName(e.target.value)} />
            <Button type="submit" variant="primary" className="w-full" disabled={!name.trim()}>Create</Button>
          </form>
        </Sheet>
      )}
    </Page>
  )
}
