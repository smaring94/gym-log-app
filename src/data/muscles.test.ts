import { describe, expect, it } from 'vitest'
import {
  addVolume, cycleMuscle, DEFAULT_MUSCLES, emptyVolume, MUSCLES, musclesOf, routineVolume, stateOf,
} from './muscles'
import { buildSeed } from './seed'
import type { Exercise } from './types'

const seed = buildSeed()
const exercises = new Map<string, Exercise>(seed.exercises.map((e) => [e.id, e]))

describe('muscles', () => {
  it('has a guess for every exercise the app starts with', () => {
    for (const e of seed.exercises) {
      const { primary } = musclesOf(e)
      expect(primary.length, e.name).toBeGreaterThan(0)
    }
  })

  it('only uses known muscles and never lists one twice', () => {
    const known = new Set<string>(MUSCLES.map((x) => x.id))
    for (const [id, { primary, secondary }] of Object.entries(DEFAULT_MUSCLES)) {
      for (const muscle of [...primary, ...secondary]) expect(known.has(muscle), `${id}: ${muscle}`).toBe(true)
      expect(primary.filter((x) => secondary.includes(x)), id).toEqual([])
    }
  })

  it('prefers an exercise’s own setting and ignores damaged data', () => {
    expect(musclesOf({ id: 'ex-push-up', muscles: { primary: ['abs'], secondary: [] } }).primary).toEqual(['abs'])
    expect(musclesOf({ id: 'something-new' })).toEqual({ primary: [], secondary: [] })
    const damaged = { primary: ['chest', 'chest', 'nonsense', 4], secondary: ['chest', 'abs'] } as never
    expect(musclesOf({ muscles: damaged })).toEqual({ primary: ['chest'], secondary: ['abs'] })
    expect(musclesOf({ muscles: { primary: 'chest' } as never }).primary).toEqual([])
  })

  it('cycles a muscle through main, helper and off', () => {
    let state = { primary: [], secondary: [] } as ReturnType<typeof musclesOf>
    state = cycleMuscle(state, 'chest')
    expect(stateOf(state, 'chest')).toBe('primary')
    state = cycleMuscle(state, 'chest')
    expect(stateOf(state, 'chest')).toBe('secondary')
    state = cycleMuscle(state, 'chest')
    expect(stateOf(state, 'chest')).toBe('none')
  })

  it('counts main muscles fully and helpers as half a set', () => {
    const volume = emptyVolume()
    addVolume(volume, exercises.get('ex-push-up'), 3)
    expect(volume.chest).toBe(3)
    expect(volume.triceps).toBe(3)
    expect(volume['front-delts']).toBe(1.5)
    expect(volume.quads).toBe(0)
  })

  it('adds up a routine and multiplies by times per week', () => {
    const torsoA = seed.routines.find((r) => r.id === 'routine-torso-a')!
    const once = routineVolume(torsoA.items, exercises)
    // Chin up 4 + Australian 4 (lats main) ... lats: 4 (chin up main) + 4 (Australian main) = 8
    expect(once.lats).toBe(8)
    // Triceps: Push-ups 3 + Press fly 1.5 (helper) + Tríceps 3 = 7.5
    expect(once.triceps).toBe(7.5)
    expect(routineVolume(torsoA.items, exercises, 2).triceps).toBe(15)
    expect(routineVolume(torsoA.items, exercises, 0).triceps).toBe(0)
  })
})
