import { useMemo } from 'react';

import { accessoriesForRank, type AccessoryId } from '@/lib/gmoAccessories';
import { resolveUserRank } from '@/lib/rankMilestone';
import { useAppStore } from '@/store/app';

/** Accesorios del GMO del usuario actual, según su rango. Lista estable por rango. */
export function useGmoAccessories(): AccessoryId[] {
  const rankId = useAppStore((s) =>
    resolveUserRank(s.profile?.currentRank, s.profile?.rankPoints),
  );
  return useMemo(() => accessoriesForRank(rankId), [rankId]);
}
