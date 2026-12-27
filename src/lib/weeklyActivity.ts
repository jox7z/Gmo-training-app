import { localWeekIndex, weekKeyFromIndex } from '@/lib/weeklyStreak';
import type { Workout } from '@/store/workouts';

/** Semanas que caben en la gráfica del perfil (unos tres meses). */
export const ACTIVITY_WEEKS = 12;

export interface ActivityWeek {
  /** Lunes local de la semana, `YYYY-MM-DD`. */
  key: string;
  workouts: number;
  seconds: number;
  /** Mes corto, solo en la primera barra visible de cada mes. */
  monthLabel: string | null;
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Duración registrada o, sin ella, de inicio a fin (igual que el resumen de la sesión). */
export function workoutSeconds(
  workout: Pick<Workout, 'durationSeconds' | 'startedAt' | 'endedAt'>,
): number {
  const recorded = workout.durationSeconds;
  if (typeof recorded === 'number' && Number.isFinite(recorded) && recorded >= 0) return recorded;
  const elapsed = (Date.parse(workout.endedAt ?? '') - Date.parse(workout.startedAt)) / 1000;
  return Number.isFinite(elapsed) ? Math.max(0, Math.round(elapsed)) : 0;
}

/** Tiempo entrenado por semana local, de la más antigua a la actual. */
export function weeklyActivity(
  history: readonly Workout[],
  now: Date = new Date(),
  weeks: number = ACTIVITY_WEEKS,
): ActivityWeek[] {
  const first = localWeekIndex(now) - weeks + 1;
  const result: ActivityWeek[] = Array.from({ length: weeks }, (_, i) => ({
    key: weekKeyFromIndex(first + i),
    workouts: 0,
    seconds: 0,
    monthLabel: null,
  }));

  for (const workout of history) {
    const date = new Date(workout.startedAt);
    if (!Number.isFinite(date.getTime())) continue;
    const week = result[localWeekIndex(date) - first];
    if (!week) continue;
    week.workouts++;
    week.seconds += workoutSeconds(workout);
  }

  let previousMonth = '';
  result.forEach((week, i) => {
    const month = week.key.slice(5, 7);
    if (month === previousMonth) return;
    previousMonth = month;
    // Si del primer mes solo asoma una semana, su etiqueta chocaría con la siguiente.
    if (i === 0 && result[1]?.key.slice(5, 7) !== month) return;
    week.monthLabel = MONTHS[Number(month) - 1];
  });

  return result;
}

/** "45 min" por debajo de una hora; "2,8 h" a partir de ahí. */
export function formatTrainingTime(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${(Math.round(minutes / 6) / 10).toString().replace('.', ',')} h`;
}

/** Días civiles locales entre dos fechas. */
function daysBetween(from: Date, to: Date): number {
  const civil = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
  return civil(to) - civil(from);
}

/** "hoy", "ayer" o "hace 4 días". */
export function daysAgoLabel(iso: string, now: Date): string {
  const days = daysBetween(new Date(iso), now);
  if (days <= 0) return 'hoy';
  return days === 1 ? 'ayer' : `hace ${days} días`;
}

/** Día corto de una sesión: "Hoy", "Ayer", "Domingo" o "15 dic". */
export function sessionDayLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return '';
  const days = daysBetween(date, now);
  if (days === 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  if (days > 1 && days < 7) {
    return ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][date.getDay()];
  }
  const label = `${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === now.getFullYear() ? label : `${label} ${date.getFullYear()}`;
}
