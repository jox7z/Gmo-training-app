import { View } from 'react-native';

import { ExerciseThumb } from '@/components/ExerciseThumb';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { exerciseStatus } from '@/lib/workoutPosition';
import type { WorkoutExercise } from '@/store/workouts';
import { colors, spacing } from '@/theme/tokens';

interface Props {
  visible: boolean;
  exercises: WorkoutExercise[];
  currentIndex: number;
  onClose: () => void;
  /** Ir a un ejercicio; si estaba saltado, se recupera. */
  onGo: (index: number) => void;
  onToggleSkip: (index: number) => void;
}

/** Los ejercicios de hoy: ir a cualquiera o saltarlo. La rutina no cambia. */
export function WorkoutExerciseList({
  visible,
  exercises,
  currentIndex,
  onClose,
  onGo,
  onToggleSkip,
}: Props) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Ejercicios de hoy"
      subtitle="Saltar uno no cambia tu rutina"
      scroll
      maxHeightRatio={0.85}
    >
      {exercises.map((exercise, index) => {
        const status = exerciseStatus(exercise);
        const done = exercise.sets.filter((set) => set.isCompleted).length;
        const current = index === currentIndex;
        const detail =
          status === 'skipped'
            ? 'Saltado hoy'
            : status === 'done'
              ? 'Hecho'
              : `${done} de ${exercise.sets.length} series${current ? ' · ahora' : ''}`;
        return (
          <View
            key={exercise.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: colors.border,
            }}
          >
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={`${exercise.exerciseName}, ${detail}`}
              accessibilityHint={status === 'done' ? undefined : 'Va a este ejercicio'}
              accessibilityState={{ selected: current, disabled: status === 'done' }}
              disabled={status === 'done'}
              onPress={() => onGo(index)}
              haptic={false}
              pressScale={0.98}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                paddingVertical: spacing.md,
                opacity: status === 'done' ? 0.55 : 1,
              }}
            >
              <ExerciseThumb
                exerciseId={exercise.exerciseId}
                size={48}
                transition={0}
                decorative
                style={status === 'skipped' && { opacity: 0.45 }}
              />
              <View style={{ flex: 1 }}>
                <Text
                  weight={current ? 'bold' : 'semibold'}
                  tone={status === 'skipped' ? 'secondary' : 'primary'}
                  numberOfLines={2}
                >
                  {exercise.exerciseName}
                </Text>
                <Text variant="caption" tone="secondary" numeric>{detail}</Text>
              </View>
            </PressableScale>
            {status === 'done' ? null : (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`${status === 'skipped' ? 'Recuperar' : 'Saltar'} ${exercise.exerciseName}`}
                onPress={() => onToggleSkip(index)}
                haptic={false}
                pressScale={0.95}
                style={{ minHeight: 44, justifyContent: 'center', paddingLeft: spacing.sm }}
              >
                <Text weight="bold" tone={status === 'skipped' ? 'brand' : 'secondary'}>
                  {status === 'skipped' ? 'Recuperar' : 'Saltar'}
                </Text>
              </PressableScale>
            )}
          </View>
        );
      })}
    </Sheet>
  );
}
