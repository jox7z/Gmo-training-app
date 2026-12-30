import type { Workout, WorkoutExercise } from '@/store/workouts';

export interface WorkoutPosition {
  exIdx: number;
  setIdx: number;
}

export type ExerciseStatus = 'pending' | 'done' | 'skipped';

const pendingSet = (exercise: WorkoutExercise, from = 0) =>
  exercise.sets.findIndex((set, index) => index >= from && !set.isCompleted);

export function exerciseStatus(exercise: WorkoutExercise): ExerciseStatus {
  if (pendingSet(exercise) < 0) return 'done';
  return exercise.skipped ? 'skipped' : 'pending';
}

/** Primera serie que falta en un ejercicio, o `null` si no queda nada que hacer en él. */
export function firstPending(workout: Workout, exIdx: number): WorkoutPosition | null {
  const exercise = workout.exercises[exIdx];
  if (!exercise || exerciseStatus(exercise) !== 'pending') return null;
  return { exIdx, setIdx: pendingSet(exercise) };
}

/**
 * Lo que sigue tras la serie actual: el mismo ejercicio, los de después y, al final,
 * los que quedaron atrás. Sin contar los saltados. `null` = no queda nada.
 */
export function nextPosition(
  workout: Workout,
  exIdx: number,
  setIdx: number,
): WorkoutPosition | null {
  const current = workout.exercises[exIdx];
  if (current && exerciseStatus(current) === 'pending') {
    const after = pendingSet(current, setIdx + 1);
    if (after >= 0) return { exIdx, setIdx: after };
  }
  return nextExercise(workout, exIdx);
}

/** Siguiente ejercicio con series por hacer, dando la vuelta; el actual va el último. */
export function nextExercise(workout: Workout, exIdx: number): WorkoutPosition | null {
  const total = workout.exercises.length;
  for (let step = 1; step <= total; step += 1) {
    const position = firstPending(workout, (exIdx + step) % total);
    if (position) return position;
  }
  return null;
}

/**
 * Al reabrir: el ejercicio en el que se estaba, si se sabe y le falta algo; luego el que quedó
 * a medias y, si no, el primero pendiente.
 */
export function resumePending(workout: Workout, lastEntryId?: string | null): WorkoutPosition | null {
  const last = workout.exercises.findIndex((exercise) => exercise.id === lastEntryId);
  const there = last >= 0 ? firstPending(workout, last) : null;
  if (there) return there;
  const started = workout.exercises.findIndex(
    (exercise) =>
      exerciseStatus(exercise) === 'pending' && exercise.sets.some((set) => set.isCompleted),
  );
  return started >= 0 ? firstPending(workout, started) : nextExercise(workout, -1);
}

/** Lo saltado no se hizo: al terminar no queda en el historial. Se conservan sus series hechas. */
export function withoutSkipped(workout: Workout): Workout {
  if (!workout.exercises.some((exercise) => exercise.skipped)) return workout;
  return {
    ...workout,
    exercises: workout.exercises.flatMap(({ skipped, ...exercise }) => {
      if (!skipped) return [exercise];
      const sets = exercise.sets.filter((set) => set.isCompleted);
      return sets.length > 0 ? [{ ...exercise, sets }] : [];
    }),
  };
}

/** Dónde está una serie ahora: cambiar un ejercicio puede moverla. */
export function findSet(workout: Workout, setId: string): WorkoutPosition | null {
  for (let exIdx = 0; exIdx < workout.exercises.length; exIdx += 1) {
    const setIdx = workout.exercises[exIdx].sets.findIndex((set) => set.id === setId);
    if (setIdx >= 0) return { exIdx, setIdx };
  }
  return null;
}

/** El descanso sin cerrar, si lo hay, con su inicio en milisegundos. */
export function openRest(workout: Workout): (WorkoutPosition & { startedAt: number }) | null {
  for (let exIdx = 0; exIdx < workout.exercises.length; exIdx += 1) {
    const sets = workout.exercises[exIdx].sets;
    for (let setIdx = 0; setIdx < sets.length; setIdx += 1) {
      const startedAt = Date.parse(sets[setIdx].restStartedAt ?? '');
      if (sets[setIdx].isCompleted && Number.isFinite(startedAt)) return { exIdx, setIdx, startedAt };
    }
  }
  return null;
}
