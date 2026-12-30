import { create } from 'zustand';

interface WorkoutScreenState {
  /** La pantalla de entrenar está montada, a la vista o debajo de otra. */
  open: boolean;
  /** ±15 s del descanso en marcha, identificado por su inicio. Sobrevive a minimizar. */
  adjusted: { startedAt: number; seconds: number } | null;
  /** Ejercicio en el que se estaba, para volver a él aunque no tenga series hechas. */
  lastExerciseEntryId: string | null;
  setOpen: (open: boolean) => void;
  setLastExercise: (entryId: string) => void;
  setAdjusted: (adjusted: WorkoutScreenState['adjusted']) => void;
}

/** Lo que comparten la pantalla de entrenar y la barra del entreno minimizado. No se guarda. */
export const useWorkoutScreen = create<WorkoutScreenState>((set) => ({
  open: false,
  adjusted: null,
  lastExerciseEntryId: null,
  setOpen: (open) => set({ open }),
  setLastExercise: (lastExerciseEntryId) => set({ lastExerciseEntryId }),
  setAdjusted: (adjusted) => set({ adjusted }),
}));
