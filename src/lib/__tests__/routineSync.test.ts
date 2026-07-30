import AsyncStorage from '@react-native-async-storage/async-storage';

import { getRoutines, saveRoutine } from '@/lib/repos/routines';
import { reconcileRoutine, syncRoutineToCloud } from '@/lib/routineSync';
import { useRoutinesStore, type Routine } from '@/store/routines';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));
jest.mock('@/lib/repos/routines', () => ({
  getRoutines: jest.fn(async () => []),
  saveRoutine: jest.fn(async () => undefined),
}));

const save = saveRoutine as jest.MockedFunction<typeof saveRoutine>;
const fetchAll = getRoutines as jest.MockedFunction<typeof getRoutines>;
const getItem = AsyncStorage.getItem as jest.MockedFunction<typeof AsyncStorage.getItem>;
const make = (id: string): Routine => ({
  id,
  name: id,
  splitType: 'custom',
  createdAt: '2026-07-01T00:00:00.000Z',
  days: [{ id: `${id}-day`, name: 'Día 1', exercises: [] }],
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
    expect(store().syncPending).toBe(false);
  });

  it('un fallo queda pendiente y se reintenta', async () => {
    store().upsertRoutine(make('a'));
    save.mockRejectedValueOnce(new Error('sin red'));
    expect(await syncRoutineToCloud('u')).toBe(false);
    expect(store().syncPending).toBe(true);
    await reconcileRoutine('u', () => true);
    expect(store().syncPending).toBe(false);
  });

  it('una edición durante la subida sigue pendiente', async () => {
    store().upsertRoutine(make('a'));
    save.mockImplementationOnce(async () => {
      store().upsertRoutine({ ...make('a'), name: 'editada' });
    });
    await syncRoutineToCloud('u');
    expect(store().syncPending).toBe(true);
  });

  it('recupera la más reciente solo si no hay rutina local', async () => {
    fetchAll.mockResolvedValueOnce([make('nueva'), make('vieja')]);
    await reconcileRoutine('u', () => true);
    expect(store().routines.map((routine) => routine.id)).toEqual(['nueva']);
    expect(store().syncPending).toBe(false);
  });

  it('descarta la descarga si cambió la sesión o ya existe una local', async () => {
    fetchAll.mockResolvedValueOnce([make('remota')]);
    await reconcileRoutine('u', () => false);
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
    expect(store().syncPending).toBe(true);
  });
});
