// Date helpers for the calendar. Pure functions, so they are easy to test.
// Everything uses the phone's own time zone: a workout saved at 11 pm still
// counts for that evening's day.
import { newestFirst } from './logic'
import type { WorkoutSession } from './types'

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const pad = (n: number) => String(n).padStart(2, '0')

/** "2026-11-23" */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Workouts grouped by the day they happened, oldest first within a day. */
export function groupByDay(sessions: WorkoutSession[]): Map<string, WorkoutSession[]> {
  const byDay = new Map<string, WorkoutSession[]>()
  for (const s of [...sessions].sort((a, b) => -newestFirst(a, b))) {
    const key = dayKey(new Date(s.date))
    byDay.set(key, [...(byDay.get(key) ?? []), s])
  }
  return byDay
}

export interface DayCell {
  key: string
  day: number
}

/** A month as weeks starting on Monday. null is an empty square before or after the month. */
export function monthWeeks(year: number, month: number): (DayCell | null)[][] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7
  const count = new Date(year, month + 1, 0).getDate()
  const cells: (DayCell | null)[] = Array(lead).fill(null)
  for (let day = 1; day <= count; day++) cells.push({ key: dayKey(new Date(year, month, day)), day })
  while (cells.length % 7) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7))
}

export function monthStats(byDay: Map<string, WorkoutSession[]>, year: number, month: number) {
  const prefix = `${year}-${pad(month + 1)}-`
  let workouts = 0
  let days = 0
  for (const [key, list] of byDay) {
    if (!key.startsWith(prefix)) continue
    days++
    workouts += list.length
  }
  return { workouts, days }
}

export const monthLabel = (year: number, month: number) =>
  new Date(year, month, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
