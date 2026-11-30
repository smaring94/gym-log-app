// What a brand-new install starts with: the two people and the routines.
// Workout history is NOT kept in the code (a published app would expose it);
// it is loaded with Settings → Import.
import type { Exercise, Person, Routine } from './types'

export const SEBA = 'person-seba'
export const CATA = 'person-cata'

interface SeedExercise {
  id: string
  name: string
  kind?: Exercise['kind']
  perHand?: boolean
  timed?: boolean
  sets: number
  reps: number | null
  supersetWithNext?: boolean
}

const CHIN_UP: SeedExercise = { id: 'ex-chin-up', name: 'Chin up', kind: 'bodyweight', sets: 4, reps: 5 }
const PUSH_UP: SeedExercise = { id: 'ex-push-up', name: 'Push-ups', kind: 'bodyweight', sets: 3, reps: 8 }

const TORSO_A: SeedExercise[] = [
  CHIN_UP,
  { id: 'ex-australian-row', name: 'Australian pull up (row)', kind: 'bodyweight', sets: 4, reps: 10 },
  { id: 'ex-db-fly-press', name: 'Press Fly con Mancuerna', perHand: true, sets: 3, reps: 8 },
  PUSH_UP,
  { id: 'ex-biceps', name: 'Bíceps', perHand: true, sets: 3, reps: 8, supersetWithNext: true },
  { id: 'ex-triceps', name: 'Tríceps', perHand: true, sets: 3, reps: 8 },
]

const TORSO_B: SeedExercise[] = [
  { ...CHIN_UP, reps: 4 },
  { id: 'ex-australian-wide', name: 'Australianas abiertas', kind: 'bodyweight', sets: 4, reps: 10 },
  { ...PUSH_UP, reps: 12 },
  { id: 'ex-military-press', name: 'Press Militar Mancuernas', perHand: true, sets: 3, reps: 8 },
  { id: 'ex-lateral-raise', name: 'Elevaciones Laterales con Mancuernas', perHand: true, sets: 3, reps: 8 },
  { id: 'ex-plank', name: 'Plancha Abdominal', kind: 'bodyweight', timed: true, sets: 2, reps: 60 },
]

const PIERNA_A: SeedExercise[] = [
  { id: 'ex-goblet-squat', name: 'Sentadilla Goblet', sets: 4, reps: 8 },
  { id: 'ex-bulgarian', name: 'Búlgaras con Mancuernas', perHand: true, sets: 3, reps: 8 },
  { id: 'ex-rdl-barbell', name: 'Peso Muerto Rumano con Barra', sets: 3, reps: 10 },
  { id: 'ex-calf-raise', name: 'Elevación de Talones sobre Step', kind: 'bodyweight', sets: 2, reps: null },
]

export function buildSeed(now = Date.now()) {
  const base = { updatedAt: now, deletedAt: null }
  const people: Person[] = [
    { ...base, id: SEBA, name: 'Seba', order: 0 },
    { ...base, id: CATA, name: 'Cata', order: 1 },
  ]
  const exercises = new Map<string, Exercise>()

  const plan = [
    { id: 'routine-torso-a', name: 'Torso A', list: TORSO_A },
    { id: 'routine-torso-b', name: 'Torso B', list: TORSO_B },
    { id: 'routine-pierna-a', name: 'Pierna A', list: PIERNA_A },
  ]

  const routines: Routine[] = plan.map((r, order) => {
    for (const e of r.list) {
      exercises.set(e.id, {
        ...base, id: e.id, name: e.name, notes: '',
        kind: e.kind ?? 'weighted', perHand: e.perHand ?? false, timed: e.timed ?? false,
      })
    }
    return {
      ...base, id: r.id, name: r.name, order,
      items: r.list.map((e) => ({
        id: `item-${r.id}-${e.id}`, exerciseId: e.id, targetSets: e.sets, targetReps: e.reps,
        supersetWithNext: e.supersetWithNext ?? false,
      })),
    }
  })

  return { people, exercises: [...exercises.values()], routines }
}
