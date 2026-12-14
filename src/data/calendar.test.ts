import { describe, expect, it } from 'vitest'
import { dayKey, fromKey, groupByDay, monthStats, monthWeeks } from './calendar'
import type { WorkoutSession } from './types'

const session = (id: string, date: Date): WorkoutSession => ({
  id, updatedAt: 1, deletedAt: null, date: date.toISOString(),
  routineId: 'r', routineName: 'Torso A', notes: '', entries: [],
})

describe('calendar', () => {
  it('puts a late-evening workout on that evening’s day', () => {
    const byDay = groupByDay([session('late', new Date(2026, 10, 23, 23, 45))])
    expect([...byDay.keys()]).toEqual(['2026-11-23'])
  })

  it('groups several workouts on one day, oldest first', () => {
    const byDay = groupByDay([
      session('evening', new Date(2026, 10, 23, 19, 0)),
      session('morning', new Date(2026, 10, 23, 8, 0)),
      session('other', new Date(2026, 10, 24, 12, 0)),
    ])
    expect(byDay.get('2026-11-23')!.map((s) => s.id)).toEqual(['morning', 'evening'])
    expect(byDay.size).toBe(2)
  })

  it('lays out months with Monday first', () => {
    // 1 Nov 2026 is a Sunday: six empty squares, then six weeks in total.
    const nov = monthWeeks(2026, 10)
    expect(nov).toHaveLength(6)
    expect(nov[0].slice(0, 6)).toEqual(Array(6).fill(null))
    expect(nov[0][6]).toEqual({ key: '2026-11-01', day: 1 })
    expect(nov[4][0]).toEqual({ key: '2026-11-23', day: 23 })
    // 1 Dec 2026 is a Tuesday.
    const dec = monthWeeks(2026, 11)
    expect(dec).toHaveLength(5)
    expect(dec[0][0]).toBeNull()
    expect(dec[0][1]?.day).toBe(1)
    expect(dec.flat().filter(Boolean)).toHaveLength(31)
    expect(dec.every((week) => week.length === 7)).toBe(true)
  })

  it('counts workouts and days in a month', () => {
    const byDay = groupByDay([
      session('a', new Date(2026, 10, 23, 12)),
      session('b', new Date(2026, 10, 23, 18)),
      session('c', new Date(2026, 10, 24, 12)),
      session('d', new Date(2026, 9, 30, 12)),
    ])
    expect(monthStats(byDay, 2026, 10)).toEqual({ workouts: 3, days: 2 })
    expect(monthStats(byDay, 2026, 9)).toEqual({ workouts: 1, days: 1 })
    expect(monthStats(byDay, 2026, 11)).toEqual({ workouts: 0, days: 0 })
  })

  it('converts between dates and day keys', () => {
    expect(dayKey(fromKey('2026-02-05'))).toBe('2026-02-05')
  })
})
