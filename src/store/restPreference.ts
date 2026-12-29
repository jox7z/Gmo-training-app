import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { DEFAULT_REST, validRestTimer } from '@/lib/restTimer';

const KEY = 'gmo:rest:v1';

interface RestPreferenceState {
  /** Descanso de los ejercicios sin tiempo propio, en segundos. 0 = sin tiempo. */
  standard: number;
  setStandard: (seconds: number) => void;
}

/** Preferencia de este teléfono: no va a la cuenta ni se borra al cerrar sesión. */
export const useRestPreference = create<RestPreferenceState>((set) => ({
  standard: DEFAULT_REST,
  setStandard: (standard) => {
    changed = true;
    set({ standard });
    AsyncStorage.setItem(KEY, String(standard)).catch((error) => {
      console.warn('[Descanso] No se pudo guardar el descanso estándar.', error);
    });
  },
}));

let changed = false;

AsyncStorage.getItem(KEY)
  .then((raw) => {
    const saved = raw === null ? undefined : validRestTimer(Number(raw));
    // Un cambio hecho mientras se leía manda sobre lo guardado.
    if (saved !== undefined && !changed) useRestPreference.setState({ standard: saved });
  })
  .catch(() => {});
