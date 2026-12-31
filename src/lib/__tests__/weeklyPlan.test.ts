import { famousRoutineOptions } from '@/data/routineTemplates';
import { rotationOrder } from '@/lib/routineSchedule';
import { daysAgoLabel } from '@/lib/weeklyActivity';
import {
  buildWeekPlan,
  describeSuggestion,
  openingWeekday,
  expandWeek,
  nextSessionName,
  weeklyFactor,
  withSessionNames,
  firstFreeWeekday,
  spreadWeekdays,
  suggestRoutineDay,
  toggleWeekday,
  weekdayOf,
} from '@/lib/weeklyPlan';
import { calculatePlannedMuscleVolume } from '@/lib/muscleVolume';
import { computeRoutineQualityScore } from '@/lib/routineQualityScore';
import type { Routine, RoutineDay } from '@/store/routines';

import { makeWorkout } from './helpers/fixtures';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

const exercise = {
  id: 'e',
  exerciseId: 'squat',
  targetSets: 3,
  targetRepsMin: 8,
  targetRepsMax: 12,
  restSeconds: 90,
};
const makeDay = (id: string): RoutineDay => ({ id, name: id, exercises: [exercise] });
const routine: Routine = {
  id: 'r',
  name: 'Semana',
  splitType: 'custom',
  createdAt: new Date(2026, 5, 1).toISOString(),
  days: spreadWeekdays(['push', 'pull', 'legs', 'upper', 'lower'].map(makeDay)),
};
// 13 de julio de 2026 es lunes.
const at = (day: number) => new Date(2026, 6, day, 10);
const done = (routineDayId: string, day: number) =>
  makeWorkout({ routineDayId, startedAt: at(day).toISOString() });

describe('weeklyPlan', () => {
  test('lunes primero y domingo último', () => {
    expect(weekdayOf(at(13))).toBe(0);
    expect(weekdayOf(at(19))).toBe(6);
  });

  test('cinco días ocupan lunes a viernes', () => {
    expect(routine.days.map((day) => day.weekdays)).toEqual([[0], [1], [2], [3], [4]]);
    expect(firstFreeWeekday(routine.days)).toBe(5);
  });

  test('a partir del octavo día no repite día de la semana', () => {
    const days = spreadWeekdays(Array.from({ length: 8 }, (_, i) => makeDay(`d${i}`)));
    expect(days[7].weekdays).toBeUndefined();
    expect(firstFreeWeekday(days)).toBeUndefined();
  });

  test('reparte pocas sesiones entre más días, alternándolas', () => {
    const days = spreadWeekdays([makeDay('upper'), makeDay('lower')], 4);
    expect(days.map((day) => day.weekdays)).toEqual([[0, 3], [1, 4]]);
    expect(spreadWeekdays([makeDay('full')], 3)[0].weekdays).toEqual([0, 2, 4]);
    // Nunca deja una sesión sin día por elegir menos días que sesiones.
    expect(spreadWeekdays([makeDay('a'), makeDay('b'), makeDay('c')], 2)).toHaveLength(3);
    expect(spreadWeekdays([makeDay('a'), makeDay('b'), makeDay('c')], 2)[2].weekdays).toEqual([4]);
  });

  test('marcar un día lo añade, lo quita o se lo pasa de otra sesión', () => {
    const days = spreadWeekdays([makeDay('upper'), makeDay('lower')], 4);
    expect(toggleWeekday(days, 'upper', 6)[0].weekdays).toEqual([0, 3, 6]);
    expect(toggleWeekday(days, 'upper', 0)[0].weekdays).toEqual([3]);
    const moved = toggleWeekday(days, 'upper', 1);
    expect(moved.map((day) => day.weekdays)).toEqual([[0, 1, 3], [4]]);
    expect(toggleWeekday([{ ...makeDay('a'), weekdays: [2] }], 'a', 2)[0].weekdays).toBeUndefined();
  });

  describe('una sesión en varios días', () => {
    const twice = { ...routine, days: spreadWeekdays([makeDay('upper'), makeDay('lower')], 4) };
    const statuses = (history: ReturnType<typeof done>[], day: number) =>
      buildWeekPlan(twice, history, at(day)).map((entry) => entry.status);

    test('hacerla el lunes no da por hecho el jueves', () => {
      expect(statuses([done('upper', 13)], 14)).toEqual([
        'done', 'today', 'rest', 'upcoming', 'upcoming', 'rest', 'rest',
      ]);
    });

    test('hacerla otro día salda primero la que faltaba', () => {
      expect(statuses([done('upper', 14)], 15)[0]).toBe('done');
      expect(statuses([done('upper', 14)], 15)[3]).toBe('upcoming');
      expect(statuses([done('upper', 13), done('upper', 15)], 15)[3]).toBe('done');
    });

    test('no salda días anteriores a crear la rutina', () => {
      // Creada el miércoles 15; Upper toca lunes y jueves.
      const recent = { ...twice, createdAt: at(15).toISOString() };
      const week = buildWeekPlan(recent, [done('upper', 15)], at(15));
      expect(week[0].status).not.toBe('done');
      expect(week[3].status).toBe('done');
      const late = buildWeekPlan(recent, [done('upper', 17)], at(18));
      expect(late[3].status).toBe('done');
      expect(suggestRoutineDay(recent, [done('upper', 17)], at(18))?.day.id).not.toBe('upper');
    });

    test('dos veces el mismo día cuentan como una', () => {
      expect(statuses([done('upper', 13), done('upper', 13)], 14)[3]).toBe('upcoming');
    });

    test('la sugerencia dice el día que toca, no el primero de la sesión', () => {
      const next = suggestRoutineDay(twice, [done('upper', 13), done('lower', 14)], at(15));
      expect(next).toMatchObject({ day: { id: 'upper' }, weekday: 3, reason: 'upcoming' });
      expect(describeSuggestion(next!)).toBe('Lo próximo: upper, jueves');
    });

    test('cuenta dos veces en el volumen y la calidad', () => {
      expect(expandWeek(twice.days)).toHaveLength(4);
      expect(new Set(expandWeek(twice.days).map((day) => day.id)).size).toBe(4);
      const once = { days: [makeDay('a')] };
      expect(expandWeek(once.days)).toEqual(once.days);
      const sets = (days: RoutineDay[]) =>
        calculatePlannedMuscleVolume({ days }).find((item) => item.muscle === 'quads');
      const single = sets([{ ...makeDay('a'), weekdays: [0] }])!;
      const double = sets([{ ...makeDay('a'), weekdays: [0, 3] }])!;
      expect(double.totalSets).toBe(single.totalSets * 2);
      expect(double.frequency).toBe(2);
      const copies = [{ ...makeDay('a'), weekdays: [0 as const] }, { ...makeDay('b'), weekdays: [3 as const] }];
      expect(computeRoutineQualityScore({ days: [{ ...makeDay('a'), weekdays: [0, 3] }] }).score).toBe(
        computeRoutineQualityScore({ days: copies }).score,
      );
    });

    test('en orden, volumen y frecuencia son la media de la meta semanal', () => {
      const days = [makeDay('upper'), makeDay('lower')];
      expect(weeklyFactor(days, 4)).toBe(2);
      // Más sesiones que días: ninguna semana las hace todas.
      expect(weeklyFactor([...days, makeDay('a'), makeDay('b'), makeDay('c')], 3)).toBeCloseTo(0.6);
      expect(weeklyFactor([...days, { ...makeDay('x'), exercises: [] }], 4)).toBe(2);
      // Con días fijos manda lo marcado, no la meta.
      expect(weeklyFactor([{ ...makeDay('a'), weekdays: [0] }], 4)).toBe(1);
      expect(weeklyFactor([], 4)).toBe(1);

      const quads = (list: RoutineDay[], perWeek?: number) =>
        calculatePlannedMuscleVolume({ days: list }, { perWeek }).find((m) => m.muscle === 'quads')!;
      const once = quads([makeDay('a')]);
      expect(quads([makeDay('a')], 3)).toMatchObject({ totalSets: once.totalSets * 3, frequency: 3 });
      expect(quads([makeDay('a'), { ...makeDay('b'), exercises: makeDay('b').exercises }], 1).frequency).toBe(1);
      const fixed = spreadWeekdays(days, 4);
      expect(computeRoutineQualityScore({ days }, 4).score).toBe(
        computeRoutineQualityScore({ days: fixed }, 4).score,
      );
      // Sesiones vacías no inventan días de más.
      const empty = [makeDay('a'), ...[1, 2, 3].map((n) => ({ ...makeDay(`e${n}`), exercises: [] }))];
      expect(computeRoutineQualityScore({ days: empty }, 7).breakdown.structure.totalDays).toBe(4);
    });

    test('una sesión sin días no cuenta si las demás sí los tienen', () => {
      const days: RoutineDay[] = [{ ...makeDay('a'), weekdays: [0] }, makeDay('b')];
      expect(expandWeek(days).map((day) => day.id)).toEqual(['a:0']);
      const emptyDay = { ...days[0], exercises: [] };
      expect(expandWeek([emptyDay, days[1]]).map((day) => day.id)).toEqual(['a', 'b']);
    });
  });

  test('marca hecho, pendiente, hoy, próximo y descanso', () => {
    const week = buildWeekPlan(routine, [done('push', 13), done('pull', 7)], at(15));
    expect(week.map((entry) => entry.status)).toEqual([
      'done', 'missed', 'today', 'upcoming', 'upcoming', 'rest', 'rest',
    ]);
  });

  test('no marca pendientes los días previos a crear la rutina', () => {
    const recent = { ...routine, createdAt: at(15).toISOString() };
    expect(buildWeekPlan(recent, [], at(15)).some((e) => e.status === 'missed')).toBe(false);
  });

  test('cambiar los días a mitad de semana no deja pendientes los que ya pasaron', () => {
    const changed = { ...routine, daysChangedAt: at(15).toISOString() };
    expect(buildWeekPlan(routine, [], at(16)).filter((e) => e.status === 'missed')).toHaveLength(3);
    // Desde el miércoles sí cuenta: el jueves, el miércoles queda pendiente.
    expect(
      buildWeekPlan(changed, [], at(16)).filter((e) => e.status === 'missed').map((e) => e.weekday),
    ).toEqual([2]);
    // Lo entrenado en su día sigue hecho.
    expect(buildWeekPlan(changed, [done('push', 13)], at(16))[0].status).toBe('done');
  });

  test('lo entrenado antes de cambiar los días no da por hechos los nuevos', () => {
    // En orden: Upper el martes, Lower el miércoles. El jueves pasa a L/J y M/V.
    const days: RoutineDay[] = [
      { ...makeDay('upper'), weekdays: [0, 3] },
      { ...makeDay('lower'), weekdays: [1, 4] },
    ];
    const history = [done('upper', 14), done('lower', 15)];
    const changed = { ...routine, days, daysChangedAt: at(16).toISOString() };
    const week = buildWeekPlan(changed, history, at(16));
    expect(week.map((entry) => entry.status).slice(3, 5)).toEqual(['today', 'upcoming']);
    expect(suggestRoutineDay(changed, history, at(16))).toMatchObject({
      day: { id: 'upper' },
      reason: 'today',
    });
    // Después del cambio, adelantar una sesión sí salda su próximo día.
    const later = { ...changed, daysChangedAt: at(13).toISOString() };
    expect(buildWeekPlan(later, history, at(16))[0].status).toBe('done');
  });

  test('los días nuevos no repiten nombre', () => {
    const named = (...names: string[]) => names.map((name) => ({ ...makeDay(name), name }));
    expect(nextSessionName(named('Día 1'))).toBe('Día 2');
    expect(nextSessionName(named('Día 2', 'Día 3'))).toBe('Día 4');
  });

  test('prioriza hoy, luego pendiente y luego próximo', () => {
    expect(suggestRoutineDay(routine, [], at(15))).toMatchObject({
      day: { id: 'legs' },
      reason: 'today',
    });
    const missed = suggestRoutineDay(routine, [done('push', 13), done('legs', 15)], at(15));
    expect(missed).toMatchObject({ day: { id: 'pull' }, reason: 'missed' });
    expect(describeSuggestion(missed!)).toBe('Pendiente del martes: pull');
    expect(
      suggestRoutineDay(
        routine,
        [done('push', 13), done('pull', 14), done('legs', 15)],
        at(15),
      ),
    ).toMatchObject({ day: { id: 'upper' }, reason: 'upcoming' });
  });

  test('con la semana completa apunta al lunes siguiente', () => {
    const history = routine.days.map((day, index) => done(day.id, 13 + index));
    expect(suggestRoutineDay(routine, history, at(18))).toMatchObject({
      day: { id: 'push' },
      reason: 'upcoming',
    });
  });

  test('omite días vacíos y conserva la rotación sin asignaciones', () => {
    const days = [{ ...makeDay('a'), exercises: [] }, makeDay('b'), makeDay('c')];
    expect(suggestRoutineDay({ ...routine, days }, [done('b', 14)], at(15))).toMatchObject({
      day: { id: 'c' },
      reason: 'rotation',
    });
    expect(suggestRoutineDay({ ...routine, days: [days[0]] }, [], at(15))).toBeNull();
  });

  test('en orden, lista desde la que toca y dice cuándo se hizo cada una', () => {
    const days = [makeDay('push'), makeDay('pull'), makeDay('legs')];
    const history = [done('push', 13), done('pull', 14), done('push', 10)];
    const order = rotationOrder({ ...routine, days }, history);
    expect(order.map(({ day }) => day.id)).toEqual(['legs', 'push', 'pull']);
    expect(order.map(({ lastAt }) => lastAt && new Date(lastAt).getDate())).toEqual([null, 13, 14]);
    expect(daysAgoLabel(order[1].lastAt!, at(15))).toBe('hace 2 días');
    expect(daysAgoLabel(order[2].lastAt!, at(15))).toBe('ayer');
    expect(daysAgoLabel(at(15).toISOString(), at(15))).toBe('hoy');
  });

  test('una sesión sin nombre se guarda como "Día n"', () => {
    const days = [{ ...makeDay('a'), name: ' Upper ' }, { ...makeDay('b'), name: '  ' }];
    expect(withSessionNames(days).map((day) => day.name)).toEqual(['Upper', 'Día 2']);
  });

  test('las plantillas no repiten sesiones ni usan letras', () => {
    for (const { routine: template } of famousRoutineOptions()) {
      const names = template.days.map((day) => day.name);
      expect(new Set(names).size).toBe(names.length);
      for (const name of names) expect(name).not.toMatch(/ ([A-C]|\d)$/);
      // Van en orden: los días fijos son opcionales.
      expect(template.days.some((day) => day.weekdays)).toBe(false);
    }
    const upperLower = famousRoutineOptions().find((item) => item.label === 'Upper / Lower');
    expect(upperLower?.routine.days.map((day) => day.name)).toEqual(['Upper', 'Lower']);
  });
});

test('al abrir se ve lo que toca; con la semana hecha, hoy y no un día pasado', () => {
  const sunday = new Date(2026, 6, 19, 10);
  const day = { id: 'd', name: 'Push', exercises: [] };
  expect(openingWeekday({ day, weekday: 0, reason: 'upcoming' }, sunday)).toBe(6);
  expect(openingWeekday({ day, weekday: 1, reason: 'missed' }, sunday)).toBe(1);
  expect(openingWeekday({ day, weekday: 4, reason: 'upcoming' }, new Date(2026, 6, 15, 10))).toBe(4);
  expect(openingWeekday(null, sunday)).toBe(6);
});
