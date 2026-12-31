import { dayFocus } from '@/lib/homeToday';
import { hasValidSetPerformance } from '@/lib/workoutValidation';
import type { SetEntry, Workout, WorkoutExercise } from '@/store/workouts';

/**
 * Nombre corto de una sesión: "Upper / Lower · Upper" se queda en "Upper". Lo
 * recuperado de la nube no trae nombre y se describe por sus músculos.
 */
export function workoutTitle({ routineName, exercises }: Workout): string {
  if (routineName) {
    const [routine, ...session] = routineName.split(' · ');
    return session.join(' · ').trim() || routine;
  }
  const focus = dayFocus({
    exercises: exercises.map(({ exerciseId, sets }) => ({ exerciseId, targetSets: sets.length })),
  });
  return focus ? focus[0].toUpperCase() + focus.slice(1) : 'Entrenamiento libre';
}

const isWorking = (set: SetEntry) => set.isCompleted && !set.isWarmup && hasValidSetPerformance(set);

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
 * Al iniciar sesión solo bajan los últimos `limit` entrenos. Hasta el número `limit`
 * más reciente no falta nada; desde su mes hacia atrás puede haber huecos, aunque el
 * teléfono guarde alguno más viejo (se entrenó con otro).
 */
export function isBeyondLocalHistory(
  history: readonly Workout[],
  month: Date,
  limit: number,
): boolean {
  if (history.length < limit) return false;
  const starts = history.map((workout) => Date.parse(workout.startedAt)).sort((a, b) => b - a);
  return Date.parse(monthRange(month).from) <= starts[limit - 1];
}
