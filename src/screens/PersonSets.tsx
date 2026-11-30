import { useState } from 'react'
import { allSame } from '../data/logic'
import type { SetEntry } from '../data/types'
import { Button } from '../ui/components'
import { Stepper } from '../ui/Stepper'

/** The lb discs we own. They go on in pairs, one each side. */
const LB_DISCS = [1.8, 3.5]

/** One person's sets for one exercise. */
export function PersonSets({
  label, sets, bodyweight, perHand, timed, onChange,
}: {
  label: string
  sets: SetEntry[]
  bodyweight: boolean
  perHand: boolean
  timed: boolean
  onChange: (sets: SetEntry[]) => void
}) {
  const [split, setSplit] = useState(() => !allSame(sets))
  // Dumbbell and bar exercises always show the lb discs; bodyweight ones on request.
  const [showLb, setShowLb] = useState(() => !bodyweight || sets.some((s) => s.extraLb > 0))
  const kgUnit = `${bodyweight ? 'added kg' : 'kg'}${perHand ? ' /hand' : ''}`
  const first = sets[0] ?? { weightKg: 0, extraLb: 0, reps: 0 }

  const fields = (set: SetEntry, name: string, patch: (p: Partial<SetEntry>) => void) => (
    <>
      <Stepper label={`${name} kg`} unit={kgUnit} value={set.weightKg} step={2.5} decimals onChange={(weightKg) => patch({ weightKg })} />
      {showLb && (
        <div className="space-y-1">
          <Stepper label={`${name} extra lb`} unit="lb discs" value={set.extraLb} step={1.8} decimals onChange={(extraLb) => patch({ extraLb })} />
          <div className="flex gap-1">
            {LB_DISCS.map((disc) => (
              <Button
                key={disc}
                aria-label={`${name} add two ${disc} lb discs`}
                className="flex-1 !min-h-10 !px-0 text-sm"
                onClick={() => patch({ extraLb: Math.round((set.extraLb + 2 * disc) * 100) / 100 })}
              >
                +2×{disc}
              </Button>
            ))}
          </div>
        </div>
      )}
      <Stepper label={`${name} reps`} unit={timed ? 'seconds' : 'reps'} value={set.reps} step={timed ? 5 : 1} onChange={(reps) => patch({ reps })} />
    </>
  )

  const resize = (count: number) => {
    const size = Math.min(20, Math.max(1, count))
    onChange(Array.from({ length: size }, (_, i) => ({ ...(sets[i] ?? sets[sets.length - 1] ?? first) })))
  }

  return (
    <div className="space-y-2">
      {split ? (
        <>
          {sets.map((set, i) => (
            <div key={i} className="space-y-1 border-t border-zinc-800 pt-1">
              <div className="text-sm font-semibold text-zinc-400">Set {i + 1}</div>
              {fields(set, `${label} set ${i + 1}`, (p) => onChange(sets.map((s, j) => (j === i ? { ...s, ...p } : s))))}
            </div>
          ))}
          <div className="flex gap-1">
            <Button aria-label={`${label} remove set`} className="flex-1 !px-0" disabled={sets.length <= 1} onClick={() => resize(sets.length - 1)}>− set</Button>
            <Button aria-label={`${label} add set`} className="flex-1 !px-0" onClick={() => resize(sets.length + 1)}>+ set</Button>
          </div>
        </>
      ) : (
        <>
          {fields(first, label, (p) => onChange(sets.map((s) => ({ ...s, ...p }))))}
          <Stepper label={`${label} sets`} unit="sets" value={sets.length} step={1} onChange={resize} />
        </>
      )}
      {!showLb && (
        <Button className="w-full !min-h-10 text-sm" onClick={() => setShowLb(true)}>+ lb</Button>
      )}
      <Button
        className="w-full !min-h-10 text-sm"
        onClick={() => {
          if (split) onChange(sets.map(() => ({ ...first })))
          setSplit(!split)
        }}
      >
        {split ? 'Same as set 1' : 'Edit each set'}
      </Button>
    </div>
  )
}
