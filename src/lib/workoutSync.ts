import { getProfile } from '@/lib/repos/profile';
import { REMOTE_WORKOUTS_LIMIT, saveWorkout } from '@/lib/repos/workouts';
import { useAppStore } from '@/store/app';
import type { Workout } from '@/store/workouts';

/**
 * Entrenos terminados que el servidor no tiene. Si la respuesta remota viene
 * llena, lo anterior a su entreno más viejo no se puede distinguir: se omite.
 */
export function findUnsyncedWorkouts(
  local: readonly Workout[],
  remote: readonly Workout[],
): Workout[] {
  const remoteIds = new Set(remote.map((workout) => workout.id));
  const oldest = remote.length >= REMOTE_WORKOUTS_LIMIT
    ? Math.min(...remote.map((workout) => Date.parse(workout.startedAt)))
    : -Infinity;
  return local.filter(
    (workout) =>
      Boolean(workout.endedAt) &&
      !remoteIds.has(workout.id) &&
      Date.parse(workout.startedAt) > oldest,
  );
}

/**
 * Trae del servidor los puntos y el rango; el cliente nunca los calcula.
 * Devuelve `true` solo si el perfil existía y se aplicó al usuario actual.
 */
export async function refreshRankPoints(userId: string): Promise<boolean> {
  const remote = await getProfile(userId);
  if (!remote) return false;
  useAppStore.getState().setRank(userId, remote.rankPoints, remote.currentRank);
  return useAppStore.getState().profile?.id === userId;
}

/** Reintenta las subidas que fallaron. Devuelve cuántas se completaron. */
export async function uploadUnsyncedWorkouts(
  userId: string,
  local: readonly Workout[],
  remote: readonly Workout[],
  isCurrent: () => boolean,
): Promise<number> {
  let uploaded = 0;
  for (const workout of findUnsyncedWorkouts(local, remote)) {
    if (!isCurrent()) break;
    try {
      await saveWorkout(userId, workout);
      uploaded += 1;
    } catch (error) {
      console.warn('[Workouts] No se pudo sincronizar un entreno pendiente.', error);
    }
  }
  if (uploaded > 0 && isCurrent()) await refreshRankPoints(userId);
  return uploaded;
}
