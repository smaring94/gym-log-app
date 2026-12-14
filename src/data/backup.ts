import { db } from './db'
import type { Exercise, Person, Routine, WorkoutSession } from './types'

export interface Backup {
  app: 'gym-log'
  version: 1
  exportedAt: string
  people: Person[]
  exercises: Exercise[]
  routines: Routine[]
  sessions: WorkoutSession[]
}

export async function exportBackup(): Promise<Backup> {
  return db.transaction('r', db.people, db.exercises, db.routines, db.sessions, async () => ({
    app: 'gym-log' as const,
    version: 1 as const,
    exportedAt: new Date().toISOString(),
    people: await db.people.toArray(),
    exercises: await db.exercises.toArray(),
    routines: await db.routines.toArray(),
    sessions: await db.sessions.toArray(),
  }))
}

type Obj = Record<string, unknown>
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null
const isStr = (x: unknown) => typeof x === 'string'
const isNum = (x: unknown) => typeof x === 'number' && Number.isFinite(x)
const every = (x: unknown, check: (o: Obj) => boolean) => Array.isArray(x) && x.every((o) => isObj(o) && check(o))

const isRecord = (o: Obj) => isStr(o.id) && isNum(o.updatedAt) && (o.deletedAt === null || isNum(o.deletedAt))
const isSet = (s: Obj) => isNum(s.weightKg) && isNum(s.extraLb) && isNum(s.reps)

/** Checks the whole file BEFORE anything is erased. */
export function parseBackup(text: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('This file is not a Gym Log backup (it is not valid JSON).')
  }
  if (!isObj(data) || data.app !== 'gym-log') throw new Error('This file is not a Gym Log backup.')
  if (data.version !== 1) throw new Error('This backup was made by a different version of the app.')
  const ok =
    every(data.people, (p) => isRecord(p) && isStr(p.name) && isNum(p.order)) &&
    every(data.exercises, (e) => isRecord(e) && isStr(e.name) && isStr(e.notes) && isStr(e.kind) && typeof e.perHand === 'boolean' &&
      (e.muscles === undefined || (isObj(e.muscles) && Array.isArray(e.muscles.primary) && Array.isArray(e.muscles.secondary)))) &&
    every(data.routines, (r) => isRecord(r) && isStr(r.name) && isNum(r.order) &&
      every(r.items, (i) => isStr(i.id) && isStr(i.exerciseId) && isNum(i.targetSets) && (i.targetReps === null || isNum(i.targetReps)))) &&
    every(data.sessions, (s) => isRecord(s) && isStr(s.date) && isStr(s.routineId) && isStr(s.routineName) && isStr(s.notes) &&
      every(s.entries, (e) => isStr(e.exerciseId) && isStr(e.personId) && every(e.sets, isSet))) &&
    (data.people as unknown[]).length > 0
  if (!ok) throw new Error('This backup file is damaged or incomplete. Nothing was changed.')
  return data as unknown as Backup
}

/** Replaces everything on this phone with the backup. All or nothing. */
export async function importBackup(backup: Backup) {
  await db.transaction('rw', [db.people, db.exercises, db.routines, db.sessions, db.drafts], async () => {
    await Promise.all([db.people, db.exercises, db.routines, db.sessions, db.drafts].map((t) => t.clear()))
    await db.people.bulkAdd(backup.people)
    await db.exercises.bulkAdd(backup.exercises)
    await db.routines.bulkAdd(backup.routines)
    await db.sessions.bulkAdd(backup.sessions)
  })
}
