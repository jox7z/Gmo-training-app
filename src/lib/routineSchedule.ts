import type { Routine, RoutineDay } from '@/store/routines';
import type { Workout } from '@/store/workouts';

export function nextRoutineDay(
  routine: Routine | null | undefined,
  history: Workout[],
): RoutineDay | null {
  if (!routine?.days.length) return null;

  const dayIds = new Set(routine.days.map((day) => day.id));
  let latest: Workout | null = null;
  let latestStartedAt = Number.NEGATIVE_INFINITY;

  for (const workout of history) {
    if (!workout.routineDayId || !dayIds.has(workout.routineDayId)) continue;
    const startedAt = new Date(workout.startedAt).getTime();
    if (!Number.isFinite(startedAt) || startedAt <= latestStartedAt) continue;
    latest = workout;
    latestStartedAt = startedAt;
  }

  if (!latest?.routineDayId) return routine.days[0];
  const previousIndex = routine.days.findIndex(
    (day) => day.id === latest.routineDayId,
  );
  return routine.days[(previousIndex + 1) % routine.days.length] ?? routine.days[0];
}

export interface RotationEntry {
  day: RoutineDay;
  /** Inicio de la última vez que se entrenó. */
  lastAt: string | null;
}

/** Todas las sesiones en el orden en que vienen, empezando por la que toca. */
export function rotationOrder(routine: Routine, history: Workout[]): RotationEntry[] {
  const next = nextRoutineDay(
    { ...routine, days: routine.days.filter((day) => day.exercises.length > 0) },
    history,
  );
  const start = Math.max(0, routine.days.findIndex((day) => day.id === next?.id));
  const lastAt = new Map<string, string>();
  for (const { routineDayId, startedAt } of history) {
    if (!routineDayId || !Number.isFinite(Date.parse(startedAt))) continue;
    const previous = lastAt.get(routineDayId);
    if (!previous || Date.parse(startedAt) > Date.parse(previous)) lastAt.set(routineDayId, startedAt);
  }
  return [...routine.days.slice(start), ...routine.days.slice(0, start)].map((day) => ({
    day,
    lastAt: lastAt.get(day.id) ?? null,
  }));
}

/** La sesión de esta rutina que se entrenó más recientemente. */
export function lastTrained(entries: readonly RotationEntry[]): RotationEntry | null {
  return entries.reduce<RotationEntry | null>(
    (latest, entry) =>
      entry.lastAt && (!latest?.lastAt || Date.parse(entry.lastAt) > Date.parse(latest.lastAt))
        ? entry
        : latest,
    null,
  );
}
