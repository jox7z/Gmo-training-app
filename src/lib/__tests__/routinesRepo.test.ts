import { saveRoutine } from '@/lib/repos/routines';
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
    { id: 'd1', name: 'Push', weekday: 0, exercises: [exercise] },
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

  it('guarda sin weekday si la columna aún no existe', async () => {
    mockErrors = [{
      table: 'routine_days',
      method: 'upsert',
      error: { code: 'PGRST204', message: "Could not find the 'weekday' column" },
    }];
    await saveRoutine('u', routine);
    expect(upserts()).toHaveLength(2);
    expect((upserts()[0].args[0] as object[])[0]).toHaveProperty('weekday', 0);
    expect((upserts()[1].args[0] as object[])[0]).not.toHaveProperty('weekday');
  });

  it('no borra nada si falla la subida', async () => {
    const error = { code: '23503', message: 'fk' };
    mockErrors = [{ table: 'routine_day_exercises', method: 'upsert', error }];
    await expect(saveRoutine('u', routine)).rejects.toBe(error);
    expect(mockCalls.some((c) => c.method === 'delete')).toBe(false);
  });
});
