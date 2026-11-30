import { useState } from 'react'
import { num } from '../data/logic'

const BUTTON = 'h-12 w-11 shrink-0 bg-zinc-700 text-2xl font-bold active:bg-zinc-600'

/** − value +. Tap the value to type any number. */
export function Stepper({
  label, unit, value, step, decimals = false, onChange,
}: {
  label: string
  unit: string
  value: number
  step: number
  decimals?: boolean
  onChange: (value: number) => void
}) {
  // While typing we keep the raw text, so "12." or an empty box are allowed.
  const [text, setText] = useState<string | null>(null)
  const clamp = (x: number) => {
    const safe = Number.isFinite(x) ? Math.min(999, Math.max(0, x)) : 0
    return decimals ? Math.round(safe * 100) / 100 : Math.round(safe)
  }
  const bump = (by: number) => {
    setText(null)
    onChange(clamp(value + by))
  }

  return (
    <div>
      <div className="text-center text-xs text-zinc-500">{unit}</div>
      <div className="flex overflow-hidden rounded-xl bg-zinc-800">
        <button type="button" className={BUTTON} aria-label={`${label} minus`} onClick={() => bump(-step)}>−</button>
        <input
          aria-label={label}
          inputMode={decimals ? 'decimal' : 'numeric'}
          className="w-full min-w-0 !rounded-none !border-0 !bg-transparent !px-0 text-center !text-lg font-bold"
          value={text ?? num(value)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            setText(e.target.value)
            // Some keyboards type a comma for decimals.
            onChange(clamp(parseFloat(e.target.value.replace(',', '.'))))
          }}
          onBlur={() => setText(null)}
        />
        <button type="button" className={BUTTON} aria-label={`${label} plus`} onClick={() => bump(step)}>+</button>
      </div>
    </div>
  )
}
