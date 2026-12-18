import { useCallback } from 'react';

import { useToast } from '@/components/ui/Toast';
import { syncRoutineToCloud } from '@/lib/routineSync';
import { isSupabaseConfigured } from '@/lib/supabase';
import { LOCAL_USER_ID, useAppStore } from '@/store/app';
import { useRoutinesStore, type Routine } from '@/store/routines';

/** Guarda en el dispositivo al instante y avisa si la nube queda pendiente. */
export function useStoreRoutine(): (routine: Routine) => void {
  const toast = useToast();
  return useCallback(
    (routine: Routine) => {
      useRoutinesStore.getState().upsertRoutine(routine);
      const userId = useAppStore.getState().profile?.id;
      if (!isSupabaseConfigured || !userId || userId === LOCAL_USER_ID) return;
      void syncRoutineToCloud(userId).then((synced) => {
        if (synced) return;
        toast.show({
          message: 'Rutina guardada en este teléfono. La nube se actualizará más tarde.',
          tone: 'info',
          durationMs: 4000,
        });
      });
    },
    [toast],
  );
}
