import { FlatRow } from '@/components/ui/FlatRow';
import { formatTrainingTime, workoutSeconds } from '@/lib/weeklyActivity';
import { workingSets, workoutTitle } from '@/lib/workoutHistory';
import type { Workout } from '@/store/workouts';

interface Props {
  workout: Workout;
  /** Día ("Ayer") u hora, según dónde se muestre. */
  when: string;
  divider?: boolean;
  onPress: (workout: Workout) => void;
}

/** Sesión terminada en una fila; al tocarla se ven sus resultados. */
export function WorkoutRow({ workout, when, divider, onPress }: Props) {
  const sets = workingSets(workout);
  return (
    <FlatRow
      title={workoutTitle(workout)}
      subtitle={`${formatTrainingTime(workoutSeconds(workout))} · ${sets} ${sets === 1 ? 'serie' : 'series'}`}
      value={when}
      divider={divider}
      accessibilityHint="Muestra los resultados completos"
      onPress={() => onPress(workout)}
    />
  );
}
