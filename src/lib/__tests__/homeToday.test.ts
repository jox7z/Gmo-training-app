import { dayFocus, dayHeading, homeMood, homeToday, homeWeek, startLabel, streakLabel } from '@/lib/homeToday';
import type { Routine } from '@/store/routines';

import { makeWorkout } from './helpers/fixtures';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

const exercise = {
  id: 'e',
  exerciseId: 'squat',
  targetSets: 4,
  targetRepsMin: 8,
  targetRepsMax: 12,
  restSeconds: 90,
};
// 13 de julio de 2026 es lunes.
const at = (day: number) => new Date(2026, 6, day, 10);
const routine: Routine = {
  id: 'r',
  name: 'Semana',
  splitType: 'custom',
  createdAt: new Date(2026, 5, 1).toISOString(),
  days: [
    { id: 'push', name: 'Empuje', weekdays: [0], exercises: [exercise, { ...exercise, id: 'f' }] },
    { id: 'ppl', name: 'PPL B', weekdays: [2], exercises: [exercise] },
  ],
};
const done = (routineDayId: string, day: number) =>
  makeWorkout({ routineDayId, startedAt: at(day).toISOString() });
const today = (now: Date, history = [] as ReturnType<typeof done>[], routines = [routine]) =>
  homeToday({ active: null, routines, activeRoutineId: 'r', history, now });

describe('cartel del inicio', () => {
  test('una sesión sin nombre ni ejercicios también tiene titular', () => {
    expect(dayHeading({ name: '', exercises: [] })).toBe('Sesión');
    expect(dayHeading({ name: 'Día 1', exercises: [exercise] })).toBe('Piernas');
    expect(dayHeading({ name: 'Upper', exercises: [] })).toBe('Upper');
  });

  test('GMO duerme si descansas y presume si ya cumpliste', () => {
    expect(homeMood('upcoming')).toBe('sleepLoop');
    expect(homeMood('done')).toBe('egoLoop');
    expect(homeMood('missed')).toBe('homeLoop');
  });

  test('el botón nombra el día si cabe', () => {
    expect(startLabel(routine.days[0])).toBe('Empezar empuje');
    expect(startLabel({ ...routine.days[0], name: 'Torso y hombro pesado' })).toBe('Empezar');
  });

  test('anuncia el día de hoy en minúscula y con sus series', () => {
    expect(today(at(13))).toMatchObject({
      kind: 'today',
      title: 'Hoy toca empuje.',
      detail: 'Piernas. 2 ejercicios y 8 series.',
      dayId: 'push',
    });
  });

  test('respeta las siglas y el singular', () => {
    const result = today(at(15), [done('push', 13)]);
    expect(result.title).toBe('Hoy toca PPL B.');
    expect(result.detail).toBe('Piernas. 1 ejercicio y 4 series.');
  });

  test('un día sin hacer queda pendiente, sin regañar', () => {
    expect(today(at(14))).toMatchObject({ kind: 'missed', title: 'Te espera empuje.' });
  });

  test('sin nada previsto dice cuál es el próximo', () => {
    expect(today(at(14), [done('push', 13)])).toMatchObject({
      kind: 'upcoming',
      detail: 'Lo próximo: PPL B, miércoles.',
    });
  });

  test('tras entrenar hoy no vuelve a pedir lo mismo', () => {
    expect(today(at(13), [done('push', 13)])).toMatchObject({
      kind: 'done',
      title: 'Hoy ya cumpliste.',
      dayId: 'ppl',
    });
  });

  test('sin rutina, o con la rutina vacía, invita a ponerla', () => {
    expect(today(at(13), [], []).action).toBe('Elegir rutina');
    const empty = { ...routine, days: [{ id: 'x', name: 'X', exercises: [] }] };
    expect(today(at(13), [], [empty])).toMatchObject({ kind: 'empty', routineId: 'r', dayId: null });
  });

  test('un entreno abierto manda sobre todo lo demás', () => {
    const active = done('push', 13);
    const result = homeToday({
      active,
      routines: [routine],
      activeRoutineId: 'r',
      history: [],
      now: at(13),
    });
    expect(result).toMatchObject({ kind: 'active', action: 'Continuar', dayId: 'push' });
  });
});

describe('qué se entrena de verdad, se llame como se llame', () => {
  const day = (name: string, ...items: [string, number][]) => ({
    id: 'd',
    name,
    weekdays: [0 as const],
    exercises: items.map(([exerciseId, targetSets], i) => ({
      ...exercise, id: `i${i}`, exerciseId, targetSets,
    })),
  });
  const title = (value: ReturnType<typeof day>) =>
    today(at(13), [], [{ ...routine, days: [value] }]).title;

  test('ordena los músculos por series y agrupa los hombros', () => {
    expect(
      dayFocus(day('X', ['overhead-press', 3], ['bench-press', 4], ['arnold-press', 2])),
    ).toBe('hombros y pecho');
  });

  test('piernas con varios de arriba es cuerpo completo', () => {
    expect(dayFocus(day('X', ['squat', 3], ['bench-press', 3], ['overhead-press', 3]))).toBe(
      'cuerpo completo',
    );
  });

  test('un nombre que no dice nada se cambia por los músculos', () => {
    for (const name of ['Día 1', 'dia', 'Day 3', 'Sesión B', 'A', '2']) {
      expect(title(day(name, ['bench-press', 4]))).toBe('Hoy toca pecho.');
    }
  });

  test('un nombre propio se respeta', () => {
    for (const [name, shown] of [
      ['Upper A', 'upper A'], ['Pecho y espalda', 'pecho y espalda'], ['PPL', 'PPL'],
    ]) {
      const shownDay = today(at(13), [], [{ ...routine, days: [day(name, ['bench-press', 4])] }]);
      expect(shownDay.title).toBe(`Hoy toca ${shown}.`);
      expect(shownDay.accent).toBe(`${shown}.`);
    }
  });

  test('ejercicios que no están en el catálogo no rompen nada', () => {
    expect(dayFocus(day('X', ['no-existe', 3]))).toBeNull();
    expect(title(day('Día 1', ['no-existe', 3]))).toBe('Hoy toca día 1.');
  });
});

describe('semana del inicio', () => {
  test('marca lo entrenado por fecha, hoy y lo previsto', () => {
    expect(homeWeek(routine, [done('ppl', 13)], at(14)).map((day) => day.status)).toEqual([
      'trained', 'today', 'free', 'free', 'free', 'free', 'free',
    ]);
    expect(homeWeek(routine, [done('push', 13)], at(14))[2]).toMatchObject({
      status: 'planned',
      label: 'Miércoles, previsto',
    });
    expect(homeWeek(null, [], at(19))[6].status).toBe('today');
  });

  test('la racha se lee bien en singular y a cero', () => {
    expect([0, 1, 5].map(streakLabel)).toEqual([
      'Empieza tu racha', '1 semana seguida', '5 semanas seguidas',
    ]);
  });
});
