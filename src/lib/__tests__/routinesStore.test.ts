import AsyncStorage from '@react-native-async-storage/async-storage';

import { MAX_ROUTINES, useRoutinesStore, type Routine } from '@/store/routines';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

const getItem = AsyncStorage.getItem as jest.MockedFunction<typeof AsyncStorage.getItem>;
const setItem = AsyncStorage.setItem as jest.MockedFunction<typeof AsyncStorage.setItem>;
const make = (id: string, createdAt = '2026-07-01T00:00:00.000Z'): Routine => ({
  id,
  name: id,
  splitType: 'custom',
  createdAt,
  days: [{ id: `${id}-day`, name: 'Día 1', exercises: [] }],
});
const store = () => useRoutinesStore.getState();
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const lastPersisted = () => {
  const calls = setItem.mock.calls;
  return JSON.parse(calls[calls.length - 1][1] as string);
};

describe('routines store (varias rutinas)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await store().clearAll();
  });

  it('una rutina nueva se añade, queda activa y pendiente', () => {
    store().upsertRoutine(make('a'));
    const result = store().upsertRoutine(make('b'));
    expect(result).toEqual({ ok: true, created: true });
    expect(store().routines.map((r) => r.id)).toEqual(['a', 'b']);
    expect(store().activeRoutineId).toBe('b');
    expect(store().pendingIds).toEqual(['a', 'b']);
  });

  it('editar una existente la actualiza en sitio y la activa', () => {
    store().upsertRoutine(make('a'));
    store().upsertRoutine(make('b'));
    const result = store().upsertRoutine({ ...make('a'), name: 'editada' });
    expect(result).toEqual({ ok: true, created: false });
    expect(store().routines.map((r) => r.name)).toEqual(['editada', 'b']);
    expect(store().activeRoutineId).toBe('a');
  });

  it('anota cuándo cambian los días, no los nombres ni los ejercicios', () => {
    const day = { id: 'd', name: 'Upper', exercises: [] };
    store().upsertRoutine({ ...make('a'), days: [day] });
    store().upsertRoutine({ ...make('a'), days: [{ ...day, name: 'Torso' }] });
    expect(store().routines[0].daysChangedAt).toBeUndefined();
    store().upsertRoutine({ ...make('a'), days: [{ ...day, weekdays: [0, 3] }] });
    expect(Date.parse(store().routines[0].daysChangedAt!)).not.toBeNaN();
    // Al pasar a "En orden" recuerda los días para poder volver.
    store().upsertRoutine({ ...store().routines[0], days: [day] });
    expect(store().routines[0].lastWeekdays).toEqual({ d: [0, 3] });
  });

  it('bloquea una rutina más allá del máximo sin descartarla en silencio', () => {
    for (let i = 0; i < MAX_ROUTINES; i += 1) store().upsertRoutine(make(`r${i}`));
    expect(MAX_ROUTINES).toBe(2);
    expect(store().canAddRoutine()).toBe(false);
    const result = store().upsertRoutine(make('extra'));
    expect(result).toEqual({ ok: false, reason: 'limit' });
    expect(store().routines).toHaveLength(MAX_ROUTINES);
    expect(store().activeRoutineId).toBe(`r${MAX_ROUTINES - 1}`);
    // Editar sigue permitido con el máximo alcanzado.
    expect(store().upsertRoutine({ ...make('r0'), name: 'x' }).ok).toBe(true);
  });

  it('descarta días de la semana ilegibles sin perder la rutina', async () => {
    const broken = { ...make('a'), days: [
      null,
      { id: 'd1', name: 'Upper', weekdays: [3, 0, 3, 9], exercises: [] },
      { id: 'd2', name: 'Lower', weekday: 9, exercises: [] },
    ] };
    getItem.mockResolvedValueOnce(JSON.stringify({ routines: [broken], pendingIds: [] }));
    await store().hydrate();
    expect(store().routines[0].days.map((day) => day.weekdays)).toEqual([[0, 3], undefined]);
  });

  it('convierte el día único guardado antes en una lista', async () => {
    const old = { ...make('a'), days: [
      { id: 'd1', name: 'Upper', weekday: 3, exercises: [] },
      { id: 'd2', name: 'Lower', exercises: [] },
    ] };
    getItem.mockResolvedValueOnce(JSON.stringify({ routines: [old], pendingIds: [] }));
    await store().hydrate();
    expect(store().routines[0].days).toEqual([
      { id: 'd1', name: 'Upper', weekdays: [3], exercises: [] },
      { id: 'd2', name: 'Lower', exercises: [] },
    ]);
  });

  it('setActiveRoutine persiste e ignora ids desconocidos', async () => {
    store().upsertRoutine(make('a'));
    store().upsertRoutine(make('b'));
    store().setActiveRoutine('a');
    await flush();
    expect(store().activeRoutineId).toBe('a');
    expect(lastPersisted().activeRoutineId).toBe('a');
    store().setActiveRoutine('nope');
    expect(store().activeRoutineId).toBe('a');
  });

  it('restoreRoutines respeta el máximo local', () => {
    store().restoreRoutines([make('a'), make('b'), make('c')], 'c');
    expect(store().routines).toHaveLength(MAX_ROUTINES);
    expect(store().activeRoutineId).toBe('a');
  });

  it('removeRoutine registra el borrado y elige la siguiente activa', async () => {
    store().upsertRoutine(make('a', '2026-07-01T00:00:00.000Z'));
    store().upsertRoutine(make('b', '2026-07-03T00:00:00.000Z'));
    store().removeRoutine('b');
    expect(store().routines.map((r) => r.id)).toEqual(['a']);
    expect(store().activeRoutineId).toBe('a');
    expect(store().pendingIds).toEqual(['a']);
    expect(store().pendingDeleteIds).toEqual(['b']);
    await flush();
    expect(lastPersisted().pendingDeleteIds).toEqual(['b']);

    store().removeRoutine('a');
    expect(store().activeRoutineId).toBeNull();
    expect(store().pendingDeleteIds).toEqual(['b', 'a']);
    store().removeRoutine('desconocida');
    expect(store().pendingDeleteIds).toEqual(['b', 'a']);
  });

  it('markRoutineDeleted limpia solo ese borrado', () => {
    store().upsertRoutine(make('a'));
    store().upsertRoutine(make('b'));
    store().removeRoutine('a');
    store().removeRoutine('b');
    store().markRoutineDeleted('a');
    expect(store().pendingDeleteIds).toEqual(['b']);
  });

  it('markRoutineSynced es por rutina y respeta ediciones posteriores', () => {
    const a = make('a');
    store().upsertRoutine(a);
    store().upsertRoutine(make('b'));
    store().upsertRoutine({ ...a, name: 'editada' });
    store().markRoutineSynced(a);
    expect(store().pendingIds).toEqual(['a', 'b']);
    store().markRoutineSynced(store().routines[0]);
    expect(store().pendingIds).toEqual(['b']);
  });

  it('restoreRoutines carga todas sin marcarlas pendientes', () => {
    store().restoreRoutines([make('x'), make('y')], 'y');
    expect(store().routines.map((r) => r.id)).toEqual(['x', 'y']);
    expect(store().activeRoutineId).toBe('y');
    expect(store().pendingIds).toEqual([]);
    store().restoreRoutines([make('z')], 'otra');
    expect(store().activeRoutineId).toBe('z');
  });

  it('duplicateRoutine respeta el límite y queda pendiente', () => {
    store().upsertRoutine(make('a'));
    const copy = store().duplicateRoutine('a');
    expect(copy).toBeDefined();
    expect(store().routines).toHaveLength(2);
    expect(store().pendingIds).toContain(copy!.id);
    expect(copy!.days[0].id).not.toBe('a-day');
    for (let i = 0; i < MAX_ROUTINES; i += 1) store().upsertRoutine(make(`r${i}`));
    expect(store().duplicateRoutine('a')).toBeUndefined();
  });

  it('migra el snapshot con syncPending booleano', async () => {
    getItem.mockResolvedValueOnce(
      JSON.stringify({ routines: [make('a'), make('b')], activeRoutineId: 'b', syncPending: true }),
    );
    await store().hydrate();
    expect(store().pendingIds).toEqual(['a', 'b']);
    expect(store().pendingDeleteIds).toEqual([]);
    expect(store().activeRoutineId).toBe('b');
    await flush();
    expect(lastPersisted()).not.toHaveProperty('syncPending');
  });

  it('syncPending false migra sin pendientes', async () => {
    getItem.mockResolvedValueOnce(
      JSON.stringify({ routines: [make('a')], activeRoutineId: 'a', syncPending: false }),
    );
    await store().hydrate();
    expect(store().pendingIds).toEqual([]);
  });

  it('valida la forma: ids desconocidos y datos corruptos se descartan', async () => {
    getItem.mockResolvedValueOnce(
      JSON.stringify({
        routines: [make('a'), null, { id: 'roto' }],
        activeRoutineId: 'a',
        pendingIds: ['a', 'fantasma', 3],
        pendingDeleteIds: ['old', 7],
      }),
    );
    await store().hydrate();
    expect(store().routines.map((r) => r.id)).toEqual(['a']);
    expect(store().pendingIds).toEqual(['a']);
    expect(store().pendingDeleteIds).toEqual(['old']);

    getItem.mockResolvedValueOnce('{no json');
    await store().hydrate();
    expect(store().routines).toEqual([]);
  });

  it('clearAll borra pendientes y borrados', async () => {
    store().upsertRoutine(make('a'));
    store().removeRoutine('a');
    await store().clearAll();
    expect(store().pendingIds).toEqual([]);
    expect(store().pendingDeleteIds).toEqual([]);
  });
});
