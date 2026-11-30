// Draws the app icon (a dumbbell) as PNG files. Run: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const BG = [9, 9, 11]
const FG = [163, 230, 53]
// Rectangles on a 100 x 100 grid: [x, y, width, height].
const SHAPES = [
  [30, 46, 40, 8],
  [23, 31, 9, 38],
  [68, 31, 9, 38],
  [16, 39, 7, 22],
  [77, 39, 7, 22],
]

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

function png(size) {
  const rows = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gx = ((x + 0.5) / size) * 100
      const gy = ((y + 0.5) / size) * 100
      const hit = SHAPES.some(([sx, sy, w, h]) => gx >= sx && gx < sx + w && gy >= sy && gy < sy + h)
      rows.set(hit ? FG : BG, y * (size * 3 + 1) + 1 + x * 3)
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(new URL(`../public/${name}`, import.meta.url), png(size))
}
