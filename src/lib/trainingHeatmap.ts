import type { ExercisePerformance } from '@/lib/progressInsights';
import { localTrainingDayKey } from '@/lib/trainingCalendar';
import { weeklyActivity } from '@/lib/weeklyActivity';
import { hasValidSetPerformance } from '@/lib/workoutValidation';
import type { Workout } from '@/store/workouts';

/** Columnas del mapa de días: unos cuatro meses. */
export const HEATMAP_WEEKS = 17;

export type HeatmapLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatmapDay {
  /** Día local, `YYYY-MM-DD`. */
  key: string;
  level: HeatmapLevel;
  isToday: boolean;
  isFuture: boolean;
}

export interface HeatmapWeek {
  key: string;
  monthLabel: string | null;
  /** De lunes a domingo. */
  days: HeatmapDay[];
}

export interface TrainingHeatmap {
  weeks: HeatmapWeek[];
  workouts: number;
  daysTrained: number;
}

/** Un día entrenado nunca queda en 0, aunque la sesión no tenga series válidas. */
export function levelForSets(sets: number): Exclude<HeatmapLevel, 0> {
  if (sets <= 8) return 1;
  if (sets <= 14) return 2;
  if (sets <= 20) return 3;
  return 4;
}

function workingSets(workout: Workout): number {
  return workout.exercises.reduce(
    (total, exercise) =>
      total +
      exercise.sets.filter(
        (set) => set.isCompleted && !set.isWarmup && hasValidSetPerformance(set),
      ).length,
    0,
  );
}

/** Días entrenados por semana local; el tono depende de las series efectivas del día. */
export function buildTrainingHeatmap(
  history: readonly Workout[],
  now: Date = new Date(),
  weekCount: number = HEATMAP_WEEKS,
): TrainingHeatmap {
  const today = localTrainingDayKey(now);
  const byDay = new Map<string, { sets: number; workouts: number }>();
  for (const workout of history) {
    const date = new Date(workout.startedAt);
    if (!Number.isFinite(date.getTime())) continue;
    const key = localTrainingDayKey(date);
    const day = byDay.get(key) ?? { sets: 0, workouts: 0 };
    byDay.set(key, {
      sets: day.sets + workingSets(workout),
      workouts: day.workouts + 1,
    });
  }

  let workouts = 0;
  let daysTrained = 0;
  // Reutiliza las semanas y etiquetas de mes de la gráfica del perfil.
  const weeks = weeklyActivity([], now, weekCount).map(({ key: monday, monthLabel }) => {
    const [year, month, day] = monday.split('-').map(Number);
    const days = Array.from({ length: 7 }, (_, offset): HeatmapDay => {
      const key = localTrainingDayKey(new Date(year, month - 1, day + offset, 12));
      const isFuture = key > today;
      const trained = isFuture ? undefined : byDay.get(key);
      if (trained) {
        workouts += trained.workouts;
        daysTrained += 1;
      }
      return {
        key,
        level: trained ? levelForSets(trained.sets) : 0,
        isToday: key === today,
        isFuture,
      };
    });
    return { key: monday, monthLabel, days };
  });

  return { weeks, workouts, daysTrained };
}

export const STRENGTH_GAIN_DAYS = 90;

/**
 * Mayor carga registrada y cuánto subió ese récord en los últimos 90 días.
 * Compara cargas reales; no estima máximos. Sin subida, `gainKg` es 0.
 */
export function strengthRecord(
  performance: ExercisePerformance,
  nowMs: number = Date.now(),
): { bestKg: number; gainKg: number } {
  const loaded = performance.sessions
    .filter((session) => session.topWeightKg > 0 && session.ms <= nowMs)
    .sort((a, b) => a.ms - b.ms);
  if (loaded.length === 0) return { bestKg: 0, gainKg: 0 };

  const cutoff = nowMs - STRENGTH_GAIN_DAYS * 24 * 60 * 60 * 1000;
  const bestKg = Math.max(...loaded.map((session) => session.topWeightKg));
  const before = loaded.filter((session) => session.ms < cutoff);
  const baseKg =
    before.length > 0
      ? Math.max(...before.map((session) => session.topWeightKg))
      : loaded[0].topWeightKg;
  return { bestKg, gainKg: Math.max(0, bestKg - baseKg) };
}
