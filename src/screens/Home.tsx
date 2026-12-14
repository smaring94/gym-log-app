import { useState } from 'react'
import { daysAgo, formatDate, lastDone, newestFirst } from '../data/logic'
import { weeklyCounts } from '../data/progress'
import { createRoutine, discardDraft, startWorkout } from '../data/repo'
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

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function greeting(now = new Date()) {
  const h = now.getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

/** Which days (Monday = 0) of the current week have a workout. */
function weekDots(data: Data, now = new Date()): boolean[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7))
  const done = Array<boolean>(7).fill(false)
  for (const s of data.sessions) {
    const d = new Date(s.date)
    const day = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - monday.getTime()) / 86_400_000)
    if (day >= 0 && day < 7) done[day] = true
  }
  return done
}

export function Home({ data }: { data: Data }) {
  const start = useStart(data)
  const confirm = useConfirm()
  const [picking, setPicking] = useState(false)
  const [name, setName] = useState<string | null>(null)

  const create = async () => {
    if (!name?.trim()) return
    const id = await createRoutine(name.trim())
    setName(null)
    go(`edit/${id}`)
  }

  const now = new Date()
  const dots = weekDots(data, now)
  const todayIndex = (now.getDay() + 6) % 7
  const last = [...data.sessions].sort(newestFirst)[0]

  return (
    <Page title="Gym Log">
      <div className="px-1 pt-2">
        <p className="text-3xl font-extrabold tracking-tight">{greeting(now)}</p>
        <p className="text-zinc-400">
          {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>

      <section className="rounded-3xl bg-gradient-to-br from-lime-400/25 via-zinc-900 to-zinc-900 p-4 ring-1 ring-lime-400/30">
        {data.draft && (
          <div className="mb-3 flex gap-2">
            <Button variant="primary" className="min-w-0 flex-1 py-4 text-lg" onClick={() => go('workout')}>
              Resume {data.draft.routineName}
            </Button>
            <Button
              variant="danger"
              className="px-4"
              aria-label={`Cancel ${data.draft.routineName} workout`}
              onClick={async () => {
                const ok = await confirm({
                  message: `Cancel the ${data.draft!.routineName} workout? Nothing from it will be saved.`,
                  confirm: 'Cancel workout',
                  danger: true,
                })
                if (ok) await discardDraft()
              }}
            >
              Cancel
            </Button>
          </div>
        )}
        <Button
          variant={data.draft ? 'secondary' : 'primary'}
          className="w-full py-6 text-2xl font-extrabold"
          onClick={() => setPicking(true)}
        >
          Start Routine
        </Button>
        <p className="mt-2 text-center text-sm text-zinc-400">Pick a routine or make a new one</p>
      </section>

      <Card>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="font-bold">This week</h2>
          <span className="text-sm text-zinc-400">
            {dots.filter(Boolean).length} {dots.filter(Boolean).length === 1 ? 'workout' : 'workouts'}
          </span>
        </div>
        <div className="flex justify-between">
          {DAYS.map((d, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <span
                className={`flex size-9 items-center justify-center rounded-full text-sm font-bold ${
                  dots[i]
                    ? 'bg-lime-400 text-zinc-950'
                    : i === todayIndex
                      ? 'ring-2 ring-lime-400/60 text-zinc-300'
                      : 'bg-zinc-800 text-zinc-500'
                }`}
              >
                {dots[i] ? '✓' : ''}
              </span>
              <span className={`text-xs ${i === todayIndex ? 'font-bold text-zinc-200' : 'text-zinc-500'}`}>{d}</span>
            </div>
          ))}
        </div>
        {data.people.length > 0 && (
          <div className="mt-3 flex gap-2">
            {data.people.map((p) => (
              <div key={p.id} className="flex-1 rounded-xl bg-zinc-800 px-3 py-2 text-center">
                <div className="text-2xl font-extrabold text-lime-400">
                  {weeklyCounts(data.sessions, p.id, 1, now)[0].count}
                </div>
                <div className="text-xs text-zinc-400">{p.name}</div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {last && (
        <button type="button" className="w-full text-left" onClick={() => go(`history/${last.id}`)}>
          <Card className="active:bg-zinc-800">
            <div className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Last workout</div>
            <div className="text-lg font-bold">{last.routineName}</div>
            <div className="text-sm text-zinc-400">{daysAgo(last.date)} · {formatDate(last.date)}</div>
          </Card>
        </button>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Button className="py-4" onClick={() => go('muscles')}>Muscle balance</Button>
        <Button className="py-4" onClick={() => go('progress')}>Progress</Button>
      </div>

      {picking && (
        <Sheet title="Start a routine" onClose={() => setPicking(false)}>
          {data.routines.map((r) => {
            const done = lastDone(data.sessions, r.id)
            return (
              <div key={r.id} className="flex items-center gap-2 rounded-2xl bg-zinc-800 p-2">
                <button
                  type="button"
                  className="min-h-14 min-w-0 flex-1 px-2 text-left disabled:opacity-40"
                  disabled={!r.items.length}
                  onClick={() => {
                    setPicking(false)
                    void start(r.id)
                  }}
                >
                  <div className="truncate text-lg font-bold">{r.name}</div>
                  <div className="text-sm text-zinc-400">
                    {done ? `Last: ${daysAgo(done)}` : 'Not done yet'} · {r.items.length} exercises
                  </div>
                </button>
                <Button
                  aria-label={`${r.name} details`}
                  className="min-h-14 bg-zinc-700 px-4 text-sm"
                  onClick={() => {
                    setPicking(false)
                    go(`routine/${r.id}`)
                  }}
                >
                  Details
                </Button>
              </div>
            )
          })}
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              setPicking(false)
              setName('')
            }}
          >
            + New routine
          </Button>
        </Sheet>
      )}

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
