import { nextRoutineDay } from '@/lib/routineSchedule';
import type { Routine, RoutineDay, Weekday } from '@/store/routines';
import type { Workout } from '@/store/workouts';

/** Lunes primero, igual que el calendario de Progreso y la racha semanal. */
export const WEEKDAYS: readonly { value: Weekday; label: string; short: string }[] = [
  { value: 0, label: 'Lunes', short: 'L' },
  { value: 1, label: 'Martes', short: 'M' },
  { value: 2, label: 'Miércoles', short: 'X' },
  { value: 3, label: 'Jueves', short: 'J' },
  { value: 4, label: 'Viernes', short: 'V' },
  { value: 5, label: 'Sábado', short: 'S' },
  { value: 6, label: 'Domingo', short: 'D' },
];

const DEFAULT_WEEKDAYS: Record<number, readonly Weekday[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};

export type WeekPlanStatus = 'rest' | 'done' | 'today' | 'missed' | 'upcoming';

export interface WeekPlanEntry {
  weekday: Weekday;
  isToday: boolean;
  day: RoutineDay | null;
  status: WeekPlanStatus;
}

export interface RoutineSuggestion {
  day: RoutineDay;
  /** `rotation`: la rutina no tiene días de la semana asignados. */
  reason: 'today' | 'missed' | 'upcoming' | 'rotation';
}

export function isWeekday(value: unknown): value is Weekday {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 6;
}

export function weekdayOf(date: Date): Weekday {
  return ((date.getDay() + 6) % 7) as Weekday;
}

/** Reparte los días en la semana; a partir del octavo quedan sin asignar. */
export function withDefaultWeekdays(days: RoutineDay[]): RoutineDay[] {
  const slots = DEFAULT_WEEKDAYS[Math.min(days.length, 7)] ?? [];
  return days.map((day, index) => ({ ...day, weekday: slots[index] }));
}

export function firstFreeWeekday(days: readonly RoutineDay[]): Weekday | undefined {
  return WEEKDAYS.find(({ value }) => !days.some((day) => day.weekday === value))?.value;
}

/** Asigna un día; si ya estaba ocupado, ambos días se intercambian. */
export function assignWeekday(
  days: RoutineDay[],
  dayId: string,
  weekday: Weekday | undefined,
): RoutineDay[] {
  const previous = days.find((day) => day.id === dayId)?.weekday;
  return days.map((day) => {
    if (day.id === dayId) return { ...day, weekday };
    if (weekday !== undefined && day.weekday === weekday) {
      return { ...day, weekday: previous };
    }
    return day;
  });
}

export function hasWeeklyPlan(routine: Routine | null | undefined): boolean {
  return !!routine?.days.some((day) => isWeekday(day.weekday));
}

function civilDate(value: Date, offsetDays = 0): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate() + offsetDays);
}

/** Semana civil local en curso, siempre con siete entradas. */
export function buildWeekPlan(
  routine: Routine,
  history: readonly Workout[],
  now: Date = new Date(),
): WeekPlanEntry[] {
  const today = weekdayOf(now);
  const weekStart = civilDate(now, -today);
  const weekEnd = civilDate(weekStart, 7);
  const doneIds = new Set(
    history
      .filter((workout) => {
        const startedAt = new Date(workout.startedAt).getTime();
        return startedAt >= weekStart.getTime() && startedAt < weekEnd.getTime();
      })
      .map((workout) => workout.routineDayId),
  );
  const createdAt = new Date(routine.createdAt);
  const createdDay = Number.isFinite(createdAt.getTime())
    ? civilDate(createdAt).getTime()
    : Number.NEGATIVE_INFINITY;

  return WEEKDAYS.map(({ value }) => {
    const isToday = value === today;
    const day = routine.days.find((item) => item.weekday === value) ?? null;
    let status: WeekPlanStatus = 'rest';
    if (day?.exercises.length) {
      if (doneIds.has(day.id)) status = 'done';
      else if (isToday) status = 'today';
      else if (value > today) status = 'upcoming';
      // Los días previos a crear la rutina no cuentan como pendientes.
      else if (civilDate(weekStart, value).getTime() >= createdDay) status = 'missed';
      else status = 'upcoming';
    }
    return { weekday: value, isToday, day, status };
  });
}

/**
 * Día que abre el CTA: el de hoy, luego uno pendiente de esta semana y después
 * el próximo. Sin días asignados conserva la rotación por historial.
 */
export function suggestRoutineDay(
  routine: Routine | null | undefined,
  history: Workout[],
  now: Date = new Date(),
): RoutineSuggestion | null {
  if (!routine) return null;
  const days = routine.days.filter((day) => day.exercises.length > 0);
  const trainable = { ...routine, days };
  if (!hasWeeklyPlan(trainable)) {
    const day = nextRoutineDay(trainable, history);
    return day ? { day, reason: 'rotation' } : null;
  }

  const week = buildWeekPlan(trainable, history, now);
  const today = weekdayOf(now);
  const pick =
    week.find((entry) => entry.status === 'today') ??
    week.find((entry) => entry.status === 'missed') ??
    week.find((entry) => entry.status === 'upcoming' && entry.weekday > today) ??
    week.find((entry) => entry.day !== null);
  if (!pick?.day) return null;
  return {
    day: pick.day,
    reason: pick.status === 'today' || pick.status === 'missed' ? pick.status : 'upcoming',
  };
}

export function describeSuggestion({ day, reason }: RoutineSuggestion): string {
  const weekday = WEEKDAYS.find(({ value }) => value === day.weekday)?.label.toLowerCase();
  if (reason === 'today') return `Hoy toca: ${day.name}`;
  if (reason === 'missed') return `Pendiente del ${weekday}: ${day.name}`;
  if (reason === 'upcoming') return `Lo próximo: ${day.name}, ${weekday}`;
  return `Lo próximo: ${day.name}`;
}
