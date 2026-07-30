import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { localTrainingDayKey } from '@/lib/trainingCalendar';

/** Fecha actual, estable durante el día; se renueva al volver a la app. */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const now = new Date();
      setToday((previous) =>
        localTrainingDayKey(previous) === localTrainingDayKey(now) ? previous : now,
      );
    });
    return () => sub.remove();
  }, []);
  return today;
}
