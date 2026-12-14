/** Every stored record has these, so cloud sync can be added later. */
export interface Record_ {
  id: string
  updatedAt: number
  /** Set instead of removing the record ("soft delete"), so deletions can sync later. */
  deletedAt: number | null
}

export interface Person extends Record_ {
  name: string
  order: number
}

export type ExerciseKind = 'weighted' | 'bodyweight'

export type MuscleId =
  | 'chest' | 'front-delts' | 'side-delts' | 'rear-delts'
  | 'biceps' | 'triceps' | 'forearms'
  | 'lats' | 'upper-back' | 'lower-back'
  | 'abs' | 'obliques'
  | 'glutes' | 'quads' | 'hamstrings' | 'calves'

export interface ExerciseMuscles {
  primary: MuscleId[]
  secondary: MuscleId[]
}

export interface Exercise extends Record_ {
  name: string
  notes: string
  /** bodyweight: the weight field means extra weight added on top of the body. */
  kind: ExerciseKind
  perHand: boolean
  /** Held for time (planks): the "reps" number means seconds. */
  timed?: boolean
  /** Muscles worked. When missing, the built-in guess for that exercise is used. */
  muscles?: ExerciseMuscles
}

export interface RoutineItem {
  id: string
  exerciseId: string
  targetSets: number
  /** null means "to failure". */
  targetReps: number | null
  supersetWithNext: boolean
}

export interface Routine extends Record_ {
  name: string
  order: number
  items: RoutineItem[]
}

export interface SetEntry {
  weightKg: number
  extraLb: number
  reps: number
}

export interface Entry {
  exerciseId: string
  personId: string
  sets: SetEntry[]
}

export interface WorkoutSession extends Record_ {
  /** ISO date and time. */
  date: string
  routineId: string
  /** Copied at save time so history still reads well if the routine is renamed or deleted. */
  routineName: string
  notes: string
  entries: Entry[]
}

export interface FormPerson {
  on: boolean
  sets: SetEntry[]
}

export interface FormExercise {
  key: string
  exerciseId: string
  targetSets: number
  targetReps: number | null
  supersetWithNext: boolean
  people: { [personId: string]: FormPerson }
}

/** A workout being filled in: either the active one or a past one being edited. */
export interface WorkoutForm {
  routineId: string
  routineName: string
  date: string
  notes: string
  /** People taking part. */
  present: string[]
  exercises: FormExercise[]
}

export interface Draft extends WorkoutForm {
  id: 'active'
}
