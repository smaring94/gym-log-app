import { useState } from 'react'
import { cycleMuscle, MUSCLES, muscleLabel, musclesOf, stateOf } from '../data/muscles'
import type { Exercise, ExerciseMuscles } from '../data/types'
import { BodyModel, type Levels, type Notes } from './BodyModel'
import { Sheet } from './components'

/** Main muscles light up fully, helpers about half. */
export function exerciseLevels(muscles: ExerciseMuscles): Levels {
  const levels: Levels = {}
  for (const id of muscles.secondary) levels[id] = 0.4
  for (const id of muscles.primary) levels[id] = 1
  return levels
}

export function exerciseNotes(muscles: ExerciseMuscles): Notes {
  const notes: Notes = {}
  for (const id of muscles.secondary) notes[id] = 'Helper'
  for (const id of muscles.primary) notes[id] = 'Main'
  return notes
}

export const describeMuscles = (muscles: ExerciseMuscles) =>
  muscles.primary.length || muscles.secondary.length
    ? `Main: ${muscles.primary.map(muscleLabel).join(', ') || 'none'}. Helpers: ${muscles.secondary.map(muscleLabel).join(', ') || 'none'}`
    : 'No muscles set'

/** Main muscles in green, helpers in grey, as a short line of text. */
export function MuscleChips({ muscles }: { muscles: ExerciseMuscles }) {
  if (!muscles.primary.length && !muscles.secondary.length) {
    return <p className="text-xs text-zinc-500">No muscles set. Tap Edit to choose.</p>
  }
  return (
    <p className="text-xs leading-5">
      {muscles.primary.map((id) => (
        <span key={id} className="mr-1.5 font-semibold text-lime-400">{muscleLabel(id)}</span>
      ))}
      {muscles.secondary.map((id) => (
        <span key={id} className="mr-1.5 text-zinc-500">{muscleLabel(id)}</span>
      ))}
    </p>
  )
}

/** A small figure that opens a big one when tapped. */
export function MuscleThumb({ exercise }: { exercise: Exercise | undefined }) {
  const [open, setOpen] = useState(false)
  const muscles = musclesOf(exercise)
  const text = describeMuscles(muscles)
  return (
    <>
      <button
        type="button"
        aria-label={`Show muscles for ${exercise?.name ?? 'exercise'}`}
        className="shrink-0 rounded-xl bg-zinc-950/60 p-1.5 active:bg-zinc-800"
        onClick={() => setOpen(true)}
      >
        <BodyModel size="small" levels={exerciseLevels(muscles)} label={text} />
      </button>
      {open && (
        <Sheet title={exercise?.name ?? 'Exercise'} onClose={() => setOpen(false)}>
          <BodyModel levels={exerciseLevels(muscles)} notes={exerciseNotes(muscles)} label={text} />
          <div className="space-y-1 text-sm">
            <p><span className="font-semibold text-lime-400">Main:</span> {muscles.primary.map(muscleLabel).join(', ') || '—'}</p>
            <p><span className="font-semibold text-zinc-300">Helpers:</span> {muscles.secondary.map(muscleLabel).join(', ') || '—'}</p>
          </div>
        </Sheet>
      )}
    </>
  )
}

const STATE_STYLE = {
  none: 'bg-zinc-800 text-zinc-300',
  primary: 'bg-lime-400 text-zinc-950',
  secondary: 'bg-lime-400/20 text-lime-300 ring-1 ring-lime-400/50',
}
const STATE_NAME = { none: 'not used', primary: 'main muscle', secondary: 'helper' }

/** Tap a muscle to make it a main muscle, then a helper, then off. */
export function MusclePicker({ value, onChange }: { value: ExerciseMuscles; onChange: (m: ExerciseMuscles) => void }) {
  return (
    <div className="space-y-2">
      <div className="text-sm text-zinc-400">Muscles worked. Tap once for main, twice for helper.</div>
      <BodyModel levels={exerciseLevels(value)} label={describeMuscles(value)} size="small" />
      {(['Upper body', 'Core', 'Legs'] as const).map((group) => (
        <div key={group} className="flex flex-wrap gap-1.5">
          <span className="w-full text-xs font-semibold uppercase text-zinc-500">{group}</span>
          {MUSCLES.filter((m) => m.group === group).map((m) => {
            const state = stateOf(value, m.id)
            return (
              <button
                key={m.id}
                type="button"
                aria-label={`${m.label}: ${STATE_NAME[state]}`}
                className={`min-h-11 rounded-full px-3 text-sm font-semibold ${STATE_STYLE[state]}`}
                onClick={() => onChange(cycleMuscle(value, m.id))}
              >
                {m.label}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
