// Pure functions (no database), so they are easy to test.
import { newId } from './id'
import type {
  Entry, Exercise, FormExercise, FormPerson, Person, Routine, SetEntry, WorkoutForm, WorkoutSession,
} from './types'

export const newestFirst = (a: WorkoutSession, b: WorkoutSession) => b.date.localeCompare(a.date)

/** The sets from the most recent time this person did this exercise, in any routine. */
export function lastSets(
  sessions: WorkoutSession[], exerciseId: string, personId: string,
): SetEntry[] | undefined {
  for (const session of [...sessions].sort(newestFirst)) {
    const sets = session.entries
      .filter((e) => e.exerciseId === exerciseId && e.personId === personId)
      .flatMap((e) => e.sets)
    if (sets.length) return sets
  }
  return undefined
}

export function lastDone(sessions: WorkoutSession[], routineId: string): string | undefined {
  return [...sessions].sort(newestFirst).find((s) => s.routineId === routineId)?.date
}

function startingSets(
  sessions: WorkoutSession[], exerciseId: string, personId: string,
  targetSets: number, targetReps: number | null,
): SetEntry[] {
  const last = lastSets(sessions, exerciseId, personId)
  if (last) return last.map((s) => ({ ...s }))
  return Array.from({ length: targetSets }, () => ({ weightKg: 0, extraLb: 0, reps: targetReps ?? 0 }))
}

export function buildFormExercise(
  sessions: WorkoutSession[], people: Person[], exerciseId: string,
  targetSets: number, targetReps: number | null, supersetWithNext: boolean,
  onFor: string[],
): FormExercise {
  const byPerson: { [id: string]: FormPerson } = {}
  for (const p of people) {
    byPerson[p.id] = {
      on: onFor.includes(p.id),
      sets: startingSets(sessions, exerciseId, p.id, targetSets, targetReps),
    }
  }
  return { key: newId(), exerciseId, targetSets, targetReps, supersetWithNext, people: byPerson }
}

export function buildForm(
  routine: Routine, sessions: WorkoutSession[], people: Person[], now = new Date(),
): WorkoutForm {
  const everyone = people.map((p) => p.id)
  return {
    routineId: routine.id,
    routineName: routine.name,
    date: now.toISOString(),
    notes: '',
    present: everyone,
    exercises: routine.items.map((i) =>
      buildFormExercise(sessions, people, i.exerciseId, i.targetSets, i.targetReps, i.supersetWithNext, everyone),
    ),
  }
}

/** What gets saved: only people taking part, and only sets that have reps. */
export function formToEntries(form: WorkoutForm): Entry[] {
  const entries: Entry[] = []
  for (const ex of form.exercises) {
    for (const [personId, person] of Object.entries(ex.people)) {
      if (!person.on || !form.present.includes(personId)) continue
      const sets = person.sets.filter((s) => s.reps > 0)
      if (sets.length) entries.push({ exerciseId: ex.exerciseId, personId, sets })
    }
  }
  return entries
}

export function sessionToForm(session: WorkoutSession, people: Person[]): WorkoutForm {
  const exerciseIds = [...new Set(session.entries.map((e) => e.exerciseId))]
  const present = people.map((p) => p.id).filter((id) => session.entries.some((e) => e.personId === id))
  return {
    routineId: session.routineId,
    routineName: session.routineName,
    date: session.date,
    notes: session.notes,
    present,
    exercises: exerciseIds.map((exerciseId) => {
      const byPerson: { [id: string]: FormPerson } = {}
      let count = 0
      let reps = 0
      for (const p of people) {
        const sets = session.entries
          .filter((e) => e.exerciseId === exerciseId && e.personId === p.id)
          .flatMap((e) => e.sets.map((s) => ({ ...s })))
        count = Math.max(count, sets.length)
        reps = reps || (sets[0]?.reps ?? 0)
        byPerson[p.id] = { on: sets.length > 0, sets }
      }
      for (const person of Object.values(byPerson)) {
        if (!person.sets.length) {
          person.sets = Array.from({ length: count }, () => ({ weightKg: 0, extraLb: 0, reps }))
        }
      }
      return {
        key: newId(), exerciseId, targetSets: count, targetReps: reps,
        supersetWithNext: false, people: byPerson,
      }
    }),
  }
}

export const num = (x: number) => String(Math.round(x * 100) / 100)

export function formatWeight(set: SetEntry, exercise?: Exercise): string {
  const parts: string[] = []
  if (set.weightKg) parts.push(`${num(set.weightKg)} kg`)
  if (set.extraLb) parts.push(`${num(set.extraLb)} lb`)
  let text = parts.join(' + ')
  if (exercise?.kind === 'bodyweight') text = text ? `BW + ${text}` : 'BW'
  else text = text || '0 kg'
  return exercise?.perHand ? `${text} /hand` : text
}

export const sameSet = (a: SetEntry, b: SetEntry) =>
  a.weightKg === b.weightKg && a.extraLb === b.extraLb && a.reps === b.reps

export const allSame = (sets: SetEntry[]) => sets.every((s) => sameSet(s, sets[0]))

/** "3 × 8 · 15 kg", or each set listed when they differ. */
export function formatSets(sets: SetEntry[], exercise?: Exercise): string {
  if (!sets.length) return '—'
  const unit = exercise?.timed ? ' s' : ''
  if (allSame(sets)) return `${sets.length} × ${sets[0].reps}${unit} · ${formatWeight(sets[0], exercise)}`
  return sets.map((s) => `${s.reps}${unit} · ${formatWeight(s, exercise)}`).join(', ')
}

export const formatTarget = (sets: number, reps: number | null, timed = false) =>
  `${sets} × ${reps === null ? 'failure' : timed ? `${reps} s` : reps}`

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  })
}

export function daysAgo(iso: string, now = new Date()): string {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  const diff = Math.round((day(now) - day(new Date(iso))) / 86_400_000)
  if (diff <= 0) return 'today'
  if (diff === 1) return 'yesterday'
  return `${diff} days ago`
}
