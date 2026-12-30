import { nextPosition, openRest, type WorkoutPosition } from '@/lib/workoutPosition';
import { resolveRest } from '@/lib/restTimer';
import { useRestPreference } from '@/store/restPreference';
import { useWorkoutScreen } from '@/store/workoutScreen';
import { useWorkoutsStore } from '@/store/workouts';

export interface OpenRest {
  startedAt: number;
  /** Segundos elegidos, con sus ±15; sin valor, el reloj solo sube. */
  countdown: number | undefined;
  exerciseName: string;
  next: WorkoutPosition | null;
}

/** El descanso en marcha según lo guardado: vale con la pantalla de entrenar abierta o no. */
export function useOpenRest(): OpenRest | null {
  const active = useWorkoutsStore((state) => state.active);
  const standard = useRestPreference((state) => state.standard);
  const adjusted = useWorkoutScreen((state) => state.adjusted);
  const rest = active && openRest(active);
  if (!rest) return null;

  const exercise = active.exercises[rest.exIdx];
  const timer = resolveRest(exercise.restTimerSeconds, standard);
  return {
    startedAt: rest.startedAt,
    countdown:
      timer !== undefined && adjusted?.startedAt === rest.startedAt ? adjusted.seconds : timer,
    exerciseName: exercise.exerciseName,
    next: nextPosition(active, rest.exIdx, rest.setIdx),
  };
}
