import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

// A small chart drawn in SVG, for one series: a line (for progress over time) or
// bars (for amounts per day or week). Hover, touch or the arrow keys show the value.

export interface ChartPoint {
  /** Where it sits along the bottom, as a time in milliseconds. */
  time: number
  value: number
  /** The first line of the pop-up, e.g. the date. */
  title: string
  /** An extra line of the pop-up, e.g. the set that gave the number. */
  note?: string
  /** A highlighted point, e.g. a personal best. */
  mark?: boolean
}

const W = 340
const H = 200
const M = { left: 38, right: 12, top: 14, bottom: 26 }
const LINE = '#a3e635' // lime-400
const MARK = '#fbbf24' // amber-400
const SURFACE = '#18181b' // the card colour, for the ring around dots
const GRID = '#27272a'
const TEXT = '#a1a1aa'

/** Round-number steps for the side scale. */
export function niceTicks(min: number, max: number, wanted = 4): number[] {
  let span = max - min
  if (span <= 0) {
    const pad = Math.max(Math.abs(max) * 0.1, 1)
    min -= pad
    max += pad
    span = max - min
  }
  const rough = span / (wanted - 1)
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? 10 * power
  const ticks: number[] = []
  for (let v = Math.floor(min / step) * step; v < max + step - 1e-9; v += step) ticks.push(Math.round(v * 1e6) / 1e6)
  return ticks
}

const short = (time: number, withYear: boolean) =>
  new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(withYear ? { year: '2-digit' } : {}) })

export function Chart({
  points, kind, format, label, floorMax = 0,
}: {
  points: ChartPoint[]
  kind: 'line' | 'bars'
  /** For bars: the side scale goes up to at least this, so small counts do not look huge. */
  floorMax?: number
  /** How a value is written, e.g. "72.5 kg". */
  format: (value: number) => string
  /** For screen readers. */
  label: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const clip = useId()

  if (!points.length) return null
  const bars = kind === 'bars'

  const values = points.map((p) => p.value)
  // A line never zooms in tighter than a fifth of its top value, so a small change stays small.
  const [vMin, vMax] = [Math.min(...values), Math.max(...values)]
  const wanted = Math.max(vMax * 0.2, 1) - (vMax - vMin)
  const [from, to] = wanted > 0 ? [vMin - wanted / 2, vMax + wanted / 2] : [vMin, vMax]
  const ticks = bars ? niceTicks(0, Math.max(...values, floorMax, 1)) : niceTicks(Math.max(0, from), to)
  const lo = bars ? 0 : ticks[0]
  const hi = ticks[ticks.length - 1]

  const plotW = W - M.left - M.right
  const plotH = H - M.top - M.bottom
  const times = points.map((p) => p.time)
  const [t0, t1] = [Math.min(...times), Math.max(...times)]
  // Bars need room at both ends for half a bar; the line only needs room for its dots.
  const gaps = times.slice(1).map((t, i) => t - times[i]).filter((g) => g > 0)
  const barW = bars ? Math.max(4, Math.min(24, gaps.length ? (Math.min(...gaps) / (t1 - t0 || 1)) * (plotW - 24) * 0.7 : 24)) : 0
  const pad = bars ? barW / 2 + 4 : 8
  const x = (t: number) => M.left + pad + (t1 === t0 ? (plotW - 2 * pad) / 2 : ((t - t0) / (t1 - t0)) * (plotW - 2 * pad))
  const y = (v: number) => M.top + plotH - ((v - lo) / (hi - lo || 1)) * plotH

  const withYear = new Date(t0).getFullYear() !== new Date(t1).getFullYear()
  const xLabels = points.length === 1 ? [0] : [0, points.length - 1]

  const pick = (clientX: number) => {
    const box = svg.current?.getBoundingClientRect()
    if (!box) return
    const px = ((clientX - box.left) / box.width) * W
    let nearest = 0
    points.forEach((p, i) => {
      if (Math.abs(x(p.time) - px) < Math.abs(x(points[nearest].time) - px)) nearest = i
    })
    setActive(nearest)
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const step = e.key === 'ArrowLeft' ? -1 : 1
    setActive((a) => Math.min(points.length - 1, Math.max(0, (a ?? (step > 0 ? -1 : points.length)) + step)))
  }
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.buttons === 0) pick(e.clientX)
  }

  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.time).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ')
  const shown = active === null ? null : points[active]

  // The pop-up: kept inside the picture and above the point when there is room.
  const tip = shown && (() => {
    const lines = [format(shown.value), shown.title, ...(shown.note ? [shown.note] : [])]
    const width = Math.max(...lines.map((l) => l.length)) * 6.2 + 16
    const height = lines.length * 14 + 8
    const px = x(shown.time)
    const left = Math.min(W - width - 2, Math.max(2, px - width / 2))
    const top = y(shown.value) - height - 12 < 2 ? y(shown.value) + 12 : y(shown.value) - height - 12
    return { lines, width, height, left, top }
  })()

  return (
    <div>
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-lime-400/60"
        role="img"
        aria-label={label}
        tabIndex={0}
        onPointerMove={onMove}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
      >
        <defs>
          <clipPath id={clip}><rect x={M.left} y={M.top - 6} width={plotW} height={plotH + 12} /></clipPath>
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth="1" />
            <text x={M.left - 6} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill={TEXT}>{t}</text>
          </g>
        ))}

        {xLabels.map((i) => (
          <text
            key={i}
            x={x(points[i].time)}
            y={H - 8}
            textAnchor={points.length === 1 ? 'middle' : i === 0 ? 'start' : 'end'}
            fontSize="10"
            fill={TEXT}
          >
            {short(points[i].time, withYear)}
          </text>
        ))}

        {bars ? (
          points.map((p, i) => {
            const h = Math.max(2, y(0) - y(p.value))
            const left = x(p.time) - barW / 2
            const r = Math.min(4, barW / 2, h)
            // Square at the baseline, rounded at the top.
            const d = `M${left} ${y(0)}V${y(0) - h + r}Q${left} ${y(0) - h} ${left + r} ${y(0) - h}H${left + barW - r}Q${left + barW} ${y(0) - h} ${left + barW} ${y(0) - h + r}V${y(0)}Z`
            return p.value > 0 ? <path key={i} d={d} fill={p.mark ? MARK : LINE} opacity={active === null || active === i ? 1 : 0.55} /> : null
          })
        ) : (
          <g clipPath={`url(#${clip})`}>
            {points.length > 1 && (
              <path d={`${path} L${x(t1)} ${y(lo)} L${x(t0)} ${y(lo)} Z`} fill={LINE} opacity="0.1" />
            )}
            {points.length > 1 && <path d={path} fill="none" stroke={LINE} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
          </g>
        )}

        {!bars && shown && <line x1={x(shown.time)} x2={x(shown.time)} y1={M.top} y2={M.top + plotH} stroke={TEXT} strokeWidth="1" opacity="0.6" />}

        {!bars && points.map((p, i) => (
          <circle
            key={i}
            cx={x(p.time)}
            cy={y(p.value)}
            r={active === i ? 6 : 4.5}
            fill={p.mark ? MARK : LINE}
            stroke={SURFACE}
            strokeWidth="2"
          />
        ))}

        {tip && (
          <g pointerEvents="none">
            <rect x={tip.left} y={tip.top} width={tip.width} height={tip.height} rx="8" fill="#27272a" stroke="#3f3f46" />
            {tip.lines.map((l, i) => (
              <text key={i} x={tip.left + 8} y={tip.top + 15 + i * 14} fontSize={i === 0 ? 12 : 10.5} fontWeight={i === 0 ? 700 : 400} fill={i === 0 ? '#fafafa' : TEXT}>
                {l}
              </text>
            ))}
          </g>
        )}
      </svg>

      <details className="pt-1 text-sm text-zinc-400">
        <summary className="cursor-pointer py-1">Show as a table</summary>
        <table className="w-full">
          <tbody>
            {[...points].reverse().map((p, i) => (
              <tr key={i} className="border-t border-zinc-800">
                <td className="py-1 pr-2">{p.title}</td>
                <td className="py-1 pr-2 text-right font-semibold text-zinc-200">{format(p.value)}</td>
                <td className="py-1 text-right text-xs">{p.mark ? 'Personal best' : p.note ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
