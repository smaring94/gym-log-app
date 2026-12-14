import type { ReactNode } from 'react'
import type { MuscleId } from '../data/types'
import { BACK, FRONT, SILHOUETTE, type MusclePart, type Part } from './bodyShapes'

/** How strongly each muscle is lit, from 0 (not at all) to 1 (fully). */
export type Levels = Partial<Record<MuscleId, number>>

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

function Figure({ parts, levels }: { parts: MusclePart[]; levels: Levels }) {
  return (
    <svg viewBox="0 0 200 430" className="h-full w-full" aria-hidden="true">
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
    </svg>
  )
}

/** Front and back of the body with the chosen muscles lit up. */
export function BodyModel({
  levels, label, size = 'large',
}: {
  levels: Levels
  /** Read out by screen readers, e.g. "Muscles worked: chest, triceps". */
  label: string
  size?: 'large' | 'small'
}) {
  const small = size === 'small'
  return (
    <div role="img" aria-label={label}>
      <div className={`flex justify-center ${small ? 'gap-1' : 'gap-3'}`}>
        {[['Front', FRONT], ['Back', BACK]].map(([name, parts]) => (
          <figure key={name as string} className={`m-0 text-center ${small ? 'w-9' : 'w-44 max-w-[48%]'}`}>
            <div className={small ? 'h-[77px]' : 'aspect-[200/430]'}>
              <Figure parts={parts as MusclePart[]} levels={levels} />
            </div>
            {!small && <figcaption className="pt-1 text-xs text-zinc-500">{name as string}</figcaption>}
          </figure>
        ))}
      </div>
      {!small && (
        <div className="mx-auto mt-2 w-48 max-w-full">
          <div className="h-1.5 rounded-full" style={{ background: `linear-gradient(to right, ${heat(0)}, ${heat(0.5)}, ${heat(1)})` }} />
          <div className="mt-1 flex justify-between text-[11px] text-zinc-500"><span>Less</span><span>More</span></div>
        </div>
      )}
    </div>
  )
}
