import { readWeekdays, saveRoutine } from '@/lib/repos/routines';
import type { Routine } from '@/store/routines';

type Call = { table: string; method: string; args: unknown[] };
const mockCalls: Call[] = [];
let mockErrors: { table: string; method: string; error: object }[] = [];

jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => {
      let first = '';
      const builder: Record<string, unknown> = {
        then: (resolve: (value: unknown) => void) => {
          const index = mockErrors.findIndex((e) => e.table === table && e.method === first);
          const error = index >= 0 ? mockErrors.splice(index, 1)[0].error : null;
          resolve({ error });
        },
      };
      for (const method of ['upsert', 'delete', 'eq', 'in', 'not']) {
        builder[method] = (...args: unknown[]) => {
          first = first || method;
          mockCalls.push({ table, method, args });
          return builder;
        };
      }
      return builder;
    },
  },
}));

const exercise = {
  id: 'e1',
  exerciseId: 'squat',
  targetSets: 3,
  targetRepsMin: 8,
  targetRepsMax: 12,
  restSeconds: 90,
};
const routine: Routine = {
  id: 'r',
  name: 'r',
  splitType: 'custom',
  createdAt: '',
  days: [
    { id: 'd1', name: 'Push', weekdays: [0, 3], exercises: [exercise] },
    { id: 'd2', name: 'Pull', exercises: [] },
  ],
};

const upserts = () =>
  mockCalls.filter((c) => c.table === 'routine_days' && c.method === 'upsert');

describe('saveRoutine', () => {
  beforeEach(() => {
    mockCalls.length = 0;
    mockErrors = [];
  });

  it('elimina solo los días y ejercicios que ya no existen', async () => {
    await saveRoutine('u', routine);
    for (const call of [
      { table: 'routine_days', method: 'eq', args: ['routine_id', 'r'] },
      { table: 'routine_days', method: 'not', args: ['id', 'in', '(d1,d2)'] },
      { table: 'routine_day_exercises', method: 'in', args: ['routine_day_id', ['d1', 'd2']] },
      { table: 'routine_day_exercises', method: 'not', args: ['id', 'in', '(e1)'] },
    ]) {
      expect(mockCalls).toContainEqual(call);
    }
  });

  it('guarda todos los días y el primero en la columna antigua', async () => {
    await saveRoutine('u', routine);
    expect((upserts()[0].args[0] as object[])[0]).toMatchObject({ weekday: 0, weekdays: [0, 3] });
    expect((upserts()[0].args[0] as object[])[1]).toMatchObject({ weekday: null, weekdays: null });
  });

  it('guarda el primer día si la columna nueva aún no existe', async () => {
    mockErrors = [{
      table: 'routine_days',
      method: 'upsert',
      error: { code: 'PGRST204', message: "Could not find the 'weekdays' column" },
    }];
    expect(await saveRoutine('u', routine)).toBe('partial');
    expect(upserts()).toHaveLength(2);
    expect((upserts()[1].args[0] as object[])[0]).toHaveProperty('weekday', 0);
    expect((upserts()[1].args[0] as object[])[0]).not.toHaveProperty('weekdays');
  });

  it('guarda el descanso elegido; sin la columna nueva queda pendiente', async () => {
    const timed = { ...routine, days: [{ ...routine.days[0], exercises: [{ ...exercise, restTimerSeconds: 90 }] }] };
    const rows = () =>
      mockCalls
        .filter((c) => c.table === 'routine_day_exercises' && c.method === 'upsert')
        .map((c) => (c.args[0] as object[])[0]);
    expect(await saveRoutine('u', timed)).toBe('full');
    expect(rows()[0]).toHaveProperty('rest_timer_seconds', 90);

    // "Sin tiempo" es una elección, no un dato ausente.
    const untimed = { ...routine, days: [{ ...routine.days[0], exercises: [{ ...exercise, restTimerSeconds: 0 }] }] };
    expect(await saveRoutine('u', untimed)).toBe('full');
    expect(rows()[1]).toHaveProperty('rest_timer_seconds', 0);

    const missing = {
      table: 'routine_day_exercises',
      method: 'upsert',
      error: { code: 'PGRST204', message: "Could not find the 'rest_timer_seconds' column" },
    };
    mockErrors = [missing];
    expect(await saveRoutine('u', timed)).toBe('partial');
    expect(rows()[3]).not.toHaveProperty('rest_timer_seconds');
    // Sin ninguna de las dos columnas recientes, cada tabla se guarda sin la suya.
    mockErrors = [
      missing,
      { table: 'routine_days', method: 'upsert', error: { code: 'PGRST204', message: "'weekdays'" } },
    ];
    expect(await saveRoutine('u', timed)).toBe('partial');
    // Si nadie eligió descanso, no falta nada.
    mockErrors = [missing];
    expect(await saveRoutine('u', routine)).toBe('full');
  });

  it('no borra nada si falla la subida', async () => {
    const error = { code: '23503', message: 'fk' };
    mockErrors = [{ table: 'routine_day_exercises', method: 'upsert', error }];
    await expect(saveRoutine('u', routine)).rejects.toBe(error);
    expect(mockCalls.some((c) => c.method === 'delete')).toBe(false);
  });
});

describe('readWeekdays', () => {
  it('una versión antigua que movió un día manda sobre la lista', () => {
    // Estaba lunes y jueves; la app antigua la pasó al jueves.
    expect(readWeekdays({ weekday: 3, weekdays: [0, 3] })).toEqual([3]);
    // Otra sesión pasó al jueves: ya no puede ser también de esta.
    expect(readWeekdays({ weekday: 0, weekdays: [0, 3] }, [3])).toEqual([0]);
  });

  it('usa la lista salvo que una versión antigua cambiara el día', () => {
    expect(readWeekdays({ weekday: 0, weekdays: [0, 3] })).toEqual([0, 3]);
    expect(readWeekdays({ weekday: 2, weekdays: [0, 3] })).toEqual([2]);
    expect(readWeekdays({ weekday: null, weekdays: [0, 3] })).toBeUndefined();
    expect(readWeekdays({ weekday: 4 })).toEqual([4]);
    expect(readWeekdays({ weekday: 9, weekdays: [9] })).toBeUndefined();
  });
});
