import { useMemo, useState } from 'react'
import { addVolume, emptyVolume, MUSCLES, routineVolume, sets, type Volume } from '../data/muscles'
import { BodyModel, type Levels, type Notes } from '../ui/BodyModel'
import { Button, Card, Page } from '../ui/components'
import { Stepper } from '../ui/Stepper'
import type { Data } from '../ui/useData'
import { useStored } from '../ui/useStored'

const WEEKS = 4
const DAY = 86_400_000
const GROUPS = ['Upper body', 'Core', 'Legs'] as const

export function MuscleBalance({ data }: { data: Data }) {
  const [storedMode, setMode] = useStored<string>('gym-log.balance-mode', 'plan')
  const [storedTimes, setTimes] = useStored<Record<string, number>>('gym-log.plan-times', {})
  const [storedGoal, setGoal] = useStored<number>('gym-log.weekly-goal', 10)
  const [personId, setPersonId] = useState(data.people[0]?.id ?? '')

  const mode = storedMode === 'actual' ? 'actual' : 'plan'
  const goal = Math.max(1, Number.isFinite(storedGoal) ? storedGoal : 10)
  const timesFor = (routineId: string) => {
    const n = storedTimes?.[routineId]
    return typeof n === 'number' && n >= 0 ? n : 1
  }

  const { volume, workouts } = useMemo(() => {
    const total: Volume = emptyVolume()
    if (mode === 'plan') {
      for (const r of data.routines) {
        const v = routineVolume(r.items, data.exercises, timesFor(r.id))
        for (const m of MUSCLES) total[m.id] += v[m.id]
      }
      return { volume: total, workouts: 0 }
    }
    // What was really logged in the last four weeks, as an average week.
    const since = Date.now() - WEEKS * 7 * DAY
    const recent = data.sessions.filter((s) => new Date(s.date).getTime() >= since)
    for (const s of recent) {
      for (const entry of s.entries) {
        if (entry.personId === personId) addVolume(total, data.exercises.get(entry.exerciseId), entry.sets.length)
      }
    }
    for (const m of MUSCLES) total[m.id] /= WEEKS
    return { volume: total, workouts: recent.length }
  }, [mode, data.routines, data.sessions, data.exercises, storedTimes, personId])

  const levels: Levels = Object.fromEntries(MUSCLES.map((m) => [m.id, Math.min(1, volume[m.id] / goal)]))
  const notes: Notes = Object.fromEntries(MUSCLES.map((m) => [m.id, `${sets(volume[m.id])} of ${goal}`]))
  const below = MUSCLES.filter((m) => volume[m.id] < goal).sort((a, b) => volume[a.id] - volume[b.id])
  const anyWork = MUSCLES.some((m) => volume[m.id] > 0)

  return (
    <Page title="Muscle balance" back="">
      <div className="flex gap-2">
        <Button aria-pressed={mode === 'plan'} variant={mode === 'plan' ? 'primary' : 'secondary'} className="flex-1" onClick={() => setMode('plan')}>
          My plan
        </Button>
        <Button aria-pressed={mode === 'actual'} variant={mode === 'actual' ? 'primary' : 'secondary'} className="flex-1" onClick={() => setMode('actual')}>
          Last 4 weeks
        </Button>
      </div>

      {mode === 'plan' ? (
        <Card className="space-y-2">
          <h2 className="font-bold">How often each routine in a week?</h2>
          {data.routines.map((r) => (
            <div key={r.id} className="flex items-end gap-3">
              <span className="min-w-0 flex-1 truncate pb-3 font-semibold">{r.name}</span>
              <div className="w-40 shrink-0">
                <Stepper
                  label={`${r.name} times per week`}
                  unit="times a week"
                  value={timesFor(r.id)}
                  step={1}
                  onChange={(n) => setTimes({ ...storedTimes, [r.id]: Math.min(7, n) })}
                />
              </div>
            </div>
          ))}
        </Card>
      ) : (
        <Card className="space-y-2">
          <div className="flex gap-2">
            {data.people.map((p) => (
              <Button key={p.id} aria-pressed={p.id === personId} variant={p.id === personId ? 'primary' : 'secondary'} className="flex-1" onClick={() => setPersonId(p.id)}>
                {p.name}
              </Button>
            ))}
          </div>
          <p className="text-sm text-zinc-400">
            Your logged workouts from the last 4 weeks ({workouts} saved), as an average week.
          </p>
        </Card>
      )}

      <Card className="space-y-3">
        <div className="flex items-end gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-bold">Weekly goal per muscle</h2>
            <p className="text-xs text-zinc-500">Hard sets a week. Many lifters aim for about 10 or more.</p>
          </div>
          <div className="w-40 shrink-0">
            <Stepper label="Weekly goal sets" unit="sets a week" value={goal} step={1} onChange={(n) => setGoal(Math.max(1, n))} />
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <BodyModel levels={levels} notes={notes} label={`Weekly work per muscle against a goal of ${goal} sets`} />
        {GROUPS.map((group) => (
          <div key={group}>
            <h3 className="pb-1 text-xs font-semibold uppercase text-zinc-500">{group}</h3>
            <ul className="space-y-2">
              {MUSCLES.filter((m) => m.group === group).map((m) => {
                const v = volume[m.id]
                const pct = Math.min(100, (v / goal) * 100)
                return (
                  <li key={m.id} className="flex items-center gap-2">
                    <span className="w-24 shrink-0 text-sm">{m.label}</span>
                    <div
                      role="img"
                      aria-label={`${m.label}: ${sets(v)} of ${goal} sets a week`}
                      className="h-3 flex-1 overflow-hidden rounded-full bg-zinc-800"
                    >
                      <div className={`h-full rounded-full ${v >= goal ? 'bg-lime-400' : 'bg-lime-400/50'}`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-9 shrink-0 text-right text-sm tabular-nums text-zinc-300">{sets(v)}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
        <p className="text-xs text-zinc-500">
          Main muscles count a full set and helper muscles half a set. A bar turns solid green when it reaches your goal. On the figure, red means the goal is reached and yellow means just a little.
        </p>
      </Card>

      <Card className="space-y-2">
        <h2 className="font-bold">{below.length ? 'Below your goal' : 'Every muscle reaches your goal 🎉'}</h2>
        {!anyWork && <p className="text-sm text-zinc-400">{mode === 'plan' ? 'Add exercises to your routines to see this.' : 'No workouts saved in the last 4 weeks.'}</p>}
        {anyWork && below.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {below.map((m) => (
              <li key={m.id} className="rounded-full bg-zinc-800 px-3 py-1 text-sm">
                {m.label} <b className="text-amber-300">{sets(volume[m.id])}</b>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Page>
  )
}
