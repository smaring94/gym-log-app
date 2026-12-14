import { useState, type ReactNode } from 'react'
import { muscleLabel } from '../data/muscles'
import type { MuscleId } from '../data/types'
import { BACK, FRONT, LABELS, SILHOUETTE, type MusclePart, type Part } from './bodyShapes'

/** How strongly each muscle is lit, from 0 (not at all) to 1 (fully). */
export type Levels = Partial<Record<MuscleId, number>>

/** A short note shown under a muscle's name when the labels are on, e.g. "9 sets". */
export type Notes = Partial<Record<MuscleId, string>>

// Yellow for a little work, orange in the middle, red for the most.
const HEAT = [[250, 204, 21], [251, 146, 60], [239, 68, 68]]

/** The colour of a muscle that is worked at this level (0 to 1). */
export function heat(level: number): string {
  const t = Math.min(1, Math.max(0, level)) * (HEAT.length - 1)
  const i = Math.min(HEAT.length - 2, Math.floor(t))
  const [a, b] = [HEAT[i], HEAT[i + 1]]
  const rgb = a.map((v, n) => Math.round(v + (b[n] - v) * (t - i)))
  return `rgb(${rgb.join(',')})`
}

/** Draws a part, and again flipped for the other side when it is a mirrored one. */
function both(part: Part, draw: (d: string) => ReactNode): ReactNode {
  return part.mirror ? (
    <>
      {draw(part.d)}
      <g transform="translate(200 0) scale(-1 1)">{draw(part.d)}</g>
    </>
  ) : draw(part.d)
}

type View = 'front' | 'back'

function Figure({ view, levels, notes, labelled }: { view: View; levels: Levels; notes: Notes; labelled: boolean }) {
  const parts = view === 'front' ? FRONT : BACK
  const names = parts.map((p) => p.id).filter((id, i, all) => all.indexOf(id) === i)
  return (
    // With the labels on, the picture is wider so the names have room beside the body.
    <svg viewBox={labelled ? '-86 0 372 430' : '0 0 200 430'} className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="bm-skin" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3f3f46" />
          <stop offset="0.5" stopColor="#52525b" />
          <stop offset="1" stopColor="#3f3f46" />
        </linearGradient>
        <linearGradient id="bm-idle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b6b74" />
          <stop offset="1" stopColor="#47474f" />
        </linearGradient>
        {/* light on top, shade underneath, so each muscle looks round */}
        <linearGradient id="bm-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.4" />
        </linearGradient>
        <filter id="bm-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {SILHOUETTE.map((p, i) => (
        <g key={i}>{both(p, (d) => <path d={d} fill="url(#bm-skin)" stroke="#27272a" strokeWidth="1.5" strokeLinejoin="round" />)}</g>
      ))}

      {parts.map((p, i) => {
        const level = levels[p.id] ?? 0
        const worked = level > 0
        return (
          <g key={`${p.id}-${i}`} filter={worked ? 'url(#bm-glow)' : undefined}>
            {both(p, (d) => (
              <>
                <path d={d} fill={worked ? heat(level) : 'url(#bm-idle)'} opacity={worked ? 0.7 + 0.3 * Math.min(1, level) : 1} />
                <path d={d} fill="url(#bm-shade)" />
                <path d={d} fill="none" stroke="#18181b" strokeOpacity="0.7" strokeWidth="1.2" strokeLinejoin="round" />
              </>
            ))}
            {p.lines && both(p, () => <path d={p.lines} fill="none" stroke="#18181b" strokeOpacity={worked ? 0.35 : 0.55} strokeWidth="1.2" strokeLinecap="round" />)}
          </g>
        )
      })}

      {labelled && names.map((id) => {
        const spot = LABELS[view][id]
        const level = levels[id] ?? 0
        if (!spot || level <= 0) return null
        const left = spot.side === 'left'
        const edge = left ? -2 : 202
        const tx = left ? -6 : 206
        const anchor = left ? 'end' : 'start'
        return (
          <g key={id}>
            <polyline points={`${spot.x},${spot.y} ${left ? edge + 12 : edge - 12},${spot.at} ${edge},${spot.at}`} fill="none" stroke="#a1a1aa" strokeWidth="1" />
            <circle cx={spot.x} cy={spot.y} r="2.5" fill="#fafafa" stroke="#18181b" strokeWidth="1" />
            <text x={tx} y={spot.at - (notes[id] ? 1 : -4)} textAnchor={anchor} fontSize="13" fontWeight="600" fill="#f4f4f5">
              {muscleLabel(id)}
            </text>
            {notes[id] && (
              <text x={tx} y={spot.at + 12} textAnchor={anchor} fontSize="11" fill={heat(level)}>
                {notes[id]}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

function Legend() {
  return (
    <div className="mx-auto mt-2 w-48 max-w-full">
      <div className="h-1.5 rounded-full" style={{ background: `linear-gradient(to right, ${heat(0)}, ${heat(0.5)}, ${heat(1)})` }} />
      <div className="mt-1 flex justify-between text-[11px] text-zinc-500"><span>Less</span><span>More</span></div>
    </div>
  )
}

const TAB = 'rounded-full px-3 py-1 text-xs font-semibold'

/** Front and back of the body with the chosen muscles lit up. */
export function BodyModel({
  levels, label, size = 'large', notes = {},
}: {
  levels: Levels
  /** Read out by screen readers, e.g. "Muscles worked: chest, triceps". */
  label: string
  size?: 'large' | 'small'
  /** A short note under each muscle's name when the names are shown. */
  notes?: Notes
}) {
  const small = size === 'small'
  const [named, setNamed] = useState(false)
  const [view, setView] = useState<View>('front')

  if (small) {
    return (
      <div role="img" aria-label={label} className="flex justify-center gap-1">
        {(['front', 'back'] as const).map((v) => (
          <div key={v} className="h-[77px] w-9"><Figure view={v} levels={levels} notes={notes} labelled={false} /></div>
        ))}
      </div>
    )
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap justify-center gap-1.5" role="group" aria-label="How to show the body">
        <button type="button" aria-pressed={!named} className={`${TAB} ${!named ? 'bg-zinc-100 text-zinc-900' : 'bg-zinc-800 text-zinc-300'}`} onClick={() => setNamed(false)}>
          Overview
        </button>
        <button type="button" aria-pressed={named} className={`${TAB} ${named ? 'bg-zinc-100 text-zinc-900' : 'bg-zinc-800 text-zinc-300'}`} onClick={() => setNamed(true)}>
          Names
        </button>
        {named && (
          <>
            <span className="w-2" />
            {(['front', 'back'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} className={`${TAB} ${view === v ? 'bg-lime-400 text-zinc-950' : 'bg-zinc-800 text-zinc-300'}`} onClick={() => setView(v)}>
                {v === 'front' ? 'Front' : 'Back'}
              </button>
            ))}
          </>
        )}
      </div>

      {named ? (
        <div role="img" aria-label={label} className="mx-auto aspect-[372/430] w-full max-w-[400px]">
          <Figure view={view} levels={levels} notes={notes} labelled />
        </div>
      ) : (
        <div role="img" aria-label={label} className="flex justify-center gap-3">
          {(['front', 'back'] as const).map((v) => (
            <figure key={v} className="m-0 w-44 max-w-[48%] text-center">
              <div className="aspect-[200/430]"><Figure view={v} levels={levels} notes={notes} labelled={false} /></div>
              <figcaption className="pt-1 text-xs text-zinc-500">{v === 'front' ? 'Front' : 'Back'}</figcaption>
            </figure>
          ))}
        </div>
      )}
      <Legend />
    </div>
  )
}
