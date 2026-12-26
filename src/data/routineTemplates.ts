/**
 * Plantillas de rutinas famosas predefinidas.
 * Exporta `famousRoutineOptions()` para usarlas en onboarding y en el
 * selector de plantillas de la pestaña Rutinas.
 */
import { nid } from '@/store/routines';
import type { Routine, RoutineDay, RoutineDayExercise } from '@/store/routines';
import { spreadWeekdays } from '@/lib/weeklyPlan';

// Parámetros por defecto de hipertrofia
const DEFAULT_SETS = 3;
const DEFAULT_REPS_MIN = 8;
const DEFAULT_REPS_MAX = 12;
const DEFAULT_REST = 90;

// Parámetros para compuestos pesados (sentadilla, peso muerto, press banca, remo)
const HEAVY_SETS = 4;
const HEAVY_REPS_MIN = 6;
const HEAVY_REPS_MAX = 10;
const HEAVY_REST = 120;

const HEAVY_IDS = new Set([
  'squat',
  'deadlift',
  'romanian-deadlift',
  'bench-press',
  'barbell-row',
  'overhead-press',
]);

function makeExercise(exerciseId: string): RoutineDayExercise {
  const isHeavy = HEAVY_IDS.has(exerciseId);
  return {
    id: nid(),
    exerciseId,
    targetSets: isHeavy ? HEAVY_SETS : DEFAULT_SETS,
    targetRepsMin: isHeavy ? HEAVY_REPS_MIN : DEFAULT_REPS_MIN,
    targetRepsMax: isHeavy ? HEAVY_REPS_MAX : DEFAULT_REPS_MAX,
    restSeconds: isHeavy ? HEAVY_REST : DEFAULT_REST,
  };
}

function makeDay(name: string, exerciseIds: string[]): RoutineDay {
  return {
    id: nid(),
    name,
    exercises: exerciseIds.map(makeExercise),
  };
}

/**
 * Cada sesión aparece una sola vez: quien quiera entrenarla dos o más días lo marca
 * en su semana, y quien quiera variantes agrega su propio día en el editor.
 */
const TEMPLATES: readonly {
  label: string;
  description: string;
  splitType: string;
  /** Días que se proponen marcados; la persona los cambia antes de guardar. */
  suggestedDays: number;
  sessions: readonly (readonly [name: string, exerciseIds: string[]])[];
}[] = [
  {
    label: 'Full Body',
    description: 'Todo el cuerpo en cada sesión.',
    splitType: 'full_body',
    suggestedDays: 3,
    sessions: [
      ['Full Body', ['squat', 'bench-press', 'barbell-row', 'overhead-press', 'romanian-deadlift', 'plank']],
    ],
  },
  {
    label: 'Upper / Lower',
    description: 'Un día la parte de arriba y otro la de abajo.',
    splitType: 'upper_lower',
    suggestedDays: 4,
    sessions: [
      ['Upper', ['bench-press', 'barbell-row', 'overhead-press', 'lat-pulldown', 'lateral-raise', 'biceps-curl', 'triceps-pushdown']],
      ['Lower', ['squat', 'romanian-deadlift', 'leg-press', 'leg-curl', 'hip-thrust', 'standing-calf']],
    ],
  },
  {
    label: 'Push / Pull / Legs',
    description: 'Empujes, tirones y piernas por separado.',
    splitType: 'ppl',
    suggestedDays: 6,
    sessions: [
      ['Push', ['bench-press', 'overhead-press', 'incline-db-press', 'lateral-raise', 'triceps-pushdown', 'skull-crusher']],
      ['Pull', ['deadlift', 'barbell-row', 'pull-up', 'lat-pulldown', 'face-pull', 'biceps-curl', 'hammer-curl']],
      ['Legs', ['squat', 'romanian-deadlift', 'leg-press', 'leg-curl', 'hip-thrust', 'standing-calf']],
    ],
  },
  {
    label: 'PPL + Upper / Lower',
    description: 'Cinco sesiones distintas para repartir en la semana.',
    splitType: 'ppl_upper_lower',
    suggestedDays: 5,
    sessions: [
      ['Push', ['bench-press', 'overhead-press', 'incline-db-press', 'lateral-raise', 'triceps-pushdown']],
      ['Pull', ['barbell-row', 'lat-pulldown', 'pull-up', 'face-pull', 'biceps-curl']],
      ['Legs', ['squat', 'romanian-deadlift', 'leg-press', 'leg-curl', 'standing-calf']],
      ['Upper', ['incline-db-press', 'barbell-row', 'lateral-raise', 'hammer-curl', 'skull-crusher']],
      ['Lower', ['deadlift', 'lunges', 'hip-thrust', 'leg-curl', 'plank']],
    ],
  },
  {
    label: 'Arnold Split',
    description: 'Pecho con espalda, hombros con brazos y piernas.',
    splitType: 'arnold',
    suggestedDays: 6,
    sessions: [
      ['Pecho y espalda', ['bench-press', 'incline-db-press', 'cable-fly', 'pull-up', 'barbell-row', 'lat-pulldown']],
      ['Hombros y brazos', ['overhead-press', 'lateral-raise', 'rear-delt-fly', 'biceps-curl', 'hammer-curl', 'triceps-pushdown', 'skull-crusher']],
      ['Piernas', ['squat', 'leg-press', 'lunges', 'romanian-deadlift', 'leg-curl', 'standing-calf']],
    ],
  },
];

export interface RoutineOption {
  routine: Routine;
  label: string;
  summary: string;
  suggestedDays: number;
}

/** Genera las plantillas con ids nuevos en cada llamada. */
export function famousRoutineOptions(): RoutineOption[] {
  return TEMPLATES.map(({ label, description, splitType, suggestedDays, sessions }) => ({
    label,
    summary: description,
    suggestedDays,
    routine: {
      id: nid(),
      name: label,
      description,
      splitType,
      isAiGenerated: false,
      createdAt: new Date().toISOString(),
      days: spreadWeekdays(
        sessions.map(([name, exerciseIds]) => makeDay(name, exerciseIds)),
        suggestedDays,
      ),
    },
  }));
}
