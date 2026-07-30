import { getRoutines, saveRoutine } from '@/lib/repos/routines';
import { useRoutinesStore } from '@/store/routines';

let syncQueue: Promise<unknown> = Promise.resolve();

function localRoutine() {
  const { routines, activeRoutineId } = useRoutinesStore.getState();
  return routines.find((routine) => routine.id === activeRoutineId) ?? routines[0] ?? null;
}

/**
 * Sube la rutina local si tiene cambios pendientes. Las subidas van en serie para
 * que una versión vieja nunca pise a la nueva. `false` = sigue pendiente; se
 * reintenta en la próxima sincronización de sesión.
 */
export function syncRoutineToCloud(userId: string): Promise<boolean> {
  const run = syncQueue.then(async () => {
    const routine = localRoutine();
    if (!routine || !useRoutinesStore.getState().syncPending) return true;
    try {
      await saveRoutine(userId, routine);
      useRoutinesStore.getState().markRoutineSynced(routine);
      return true;
    } catch (error) {
      console.warn('[Routines] No se pudo sincronizar la rutina.', error);
      return false;
    }
  });
  syncQueue = run;
  return run;
}

/** Al iniciar sesión: lo local manda; si no hay nada, recupera la más reciente. */
export async function reconcileRoutine(
  userId: string,
  isCurrent: () => boolean,
): Promise<void> {
  if (localRoutine()) {
    await syncRoutineToCloud(userId);
    return;
  }
  const remote = await getRoutines(userId);
  // La sesión pudo cambiar o el usuario crear una rutina durante la descarga.
  if (!isCurrent() || localRoutine()) return;
  const latest = remote.find((routine) => routine.days.length > 0);
  if (latest) useRoutinesStore.getState().restoreRoutine(latest);
}
