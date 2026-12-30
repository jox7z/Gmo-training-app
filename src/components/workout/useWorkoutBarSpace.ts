import { useWorkoutScreen } from '@/store/workoutScreen';
import { useWorkoutsStore } from '@/store/workouts';
import { spacing } from '@/theme/tokens';

export const WORKOUT_BAR_HEIGHT = 60;

/** Hay un entreno abierto y su pantalla no está montada. */
export function useWorkoutMinimized(): boolean {
  const active = useWorkoutsStore((state) => state.active !== null);
  const open = useWorkoutScreen((state) => state.open);
  return active && !open;
}

/** Lo que la barra del entreno minimizado tapa por abajo; 0 si no está. */
export function useWorkoutBarSpace(): number {
  return useWorkoutMinimized() ? WORKOUT_BAR_HEIGHT + spacing.sm : 0;
}
