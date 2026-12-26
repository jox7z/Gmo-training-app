import AsyncStorage from '@react-native-async-storage/async-storage';

import { deleteRoutineRemote, getRoutines, saveRoutine } from '@/lib/repos/routines';
import { reconcileRoutine, syncRoutineToCloud } from '@/lib/routineSync';
import { useRoutinesStore, type Routine } from '@/store/routines';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));
jest.mock('@/lib/repos/routines', () => ({
  getRoutines: jest.fn(async () => []),
  saveRoutine: jest.fn(async () => 'full'),
  deleteRoutineRemote: jest.fn(async () => undefined),
}));

const save = saveRoutine as jest.MockedFunction<typeof saveRoutine>;
const removeRemote = deleteRoutineRemote as jest.MockedFunction<typeof deleteRoutineRemote>;
const fetchAll = getRoutines as jest.MockedFunction<typeof getRoutines>;
const getItem = AsyncStorage.getItem as jest.MockedFunction<typeof AsyncStorage.getItem>;
const make = (id: string, days = 1): Routine => ({
  id,
  name: id,
  splitType: 'custom',
  createdAt: '2026-07-01T00:00:00.000Z',
  days: Array.from({ length: days }, (_, i) => ({ id: `${id}-day${i}`, name: 'Día', exercises: [] })),
});
const store = () => useRoutinesStore.getState();

describe('routineSync', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await store().clearAll();
  });

  it('sube una vez y limpia la marca', async () => {
    store().upsertRoutine(make('a'));
    expect(await syncRoutineToCloud('u')).toBe(true);
    expect(await syncRoutineToCloud('u')).toBe(true);
    expect(save).toHaveBeenCalledTimes(1);
    expect(store().pendingIds).toEqual([]);
  });

  it('un fallo queda pendiente y se reintenta', async () => {
    store().upsertRoutine(make('a'));
    save.mockRejectedValueOnce(new Error('sin red'));
    expect(await syncRoutineToCloud('u')).toBe(false);
    expect(store().pendingIds).toEqual(['a']);
    await reconcileRoutine('u', () => true);
    expect(store().pendingIds).toEqual([]);
  });

  it('una subida sin todos los días sigue pendiente hasta que se completa', async () => {
    store().upsertRoutine(make('a'));
    save.mockResolvedValueOnce('partial');
    expect(await syncRoutineToCloud('u')).toBe(true);
    expect(store().pendingIds).toEqual(['a']);
    save.mockResolvedValueOnce('full');
    await syncRoutineToCloud('u');
    expect(store().pendingIds).toEqual([]);
  });

  it('una edición durante la subida sigue pendiente', async () => {
    store().upsertRoutine(make('a'));
    save.mockImplementationOnce(async () => {
      store().upsertRoutine({ ...make('a'), name: 'editada' });
      return 'full';
    });
    await syncRoutineToCloud('u');
    expect(store().pendingIds).toEqual(['a']);
  });

  it('recupera todas las rutinas con días si no hay rutina local', async () => {
    fetchAll.mockResolvedValueOnce([make('nueva'), make('vacia', 0), make('vieja')]);
    await reconcileRoutine('u', () => true);
    expect(store().routines.map((routine) => routine.id)).toEqual(['nueva', 'vieja']);
    expect(store().activeRoutineId).toBe('nueva');
    expect(store().pendingIds).toEqual([]);
  });

  it('sube cada rutina pendiente y solo las pendientes', async () => {
    store().upsertRoutine(make('a'));
    store().upsertRoutine(make('b'));
    save.mockRejectedValueOnce(new Error('sin red'));
    expect(await syncRoutineToCloud('u')).toBe(false);
    expect(store().pendingIds).toEqual(['a']);
    expect(save).toHaveBeenCalledTimes(2);
    expect(await syncRoutineToCloud('u')).toBe(true);
    expect(save).toHaveBeenCalledTimes(3);
    expect(save.mock.calls[2][1].id).toBe('a');
    expect(store().pendingIds).toEqual([]);
  });

  it('borra en remoto las rutinas eliminadas y reintenta los fallos', async () => {
    store().upsertRoutine(make('a'));
    store().upsertRoutine(make('b'));
    await syncRoutineToCloud('u');
    store().removeRoutine('a');
    store().removeRoutine('b');
    removeRemote.mockRejectedValueOnce(new Error('sin red'));
    expect(await syncRoutineToCloud('u')).toBe(false);
    expect(store().pendingDeleteIds).toEqual(['a']);
    await reconcileRoutine('u', () => true);
    expect(removeRemote).toHaveBeenLastCalledWith('a');
    expect(store().pendingDeleteIds).toEqual([]);
  });

  it('sin rutinas locales primero borra lo pendiente y no restaura lo borrado', async () => {
    store().upsertRoutine(make('a'));
    await syncRoutineToCloud('u');
    store().removeRoutine('a');
    removeRemote.mockRejectedValueOnce(new Error('sin red'));
    fetchAll.mockResolvedValueOnce([make('a'), make('otra')]);
    await reconcileRoutine('u', () => true);
    expect(store().routines.map((routine) => routine.id)).toEqual(['otra']);
    expect(store().pendingDeleteIds).toEqual(['a']);
  });

  it('descarta la descarga si cambió la sesión o ya existe una local', async () => {
    let current = true;
    fetchAll.mockImplementationOnce(async () => {
      current = false;
      return [make('remota')];
    });
    await reconcileRoutine('u', () => current);
    expect(store().routines).toEqual([]);

    fetchAll.mockImplementationOnce(async () => {
      store().upsertRoutine(make('local'));
      return [make('remota')];
    });
    await reconcileRoutine('u', () => true);
    expect(store().routines[0].id).toBe('local');
  });

  it('un snapshot antiguo sin marca se sube una vez', async () => {
    getItem.mockResolvedValueOnce(
      JSON.stringify({ routines: [make('a')], activeRoutineId: 'a' }),
    );
    await store().hydrate();
    expect(store().pendingIds).toEqual(['a']);
  });

  it('no sube nada si la sesión cambió', async () => {
    store().upsertRoutine(make('a'));
    await reconcileRoutine('u', () => false);
    expect(save).not.toHaveBeenCalled();
  });
});
