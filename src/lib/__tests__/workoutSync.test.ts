import { findUnsyncedWorkouts, uploadUnsyncedWorkouts } from '@/lib/workoutSync';
import { saveWorkout } from '@/lib/repos/workouts';
import { getProfile } from '@/lib/repos/profile';
import { useAppStore } from '@/store/app';
import type { Workout } from '@/store/workouts';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null), setItem: jest.fn(async () => {}), removeItem: jest.fn(async () => {}),
}));
jest.mock('@/lib/supabase', () => ({ isSupabaseConfigured: true, supabase: {} }));
jest.mock('@/lib/repos/workouts', () => ({ REMOTE_WORKOUTS_LIMIT: 2, saveWorkout: jest.fn() }));
jest.mock('@/lib/repos/profile', () => ({ getProfile: jest.fn() }));

const workout = (id: string, day: number, ended = true) => ({
  id, startedAt: `2026-12-${String(day).padStart(2, '0')}T10:00:00Z`,
  endedAt: ended ? `2026-12-${String(day).padStart(2, '0')}T11:00:00Z` : undefined,
}) as Workout;
const save = saveWorkout as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  save.mockResolvedValue(undefined);
  (getProfile as jest.Mock).mockResolvedValue({ rankPoints: 200, currentRank: 'bronze' });
  useAppStore.setState({ profile: { id: 'u1', rankPoints: 0, currentRank: 'rookie' } as never });
});

it('detecta solo entrenos terminados que faltan en el servidor', () => {
  const local = [workout('a', 5), workout('b', 4), workout('c', 3, false)];
  expect(findUnsyncedWorkouts(local, [workout('a', 5)]).map((w) => w.id)).toEqual(['b']);
});

it('no resube historial anterior a una página remota llena', () => {
  const remote = [workout('a', 5), workout('b', 4)];
  expect(findUnsyncedWorkouts([workout('viejo', 1), workout('nuevo', 6)], remote).map((w) => w.id))
    .toEqual(['nuevo']);
});

it('sigue tras un fallo y toma los puntos del servidor', async () => {
  save.mockRejectedValueOnce(new Error('sin red'));
  expect(await uploadUnsyncedWorkouts('u1', [workout('a', 5), workout('b', 4)], [], () => true)).toBe(1);
  expect(useAppStore.getState().profile).toMatchObject({ rankPoints: 200, currentRank: 'bronze' });
});

it('se detiene si cambia la sesión', async () => {
  expect(await uploadUnsyncedWorkouts('u1', [workout('a', 5)], [], () => false)).toBe(0);
  expect(save).not.toHaveBeenCalled();
  useAppStore.getState().setRank('otra', 999, 'gold');
  expect(useAppStore.getState().profile?.rankPoints).toBe(0);
});
