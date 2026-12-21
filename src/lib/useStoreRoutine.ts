import { useCallback } from 'react';

import { useToast } from '@/components/ui/Toast';
import { syncRoutineToCloud } from '@/lib/routineSync';
import { isSupabaseConfigured } from '@/lib/supabase';
import { LOCAL_USER_ID, useAppStore } from '@/store/app';
import {
  MAX_ROUTINES,
  useRoutinesStore,
  type Routine,
  type UpsertRoutineResult,
} from '@/store/routines';

type Toast = ReturnType<typeof useToast>;

/** Sincroniza en segundo plano y avisa si la nube queda pendiente. */
function syncInBackground(toast: Toast, message: string) {
  const userId = useAppStore.getState().profile?.id;
  if (!isSupabaseConfigured || !userId || userId === LOCAL_USER_ID) return;
  void syncRoutineToCloud(userId).then((synced) => {
    if (synced) return;
    toast.show({ message, tone: 'info', durationMs: 4000 });
  });
}

/**
 * Guarda en el dispositivo al instante (edita o añade; queda activa) y sube en
 * segundo plano. Con MAX_ROUTINES rutinas, una nueva no se guarda: devuelve
 * `{ ok: false, reason: 'limit' }` y avisa con un toast.
 */
export function useStoreRoutine(): (routine: Routine) => UpsertRoutineResult {
  const toast = useToast();
  return useCallback(
    (routine: Routine) => {
      const result = useRoutinesStore.getState().upsertRoutine(routine);
      if (!result.ok) {
        toast.show({
          message: `Puedes tener hasta ${MAX_ROUTINES} rutinas. Borra una para crear otra.`,
          tone: 'info',
          durationMs: 4000,
        });
        return result;
      }
      syncInBackground(toast, 'Rutina guardada en este teléfono. La nube se actualizará más tarde.');
      return result;
    },
    [toast],
  );
}

/** Borra la rutina del dispositivo al instante y luego de la nube. */
export function useRemoveRoutine(): (routineId: string) => void {
  const toast = useToast();
  return useCallback(
    (routineId: string) => {
      useRoutinesStore.getState().removeRoutine(routineId);
      syncInBackground(toast, 'Rutina borrada en este teléfono. La nube se actualizará más tarde.');
    },
    [toast],
  );
}

/**
 * Duplica una rutina (la copia queda pendiente de subir, sin cambiar la activa)
 * y la sube en segundo plano. Devuelve la copia o `undefined` si se llegó al límite.
 */
export function useDuplicateRoutine(): (routineId: string) => Routine | undefined {
  const toast = useToast();
  return useCallback(
    (routineId: string) => {
      const copy = useRoutinesStore.getState().duplicateRoutine(routineId);
      if (copy) {
        syncInBackground(toast, 'Copia guardada en este teléfono. La nube se actualizará más tarde.');
      }
      return copy;
    },
    [toast],
  );
}
