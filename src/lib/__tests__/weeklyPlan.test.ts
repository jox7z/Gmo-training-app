import { famousRoutineOptions } from '@/data/routineTemplates';
import {
  assignWeekday,
  buildWeekPlan,
  describeSuggestion,
  firstFreeWeekday,
  suggestRoutineDay,
  weekdayOf,
  withDefaultWeekdays,
} from '@/lib/weeklyPlan';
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
  days: withDefaultWeekdays(['push', 'pull', 'legs', 'upper', 'lower'].map(makeDay)),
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
    expect(routine.days.map((day) => day.weekday)).toEqual([0, 1, 2, 3, 4]);
    expect(firstFreeWeekday(routine.days)).toBe(5);
  });

  test('a partir del octavo día no repite día de la semana', () => {
    const days = withDefaultWeekdays(Array.from({ length: 8 }, (_, i) => makeDay(`d${i}`)));
    expect(days[7].weekday).toBeUndefined();
    expect(firstFreeWeekday(days)).toBeUndefined();
  });

  test('asignar un día ocupado intercambia ambos', () => {
    const days = assignWeekday(routine.days, 'push', 4);
    expect(days.find((day) => day.id === 'push')?.weekday).toBe(4);
    expect(days.find((day) => day.id === 'lower')?.weekday).toBe(0);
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

  test('la plantilla de cinco días va de lunes a viernes', () => {
    const option = famousRoutineOptions().find((item) => item.routine.days.length === 5);
    expect(option?.routine.days.map((day) => day.weekday)).toEqual([0, 1, 2, 3, 4]);
  });
});
