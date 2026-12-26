import { dayFocus } from '@/lib/homeToday';
import type { SetEntry, Workout, WorkoutExercise } from '@/store/workouts';

/**
 * Nombre corto de una sesión: "Upper / Lower · Upper" se queda en "Upper". Lo
 * recuperado de la nube no trae nombre y se describe por sus músculos.
 */
export function workoutTitle({ routineName, exercises }: Workout): string {
  if (routineName) return routineName.split(' · ').slice(1).join(' · ') || routineName;
  const focus = dayFocus({
    exercises: exercises.map(({ exerciseId, sets }) => ({ exerciseId, targetSets: sets.length })),
  });
  return focus ? focus[0].toUpperCase() + focus.slice(1) : 'Entrenamiento libre';
}

const isWorking = (set: SetEntry) => set.isCompleted && !set.isWarmup && set.reps > 0;

export function workingSets(workout: Workout): number {
  return workout.exercises.reduce(
    (total, exercise) => total + exercise.sets.filter(isWorking).length,
    0,
  );
}

/** La serie con más peso y, a igual peso, con más repeticiones. */
export function bestSet(exercise: WorkoutExercise): SetEntry | null {
  return exercise.sets
    .filter(isWorking)
    .reduce<SetEntry | null>(
      (best, set) =>
        !best || set.weightKg > best.weightKg || (set.weightKg === best.weightKg && set.reps > best.reps)
          ? set
          : best,
      null,
    );
}

/** Mes civil local como intervalo `[from, to)`. */
export function monthRange(month: Date): { from: string; to: string } {
  return {
    from: new Date(month.getFullYear(), month.getMonth(), 1).toISOString(),
    to: new Date(month.getFullYear(), month.getMonth() + 1, 1).toISOString(),
  };
}

/**
 * Al entrar en un teléfono nuevo solo bajan los últimos `limit` entrenos: con menos,
 * está todo; con más, puede faltar desde el mes del más antiguo hacia atrás.
 */
export function isBeyondLocalHistory(
  history: readonly Workout[],
  month: Date,
  limit: number,
): boolean {
  if (history.length < limit) return false;
  const oldest = Math.min(...history.map((workout) => Date.parse(workout.startedAt)));
  return Date.parse(monthRange(month).from) <= oldest;
}
