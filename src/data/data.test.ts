import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup, importBackup, parseBackup } from './backup'
import { db } from './db'
import { formatWeight, formToEntries, lastSets, sessionToForm } from './logic'
import {
  deleteSession, finishWorkout, getDraft, getPeople, getSessions, saveDraft, startWorkout, updateSession,
} from './repo'
import { CATA, SEBA } from './seed'

const sets = (count: number, reps: number, weightKg = 0) =>
  Array.from({ length: count }, () => ({ weightKg, extraLb: 0, reps }))

const past = (routineId: string, date: string, exerciseId: string) => ({
  id: `past-${routineId}`, updatedAt: 1, deletedAt: null, date, routineId, routineName: routineId, notes: '',
  entries: [
    { exerciseId, personId: SEBA, sets: sets(4, 5, 10) },
    { exerciseId, personId: CATA, sets: sets(4, 4) },
  ],
})

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.sessions.bulkAdd([
    past('routine-torso-a', '2026-11-23T12:00:00.000Z', 'ex-chin-up'),
    past('routine-pierna-a', '2026-11-24T12:00:00.000Z', 'ex-goblet-squat'),
  ])
})

const setAll = async (exerciseId: string, personId: string, weightKg: number) => {
  const draft = (await getDraft())!
  const ex = draft.exercises.find((e) => e.exerciseId === exerciseId)!
  ex.people[personId].sets = ex.people[personId].sets.map((s) => ({ ...s, weightKg }))
  await saveDraft(draft)
}

describe('workouts', () => {
  it('prefills from the last time', async () => {
    await startWorkout('routine-torso-a')
    const chin = (await getDraft())!.exercises[0]
    expect(chin.people[SEBA].sets).toHaveLength(4)
    expect(chin.people[SEBA].sets[0]).toEqual({ weightKg: 10, extraLb: 0, reps: 5 })
    expect(chin.people[CATA].sets[0]).toEqual({ weightKg: 0, extraLb: 0, reps: 4 })
  })

  it('saves a new record and never overwrites old numbers', async () => {
    const before = await getSessions()
    await startWorkout('routine-torso-a')
    await setAll('ex-chin-up', SEBA, 12.5)
    await finishWorkout()
    const after = await getSessions()
    expect(after).toHaveLength(before.length + 1)
    for (const old of before) expect(after.find((s) => s.id === old.id)).toEqual(old)
    expect(lastSets(after, 'ex-chin-up', SEBA)![0].weightKg).toBe(12.5)
    expect(await getDraft()).toBeUndefined()
  })

  it('takes "last time" from any routine', async () => {
    await startWorkout('routine-pierna-a')
    const draft = (await getDraft())!
    draft.exercises[0].exerciseId = 'ex-chin-up'
    draft.exercises[0].people[SEBA].sets = [{ weightKg: 15, extraLb: 0, reps: 3 }]
    await saveDraft(draft)
    await finishWorkout()
    await startWorkout('routine-torso-a')
    expect((await getDraft())!.exercises[0].people[SEBA].sets).toEqual([{ weightKg: 15, extraLb: 0, reps: 3 }])
  })

  it('keeps an away person’s last numbers', async () => {
    await startWorkout('routine-torso-a')
    const draft = (await getDraft())!
    draft.present = [SEBA]
    await saveDraft(draft)
    const id = await finishWorkout()
    const sessions = await getSessions()
    expect(sessions.find((s) => s.id === id)!.entries.every((e) => e.personId === SEBA)).toBe(true)
    expect(lastSets(sessions, 'ex-chin-up', CATA)![0].reps).toBe(4)
  })

  it('leaves out sets without reps', async () => {
    await startWorkout('routine-pierna-a')
    const entries = formToEntries((await getDraft())!)
    expect(entries.some((e) => e.exerciseId === 'ex-calf-raise')).toBe(false)
  })

  it('edits and deletes only the chosen workout', async () => {
    // Newest first.
    const [newest, oldest] = await getSessions()
    const form = sessionToForm(newest, await getPeople())
    form.notes = 'changed'
    await updateSession(newest.id, form)
    let sessions = await getSessions()
    expect(sessions[0].notes).toBe('changed')
    expect(sessions[0].entries).toEqual(newest.entries)
    expect(sessions[1]).toEqual(oldest)
    await deleteSession(newest.id)
    sessions = await getSessions()
    expect(sessions.map((s) => s.id)).toEqual([oldest.id])
  })

  it('shows kg, lb, bodyweight and per hand', async () => {
    const set = { weightKg: 10, extraLb: 7, reps: 8 }
    expect(formatWeight(set, await db.exercises.get('ex-biceps'))).toBe('10 kg + 7 lb /hand')
    expect(formatWeight({ ...set, weightKg: 0, extraLb: 0 }, await db.exercises.get('ex-chin-up'))).toBe('BW')
  })
})

describe('backup', () => {
  it('restores exactly what was exported', async () => {
    const backup = parseBackup(JSON.stringify(await exportBackup()))
    await startWorkout('routine-torso-a')
    await finishWorkout()
    await importBackup(backup)
    const again = await exportBackup()
    expect({ ...again, exportedAt: '' }).toEqual({ ...backup, exportedAt: '' })
  })

  it('rejects other or damaged files', async () => {
    expect(() => parseBackup('hello')).toThrow()
    expect(() => parseBackup('{"a":1}')).toThrow()
    const damaged = await exportBackup()
    ;(damaged.sessions[0] as { entries: unknown }).entries = null
    expect(() => parseBackup(JSON.stringify(damaged))).toThrow(/damaged/)
  })
})
