import { useLiveQuery } from 'dexie-react-hooks'
import { getDraft, getExerciseMap, getPeople, getRoutines, getSessions } from '../data/repo'

/** All app data, refreshed automatically when it changes. undefined while loading. */
export function useData() {
  return useLiveQuery(async () => {
    const [people, exercises, routines, sessions, draft] = await Promise.all([
      getPeople(), getExerciseMap(), getRoutines(), getSessions(), getDraft(),
    ])
    return { people, exercises, routines, sessions, draft }
  })
}

export type Data = NonNullable<ReturnType<typeof useData>>
