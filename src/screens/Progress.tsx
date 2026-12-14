import { useMemo } from 'react'
import { formatDate, formatWeight, num } from '../data/logic'
import {
  bestSet, exerciseSeries, exercisesDone, formatValue, loadKg, personalBests, summarise, weeklyCounts, withinDays,
  type SessionPoint, type Series, type Unit,
} from '../data/progress'
import type { Exercise } from '../data/types'
import { Chart, type ChartPoint } from '../ui/Chart'
import { Button, Card, Page } from '../ui/components'
import { go } from '../ui/router'
import type { Data } from '../ui/useData'
import { useStored } from '../ui/useStored'

const shortDate = (time: number) => new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** Pill buttons that choose one of a few options. */
function Pills<T extends string | number | null>({
  options, value, onChange, label,
}: { options: { value: T; text: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <Button
          key={String(o.value)}
          aria-pressed={o.value === value}
          variant={o.value === value ? 'primary' : 'secondary'}
          className="!min-h-10 flex-1 !px-3 text-sm"
          onClick={() => onChange(o.value)}
        >
          {o.text}
        </Button>
      ))}
    </div>
  )
}

/** Whose progress is shown, remembered on this phone. */
function usePerson(data: Data): [string, (id: string) => void] {
  const [stored, setStored] = useStored<string>('gym-log.progress-person', '')
  const id = data.people.some((p) => p.id === stored) ? stored : data.people[0]?.id ?? ''
  return [id, setStored]
}

function PersonPills({ data, personId, onChange }: { data: Data; personId: string; onChange: (id: string) => void }) {
  if (data.people.length < 2) return null
  return <Pills label="Person" value={personId} onChange={onChange} options={data.people.map((p) => ({ value: p.id, text: p.name }))} />
}

/** A tiny line with no axes, to see the direction at a glance. */
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <div className="h-7 w-16 shrink-0" aria-hidden="true" />
  const [lo, hi] = [Math.min(...values), Math.max(...values)]
  const pts = values.map((v, i) => `${(2 + (i / (values.length - 1)) * 60).toFixed(1)},${(26 - ((v - lo) / (hi - lo || 1)) * 22).toFixed(1)}`)
  const [lx, ly] = pts[pts.length - 1].split(',')
  return (
    <svg viewBox="0 0 64 28" className="h-7 w-16 shrink-0" aria-hidden="true">
      <polyline points={pts.join(' ')} fill="none" stroke="#a3e635" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r="3" fill="#a3e635" stroke="#18181b" strokeWidth="1.5" />
    </svg>
  )
}

const signed = (change: number, unit: Unit) => `${change > 0 ? '+' : change < 0 ? '−' : ''}${formatValue(Math.abs(change), unit)}`

export function Progress({ data }: { data: Data }) {
  const [personId, setPersonId] = usePerson(data)

  const weeks = useMemo(() => weeklyCounts(data.sessions, personId), [data.sessions, personId])
  const total = weeks.reduce((sum, w) => sum + w.count, 0)
  const rows = useMemo(
    () => exercisesDone(data.sessions, personId).flatMap((item) => {
      const exercise = data.exercises.get(item.exerciseId)
      if (!exercise) return []
      return [{ exercise, series: exerciseSeries(data.sessions, exercise, personId) }]
    }),
    [data.sessions, data.exercises, personId],
  )

  const weekPoints: ChartPoint[] = weeks.map((w) => ({
    time: w.start.getTime(),
    value: w.count,
    title: `Week of ${shortDate(w.start.getTime())}`,
  }))
  const perWeek = (n: number) => `${num(n)} ${n === 1 ? 'workout' : 'workouts'}`

  return (
    <Page title="Progress">
      <PersonPills data={data} personId={personId} onChange={setPersonId} />

      <Card className="space-y-1">
        <h2 className="font-bold">Workouts per week</h2>
        <p className="text-xs text-zinc-400">
          {total ? `${perWeek(total)} in the last 12 weeks.` : 'Nothing logged in the last 12 weeks.'}
        </p>
        <Chart kind="bars" points={weekPoints} floorMax={4} format={perWeek} label="Workouts per week over the last 12 weeks" />
      </Card>

      <h2 className="px-1 pt-1 text-sm font-semibold uppercase text-zinc-500">Exercises</h2>
      {rows.length === 0 && <Card className="text-zinc-400">No exercises logged yet. Finish a workout and it will show up here.</Card>}
      {rows.map(({ exercise, series }) => {
        const sum = summarise(series.points)
        const recent = series.points.filter((p) => p.strength !== null).slice(-8).map((p) => p.strength as number)
        return (
          <button
            key={exercise.id}
            type="button"
            className="flex w-full items-center gap-3 rounded-2xl bg-zinc-900 p-3 text-left active:bg-zinc-800"
            onClick={() => go(`progress/${exercise.id}`)}
          >
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{exercise.name}</div>
              <div className="text-xs text-zinc-400">
                {series.points.length} {series.points.length === 1 ? 'workout' : 'workouts'}
                {sum.latest ? ` · latest ${formatValue(sum.latest.strength!, series.strengthUnit)}` : ''}
              </div>
            </div>
            <Sparkline values={recent} />
            <div className="w-16 shrink-0 text-right text-sm font-semibold tabular-nums text-zinc-300">
              {sum.change === null ? '' : sum.change === 0 ? 'same' : `${sum.change > 0 ? '▲' : '▼'} ${signed(sum.change, series.strengthUnit).replace(/^[+−]/, '')}`}
            </div>
          </button>
        )
      })}
      {rows.length > 0 && <p className="px-1 text-xs text-zinc-500">The arrow shows the change since the first time. Tap an exercise for the full chart.</p>}
    </Page>
  )
}

const RANGES = [
  { value: 90, text: '3 mo' },
  { value: 180, text: '6 mo' },
  { value: 365, text: '1 yr' },
  { value: null, text: 'All' },
]

const TITLES: Record<Unit, { strength: string; volume: string }> = {
  kg: { strength: 'Estimated best lift', volume: 'Weight lifted per workout' },
  reps: { strength: 'Most reps in one set', volume: 'Total reps per workout' },
  s: { strength: 'Longest hold', volume: 'Total time held per workout' },
}

function setNote(p: SessionPoint, series: Series, exercise: Exercise): string {
  if (series.strengthUnit === 'kg') {
    const b = bestSet(p.sets)
    return `${formatWeight(b, exercise)} × ${b.reps}`
  }
  return `${p.sets.map((s) => s.reps).join(' · ')}${series.strengthUnit === 's' ? ' s' : ' reps'}`
}

export function ExerciseProgress({ data, id }: { data: Data; id: string }) {
  const exercise = data.exercises.get(id)
  const [personId, setPersonId] = usePerson(data)
  const [range, setRange] = useStored<number | null>('gym-log.progress-range', null)
  const [metric, setMetric] = useStored<'strength' | 'volume'>('gym-log.progress-metric', 'strength')

  const series = useMemo(() => exerciseSeries(data.sessions, exercise, personId), [data.sessions, exercise, personId])
  if (!exercise) return <Page title="Exercise not found" back="progress">{null}</Page>

  const bests = personalBests(series.points)
  const visible = withinDays(series.points, range)
  const sum = summarise(series.points)
  const unit = metric === 'strength' ? series.strengthUnit : series.volumeUnit

  const chartPoints: ChartPoint[] = visible
    .filter((p) => metric === 'volume' || p.strength !== null)
    .map((p) => ({
      time: p.time,
      value: metric === 'strength' ? (p.strength as number) : p.volume,
      title: formatDate(p.date),
      note: setNote(p, series, exercise),
      mark: metric === 'strength' && bests.has(p.sessionId),
    }))

  // The heaviest set ever: the most weight, and of those the most reps (the earliest one if still tied).
  const heaviest = series.points.length && series.strengthUnit === 'kg'
    ? series.points.reduce((a, p) => {
        const [x, y] = [bestSet(p.sets), bestSet(a.sets)]
        return loadKg(x) > loadKg(y) || (loadKg(x) === loadKg(y) && x.reps > y.reps) ? p : a
      })
    : null

  return (
    <Page title={exercise.name} back="progress">
      <PersonPills data={data} personId={personId} onChange={setPersonId} />

      {series.points.length === 0 ? (
        <Card className="text-zinc-400">
          {data.people.find((p) => p.id === personId)?.name ?? 'This person'} has not logged this exercise yet.
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Card className="!p-2">
              <div className="text-xs text-zinc-400">Best</div>
              <div className="text-xl font-extrabold tabular-nums">{sum.best ? formatValue(sum.best.strength!, series.strengthUnit) : '—'}</div>
              <div className="text-[11px] text-zinc-500">{sum.best ? shortDate(sum.best.time) : ''}</div>
            </Card>
            <Card className="!p-2">
              <div className="text-xs text-zinc-400">Latest</div>
              <div className="text-xl font-extrabold tabular-nums">{sum.latest ? formatValue(sum.latest.strength!, series.strengthUnit) : '—'}</div>
              <div className="text-[11px] text-zinc-500">{sum.latest ? shortDate(sum.latest.time) : ''}</div>
            </Card>
            <Card className="!p-2">
              <div className="text-xs text-zinc-400">Change</div>
              <div className="text-xl font-extrabold tabular-nums">{sum.change === null ? '—' : sum.change === 0 ? 'same' : signed(sum.change, series.strengthUnit)}</div>
              <div className="text-[11px] text-zinc-500">{sum.change === null ? 'needs 2 workouts' : `since ${shortDate(new Date(sum.firstDate!).getTime())}`}</div>
            </Card>
          </div>

          <Pills label="What to chart" value={metric} onChange={setMetric} options={[{ value: 'strength', text: 'Strength' }, { value: 'volume', text: 'Volume' }]} />
          <Pills label="How far back" value={range} onChange={setRange} options={RANGES} />

          <Card className="space-y-1">
            <h2 className="font-bold">{TITLES[unit][metric]}</h2>
            {chartPoints.length === 0 ? (
              <p className="py-6 text-center text-zinc-400">Nothing in this period. Try a longer one.</p>
            ) : (
              <Chart
                kind={metric === 'strength' ? 'line' : 'bars'}
                points={chartPoints}
                format={(v) => formatValue(v, unit)}
                label={`${TITLES[unit][metric]} for ${exercise.name}`}
              />
            )}
            {metric === 'strength' && chartPoints.some((p) => p.mark) && (
              <p className="flex items-center gap-2 text-xs text-zinc-400">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden="true" /> New personal best
              </p>
            )}
            {metric === 'strength' && series.estimated && (
              <p className="text-xs text-zinc-500">
                Worked out from your hardest set each day, so doing more reps or adding weight both move it up.
                {exercise.kind === 'bodyweight' && ' It counts only the weight you add, not your body.'}
                {series.skipped > 0 && ` ${series.skipped} ${series.skipped === 1 ? 'workout' : 'workouts'} without added weight ${series.skipped === 1 ? 'is' : 'are'} left out.`}
              </p>
            )}
            {metric === 'volume' && series.volumeUnit === 'kg' && (
              <p className="text-xs text-zinc-500">Weight × reps, added up over all sets.</p>
            )}
            {exercise.perHand && <p className="text-xs text-zinc-500">Weights are per hand.</p>}
          </Card>

          {heaviest && (
            <Card>
              <div className="text-xs text-zinc-400">Heaviest set so far</div>
              <div className="text-lg font-bold">{formatWeight(bestSet(heaviest.sets), exercise)} × {bestSet(heaviest.sets).reps}</div>
              <div className="text-xs text-zinc-500">{formatDate(heaviest.date)}</div>
            </Card>
          )}
        </>
      )}
    </Page>
  )
}
