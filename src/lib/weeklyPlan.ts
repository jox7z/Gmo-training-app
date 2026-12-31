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
  /** Día concreto que se propone; una sesión puede tocar varios. */
  weekday?: Weekday;
  /** `rotation`: la rutina no tiene días de la semana asignados. */
  reason: 'today' | 'missed' | 'upcoming' | 'rotation';
}

export function isWeekday(value: unknown): value is Weekday {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 6;
}

export function weekdayOf(date: Date): Weekday {
  return ((date.getDay() + 6) % 7) as Weekday;
}

/**
 * Reparte las sesiones entre `perWeek` días, alternándolas: Upper y Lower en
 * cuatro días quedan lunes y jueves, martes y viernes. Toda sesión recibe al
 * menos un día; a partir de la octava quedan sin asignar.
 */
export function spreadWeekdays(days: RoutineDay[], perWeek: number = days.length): RoutineDay[] {
  const slots = DEFAULT_WEEKDAYS[Math.min(Math.max(perWeek, days.length), 7)] ?? [];
  return days.map((day, index) => {
    const weekdays = slots.filter((_, slot) => slot % days.length === index);
    return { ...day, weekdays: weekdays.length > 0 ? weekdays : undefined };
  });
}

export function firstFreeWeekday(days: readonly RoutineDay[]): Weekday | undefined {
  return WEEKDAYS.find(({ value }) => !days.some((day) => day.weekdays?.includes(value)))?.value;
}

/** Marca o quita un día de la semana; si era de otra sesión, pasa a esta. */
export function toggleWeekday(
  days: RoutineDay[],
  dayId: string,
  weekday: Weekday,
): RoutineDay[] {
  return days.map((day) => {
    const has = day.weekdays?.includes(weekday) ?? false;
    if (day.id !== dayId && !has) return day;
    const weekdays =
      day.id === dayId && !has
        ? [...(day.weekdays ?? []), weekday].sort((a, b) => a - b)
        : day.weekdays!.filter((value) => value !== weekday);
    return { ...day, weekdays: weekdays.length > 0 ? weekdays : undefined };
  });
}

/**
 * Cada vez que se entrena en la semana, por separado: para sumar volumen y frecuencia.
 * Si alguna sesión tiene días, las que no tienen no se entrenan esa semana. En orden,
 * cada sesión sale una vez y `weeklyFactor` dice cuánto toca de media.
 */
export function expandWeek(days: readonly RoutineDay[]): RoutineDay[] {
  if (!hasFixedDays(days)) return [...days];
  return days.flatMap((day) =>
    (day.weekdays ?? []).map((weekday) => ({
      ...day,
      id: `${day.id}:${weekday}`,
      weekdays: [weekday],
    })),
  );
}

/** Como en la sugerencia, un día vacío no basta para tener plan semanal. */
export function hasFixedDays(days: readonly RoutineDay[]): boolean {
  return days.some((day) => day.exercises.length > 0 && day.weekdays?.length);
}

/**
 * Cuántas veces a la semana se hace cada sesión, de media, al ir en orden: dos sesiones
 * con meta de cuatro días son 2; cinco sesiones con meta de tres, 0,6. Con días fijos es 1.
 */
export function weeklyFactor(days: readonly RoutineDay[], perWeek?: number): number {
  const sessions = days.filter((day) => day.exercises.length > 0).length;
  return perWeek && sessions > 0 && !hasFixedDays(days) ? perWeek / sessions : 1;
}

/** Mientras se escribe el nombre puede quedar vacío: se muestra "Día 2". */
export function sessionName(day: RoutineDay, index: number): string {
  return day.name.trim() || `Día ${index + 1}`;
}

/** Al guardar, ninguna sesión queda sin nombre. */
export function withSessionNames(days: readonly RoutineDay[]): RoutineDay[] {
  return days.map((day, index) => ({ ...day, name: sessionName(day, index) }));
}

/** "L J" para las etiquetas; vacío si la sesión no tiene días. */
export function weekdaysShort(day: RoutineDay): string {
  return (day.weekdays ?? []).map((value) => WEEKDAYS[value].short).join(' ');
}

export function hasWeeklyPlan(routine: Pick<Routine, 'days'> | null | undefined): boolean {
  return !!routine?.days.some((day) => (day.weekdays?.length ?? 0) > 0);
}

/** "Día 3" con el primer número libre, para no repetir nombres. */
export function nextSessionName(days: readonly RoutineDay[]): string {
  const names = new Set(days.map((day) => day.name.trim()));
  let number = days.length + 1;
  while (names.has(`Día ${number}`)) number += 1;
  return `Día ${number}`;
}

function civilDate(value: Date, offsetDays = 0): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate() + offsetDays);
}

/**
 * Qué días de una sesión quedan hechos. Entrenarla en su día cuenta para ese día;
 * hacerla en otro salda el primero que falte. `isOwed` deja fuera los días anteriores
 * a crear la rutina o a cambiar sus días: nadie los debía.
 */
function doneWeekdays(
  planned: readonly Weekday[],
  trained: ReadonlySet<Weekday> = new Set(),
  /** Entrenos que pueden saldar otro día: los hechos con los días actuales. */
  makeUps: ReadonlySet<Weekday> = new Set(),
  isOwed: (weekday: Weekday) => boolean,
): Weekday[] {
  const onTime = planned.filter((weekday) => trained.has(weekday));
  const pending = planned.filter((weekday) => !trained.has(weekday) && isOwed(weekday));
  const spare = [...makeUps].filter((weekday) => !planned.includes(weekday)).length;
  return [...onTime, ...pending.slice(0, spare)];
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
  const changedAt = new Date(routine.daysChangedAt ?? 0);
  const trained = new Map<string, Set<Weekday>>();
  const makeUps = new Map<string, Set<Weekday>>();
  for (const { routineDayId, startedAt } of history) {
    const date = new Date(startedAt);
    if (!routineDayId || date < weekStart || date >= weekEnd) continue;
    const weekdays = trained.get(routineDayId) ?? new Set<Weekday>();
    trained.set(routineDayId, weekdays.add(weekdayOf(date)));
    // Lo entrenado antes de cambiar los días cuenta en su día, pero no salda los nuevos.
    if (date >= changedAt) {
      makeUps.set(routineDayId, (makeUps.get(routineDayId) ?? new Set()).add(weekdayOf(date)));
    }
  }
  // Desde el día en que se creó o se cambiaron sus días, lo más reciente.
  const owedFrom = Math.max(
    ...[routine.createdAt, routine.daysChangedAt ?? '']
      .map((value) => new Date(value))
      .map((date) =>
        Number.isFinite(date.getTime()) ? civilDate(date).getTime() : Number.NEGATIVE_INFINITY,
      ),
  );
  const isOwed = (weekday: Weekday) => civilDate(weekStart, weekday).getTime() >= owedFrom;
  const done = new Set(
    routine.days.flatMap((day) => 
      doneWeekdays(day.weekdays ?? [], trained.get(day.id), makeUps.get(day.id), isOwed),
    ),
  );

  return WEEKDAYS.map(({ value }) => {
    const isToday = value === today;
    const day = routine.days.find((item) => item.weekdays?.includes(value)) ?? null;
    let status: WeekPlanStatus = 'rest';
    if (day?.exercises.length) {
      if (done.has(value)) status = 'done';
      else if (isToday) status = 'today';
      else if (value > today) status = 'upcoming';
      // Los días previos a crearla o a cambiar sus días no cuentan como pendientes.
      else if (isOwed(value)) status = 'missed';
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
    weekday: pick.weekday,
    reason: pick.status === 'today' || pick.status === 'missed' ? pick.status : 'upcoming',
  };
}

/**
 * Día de esta semana que se enseña al abrir. Con todo hecho, la sugerencia ya es de la
 * semana que viene: se queda en hoy en vez de volver a un día pasado.
 */
export function openingWeekday(suggestion: RoutineSuggestion | null, now: Date): Weekday {
  const today = weekdayOf(now);
  if (suggestion?.weekday === undefined) return today;
  return suggestion.reason === 'upcoming' && suggestion.weekday <= today ? today : suggestion.weekday;
}

export function describeSuggestion({ day, weekday: value, reason }: RoutineSuggestion): string {
  const weekday = value === undefined ? '' : WEEKDAYS[value].label.toLowerCase();
  if (reason === 'today') return `Hoy toca: ${day.name}`;
  if (reason === 'missed') return `Pendiente del ${weekday}: ${day.name}`;
  if (reason === 'upcoming') return `Lo próximo: ${day.name}, ${weekday}`;
  return `Lo próximo: ${day.name}`;
}
