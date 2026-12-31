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
  current: Pick<Workout, 'id' | 'startedAt'>,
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

/** Media libra: lo que puede mover el redondeo al cambiar de kg a lb. */
const SAME_WEIGHT_KG = 0.25;

const heavier = (mark: SetEntry, set: SetEntry) => mark.weightKg > set.weightKg + SAME_WEIGHT_KG;

/**
 * Récord que marca una serie, comparada con todo el historial y con las de hoy: las que van
 * antes y las de más abajo que la superan. Así el trofeo no se mueve al hacer después otra
 * igual. Sin historial de ese ejercicio no hay marca que superar.
 * El peso manda: si sube, no se cuentan además las repeticiones.
 */
export function detectSetRecord(
  history: Workout[],
  current: Pick<Workout, 'id' | 'exercises'>,
  exerciseIndex: number,
  setIndex: number,
  /** Al celebrar cuenta todo lo hecho hoy, también lo marcado antes más abajo en la lista. */
  againstAllToday = false,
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

  // Con un peso ya hecho antes compiten las repeticiones; con uno nuevo, solo el peso.
  const repsMatter = past.some((mark) => Math.abs(mark.weightKg - set.weightKg) <= SAME_WEIGHT_KG);
  const today = againstAllToday
    ? current.exercises
        .filter((entry) => entry.exerciseId === exercise.exerciseId)
        .flatMap((entry) => entry.sets.filter((other) => other.id !== set.id && isValid(other)))
    : exercise.sets.filter(
        (other, index) =>
          isValid(other) &&
          (index < setIndex ||
            heavier(other, set) ||
            (index > setIndex && repsMatter && other.reps > set.reps)),
      );
  const marks = [...past, ...today];
  const topWeight = Math.max(...marks.map((mark) => mark.weightKg));
  // Pasar de peso corporal a lastre no es comparable: necesita una marca con carga.
  if (topWeight > 0 && set.weightKg > topWeight + SAME_WEIGHT_KG) {
    return { kind: 'weight', gain: set.weightKg - topWeight };
  }

  if (!repsMatter) return null;
  // Lo hecho con más peso también cuenta: 8 con 80 kg ya supera a 8 con 75.
  const bestReps = Math.max(
    ...marks
      .filter((mark) => mark.weightKg >= set.weightKg - SAME_WEIGHT_KG)
      .map((mark) => mark.reps),
  );
  return set.reps > bestReps ? { kind: 'reps', gain: set.reps - bestReps } : null;
}

/** Ejercicios de este entreno con al menos una marca nueva. */
export function countRecords(history: Workout[], workout: Workout): number {
  const beaten = workout.exercises.filter((exercise, index) =>
    exercise.sets.some(
      (set, position) =>
        set.isCompleted && detectSetRecord(history, workout, index, position) !== null,
    ),
  );
  return new Set(beaten.map(({ exerciseId }) => exerciseId)).size;
}
