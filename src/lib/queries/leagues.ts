import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  getMyLastLeagueResult,
  getMyLeague,
  setLeagueOptOut,
  type MyLeague,
} from '@/lib/repos/leagues';
import { isSupabaseConfigured } from '@/lib/supabase';

export const leagueKeys = {
  all: ['league'] as const,
  mine: () => [...leagueKeys.all, 'mine'] as const,
  lastResult: () => [...leagueKeys.all, 'lastResult'] as const,
};

/** Liga de la semana local actual. Sin Supabase no hay ligas (modo local). */
export function useMyLeague(enabled = true) {
  return useQuery({
    queryKey: leagueKeys.mine(),
    queryFn: getMyLeague,
    enabled: isSupabaseConfigured && enabled,
    staleTime: 60_000,
  });
}

/** Último resultado cerrado, para el resumen del lunes. */
export function useMyLastLeagueResult(enabled = true) {
  return useQuery({
    queryKey: leagueKeys.lastResult(),
    queryFn: getMyLastLeagueResult,
    enabled: isSupabaseConfigured && enabled,
    staleTime: 5 * 60_000,
  });
}

/**
 * Salir o volver a las ligas. Optimista sobre `optOut`; al salir la liga
 * desaparece del caché. Siempre se refresca con la respuesta del servidor.
 */
export function useSetLeagueOptOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setLeagueOptOut,
    onMutate: async (optOut: boolean) => {
      await queryClient.cancelQueries({ queryKey: leagueKeys.mine() });
      const previous = queryClient.getQueryData<MyLeague>(leagueKeys.mine());
      if (previous) {
        queryClient.setQueryData<MyLeague>(leagueKeys.mine(), {
          optOut,
          league: optOut ? null : previous.league,
        });
      }
      return { previous };
    },
    onError: (_error, _optOut, context) => {
      if (context?.previous) queryClient.setQueryData(leagueKeys.mine(), context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: leagueKeys.all });
    },
  });
}

/** Tras subir un entreno: la inscripción y los puntos de liga cambian en el servidor. */
export function invalidateLeague(queryClient: ReturnType<typeof useQueryClient>) {
  return queryClient.invalidateQueries({ queryKey: leagueKeys.all });
}
