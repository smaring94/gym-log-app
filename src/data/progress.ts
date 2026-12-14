// Numbers for the progress charts. Pure functions, so they are easy to test.
import { newestFirst, num } from './logic'
import type { Exercise, SetEntry, WorkoutSession } from './types'

export const LB_TO_KG = 0.45359237

/** The weight of one set in kg, with any lb discs added in. */
export const loadKg = (s: SetEntry) => s.weightKg + s.extraLb * LB_TO_KG

/** The heaviest single rep you could probably do, worked out from a set (Epley formula). */
export const oneRepMax = (load: number, reps: number) => (reps <= 1 ? load : load * (1 + reps / 30))

/** What a number is counted in. */
export type Unit = 'kg' | 'reps' | 's'

export function formatValue(value: number, unit: Unit): string {
  const rounded = unit === 'kg' ? Math.round(value * 10) / 10 : Math.round(value)
  return unit === 'kg' ? `${num(rounded)} kg` : unit === 's' ? `${rounded} s` : `${rounded} reps`
}

export interface SessionPoint {
  sessionId: string
  /** ISO date and time of the workout. */
  date: string
  time: number
  sets: SetEntry[]
  /** The best effort of the day, or null when it can't be told (no added weight on a weighted chart). */
  strength: number | null
  volume: number
}

export interface Series {
  /** What the strength number is counted in. */
  strengthUnit: Unit
  volumeUnit: Unit
  /** True when the strength number is an estimated one-rep max. */
  estimated: boolean
  /** Oldest first. */
  points: SessionPoint[]
  /** Workouts where strength could not be told, so they are left off that chart. */
  skipped: number
}

/** Every time this person did this exercise, oldest first, with the numbers to chart. */
export function exerciseSeries(sessions: WorkoutSession[], exercise: Exercise | undefined, personId: string): Series {
  const days = sessions
    .map((s) => ({
      session: s,
      sets: s.entries.filter((e) => e.exerciseId === exercise?.id && e.personId === personId).flatMap((e) => e.sets),
    }))
    .filter((d) => d.sets.length > 0)
    .sort((a, b) => -newestFirst(a.session, b.session))

  const timed = !!exercise?.timed
  const weighted = !timed && days.some((d) => d.sets.some((s) => loadKg(s) > 0))
  const strengthUnit: Unit = timed ? 's' : weighted ? 'kg' : 'reps'
  const volumeUnit: Unit = timed ? 's' : exercise?.kind === 'weighted' && weighted ? 'kg' : 'reps'

  let skipped = 0
  const points = days.map(({ session, sets }) => {
    let strength: number | null
    if (weighted) {
      const lifted = sets.filter((s) => loadKg(s) > 0)
      strength = lifted.length ? Math.max(...lifted.map((s) => oneRepMax(loadKg(s), s.reps))) : null
      if (strength === null) skipped += 1
    } else {
      strength = Math.max(...sets.map((s) => s.reps))
    }
    const volume = volumeUnit === 'kg'
      ? sets.reduce((sum, s) => sum + loadKg(s) * s.reps, 0)
      : sets.reduce((sum, s) => sum + s.reps, 0)
    return { sessionId: session.id, date: session.date, time: new Date(session.date).getTime(), sets, strength, volume }
  })
  return { strengthUnit, volumeUnit, estimated: weighted, points, skipped }
}

/** The set that was hardest: the heaviest, and of those the one with most reps. */
export function bestSet(sets: SetEntry[]): SetEntry {
  return sets.reduce((best, s) => {
    const [a, b] = [loadKg(s), loadKg(best)]
    return a > b || (a === b && s.reps > best.reps) ? s : best
  })
}

/** Points inside the last `days` days; null keeps everything. */
export function withinDays<T extends { time: number }>(points: T[], days: number | null, now = new Date()): T[] {
  if (days === null) return points
  const from = now.getTime() - days * 86_400_000
  return points.filter((p) => p.time >= from)
}

/** Which points set a new personal best of the strength number. The first one never counts. */
export function personalBests(points: SessionPoint[]): Set<string> {
  const found = new Set<string>()
  let best: number | null = null
  for (const p of points) {
    if (p.strength === null) continue
    if (best !== null && p.strength > best) found.add(p.sessionId)
    if (best === null || p.strength > best) best = p.strength
  }
  return found
}

export interface Summary {
  best: SessionPoint | null
  latest: SessionPoint | null
  /** Latest strength minus the first one, or null with fewer than two. */
  change: number | null
  firstDate: string | null
  count: number
}

export function summarise(points: SessionPoint[]): Summary {
  const told = points.filter((p) => p.strength !== null)
  const best = told.reduce<SessionPoint | null>((b, p) => (b === null || p.strength! > b.strength! ? p : b), null)
  const latest = told.length ? told[told.length - 1] : null
  const first = told[0]
  return {
    best,
    latest,
    change: told.length >= 2 && latest && first ? latest.strength! - first.strength! : null,
    firstDate: first?.date ?? null,
    count: points.length,
  }
}

/** The exercises a person has logged, most recently done first. */
export function exercisesDone(sessions: WorkoutSession[], personId: string): { exerciseId: string; last: string; count: number }[] {
  const found = new Map<string, { exerciseId: string; last: string; count: number }>()
  for (const s of sessions) {
    for (const id of new Set(s.entries.filter((e) => e.personId === personId && e.sets.length).map((e) => e.exerciseId))) {
      const item = found.get(id) ?? { exerciseId: id, last: s.date, count: 0 }
      item.count += 1
      if (s.date > item.last) item.last = s.date
      found.set(id, item)
    }
  }
  return [...found.values()].sort((a, b) => b.last.localeCompare(a.last))
}

/** Workouts per week for the last `weeks` weeks (Monday to Sunday), oldest first. */
export function weeklyCounts(
  sessions: WorkoutSession[], personId: string, weeks = 12, now = new Date(),
): { start: Date; count: number }[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7))
  const mine = sessions.filter((s) => s.entries.some((e) => e.personId === personId)).map((s) => new Date(s.date).getTime())
  return Array.from({ length: weeks }, (_, i) => {
    const start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7 * (weeks - 1 - i))
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7)
    return { start, count: mine.filter((t) => t >= start.getTime() && t < end.getTime()).length }
  })
}
