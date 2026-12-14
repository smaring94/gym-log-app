// The only file screens use to read and write data. Cloud sync can be added here later.
import { db } from './db'
import { newId } from './id'
import { buildForm, formToEntries, newestFirst } from './logic'
import type { Draft, Exercise, Person, Routine, WorkoutForm, WorkoutSession } from './types'

const alive = <T extends { deletedAt: number | null }>(rows: T[]) => rows.filter((r) => !r.deletedAt)
const stamp = () => ({ updatedAt: Date.now(), deletedAt: null })

export async function getPeople(): Promise<Person[]> {
  return alive(await db.people.toArray()).sort((a, b) => a.order - b.order)
}

/** Includes deleted ones, so old workouts can still show their names. */
export async function getExerciseMap(): Promise<Map<string, Exercise>> {
  return new Map((await db.exercises.toArray()).map((e) => [e.id, e]))
}

export async function getRoutines(): Promise<Routine[]> {
  return alive(await db.routines.toArray()).sort((a, b) => a.order - b.order)
}

export async function getSessions(): Promise<WorkoutSession[]> {
  return alive(await db.sessions.toArray()).sort(newestFirst)
}

export async function createExercise(
  data: Pick<Exercise, 'name' | 'notes' | 'kind' | 'perHand' | 'timed' | 'muscles'>,
): Promise<string> {
  const id = newId()
  await db.exercises.add({ ...data, ...stamp(), id })
  return id
}

export async function updateExercise(exercise: Exercise) {
  await db.exercises.put({ ...exercise, updatedAt: Date.now() })
}

export async function createRoutine(name: string): Promise<string> {
  const id = newId()
  const order = (await getRoutines()).reduce((max, r) => Math.max(max, r.order), -1) + 1
  await db.routines.add({ ...stamp(), id, name, order, items: [] })
  return id
}

export async function saveRoutine(routine: Routine) {
  await db.routines.put({ ...routine, updatedAt: Date.now() })
}

export async function deleteRoutine(id: string) {
  await db.routines.update(id, { deletedAt: Date.now(), updatedAt: Date.now() })
}

export const getDraft = () => db.drafts.get('active')

export async function startWorkout(routineId: string) {
  const routine = await db.routines.get(routineId)
  if (!routine) throw new Error('Routine not found')
  const form = buildForm(routine, await getSessions(), await getPeople())
  await db.drafts.put({ ...form, id: 'active' })
}

export async function saveDraft(draft: Draft) {
  await db.drafts.put(draft)
}

export async function discardDraft() {
  await db.drafts.delete('active')
}

/** Saves the active workout as a NEW record, then clears the draft. */
export async function finishWorkout(): Promise<string> {
  return db.transaction('rw', db.drafts, db.sessions, async () => {
    const draft = await db.drafts.get('active')
    if (!draft) throw new Error('No workout in progress')
    const entries = formToEntries(draft)
    if (!entries.length) throw new Error('Nothing to save: no sets with reps.')
    const id = newId()
    const { routineId, routineName, date, notes } = draft
    await db.sessions.add({ ...stamp(), id, routineId, routineName, date, notes, entries })
    await db.drafts.delete('active')
    return id
  })
}

/** Edits one past workout. Other workouts are never touched. */
export async function updateSession(id: string, form: WorkoutForm) {
  const entries = formToEntries(form)
  if (!entries.length) throw new Error('A workout needs at least one set with reps.')
  await db.sessions.update(id, { date: form.date, notes: form.notes, entries, updatedAt: Date.now() })
}

export async function deleteSession(id: string) {
  await db.sessions.update(id, { deletedAt: Date.now(), updatedAt: Date.now() })
}
