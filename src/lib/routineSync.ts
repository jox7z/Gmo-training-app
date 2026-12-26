import { deleteRoutineRemote, getRoutines, saveRoutine } from '@/lib/repos/routines';
import { useRoutinesStore } from '@/store/routines';

let syncQueue: Promise<unknown> = Promise.resolve();

/**
 * Sube cada rutina con cambios pendientes y luego borra en Supabase las rutinas
 * eliminadas en el dispositivo. Todo va en serie para que una versión vieja nunca
 * pise a la nueva. `false` = algo falló; se reintenta en la próxima sincronización
 * de sesión, igual que una subida parcial, que no cuenta como fallo.
 */
export function syncRoutineToCloud(userId: string): Promise<boolean> {
  const run = syncQueue.then(() => flushPending(userId));
  syncQueue = run;
  return run;
}

async function flushPending(userId: string): Promise<boolean> {
  let ok = true;
  const { routines, pendingIds } = useRoutinesStore.getState();
  for (const routine of routines.filter((r) => pendingIds.includes(r.id))) {
    try {
      const result = await saveRoutine(userId, routine);
      // A medias sigue pendiente sin avisar: en el teléfono está completa.
      if (result === 'full') useRoutinesStore.getState().markRoutineSynced(routine);
    } catch (error) {
      ok = false;
      console.warn('[Routines] No se pudo sincronizar la rutina.', error);
    }
  }
  for (const id of [...useRoutinesStore.getState().pendingDeleteIds]) {
    try {
      await deleteRoutineRemote(id);
      useRoutinesStore.getState().markRoutineDeleted(id);
    } catch (error) {
      ok = false;
      console.warn('[Routines] No se pudo borrar la rutina en la nube.', error);
    }
  }
  return ok;
}

const hasLocal = () => useRoutinesStore.getState().routines.length > 0;

/**
 * Al iniciar sesión: lo local manda; si el dispositivo no tiene rutinas, recupera
 * todas las remotas con días (activa = la más reciente).
 */
export async function reconcileRoutine(
  userId: string,
  isCurrent: () => boolean,
): Promise<void> {
  if (!isCurrent()) return;
  // También limpia borrados pendientes para no restaurar lo que el usuario quitó.
  await syncRoutineToCloud(userId);
  if (!isCurrent() || hasLocal()) return;
  const remote = await getRoutines(userId);
  // La sesión pudo cambiar o el usuario crear una rutina durante la descarga.
  if (!isCurrent() || hasLocal()) return;
  const { pendingDeleteIds } = useRoutinesStore.getState();
  const restorable = remote.filter(
    (routine) => routine.days.length > 0 && !pendingDeleteIds.includes(routine.id),
  );
  // `getRoutines` ordena por `created_at` descendente: la primera es la más reciente.
  if (restorable.length > 0) {
    useRoutinesStore.getState().restoreRoutines(restorable, restorable[0].id);
  }
}
