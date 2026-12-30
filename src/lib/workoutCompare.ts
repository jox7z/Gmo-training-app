import type { SetEntry, Workout, WorkoutExercise } from '@/store/workouts';

export interface PreviousSetValue {
  /** Peso guardado en kg. Conversión ocurre solo en UI. */
  weightKg: number;
  reps: number;
  /** Índice cero-based dentro de las series laborales de la sesión previa. */
  sourceSetIndex: number;
  /** True cuando la sesión previa tenía menos series y se usó la última. */
  usedFallback: boolean;
  sessionId: string;
}

/**
 * Finds the closest completed working set before the target inside the same
 * workout-exercise entry. Stable IDs avoid carrying data to another set after
 * list mutations. Protected targets represent values already edited by users.
 */
export function getCarriedWeightForSet(
  exercise: WorkoutExercise,
  targetSetId: string,
  protectedSetIds: ReadonlySet<string> = new Set(),
): number | null {
  const targetIndex = exercise.sets.findIndex((set) => set.id === targetSetId);
  const target = exercise.sets[targetIndex];
  if (
    targetIndex <= 0 ||
    !target ||
    target.isCompleted ||
    target.isWarmup ||
    protectedSetIds.has(targetSetId)
  ) {
    return null;
  }

  for (let index = targetIndex - 1; index >= 0; index -= 1) {
    const candidate = exercise.sets[index];
    if (
      candidate.isCompleted &&
      !candidate.isWarmup &&
      Number.isFinite(candidate.weightKg) &&
      candidate.weightKg >= 0 &&
      candidate.weightKg <= 1000
    ) {
      return candidate.weightKg;
    }
  }

  return null;
}

/** Top-set weight for a single exercise (completed non-warmup sets only). */
export function exerciseTopWeight(ex: WorkoutExercise): number {
  const completed = ex.sets.filter((s) => s.isCompleted && !s.isWarmup);
  if (!completed.length) return 0;
  return Math.max(...completed.map((s) => s.weightKg));
}

/**
 * Returns reps/weight for a zero-based working-set position from the most
 * recent prior workout containing the same exercise. When that workout has
 * fewer working sets, its last completed working set is the fallback.
 */
export function getPreviousSetValue(
  history: Workout[],
  current: Workout,
  exerciseId: string,
  workingSetIndex: number,
): PreviousSetValue | null {
  if (workingSetIndex < 0 || !Number.isInteger(workingSetIndex)) return null;

  const currentStart = new Date(current.startedAt).getTime();
  if (!Number.isFinite(currentStart)) return null;

  const previous = history
    .filter((workout) => {
      if (workout.id === current.id) return false;
      const startedAt = new Date(workout.startedAt).getTime();
      if (!Number.isFinite(startedAt) || startedAt >= currentStart) return false;
      return workout.exercises.some(
        (exercise) =>
          exercise.exerciseId === exerciseId &&
          exercise.sets.some((set) => set.isCompleted && !set.isWarmup),
      );
    })
    .sort(
      (a, b) =>
        new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
    )[0];

  if (!previous) return null;

  const workingSets = previous.exercises
    .filter((exercise) => exercise.exerciseId === exerciseId)
    .flatMap((exercise) =>
      exercise.sets.filter((set) => set.isCompleted && !set.isWarmup),
    );
  if (!workingSets.length) return null;

  const sourceSetIndex = Math.min(workingSetIndex, workingSets.length - 1);
  const source = workingSets[sourceSetIndex];

  return {
    weightKg: source.weightKg,
    reps: source.reps,
    sourceSetIndex,
    usedFallback: sourceSetIndex !== workingSetIndex,
    sessionId: previous.id,
  };
}

export interface SetRecord {
  /** Más peso que nunca, o más repeticiones que nunca con ese mismo peso. */
  kind: 'weight' | 'reps';
  /** Cuánto mejora la marca anterior: kg o repeticiones. */
  gain: number;
}

/** Los pesos en libras pierden decimales al guardarse en kg. */
const SAME_WEIGHT_KG = 0.05;

/**
 * Récord que marca la serie recién guardada, comparada con todo el historial y con las
 * series anteriores de hoy. Sin historial de ese ejercicio no hay marca que superar.
 * El peso manda: si sube, no se cuentan además las repeticiones.
 */
export function detectSetRecord(
  history: Workout[],
  current: Workout,
  exerciseIndex: number,
  setIndex: number,
): SetRecord | null {
  const exercise = current.exercises[exerciseIndex];
  const set = exercise?.sets[setIndex];
  if (!exercise || !set || set.isWarmup || set.reps <= 0) return null;

  const isValid = (entry: SetEntry) => entry.isCompleted && !entry.isWarmup && entry.reps > 0;
  const past = history
    .filter((workout) => workout.id !== current.id)
    .flatMap((workout) => workout.exercises)
    .filter((entry) => entry.exerciseId === exercise.exerciseId)
    .flatMap((entry) => entry.sets.filter(isValid));
  if (!past.length) return null;

  const marks = [...past, ...exercise.sets.filter((entry) => entry.id !== set.id && isValid(entry))];
  const topWeight = Math.max(...marks.map((mark) => mark.weightKg));
  // Pasar de peso corporal a lastre no es comparable: necesita una marca con carga.
  if (topWeight > 0 && set.weightKg > topWeight + SAME_WEIGHT_KG) {
    return { kind: 'weight', gain: set.weightKg - topWeight };
  }

  const sameWeight = past.some((mark) => Math.abs(mark.weightKg - set.weightKg) <= SAME_WEIGHT_KG);
  if (!sameWeight) return null;
  // Lo hecho con más peso también cuenta: 8 con 80 kg ya supera a 8 con 75.
  const bestReps = Math.max(
    ...marks
      .filter((mark) => mark.weightKg >= set.weightKg - SAME_WEIGHT_KG)
      .map((mark) => mark.reps),
  );
  return set.reps > bestReps ? { kind: 'reps', gain: set.reps - bestReps } : null;
}
