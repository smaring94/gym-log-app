import Dexie, { type Table } from 'dexie'
import { buildSeed } from './seed'
import type { Draft, Exercise, Person, Routine, WorkoutSession } from './types'

class GymDb extends Dexie {
  people!: Table<Person, string>
  exercises!: Table<Exercise, string>
  routines!: Table<Routine, string>
  sessions!: Table<WorkoutSession, string>
  drafts!: Table<Draft, string>

  constructor() {
    super('gym-log')
    this.version(1).stores({
      people: 'id',
      exercises: 'id',
      routines: 'id',
      sessions: 'id, date',
      drafts: 'id',
    })
    // Runs only the very first time the app is opened on a device.
    this.on('populate', (tx) => {
      const seed = buildSeed()
      tx.table('people').bulkAdd(seed.people)
      tx.table('exercises').bulkAdd(seed.exercises)
      tx.table('routines').bulkAdd(seed.routines)
    })
  }
}

export const db = new GymDb()
