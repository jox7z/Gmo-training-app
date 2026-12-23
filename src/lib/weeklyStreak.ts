import type { Workout } from '@/store/workouts';

const MS_PER_DAY = 86_400_000;

export interface WeeklyTrainingProgress {
  /** Objetivo efectivo, normalizado al rango posible de días por semana. */
  weeklyGoalDays: number;
  /** Días locales distintos entrenados durante la semana actual. */
  daysThisWeek: number;
  /**
   * Semanas consecutivas que alcanzaron el objetivo.
   *
   * La semana actual solo se suma cuando ya cumplió el objetivo. Mientras está
   * incompleta no rompe la racha anterior; el corte definitivo ocurre al
   * comenzar el lunes siguiente.
   *
   * Solo cuenta semanas CUMPLIDAS: una semana salvada por un protector mantiene
   * viva la racha pero no suma.
   */
  streakWeeks: number;
  /**
   * Protectores de racha disponibles (0..`MAX_STREAK_PROTECTORS`). Se gana uno
   * cada `WEEKS_PER_STREAK_PROTECTOR` semanas cumplidas seguidas.
   */
  protectorsAvailable: number;
  /**
   * Semanas cerradas sin cumplir que un protector salvó dentro de la racha
   * actual, como fecha local del lunes (`YYYY-MM-DD`), en orden cronológico.
   * Se vacía cuando la racha se reinicia.
   */
  protectedWeeks: string[];
}

/** Semanas cumplidas seguidas necesarias para ganar un protector. */
export const WEEKS_PER_STREAK_PROTECTOR = 4;
/** Máximo de protectores acumulables. */
export const MAX_STREAK_PROTECTORS = 2;

/** Evita objetivos corruptos o imposibles; una semana admite 1..7 días. */
export function normalizeWeeklyGoalDays(value: number | undefined): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(7, Math.trunc(value as number)));
}

/**
 * Convierte una fecha absoluta a día civil LOCAL y después a un índice estable.
 *
 * `getFullYear/getMonth/getDate` respetan la zona horaria activa del dispositivo.
 * `Date.UTC` solo serializa esos componentes civiles: evita que DST convierta
 * una semana en 6,958 o 7,042 días. Si el usuario cambia la zona horaria, todo
 * el historial se reinterpreta en esa zona al volver a evaluar.
 */
function localDayIndex(date: Date): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY,
  );
}

/** Índice de semana ISO civil, lunes como primer día. */
export function localWeekIndex(date: Date): number {
  // 1970-01-01 fue jueves; +3 mueve el límite al lunes.
  return Math.floor((localDayIndex(date) + 3) / 7);
}

/** Lunes local de la semana como `YYYY-MM-DD` (clave estable de semana). */
export function weekKeyFromIndex(week: number): string {
  // Inverso de `localWeekIndex`: el lunes es el día `week * 7 - 3`.
  return new Date((week * 7 - 3) * MS_PER_DAY).toISOString().slice(0, 10);
}

/**
 * Fuente única de progreso semanal: historial terminado + objetivo vigente.
 *
 * Cada día civil cuenta una vez aunque existan varios workouts. Todas las
 * semanas históricas deben alcanzar `weeklyGoalDays`. La semana actual tiene
 * gracia hasta terminar: si aún no cumple, devuelve la racha cerrada hasta la
 * semana anterior en vez de romperla anticipadamente.
 *
 * Protector de racha (derivación pura, sin servidor): se recorren las semanas
 * en orden cronológico desde la primera con entrenamientos. Cada
 * `WEEKS_PER_STREAK_PROTECTOR` semanas cumplidas seguidas ganan un protector
 * (máximo `MAX_STREAK_PROTECTORS`). Una semana CERRADA sin cumplir consume un
 * protector si hay y la racha sigue; esa semana no cuenta como cumplida y
 * reinicia el conteo hacia el siguiente protector. Sin protector, la racha, el
 * conteo y el banco vuelven a cero. La semana actual incompleta nunca consume
 * protector; si ya cumplió, suma y puede ganar uno.
 *
 * Cambiar `weeklyGoalDays` reevalúa todo el historial con el objetivo nuevo.
 */
export function weeklyTrainingProgress(
  history: readonly Workout[],
  weeklyGoalDays: number | undefined,
  now: Date = new Date(),
): WeeklyTrainingProgress {
  const goal = normalizeWeeklyGoalDays(weeklyGoalDays);
  const validNow = Number.isFinite(now.getTime()) ? now : new Date();
  const currentWeek = localWeekIndex(validNow);
  const daysByWeek = new Map<number, Set<number>>();

  for (const workout of history) {
    const date = new Date(workout.startedAt);
    if (!Number.isFinite(date.getTime())) continue;

    const week = localWeekIndex(date);
    const day = localDayIndex(date);
    const days = daysByWeek.get(week);
    if (days) days.add(day);
    else daysByWeek.set(week, new Set([day]));
  }

  const daysThisWeek = daysByWeek.get(currentWeek)?.size ?? 0;
  let streakWeeks = 0;
  let protectorsAvailable = 0;
  let protectedWeeks: string[] = [];
  let metInRow = 0;

  const countMetWeek = () => {
    streakWeeks++;
    metInRow++;
    if (metInRow >= WEEKS_PER_STREAK_PROTECTOR) {
      metInRow = 0;
      protectorsAvailable = Math.min(MAX_STREAK_PROTECTORS, protectorsAvailable + 1);
    }
  };

  let firstWeek = currentWeek;
  for (const week of daysByWeek.keys()) {
    if (week < firstWeek) firstWeek = week;
  }

  // Semanas cerradas, de la más antigua a la anterior a la actual.
  for (let week = firstWeek; week < currentWeek; week++) {
    if ((daysByWeek.get(week)?.size ?? 0) >= goal) {
      countMetWeek();
    } else if (streakWeeks > 0 && protectorsAvailable > 0) {
      protectorsAvailable--;
      metInRow = 0;
      protectedWeeks.push(weekKeyFromIndex(week));
    } else {
      streakWeeks = 0;
      metInRow = 0;
      protectorsAvailable = 0;
      protectedWeeks = [];
    }
  }

  // Semana actual: solo suma si ya cumplió; si no, conserva la gracia.
  if (daysThisWeek >= goal) countMetWeek();

  return {
    weeklyGoalDays: goal,
    daysThisWeek,
    streakWeeks,
    protectorsAvailable,
    protectedWeeks,
  };
}

/** Atajo cuando solo se necesita la racha. */
export function weeklyStreakFromHistory(
  history: readonly Workout[],
  weeklyGoalDays: number | undefined = 1,
  now: Date = new Date(),
): number {
  return weeklyTrainingProgress(history, weeklyGoalDays, now).streakWeeks;
}
