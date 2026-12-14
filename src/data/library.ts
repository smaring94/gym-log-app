// A built-in list of common exercises you can add with one tap.
//
// Accuracy rule: an exercise is only listed when two independent sources agree on its main muscles:
//   1. the open exercise database github.com/yuhonas/free-exercise-db (public domain), and
//   2. the English Wikipedia article for that exercise (bench press, squat, deadlift, pull-up, row,
//      lunge, plank, ...) or its entry in "List of weight training exercises".
// Exercises with only one source, or where the sources disagree about the main muscles, were left out
// (pike push-up, Arnold press, step-up, mountain climber, burpee, bicycle crunch, wrist curl, ...).
// Both sources only say "shoulders", so the front/side/rear split comes from the Wikipedia text
// (bench press and front raise: anterior deltoid, lateral raise: middle head, rear delt raise: posterior).
// Exercises the app already starts with (chin-up, push-up, plank, goblet squat, ...) are not repeated here.
import type { ExerciseKind, ExerciseMuscles, MuscleId } from './types'

export type LibraryGroup = 'Chest' | 'Shoulders' | 'Arms' | 'Back' | 'Legs' | 'Core'

export interface LibraryExercise {
  name: string
  group: LibraryGroup
  kind: ExerciseKind
  perHand?: boolean
  timed?: boolean
  muscles: ExerciseMuscles
}

const m = (primary: MuscleId[], secondary: MuscleId[] = []): ExerciseMuscles => ({ primary, secondary })
const weights = (name: string, group: LibraryGroup, muscles: ExerciseMuscles, perHand = false): LibraryExercise =>
  ({ name, group, kind: 'weighted', perHand, muscles })
const body = (name: string, group: LibraryGroup, muscles: ExerciseMuscles, timed = false): LibraryExercise =>
  ({ name, group, kind: 'bodyweight', timed, muscles })

export const LIBRARY: LibraryExercise[] = [
  // Chest
  weights('Barbell bench press', 'Chest', m(['chest', 'triceps'], ['front-delts'])),
  weights('Dumbbell bench press', 'Chest', m(['chest', 'triceps'], ['front-delts']), true),
  weights('Incline dumbbell press', 'Chest', m(['chest'], ['front-delts', 'triceps']), true),
  weights('Close-grip bench press', 'Chest', m(['triceps'], ['chest', 'front-delts'])),
  weights('Dumbbell fly', 'Chest', m(['chest'], ['front-delts']), true),
  weights('Cable crossover', 'Chest', m(['chest'], ['front-delts'])),
  weights('Dumbbell pullover', 'Chest', m(['chest', 'lats'], ['triceps'])),
  body('Parallel bar dip', 'Chest', m(['chest', 'triceps'], ['front-delts'])),
  body('Bench dip', 'Arms', m(['triceps'], ['chest', 'front-delts'])),

  // Shoulders
  weights('Dumbbell shoulder press', 'Shoulders', m(['front-delts'], ['triceps', 'upper-back']), true),
  weights('Front raise', 'Shoulders', m(['front-delts'], ['chest']), true),
  weights('Reverse fly (rear delt)', 'Shoulders', m(['rear-delts'], ['upper-back']), true),
  weights('Face pull', 'Shoulders', m(['rear-delts', 'upper-back'], ['biceps'])),
  weights('Dumbbell shrug', 'Shoulders', m(['upper-back']), true),

  // Arms
  weights('Barbell curl', 'Arms', m(['biceps'], ['forearms'])),
  weights('Dumbbell curl', 'Arms', m(['biceps'], ['forearms']), true),
  weights('Hammer curl', 'Arms', m(['biceps', 'forearms']), true),
  weights('Incline dumbbell curl', 'Arms', m(['biceps']), true),
  weights('Preacher curl', 'Arms', m(['biceps'])),
  weights('Concentration curl', 'Arms', m(['biceps'], ['forearms']), true),
  weights('Triceps pushdown (cable)', 'Arms', m(['triceps'])),
  weights('Overhead dumbbell triceps extension', 'Arms', m(['triceps'])),
  weights('Skull crusher', 'Arms', m(['triceps'])),

  // Back
  body('Pull-up', 'Back', m(['lats'], ['biceps', 'upper-back'])),
  weights('Lat pulldown', 'Back', m(['lats'], ['biceps', 'upper-back'])),
  weights('Seated cable row', 'Back', m(['upper-back', 'lats'], ['biceps', 'lower-back'])),
  weights('Barbell bent-over row', 'Back', m(['upper-back', 'lats'], ['biceps', 'rear-delts'])),
  weights('One-arm dumbbell row', 'Back', m(['upper-back', 'lats'], ['biceps']), true),
  weights('Barbell deadlift', 'Back', m(['glutes', 'hamstrings', 'lower-back'], ['quads', 'upper-back', 'lats', 'forearms'])),
  body('Back extension', 'Back', m(['lower-back'], ['glutes', 'hamstrings'])),

  // Legs
  weights('Barbell back squat', 'Legs', m(['quads', 'glutes'], ['hamstrings', 'lower-back', 'abs', 'calves'])),
  weights('Barbell front squat', 'Legs', m(['quads'], ['glutes', 'hamstrings', 'abs', 'upper-back'])),
  weights('Dumbbell lunge', 'Legs', m(['quads', 'glutes'], ['hamstrings', 'calves']), true),
  weights('Dumbbell reverse lunge', 'Legs', m(['quads', 'glutes'], ['hamstrings', 'calves']), true),
  weights('Leg press', 'Legs', m(['quads'], ['glutes', 'hamstrings', 'calves'])),
  weights('Leg extension', 'Legs', m(['quads'])),
  weights('Lying leg curl', 'Legs', m(['hamstrings'])),
  weights('Seated leg curl', 'Legs', m(['hamstrings'])),
  weights('Barbell hip thrust', 'Legs', m(['glutes'], ['hamstrings'])),
  body('Glute bridge', 'Legs', m(['glutes'], ['hamstrings'])),
  weights('Good morning', 'Legs', m(['hamstrings', 'glutes'], ['lower-back'])),
  weights('Seated calf raise', 'Legs', m(['calves'])),

  // Core
  body('Crunch', 'Core', m(['abs'])),
  body('Sit-up', 'Core', m(['abs'], ['obliques'])),
  body('Hanging leg raise', 'Core', m(['abs'], ['obliques'])),
  weights('Cable crunch', 'Core', m(['abs'])),
  body('Russian twist', 'Core', m(['abs', 'obliques'])),
  body('Side plank', 'Core', m(['obliques', 'abs'], ['glutes']), true),
  body('Ab wheel rollout', 'Core', m(['abs'], ['obliques'])),
]
