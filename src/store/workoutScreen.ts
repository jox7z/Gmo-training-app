import { create } from 'zustand';

import type { SetRecord } from '@/lib/workoutCompare';

export interface LivePr {
  setId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  record: SetRecord;
  /** Cuándo se hizo: el aviso caduca aunque se minimice y se vuelva. */
  at: number;
}

/**
 * Lo que la sesión abierta debe recordar al minimizar y no pinta nada: no necesita avisar
 * a React. Los ids de serie son únicos, así que no se mezclan entre entrenos.
 */
export const workoutSession = {
  /** Serie en curso. Sin hora de inicio no se mide: se dejó a medias o se pasó a la lista. */
  openSet: null as { id: string; startedAt: number | null } | null,
};

interface WorkoutScreenState {
  /** La pantalla de entrenar está montada, a la vista o debajo de otra. */
  open: boolean;
  /** ±15 s del descanso en marcha, identificado por su inicio. Sobrevive a minimizar. */
  adjusted: { startedAt: number; seconds: number } | null;
  /** Ejercicio en el que se estaba, para volver a él aunque no tenga series hechas. */
  lastExerciseEntryId: string | null;
  /** Récord recién hecho, hasta que su aviso se va solo. Vale solo para su descanso. */
  livePr: LivePr | null;
  setLivePr: (livePr: LivePr | null) => void;
  clearLivePr: () => void;
  setOpen: (open: boolean) => void;
  setLastExercise: (entryId: string) => void;
  setAdjusted: (adjusted: WorkoutScreenState['adjusted']) => void;
}

/** Lo que comparten la pantalla de entrenar y el resto de la app con el entreno minimizado. No se guarda. */
export const useWorkoutScreen = create<WorkoutScreenState>((set) => ({
  open: false,
  adjusted: null,
  lastExerciseEntryId: null,
  livePr: null,
  setLivePr: (livePr) => set({ livePr }),
  clearLivePr: () => set({ livePr: null }),
  setOpen: (open) => set({ open }),
  setLastExercise: (lastExerciseEntryId) => set({ lastExerciseEntryId }),
  setAdjusted: (adjusted) => set({ adjusted }),
}));
