// Which muscles each exercise works, and how much work each muscle gets.
// Pure functions, so they are easy to test.
import type { Exercise, ExerciseMuscles, MuscleId, RoutineItem } from './types'

export const MUSCLES: { id: MuscleId; label: string; group: 'Upper body' | 'Core' | 'Legs' }[] = [
  { id: 'chest', label: 'Chest', group: 'Upper body' },
  { id: 'front-delts', label: 'Front delts', group: 'Upper body' },
  { id: 'side-delts', label: 'Side delts', group: 'Upper body' },
  { id: 'rear-delts', label: 'Rear delts', group: 'Upper body' },
  { id: 'upper-back', label: 'Upper back', group: 'Upper body' },
  { id: 'lats', label: 'Lats', group: 'Upper body' },
  { id: 'biceps', label: 'Biceps', group: 'Upper body' },
  { id: 'triceps', label: 'Triceps', group: 'Upper body' },
  { id: 'forearms', label: 'Forearms', group: 'Upper body' },
  { id: 'abs', label: 'Abs', group: 'Core' },
  { id: 'obliques', label: 'Obliques', group: 'Core' },
  { id: 'lower-back', label: 'Lower back', group: 'Core' },
  { id: 'glutes', label: 'Glutes', group: 'Legs' },
  { id: 'quads', label: 'Quads', group: 'Legs' },
  { id: 'hamstrings', label: 'Hamstrings', group: 'Legs' },
  { id: 'calves', label: 'Calves', group: 'Legs' },
]

const KNOWN = new Set<string>(MUSCLES.map((m) => m.id))
export const muscleLabel = (id: MuscleId) => MUSCLES.find((m) => m.id === id)?.label ?? id

const m = (primary: MuscleId[], secondary: MuscleId[] = []): ExerciseMuscles => ({ primary, secondary })

/** A first guess for the exercises the app starts with. Editing an exercise overrides it. */
export const DEFAULT_MUSCLES: Record<string, ExerciseMuscles> = {
  'ex-chin-up': m(['lats', 'biceps'], ['upper-back', 'rear-delts', 'forearms']),
  'ex-australian-row': m(['upper-back', 'lats'], ['biceps', 'rear-delts', 'forearms', 'abs']),
  'ex-australian-wide': m(['upper-back', 'rear-delts'], ['lats', 'biceps', 'forearms']),
  'ex-db-fly-press': m(['chest'], ['front-delts', 'triceps']),
  'ex-push-up': m(['chest', 'triceps'], ['front-delts', 'abs']),
  'ex-biceps': m(['biceps'], ['forearms']),
  'ex-triceps': m(['triceps']),
  'ex-military-press': m(['front-delts', 'side-delts'], ['triceps', 'upper-back', 'abs']),
  'ex-lateral-raise': m(['side-delts'], ['upper-back']),
  'ex-plank': m(['abs'], ['obliques', 'front-delts', 'glutes', 'lower-back']),
  'ex-goblet-squat': m(['quads', 'glutes'], ['abs', 'lower-back', 'calves']),
  'ex-bulgarian': m(['quads', 'glutes'], ['hamstrings', 'calves', 'abs']),
  'ex-rdl-barbell': m(['hamstrings', 'glutes'], ['lower-back', 'upper-back', 'forearms']),
  'ex-calf-raise': m(['calves']),
}

const clean = (list: unknown): MuscleId[] =>
  Array.isArray(list) ? [...new Set(list.filter((x): x is MuscleId => typeof x === 'string' && KNOWN.has(x)))] : []

/** The muscles for an exercise: its own setting, else the built-in guess, else none. */
export function musclesOf(exercise: { id?: string; muscles?: ExerciseMuscles } | undefined): ExerciseMuscles {
  const source = exercise?.muscles ?? (exercise?.id ? DEFAULT_MUSCLES[exercise.id] : undefined)
  const primary = clean(source?.primary)
  return { primary, secondary: clean(source?.secondary).filter((id) => !primary.includes(id)) }
}

export type MuscleState = 'none' | 'primary' | 'secondary'

export const stateOf = (muscles: ExerciseMuscles, id: MuscleId): MuscleState =>
  muscles.primary.includes(id) ? 'primary' : muscles.secondary.includes(id) ? 'secondary' : 'none'

/** Tapping a muscle goes none → main → helper → none. */
export function cycleMuscle(muscles: ExerciseMuscles, id: MuscleId): ExerciseMuscles {
  const without = (list: MuscleId[]) => list.filter((x) => x !== id)
  const state = stateOf(muscles, id)
  const primary = without(muscles.primary)
  const secondary = without(muscles.secondary)
  if (state === 'none') primary.push(id)
  else if (state === 'primary') secondary.push(id)
  return { primary, secondary }
}

export type Volume = Record<MuscleId, number>

export const emptyVolume = (): Volume =>
  Object.fromEntries(MUSCLES.map((x) => [x.id, 0])) as Volume

/** A set counts fully for the main muscles and as half for the helpers. */
export const HELPER_WEIGHT = 0.5

export function addVolume(volume: Volume, exercise: Exercise | undefined, sets: number, times = 1) {
  if (!exercise) return
  const { primary, secondary } = musclesOf(exercise)
  for (const id of primary) volume[id] += sets * times
  for (const id of secondary) volume[id] += sets * times * HELPER_WEIGHT
}

export function routineVolume(
  items: RoutineItem[], exercises: Map<string, Exercise>, times = 1,
): Volume {
  const volume = emptyVolume()
  for (const item of items) addVolume(volume, exercises.get(item.exerciseId), item.targetSets, times)
  return volume
}

/** "6", "6.5": no needless decimals. */
export const sets = (x: number) => String(Math.round(x * 10) / 10)
