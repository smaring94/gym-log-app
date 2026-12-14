import { describe, expect, it } from 'vitest'
import {
  bestSet, exerciseSeries, exercisesDone, loadKg, oneRepMax, personalBests, summarise, weeklyCounts, withinDays,
} from './progress'
import type { Exercise, SetEntry, WorkoutSession } from './types'

const ex = (over: Partial<Exercise>): Exercise => ({
  id: 'x', name: 'X', notes: '', kind: 'weighted', perHand: false, updatedAt: 0, deletedAt: null, ...over,
})
const set = (reps: number, weightKg = 0, extraLb = 0): SetEntry => ({ reps, weightKg, extraLb })
const session = (id: string, date: string, sets: SetEntry[], personId = 'p1', exerciseId = 'x'): WorkoutSession => ({
  id, date, routineId: 'r', routineName: 'R', notes: '', updatedAt: 0, deletedAt: null,
  entries: [{ exerciseId, personId, sets }],
})

describe('progress numbers', () => {
  it('adds lb discs to the kg weight', () => {
    expect(loadKg(set(5, 10, 10))).toBeCloseTo(14.536, 2)
  })

  it('estimates a one-rep max', () => {
    expect(oneRepMax(60, 1)).toBe(60)
    expect(oneRepMax(60, 5)).toBeCloseTo(70, 5)
  })

  it('charts a weighted exercise by estimated max and volume in kg', () => {
    const s = exerciseSeries(
      [session('b', '2026-11-10T18:00:00Z', [set(5, 60), set(5, 60)]), session('a', '2026-11-03T18:00:00Z', [set(5, 50)])],
      ex({}), 'p1',
    )
    expect(s.strengthUnit).toBe('kg')
    expect(s.estimated).toBe(true)
    expect(s.points.map((p) => p.sessionId)).toEqual(['a', 'b'])
    expect(s.points[1].strength).toBeCloseTo(70, 5)
    expect(s.points[1].volume).toBe(600)
  })

  it('charts a bodyweight exercise with no added weight by reps', () => {
    const s = exerciseSeries([session('a', '2026-11-03T18:00:00Z', [set(8), set(10)])], ex({ kind: 'bodyweight' }), 'p1')
    expect(s.strengthUnit).toBe('reps')
    expect(s.points[0].strength).toBe(10)
    expect(s.points[0].volume).toBe(18)
  })

  it('leaves days without added weight off a bodyweight chart that uses a vest', () => {
    const s = exerciseSeries(
      [session('a', '2026-11-03T18:00:00Z', [set(8)]), session('b', '2026-11-10T18:00:00Z', [set(5, 10)])],
      ex({ kind: 'bodyweight' }), 'p1',
    )
    expect(s.strengthUnit).toBe('kg')
    expect(s.points[0].strength).toBeNull()
    expect(s.skipped).toBe(1)
    expect(s.points[1].volume).toBe(5)
  })

  it('counts held time in seconds', () => {
    const s = exerciseSeries([session('a', '2026-11-03T18:00:00Z', [set(40), set(55)])], ex({ kind: 'bodyweight', timed: true }), 'p1')
    expect(s.strengthUnit).toBe('s')
    expect(s.points[0].strength).toBe(55)
    expect(s.points[0].volume).toBe(95)
  })

  it('ignores other people and other exercises', () => {
    const sessions = [session('a', '2026-11-03T18:00:00Z', [set(5, 50)], 'p2'), session('b', '2026-11-04T18:00:00Z', [set(5, 50)], 'p1', 'other')]
    expect(exerciseSeries(sessions, ex({}), 'p1').points).toHaveLength(0)
  })

  it('finds personal bests, never counting the first day', () => {
    const s = exerciseSeries(
      [
        session('a', '2026-11-03T18:00:00Z', [set(5, 50)]),
        session('b', '2026-11-10T18:00:00Z', [set(5, 60)]),
        session('c', '2026-11-17T18:00:00Z', [set(5, 55)]),
        session('d', '2026-11-24T18:00:00Z', [set(5, 62.5)]),
      ],
      ex({}), 'p1',
    )
    expect([...personalBests(s.points)]).toEqual(['b', 'd'])
    const sum = summarise(s.points)
    expect(sum.best?.sessionId).toBe('d')
    expect(sum.latest?.sessionId).toBe('d')
    expect(sum.change).toBeGreaterThan(0)
  })

  it('picks the heaviest set, then the one with most reps', () => {
    expect(bestSet([set(8, 20), set(5, 30), set(6, 30)])).toEqual(set(6, 30))
  })

  it('keeps only the last days', () => {
    const now = new Date('2026-12-01T12:00:00Z')
    const pts = [{ time: new Date('2026-11-25T12:00:00Z').getTime() }, { time: new Date('2026-08-01T12:00:00Z').getTime() }]
    expect(withinDays(pts, 30, now)).toHaveLength(1)
    expect(withinDays(pts, null, now)).toHaveLength(2)
  })

  it('lists the exercises a person did, latest first', () => {
    const sessions = [
      session('a', '2026-11-03T18:00:00Z', [set(5, 50)], 'p1', 'bench'),
      session('b', '2026-11-10T18:00:00Z', [set(5, 50)], 'p1', 'row'),
      session('c', '2026-11-12T18:00:00Z', [set(5, 50)], 'p2', 'squat'),
    ]
    expect(exercisesDone(sessions, 'p1').map((e) => e.exerciseId)).toEqual(['row', 'bench'])
  })

  it('counts workouts per week, Monday to Sunday', () => {
    const now = new Date(2026, 11, 14, 12) // Monday 14 Dec 2026
    const sessions = [
      session('a', new Date(2026, 11, 14, 9).toISOString(), [set(5, 50)]),
      session('b', new Date(2026, 11, 13, 9).toISOString(), [set(5, 50)]),
      session('c', new Date(2026, 11, 10, 9).toISOString(), [set(5, 50)]),
      session('d', new Date(2026, 11, 11, 9).toISOString(), [set(5, 50)], 'p2'),
    ]
    const weeks = weeklyCounts(sessions, 'p1', 3, now)
    expect(weeks.map((w) => w.count)).toEqual([0, 2, 1])
  })
})
