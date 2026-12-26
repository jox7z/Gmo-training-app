import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { countWorkouts, getWorkoutsBetween, REMOTE_WORKOUTS_LIMIT } from '@/lib/repos/workouts';
import { isSupabaseConfigured } from '@/lib/supabase';
import { isBeyondLocalHistory, monthRange } from '@/lib/workoutHistory';
import { LOCAL_USER_ID, useAppStore } from '@/store/app';
import { useWorkoutsStore, type Workout } from '@/store/workouts';

export const workoutHistoryKeys = {
  all: ['workoutHistory'] as const,
  month: (userId: string, from: string) => [...workoutHistoryKeys.all, 'month', userId, from] as const,
  count: (userId: string) => [...workoutHistoryKeys.all, 'count', userId] as const,
};

function useRemoteUserId(): string | null {
  const id = useAppStore((state) => state.profile?.id);
  return isSupabaseConfigured && id && id !== LOCAL_USER_ID ? id : null;
}

/** Historial del teléfono más los entrenos de `month` que solo están en la nube. */
export function useMonthHistory(month: Date) {
  const userId = useRemoteUserId();
  const local = useWorkoutsStore((state) => state.history);
  const { from, to } = monthRange(month);
  const enabled = userId !== null && isBeyondLocalHistory(local, month, REMOTE_WORKOUTS_LIMIT);
  const query = useQuery({
    queryKey: workoutHistoryKeys.month(userId ?? '', from),
    queryFn: ({ signal }) => getWorkoutsBetween(userId!, from, to, signal),
    enabled,
    staleTime: 5 * 60_000,
    // El cliente de Supabase ya reintenta; repetirlo aquí alarga la espera sin conexión.
    retry: false,
  });

  const remote = enabled ? query.data : undefined;
  const history = useMemo<readonly Workout[]>(() => {
    if (!remote?.length) return local;
    const ids = new Set(local.map((workout) => workout.id));
    return [...local, ...remote.filter((workout) => !ids.has(workout.id))];
  }, [local, remote]);

  return {
    history,
    isLoading: enabled && query.isLoading,
    // Con el mes ya cargado, un refresco fallido no lo deja incompleto.
    isError: enabled && query.isError && !query.data,
    retry: query.refetch,
  };
}

/** Cuántos entrenos hay en total; `null` mientras no se sabe si la nube tiene más. */
export function useWorkoutTotal(): number | null {
  const userId = useRemoteUserId();
  const local = useWorkoutsStore((state) => state.history.length);
  const enabled = userId !== null && local >= REMOTE_WORKOUTS_LIMIT;
  const { data } = useQuery({
    queryKey: workoutHistoryKeys.count(userId ?? ''),
    queryFn: () => countWorkouts(userId!),
    enabled,
    staleTime: 5 * 60_000,
  });
  if (!enabled) return local;
  return data === undefined ? null : Math.max(data, local);
}
