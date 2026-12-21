import type { MuscleKey } from '@/components/MuscleMap';
import { exerciseById, MUSCLE_GROUP_LABELS, type Exercise } from '@/data/exercises';

export interface ExerciseMuscleMap {
  view: 'front' | 'back';
  primary: MuscleKey[];
  secondary: MuscleKey[];
  /** Texto para lectores de pantalla. */
  label: string;
}

/** Cara de la silueta en la que se ve mejor cada músculo. */
const MUSCLE_SIDE: Record<MuscleKey, 'front' | 'back'> = {
  chest: 'front',
  front_delt: 'front',
  lateral_delt: 'front',
  biceps: 'front',
  quads: 'front',
  core: 'front',
  back: 'back',
  rear_delt: 'back',
  triceps: 'back',
  hamstrings: 'back',
  glutes: 'back',
  calves: 'back',
};

const isMuscleKey = (muscle: Exercise['muscle']): muscle is MuscleKey => muscle !== 'full_body';

/**
 * Qué pintar cuando un ejercicio no tiene dibujo. `null` si no hay músculos que
 * mostrar. En cuerpo completo, los músculos listados pasan a ser los principales.
 */
export function muscleMapFor(exercise: Exercise): ExerciseMuscleMap | null {
  const synergists = (exercise.secondary ?? []).filter(isMuscleKey);
  const primary = isMuscleKey(exercise.muscle) ? [exercise.muscle] : synergists;
  if (primary.length === 0) return null;
  const secondary = isMuscleKey(exercise.muscle) ? synergists : [];

  const back = primary.filter((muscle) => MUSCLE_SIDE[muscle] === 'back').length;
  const names = [...primary, ...secondary].map((muscle) =>
    MUSCLE_GROUP_LABELS[muscle].toLocaleLowerCase('es'),
  );

  return {
    view: back > primary.length - back ? 'back' : 'front',
    primary,
    secondary,
    label: `Músculos: ${names.join(', ')}`,
  };
}

/** Igual que `muscleMapFor`, por id. Los ids desconocidos o antiguos dan `null`. */
export function exerciseMuscleMap(exerciseId: string | undefined): ExerciseMuscleMap | null {
  const exercise = exerciseId ? exerciseById(exerciseId) : undefined;
  return exercise ? muscleMapFor(exercise) : null;
}
