import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

const KEY = 'gmo:mascot-workout:v1';

interface GmoPreferenceState {
  /** GMO sale mientras se entrena. Al terminar y en el resto de la app sale siempre. */
  duringWorkout: boolean;
  setDuringWorkout: (duringWorkout: boolean) => void;
}

/** Preferencia de este teléfono: no va a la cuenta ni se borra al cerrar sesión. */
export const useGmoPreference = create<GmoPreferenceState>((set) => ({
  duringWorkout: true,
  setDuringWorkout: (duringWorkout) => {
    changed = true;
    set({ duringWorkout });
    AsyncStorage.setItem(KEY, duringWorkout ? '1' : '0').catch((error) => {
      console.warn('[GMO] No se pudo guardar la preferencia.', error);
    });
  },
}));

let changed = false;

AsyncStorage.getItem(KEY)
  .then((raw) => {
    // Un cambio hecho mientras se leía manda sobre lo guardado.
    if (raw !== null && !changed) useGmoPreference.setState({ duringWorkout: raw !== '0' });
  })
  .catch(() => {});
