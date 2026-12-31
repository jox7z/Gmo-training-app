import { exerciseById, type MuscleGroup } from '@/data/exercises';
import {
  WEEKDAYS,
  buildWeekPlan,
  suggestRoutineDay,
  weekdayOf,
} from '@/lib/weeklyPlan';
import type { Routine, RoutineDay, RoutineDayExercise } from '@/store/routines';
import type { Workout } from '@/store/workouts';

/** Lo que cuenta el cartel del inicio: titular, detalle y texto del botón. */
export interface HomeToday {
  kind: 'active' | 'done' | 'today' | 'missed' | 'upcoming' | 'rotation' | 'empty';
  title: string;
  /** Final del titular que va en color; siempre termina `title`. */
  accent: string;
  detail: string;
  action: string;
  routineId: string | null;
  dayId: string | null;
}

export type HomeDayStatus = 'trained' | 'today' | 'planned' | 'free';

export interface HomeWeekDay {
  short: string;
  status: HomeDayStatus;
  /** Para el lector de pantalla: el color no puede ser la única pista. */
  label: string;
}

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

/** "Empuje" → "empuje"; respeta siglas y nombres como "PPL" o "A". */
function inSentence(name: string): string {
  const clean = name.trim();
  return /^\p{Lu}\p{Ll}/u.test(clean) ? clean[0].toLowerCase() + clean.slice(1) : clean;
}

const AREA: Partial<Record<MuscleGroup, string>> = {
  chest: 'pecho',
  back: 'espalda',
  front_delt: 'hombros',
  lateral_delt: 'hombros',
  rear_delt: 'hombros',
  biceps: 'bíceps',
  triceps: 'tríceps',
  quads: 'piernas',
  hamstrings: 'piernas',
  glutes: 'piernas',
  calves: 'piernas',
  core: 'core',
};

/**
 * Qué se entrena de verdad ese día, según las series de sus ejercicios y no según
 * el nombre: cada quien arma su split a su manera. `null` si no se puede saber.
 */
export function dayFocus(day: {
  exercises: readonly Pick<RoutineDayExercise, 'exerciseId' | 'targetSets'>[];
}): string | null {
  const sets = new Map<string, number>();
  let whole = false;
  for (const { exerciseId, targetSets } of day.exercises) {
    const muscle = exerciseById(exerciseId)?.muscle;
    if (muscle === 'full_body') whole = true;
    const area = muscle && AREA[muscle];
    if (area) sets.set(area, (sets.get(area) ?? 0) + targetSets);
  }
  const areas = [...sets].sort((a, b) => b[1] - a[1]).map(([area]) => area);
  const mixed =
    sets.has('piernas') && areas.filter((area) => area !== 'piernas' && area !== 'core').length >= 2;
  if (mixed || (whole && areas.length !== 1)) return 'cuerpo completo';
  const top = areas.slice(0, 3);
  if (top.length === 0) return null;
  return top.length === 1 ? top[0] : `${top.slice(0, -1).join(', ')} y ${top[top.length - 1]}`;
}

type NamedDay = Parameters<typeof dayFocus>[0] & Pick<RoutineDay, 'name'>;

/** "Día 1", "Sesión B" o "3" no dicen qué toca. */
const VAGUE_NAME = /^(?:(?:d[ií]a|day|sesi[oó]n|entreno|entrenamiento|workout)\s*)?(?:\d+|[a-z])?$/i;

/** "Empezar pierna"; si el nombre es largo, solo "Empezar": el botón no se encoge. */
export function startLabel(day: RoutineDay): string {
  const label = `Empezar ${dayTitle(day)}`;
  return label.length <= 20 ? label : 'Empezar';
}

/** Cómo se nombra una sesión dentro de una frase: "pierna", no "Día 2". */
export function dayTitle(day: NamedDay): string {
  return (VAGUE_NAME.test(day.name.trim()) && dayFocus(day)) || inSentence(day.name);
}

/** Lo mismo como titular suelto: "Pecho y tríceps", no "Día 1". */
export function dayHeading(day: NamedDay): string {
  // Las rutinas antiguas pueden traer una sesión sin nombre ni ejercicios.
  const title = dayTitle(day) || 'sesión';
  return title[0].toUpperCase() + title.slice(1);
}

function describeDay(day: RoutineDay): string {
  const sets = day.exercises.reduce((total, exercise) => total + exercise.targetSets, 0);
  const focus = dayFocus(day);
  // Si el titular ya nombra los músculos, no se repiten.
  const lead =
    focus && dayTitle(day).toLowerCase() !== focus
      ? `${focus[0].toUpperCase()}${focus.slice(1)}. `
      : '';
  return `${lead}${plural(day.exercises.length, 'ejercicio', 'ejercicios')} y ${plural(sets, 'serie', 'series')}.`;
}

function sameDay(iso: string, date: Date): boolean {
  const value = new Date(iso);
  return (
    value.getFullYear() === date.getFullYear() &&
    value.getMonth() === date.getMonth() &&
    value.getDate() === date.getDate()
  );
}

export function homeToday({
  active,
  routines,
  activeRoutineId,
  history,
  now,
}: {
  active: Workout | null;
  routines: readonly Routine[];
  activeRoutineId: string | null;
  history: Workout[];
  now: Date;
}): HomeToday {
  if (active) {
    const owner =
      routines.find((item) => item.days.some((day) => day.id === active.routineDayId)) ?? null;
    const sets = active.exercises.flatMap((exercise) => exercise.sets);
    const done = sets.filter((set) => set.isCompleted).length;
    return {
      kind: 'active',
      title: 'Sigue donde lo dejaste.',
      accent: 'dejaste.',
      detail: `Llevas ${done} de ${plural(sets.length, 'serie', 'series')}.`,
      action: 'Continuar',
      routineId: owner?.id ?? null,
      dayId: owner ? (active.routineDayId ?? null) : null,
    };
  }

  const routine =
    routines.find((item) => item.id === activeRoutineId) ?? routines[0] ?? null;
  const suggestion = suggestRoutineDay(routine, history, now);
  if (!routine || !suggestion) {
    return {
      kind: 'empty',
      title: routine ? 'Llena tu rutina.' : 'Elige tu rutina.',
      accent: 'rutina.',
      detail: routine
        ? 'Le faltan ejercicios. Ponle alguno y arrancamos.'
        : 'Tú pones las ganas. Yo ya puse los bíceps.',
      action: routine ? 'Completar rutina' : 'Elegir rutina',
      routineId: routine?.id ?? null,
      dayId: null,
    };
  }

  const { day, weekday: value, reason } = suggestion;
  const target = { routineId: routine.id, dayId: day.id };
  const weekday = value === undefined ? undefined : WEEKDAYS[value].label.toLowerCase();

  if (reason !== 'today' && history.some((workout) => sameDay(workout.startedAt, now))) {
    return {
      kind: 'done',
      title: 'Hoy ya cumpliste.',
      accent: 'cumpliste.',
      detail:
        reason === 'missed'
          ? `Pendiente del ${weekday}: ${dayTitle(day)}.`
          : `Lo próximo: ${dayTitle(day)}${weekday ? `, ${weekday}` : ''}.`,
      action: 'Entrenar más',
      ...target,
    };
  }
  if (reason === 'missed') {
    return {
      kind: 'missed',
      title: `Te espera ${dayTitle(day)}.`,
      accent: `${dayTitle(day)}.`,
      detail: `Pendiente del ${weekday}. ${describeDay(day)}`,
      action: 'Empezar',
      ...target,
    };
  }
  if (reason === 'upcoming') {
    return {
      kind: 'upcoming',
      title: 'Hoy descansas. Yo también.',
      accent: 'Yo también.',
      detail: `Lo próximo: ${dayTitle(day)}, ${weekday}.`,
      action: 'Adelantarlo',
      ...target,
    };
  }
  return {
    kind: reason,
    title: `${reason === 'today' ? 'Hoy' : 'Ahora'} toca ${dayTitle(day)}.`,
    accent: `${dayTitle(day)}.`,
    detail: describeDay(day),
    action: 'Empezar',
    ...target,
  };
}

/** El ánimo de GMO en Inicio sigue a tu día: duerme si descansas y presume si ya cumpliste. */
export function homeMood(kind: HomeToday['kind']): 'homeLoop' | 'sleepLoop' | 'egoLoop' {
  if (kind === 'upcoming') return 'sleepLoop';
  return kind === 'done' ? 'egoLoop' : 'homeLoop';
}

/** Los siete días de la semana en curso, con lo entrenado de verdad por fecha. */
export function homeWeek(
  routine: Routine | null,
  history: readonly Workout[],
  now: Date,
): HomeWeekDay[] {
  const today = weekdayOf(now);
  const plan = routine ? buildWeekPlan(routine, history, now) : null;

  return WEEKDAYS.map(({ value, short, label }, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + value - today);
    const planned = plan?.[index].status;
    const status: HomeDayStatus = history.some((workout) => sameDay(workout.startedAt, date))
      ? 'trained'
      : value === today
        ? 'today'
        : value > today && planned === 'upcoming'
          ? 'planned'
          : 'free';
    const spoken = { trained: 'entrenado', today: 'hoy', planned: 'previsto', free: 'libre' };
    return { short, status, label: `${label}, ${spoken[status]}` };
  });
}

export function streakLabel(weeks: number): string {
  return weeks > 0 ? `${plural(weeks, 'semana seguida', 'semanas seguidas')}` : 'Empieza tu racha';
}
