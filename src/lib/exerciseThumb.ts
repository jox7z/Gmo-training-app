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
 * La librería dibuja un solo deltoides y lo repite en las dos caras: sin este
 * filtro, el hombro posterior se pintaría también por delante y al revés.
 */
export function musclesOnSide(
  muscles: readonly MuscleKey[],
  view: ExerciseMuscleMap['view'],
): MuscleKey[] {
  const hidden: MuscleKey = view === 'front' ? 'rear_delt' : 'front_delt';
  return muscles.filter((muscle) => muscle !== hidden);
}

/** Los colores de una cara del cuerpo: cada una muestra solo su parte del hombro. */
export function colorsOnSide(
  fills: Partial<Record<MuscleKey, string>>,
  view: ExerciseMuscleMap['view'],
): Partial<Record<MuscleKey, string>> {
  return Object.fromEntries(
    musclesOnSide(Object.keys(fills) as MuscleKey[], view).map((muscle) => [muscle, fills[muscle]]),
  );
}

/** "Principal", "Ayudantes"… según cuántos músculos nombra. */
export function muscleRoleLabel(role: 'primary' | 'secondary', count: number): string {
  if (role === 'primary') return count > 1 ? 'Principales' : 'Principal';
  return count > 1 ? 'Ayudantes' : 'Ayudante';
}

/** "Glúteos, isquiotibiales": los nombres seguidos, con mayúscula solo al principio. */
export function muscleNames(muscles: readonly MuscleKey[]): string {
  return muscles
    .map((muscle, index) => {
      const name = MUSCLE_GROUP_LABELS[muscle];
      return index === 0 ? name : name.toLocaleLowerCase('es');
    })
    .join(', ');
}

/**
 * Qué músculos pintar de un ejercicio y en qué cara se ven mejor. `null` si no hay músculos que
 * mostrar. En cuerpo completo, los músculos listados pasan a ser los principales.
 */
export function muscleMapFor(exercise: Exercise): ExerciseMuscleMap | null {
  const synergists = (exercise.secondary ?? []).filter(isMuscleKey);
  const primary = isMuscleKey(exercise.muscle) ? [exercise.muscle] : synergists;
  if (primary.length === 0) return null;
  const secondary = isMuscleKey(exercise.muscle) ? synergists : [];

  const back = primary.filter((muscle) => MUSCLE_SIDE[muscle] === 'back').length;
  const describe = (role: 'primary' | 'secondary', muscles: readonly MuscleKey[]) =>
    muscles.length > 0
      ? `${muscleRoleLabel(role, muscles.length)}: ${muscleNames(muscles).toLocaleLowerCase('es')}`
      : null;

  return {
    view: back > primary.length - back ? 'back' : 'front',
    primary,
    secondary,
    label: [describe('primary', primary), describe('secondary', secondary)]
      .filter(Boolean)
      .join('. '),
  };
}

/** Igual que `muscleMapFor`, por id. Los ids desconocidos o antiguos dan `null`. */
export function exerciseMuscleMap(exerciseId: string | undefined): ExerciseMuscleMap | null {
  const exercise = exerciseId ? exerciseById(exerciseId) : undefined;
  return exercise ? muscleMapFor(exercise) : null;
}
