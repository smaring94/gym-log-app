import { describe, expect, it } from 'vitest'
import { LIBRARY } from './library'
import { MUSCLES } from './muscles'

describe('exercise library', () => {
  const known = new Set<string>(MUSCLES.map((x) => x.id))

  it('has unique names', () => {
    const names = LIBRARY.map((e) => e.name.toLowerCase())
    expect(new Set(names).size).toBe(names.length)
  })

  it('only uses known muscles, always names a main muscle, and never repeats one', () => {
    for (const e of LIBRARY) {
      expect(e.muscles.primary.length, e.name).toBeGreaterThan(0)
      for (const id of [...e.muscles.primary, ...e.muscles.secondary]) expect(known.has(id), `${e.name}: ${id}`).toBe(true)
      expect(e.muscles.secondary.filter((id) => e.muscles.primary.includes(id)), e.name).toEqual([])
    }
  })
})
