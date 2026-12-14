import type { MuscleId } from '../data/types'

// The outlines of the body model, drawn on a 200 x 430 grid with the middle at x = 100.
// Shapes marked `mirror` are drawn for the left side of the picture and flipped for the right.
export type Part = {
  d: string
  /** Thin dark lines that show where one part of the muscle ends and the next begins. */
  lines?: string
  mirror?: boolean
}
export type MusclePart = Part & { id: MuscleId }

/** A rectangle with round corners, as path text. */
const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}` +
  `H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`

// ---- The grey body under the muscles ----

export const SILHOUETTE: Part[] = [
  // head and neck
  { d: 'M100 10 C115 10 121 23 120 37 C119 50 111 59 100 59 C89 59 81 50 80 37 C79 23 85 10 100 10Z' },
  { d: 'M89 52 C90 62 88 68 82 74 L118 74 C112 68 110 62 111 52Z' },
  // chest and belly, hips and thigh, shin and foot, arm and hand
  { mirror: true, d: 'M100 66 L88 67 C78 70 64 74 53 80 C50 98 59 114 65 132 C68 150 72 166 72 182 C70 196 62 204 60 216 L100 234Z' },
  { mirror: true, d: 'M60 206 C50 236 50 270 59 298 L90 298 C97 270 99 246 100 226 Z' },
  { mirror: true, d: 'M59 294 C52 318 56 342 65 372 L67 404 L83 404 L85 372 C91 342 93 316 90 294 Z M63 400 L86 400 C90 410 90 420 86 424 L58 424 C58 414 60 406 63 400Z' },
  { mirror: true, d: 'M44 80 C36 108 30 138 27 168 C23 192 20 214 17 238 C13 252 15 264 22 268 C31 268 35 256 33 244 C38 220 44 196 49 172 C54 144 60 118 67 100 Z' },
]

/**
 * Where the name of a muscle goes when the labels are on: the spot on the body the line
 * starts from (x, y on the same grid), which side the name stands on, and how far down.
 * Spots on the right half are already flipped.
 */
export type Label = { x: number; y: number; side: 'left' | 'right'; at: number }

export const LABELS: Record<'front' | 'back', Partial<Record<MuscleId, Label>>> = {
  front: {
    'upper-back': { x: 78, y: 77, side: 'left', at: 56 },
    'side-delts': { x: 38, y: 100, side: 'left', at: 96 },
    biceps: { x: 36, y: 146, side: 'left', at: 140 },
    forearms: { x: 27, y: 208, side: 'left', at: 196 },
    calves: { x: 62, y: 338, side: 'left', at: 330 },
    'front-delts': { x: 138, y: 94, side: 'right', at: 70 },
    chest: { x: 122, y: 104, side: 'right', at: 108 },
    abs: { x: 108, y: 158, side: 'right', at: 150 },
    obliques: { x: 128, y: 172, side: 'right', at: 194 },
    quads: { x: 124, y: 256, side: 'right', at: 262 },
  },
  back: {
    'upper-back': { x: 84, y: 88, side: 'left', at: 60 },
    'rear-delts': { x: 40, y: 100, side: 'left', at: 100 },
    triceps: { x: 36, y: 146, side: 'left', at: 140 },
    forearms: { x: 27, y: 208, side: 'left', at: 196 },
    calves: { x: 62, y: 338, side: 'left', at: 330 },
    lats: { x: 128, y: 142, side: 'right', at: 110 },
    'lower-back': { x: 108, y: 168, side: 'right', at: 160 },
    glutes: { x: 124, y: 218, side: 'right', at: 212 },
    hamstrings: { x: 124, y: 268, side: 'right', at: 264 },
  },
}

// ---- Front ----

export const FRONT: MusclePart[] = [
  {
    id: 'calves', mirror: true,
    d: 'M59 304 C52 324 56 346 65 368 C71 352 74 328 72 304 Z',
    lines: 'M64 312 C63 330 64 346 66 360',
  },
  {
    id: 'quads', mirror: true,
    d: 'M61 214 C52 242 52 272 61 294 L90 294 C97 272 98 248 99 228 C86 234 71 228 61 214 Z',
    lines: 'M73 226 C69 250 69 272 74 290 M88 238 C84 258 84 276 88 290',
  },
  {
    id: 'obliques', mirror: true,
    d: 'M83 128 C72 132 67 144 68 160 C69 176 71 190 71 202 L84 206 L85 132 Z',
    lines: 'M74 146 L83 150 M73 162 L83 166 M73 178 L83 182',
  },
  {
    id: 'abs',
    d:
      box(84, 128, 15, 17, 6) + box(101, 128, 15, 17, 6) +
      box(85, 149, 14, 17, 6) + box(101, 149, 14, 17, 6) +
      box(86, 170, 13, 17, 6) + box(101, 170, 13, 17, 6) +
      box(87, 191, 12, 17, 6) + box(101, 191, 12, 17, 6),
  },
  {
    id: 'chest', mirror: true,
    d: 'M99 82 C89 78 76 80 66 90 C61 104 65 118 78 124 C89 128 97 124 99 118 Z',
    lines: 'M72 118 C82 120 92 118 98 112',
  },
  {
    id: 'upper-back', mirror: true,
    d: 'M90 64 C82 68 70 74 56 80 C62 86 72 84 80 80 C86 76 92 70 95 66 Z',
  },
  {
    id: 'side-delts', mirror: true,
    d: 'M53 80 C42 78 33 88 33 104 C34 114 41 120 50 120 C56 112 58 94 53 80 Z',
    lines: 'M42 90 C42 102 44 112 47 118',
  },
  {
    id: 'front-delts', mirror: true,
    d: 'M67 88 C63 80 58 78 53 80 C58 94 56 112 50 120 C59 120 65 110 67 98 C68 94 68 91 67 88 Z',
  },
  {
    id: 'biceps', mirror: true,
    d: 'M40 116 C34 132 30 150 28 168 C36 174 46 174 50 172 C54 152 58 134 64 116 C56 119 48 119 40 116 Z',
    lines: 'M44 132 C42 146 40 158 40 168',
  },
  {
    id: 'forearms', mirror: true,
    d: 'M28 178 C24 198 20 220 18 240 L32 246 C38 224 44 200 50 180 C42 184 34 184 28 178 Z',
    lines: 'M36 190 C32 208 28 226 26 240',
  },
]

// ---- Back ----

export const BACK: MusclePart[] = [
  {
    id: 'calves', mirror: true,
    d: 'M61 302 C52 322 55 344 66 368 C74 354 84 342 87 320 C88 312 87 306 85 300 Z',
    lines: 'M72 308 C70 326 70 344 70 358',
  },
  {
    id: 'hamstrings', mirror: true,
    d: 'M61 238 C52 262 54 284 63 296 L90 296 C96 278 98 258 99 240 C86 246 71 244 61 238 Z',
    lines: 'M76 246 C73 266 73 282 76 292 M88 250 C86 268 86 282 88 292',
  },
  {
    id: 'glutes', mirror: true,
    d: 'M99 196 C84 190 66 194 61 212 C61 232 80 244 99 240 Z',
    lines: 'M70 214 C78 222 88 224 96 222',
  },
  {
    id: 'lower-back', mirror: true,
    d: 'M98 124 L98 196 L86 194 C84 174 84 150 88 128 Z',
    lines: 'M92 134 L92 190',
  },
  {
    id: 'lats', mirror: true,
    d: 'M62 106 C60 130 69 154 86 182 C91 180 96 174 98 168 L98 126 C84 128 72 120 66 104 Z',
    lines: 'M72 124 C76 144 82 162 90 176',
  },
  {
    id: 'upper-back',
    d: 'M100 56 C90 62 76 70 57 80 C64 94 80 102 100 124 C120 102 136 94 143 80 C124 70 110 62 100 56 Z',
    lines: 'M100 58 L100 122 M80 92 C88 94 94 98 98 106 M120 92 C112 94 106 98 102 106 M70 82 C80 84 90 80 98 70 M130 82 C120 84 110 80 102 70',
  },
  {
    id: 'rear-delts', mirror: true,
    d: 'M57 80 C46 76 35 86 34 102 C36 114 46 118 58 114 C65 104 65 90 57 80 Z',
    lines: 'M44 90 C44 102 48 110 52 115',
  },
  {
    id: 'triceps', mirror: true,
    d: 'M43 108 C36 128 30 150 28 168 C36 174 46 174 50 172 C56 150 60 130 64 112 C56 116 48 114 43 108 Z',
    lines: 'M48 120 C44 136 40 154 40 170',
  },
  {
    id: 'forearms', mirror: true,
    d: 'M28 178 C24 198 20 220 18 240 L32 246 C38 224 44 200 50 180 C42 184 34 184 28 178 Z',
    lines: 'M38 190 C34 208 30 226 28 242',
  },
]
