import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

/** `guided`: una serie por pantalla. `list`: todos los ejercicios en una sola. */
export type WorkoutViewMode = 'guided' | 'list';

const KEY = 'gmo:workout-view:v1';

interface WorkoutViewState {
  mode: WorkoutViewMode;
  setMode: (mode: WorkoutViewMode) => void;
}

/** Cómo se ve el entreno en este teléfono: no va a la cuenta ni se borra al cerrar sesión. */
export const useWorkoutView = create<WorkoutViewState>((set) => ({
  mode: 'guided',
  setMode: (mode) => {
    changed = true;
    set({ mode });
    AsyncStorage.setItem(KEY, mode).catch((error) => {
      console.warn('[Entreno] No se pudo guardar el modo de vista.', error);
    });
  },
}));

let changed = false;

AsyncStorage.getItem(KEY)
  .then((raw) => {
    // Un cambio hecho mientras se leía manda sobre lo guardado.
    if (raw === 'list' && !changed) useWorkoutView.setState({ mode: 'list' });
  })
  .catch(() => {});
