import type { MuscleId } from '../data/types'

// A simple front and back figure drawn from basic shapes. Everything is on a
// 100 x 214 grid with the middle at x = 50. Shapes marked `mirror` are drawn for
// the left side and flipped for the right.
type Shape = { mirror?: boolean } & (
  | { k: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; w: number }
  | { k: 'rect'; x: number; y: number; w: number; h: number; rx: number }
  | { k: 'path'; d: string }
)

const e = (cx: number, cy: number, rx: number, ry: number, mirror = true): Shape => ({ k: 'ellipse', cx, cy, rx, ry, mirror })
const l = (x1: number, y1: number, x2: number, y2: number, w: number): Shape => ({ k: 'line', x1, y1, x2, y2, w, mirror: true })

const FOREARM = l(20.5, 71, 18.5, 99, 6.5)

const FRONT: [MuscleId, Shape][] = [
  ['quads', l(43.5, 114, 41.5, 148, 12.5)],
  ['calves', l(41, 162, 40, 190, 7.5)],
  ['obliques', l(38, 62, 39.5, 90, 6)],
  ['abs', { k: 'rect', x: 43, y: 58, w: 14, h: 34, rx: 5 }],
  ['chest', e(39.5, 45, 10.5, 8.5)],
  ['front-delts', e(28.5, 38, 5.5, 6)],
  ['side-delts', e(22.5, 41, 4, 5.5)],
  ['biceps', l(23.5, 48, 21.5, 65, 7.5)],
  ['forearms', FOREARM],
]

const BACK: [MuscleId, Shape][] = [
  ['hamstrings', l(43.5, 120, 41.5, 149, 12.5)],
  ['calves', l(41, 162, 40, 190, 9)],
  ['glutes', e(43, 104, 8.5, 8)],
  ['lats', l(36, 50, 40.5, 80, 11)],
  ['upper-back', { k: 'path', d: 'M50 27 L34 35 Q38 48 50 64 Q62 48 66 35 Z' }],
  ['lower-back', { k: 'rect', x: 43, y: 72, w: 14, h: 18, rx: 6 }],
  ['rear-delts', e(28.5, 38, 5.5, 6)],
  ['triceps', l(23.5, 48, 21.5, 65, 7.5)],
  ['forearms', FOREARM],
]

// The grey figure under the muscles.
const SILHOUETTE: Shape[] = [
  { k: 'ellipse', cx: 50, cy: 13, rx: 8.5, ry: 10 },
  { k: 'rect', x: 45.5, y: 21, w: 9, h: 9, rx: 3 },
  { k: 'path', d: 'M29 33 Q50 27 71 33 L68 62 Q66 84 63 108 L37 108 Q34 84 32 62 Z' },
  { k: 'line', x1: 25, y1: 38, x2: 21, y2: 68, w: 9, mirror: true },
  { k: 'line', x1: 21, y1: 68, x2: 18, y2: 102, w: 8, mirror: true },
  { k: 'line', x1: 43, y1: 108, x2: 41, y2: 150, w: 15, mirror: true },
  { k: 'line', x1: 41, y1: 154, x2: 40, y2: 198, w: 10, mirror: true },
]

const BASE = '#27272a'
const IDLE = '#3f3f46'
const WORKED = '#a3e635'

function draw(s: Shape, color: string, opacity = 1) {
  const common = { opacity }
  const one =
    s.k === 'ellipse' ? <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={color} {...common} /> :
    s.k === 'rect' ? <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} fill={color} {...common} /> :
    s.k === 'path' ? <path d={s.d} fill={color} {...common} /> :
    <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={color} strokeWidth={s.w} strokeLinecap="round" {...common} />
  return s.mirror ? (
    <>
      {one}
      <g transform="translate(100 0) scale(-1 1)">{one}</g>
    </>
  ) : one
}

/** How strongly each muscle is lit, from 0 (not at all) to 1 (fully). */
export type Levels = Partial<Record<MuscleId, number>>

function Figure({ shapes, levels }: { shapes: [MuscleId, Shape][]; levels: Levels }) {
  return (
    <svg viewBox="0 0 100 214" className="h-full w-full" aria-hidden="true">
      {SILHOUETTE.map((s, i) => <g key={i}>{draw(s, BASE)}</g>)}
      {shapes.map(([id, s]) => {
        const level = levels[id] ?? 0
        return (
          <g key={id}>
            {draw(s, IDLE)}
            {level > 0 && draw(s, WORKED, 0.2 + 0.8 * Math.min(1, level))}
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
    <div role="img" aria-label={label} className={`flex justify-center ${small ? 'gap-1' : 'gap-4'}`}>
      {[['Front', FRONT], ['Back', BACK]].map(([name, shapes]) => (
        <figure key={name as string} className={`m-0 text-center ${small ? 'w-9' : 'w-32 max-w-[44%]'}`}>
          <div className={small ? 'h-[77px]' : 'aspect-[100/214]'}>
            <Figure shapes={shapes as [MuscleId, Shape][]} levels={levels} />
          </div>
          {!small && <figcaption className="pt-1 text-xs text-zinc-500">{name as string}</figcaption>}
        </figure>
      ))}
    </div>
  )
}
