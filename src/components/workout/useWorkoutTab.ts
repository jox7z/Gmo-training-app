import { useEffect, useState } from 'react';

import { useOpenRest, type OpenRest } from '@/components/workout/useOpenRest';
import { useWorkoutMinimized } from '@/components/workout/useWorkoutMinimized';
import { formatRest } from '@/lib/restTimer';

/** Lo que falta de descanso, o `null` si ya acabó, no tiene tiempo o no queda nada después. */
function restLeft(rest: OpenRest | null): string | null {
  if (!rest?.next || rest.countdown === undefined) return null;
  const left = rest.countdown - Math.floor((Date.now() - rest.startedAt) / 1000);
  return left > 0 ? formatRest(left) : null;
}

/**
 * Texto de la pestaña Ejercicio con un entreno minimizado: la cuenta del descanso o
 * "En curso". `null` si no hay ninguno. Solo repinta cuando el texto cambia.
 */
export function useWorkoutTab(): string | null {
  const minimized = useWorkoutMinimized();
  const rest = useOpenRest();
  const [, tick] = useState<string | null>(null);
  const label = minimized ? (restLeft(rest) ?? 'En curso') : null;
  const counting = label !== null && label !== 'En curso';

  useEffect(() => {
    if (!counting) return;
    // Nunca `null`: igual al estado inicial, no repintaría y se quedaría en "0:01".
    const timer = setInterval(() => tick(restLeft(rest) ?? 'fin'), 500);
    return () => clearInterval(timer);
    // `rest` se crea en cada render: basta con lo que lo identifica.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counting, rest?.startedAt, rest?.countdown]);

  return label;
}
