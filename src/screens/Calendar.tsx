import { useMemo, useState } from 'react'
import { dayKey, fromKey, groupByDay, monthLabel, monthStats, monthWeeks, WEEKDAYS } from '../data/calendar'
import { formatDate } from '../data/logic'
import { Button, Card, Page } from '../ui/components'
import { go } from '../ui/router'
import type { Data } from '../ui/useData'

// One colour per routine, in the order of the routine list. Written out in full
// so Tailwind can see the class names.
const DOTS = ['bg-lime-400', 'bg-sky-400', 'bg-orange-400', 'bg-fuchsia-400', 'bg-amber-300']
const NO_ROUTINE = 'bg-zinc-500'

export function Calendar({ data }: { data: Data }) {
  const todayKey = dayKey(new Date())
  const [shown, setShown] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [picked, setPicked] = useState<string | null>(todayKey)

  const byDay = useMemo(() => groupByDay(data.sessions), [data.sessions])
  const weeks = monthWeeks(shown.year, shown.month)
  const stats = monthStats(byDay, shown.year, shown.month)

  const dotFor = (routineId: string) => {
    const index = data.routines.findIndex((r) => r.id === routineId)
    return index < 0 ? NO_ROUTINE : DOTS[index % DOTS.length]
  }
  const whoTrained = (entries: { personId: string }[]) =>
    data.people.filter((p) => entries.some((e) => e.personId === p.id)).map((p) => p.name).join(' & ')

  const isCurrentMonth = shown.year === new Date().getFullYear() && shown.month === new Date().getMonth()
  const move = (by: number) => {
    const next = new Date(shown.year, shown.month + by, 1)
    setShown({ year: next.getFullYear(), month: next.getMonth() })
    setPicked(null)
  }

  const pickedDay = picked ? byDay.get(picked) ?? [] : []

  return (
    <Page title="Calendar">
      <div className="flex items-center gap-2">
        <Button aria-label="Previous month" className="w-12 !px-0 text-xl" onClick={() => move(-1)}>‹</Button>
        <h2 className="flex-1 text-center text-lg font-bold">{monthLabel(shown.year, shown.month)}</h2>
        <Button aria-label="Next month" className="w-12 !px-0 text-xl" disabled={isCurrentMonth} onClick={() => move(1)}>›</Button>
      </div>

      <Card className="text-center">
        {stats.workouts ? (
          <>
            <div className="text-3xl font-extrabold text-lime-400">{stats.workouts} {stats.workouts === 1 ? 'workout' : 'workouts'} 💪</div>
            <div className="text-sm text-zinc-400">on {stats.days} {stats.days === 1 ? 'day' : 'days'} this month</div>
          </>
        ) : (
          <div className="py-1 text-zinc-400">{isCurrentMonth ? 'No workouts yet this month. Ready when you are!' : 'No workouts this month.'}</div>
        )}
      </Card>

      <Card className="!p-2">
        <div className="grid grid-cols-7 gap-1 pb-1 text-center text-xs font-semibold text-zinc-500">
          {WEEKDAYS.map((d) => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {weeks.flat().map((cell, i) => {
            if (!cell) return <div key={`empty-${i}`} />
            const list = byDay.get(cell.key) ?? []
            const isToday = cell.key === todayKey
            const isPicked = cell.key === picked
            const label = `${formatDate(fromKey(cell.key).toISOString())}${list.length ? `, ${list.length} ${list.length === 1 ? 'workout' : 'workouts'}` : ''}`
            return (
              <button
                key={cell.key}
                type="button"
                aria-label={label}
                aria-pressed={isPicked}
                onClick={() => setPicked(isPicked ? null : cell.key)}
                className={`flex aspect-square min-h-11 flex-col items-center justify-center gap-1 rounded-2xl text-sm font-semibold ${
                  list.length ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400'
                } ${isPicked ? 'ring-2 ring-zinc-200' : isToday ? 'ring-2 ring-lime-400/60' : ''}`}
              >
                <span className={isToday ? 'text-lime-400' : ''}>{cell.day}</span>
                <span className="flex h-2 gap-0.5">
                  {list.slice(0, 3).map((s) => (
                    <span key={s.id} className={`h-2 w-2 rounded-full ${dotFor(s.routineId)}`} />
                  ))}
                </span>
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-2 pt-3 text-xs text-zinc-400">
          {data.routines.map((r) => (
            <span key={r.id} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${dotFor(r.id)}`} />
              {r.name}
            </span>
          ))}
        </div>
      </Card>

      {!isCurrentMonth && (
        <Button className="w-full" onClick={() => { setShown({ year: new Date().getFullYear(), month: new Date().getMonth() }); setPicked(todayKey) }}>
          Back to today
        </Button>
      )}

      <Card className="space-y-2">
        {picked ? (
          <>
            <h2 className="font-bold">{formatDate(fromKey(picked).toISOString())}</h2>
            {pickedDay.map((s) => (
              <button
                key={s.id}
                type="button"
                className="flex min-h-14 w-full items-center gap-3 rounded-xl bg-zinc-800 px-3 text-left active:bg-zinc-700"
                onClick={() => go(`history/${s.id}`)}
              >
                <span className={`h-3 w-3 shrink-0 rounded-full ${dotFor(s.routineId)}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{s.routineName}</span>
                  <span className="block text-sm text-zinc-400">
                    {whoTrained(s.entries)} · {new Set(s.entries.map((e) => e.exerciseId)).size} exercises
                  </span>
                </span>
                <span className="text-xl text-zinc-500">›</span>
              </button>
            ))}
            {!pickedDay.length && (
              <p className="text-zinc-400">
                {picked > todayKey ? 'Nothing here yet.' : picked === todayKey ? 'No workout yet today.' : 'Rest day 😴'}
              </p>
            )}
          </>
        ) : (
          <p className="text-zinc-400">Tap a day to see what you did.</p>
        )}
      </Card>
    </Page>
  )
}
