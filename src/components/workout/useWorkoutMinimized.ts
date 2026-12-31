import { useWorkoutScreen } from '@/store/workoutScreen';
import { useWorkoutsStore } from '@/store/workouts';

/** Hay un entreno abierto y su pantalla no está montada. */
export function useWorkoutMinimized(): boolean {
  const active = useWorkoutsStore((state) => state.active !== null);
  const open = useWorkoutScreen((state) => state.open);
  return active && !open;
}
