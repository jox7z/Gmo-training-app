import { create } from 'zustand';

import type { SetRecord } from '@/lib/workoutCompare';

export interface LivePr {
  setId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  record: SetRecord;
}

/**
 * Lo que la sesión abierta debe recordar al minimizar y no pinta nada: no necesita avisar
 * a React. Los ids de serie son únicos, así que no se mezclan entre entrenos.
 */
export const workoutSession = {
  /** Series tocadas a mano: arrastrar el peso no las pisa. */
  editedSets: new Set<string>(),
  /** Series cuyo peso puso el usuario hoy, o heredó de una así: solo esas lo arrastran. */
  carryingSets: new Set<string>(),
  /** Serie en curso. Sin hora de inicio no se mide: se dejó a medias o se pasó a la lista. */
  openSet: null as { id: string; startedAt: number | null } | null,
  clear() {
    this.editedSets.clear();
    this.carryingSets.clear();
    this.openSet = null;
  },
};

interface WorkoutScreenState {
  /** La pantalla de entrenar está montada, a la vista o debajo de otra. */
  open: boolean;
  /** ±15 s del descanso en marcha, identificado por su inicio. Sobrevive a minimizar. */
  adjusted: { startedAt: number; seconds: number } | null;
  /** Ejercicio en el que se estaba, para volver a él aunque no tenga series hechas. */
  lastExerciseEntryId: string | null;
  /** Último récord y si su celebración ya se vio. Vale solo para su descanso. */
  livePr: LivePr | null;
  celebrated: boolean;
  setLivePr: (livePr: LivePr | null) => void;
  endCelebration: () => void;
  setOpen: (open: boolean) => void;
  setLastExercise: (entryId: string) => void;
  setAdjusted: (adjusted: WorkoutScreenState['adjusted']) => void;
}

/** Lo que comparten la pantalla de entrenar y la barra del entreno minimizado. No se guarda. */
export const useWorkoutScreen = create<WorkoutScreenState>((set) => ({
  open: false,
  adjusted: null,
  lastExerciseEntryId: null,
  livePr: null,
  celebrated: false,
  setLivePr: (livePr) => set({ livePr, celebrated: false }),
  endCelebration: () => set({ celebrated: true }),
  setOpen: (open) => set({ open }),
  setLastExercise: (lastExerciseEntryId) => set({ lastExerciseEntryId }),
  setAdjusted: (adjusted) => set({ adjusted }),
}));
