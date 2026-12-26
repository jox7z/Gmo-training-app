import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { localTrainingDayKey } from '@/lib/trainingCalendar';

/** Fecha actual, estable durante el día; se renueva a medianoche y al volver a la app. */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    let midnight: ReturnType<typeof setTimeout>;
    const refresh = () => {
      const now = new Date();
      setToday((previous) =>
        localTrainingDayKey(previous) === localTrainingDayKey(now) ? previous : now,
      );
      clearTimeout(midnight);
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
      midnight = setTimeout(refresh, next.getTime() - now.getTime());
    };
    refresh();
    // Los temporizadores se detienen en segundo plano.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(midnight);
      sub.remove();
    };
  }, []);
  return today;
}
