import { useState } from 'react';
import { View, type HostInstance } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { RestTimerPicker } from '@/components/workout/RestTimerPicker';
import { resolveRest, restLabel } from '@/lib/restTimer';
import { useRestPreference } from '@/store/restPreference';
import type { WorkoutExercise } from '@/store/workouts';
import { colors, spacing } from '@/theme/tokens';

interface Props {
  /** Ejercicio elegido; `null` cierra la hoja. */
  exercise: WorkoutExercise | null;
  returnFocusTarget: HostInstance | number | null;
  onClose: () => void;
  onOpenDetails: () => void;
  onChangeRest: (seconds: number | undefined) => void;
  onSwap: () => void;
  onRemoveLastSet: () => void;
  onSkip: () => void;
}

/** Lo que se usa menos de cada ejercicio en el modo lista. Todo es solo por hoy. */
export function ExerciseMenuSheet({ exercise, returnFocusTarget, onClose, ...actions }: Props) {
  // Al cerrar conserva el último para que la hoja no se vacíe mientras baja.
  const [shown, setShown] = useState(exercise);
  if (exercise && exercise !== shown) setShown(exercise);

  return (
    <Sheet
      visible={exercise !== null}
      onClose={onClose}
      returnFocusTarget={returnFocusTarget}
      title={shown?.exerciseName ?? 'Ejercicio'}
      subtitle="Los cambios son solo de hoy"
      scroll
    >
      {shown ? <Options key={`${shown.id}:${exercise !== null}`} exercise={shown} {...actions} /> : null}
    </Sheet>
  );
}

function Options({
  exercise,
  onOpenDetails,
  onChangeRest,
  onSwap,
  onRemoveLastSet,
  onSkip,
}: Omit<Props, 'exercise' | 'onClose' | 'returnFocusTarget'> & { exercise: WorkoutExercise }) {
  const [restOpen, setRestOpen] = useState(false);
  const rest = resolveRest(exercise.restTimerSeconds, useRestPreference((state) => state.standard));
  const last = exercise.sets[exercise.sets.length - 1];
  const pending = exercise.sets.some((set) => !set.isCompleted);

  return (
    <View>
      <Option icon="info" label="Ver información del ejercicio" onPress={onOpenDetails} />
      <Option
        icon="clock"
        label="Tiempo de descanso"
        value={restLabel(rest)}
        expanded={restOpen}
        onPress={() => setRestOpen((open) => !open)}
      />
      {restOpen ? (
        <View style={{ paddingVertical: spacing.md }}>
          <RestTimerPicker
            value={exercise.restTimerSeconds}
            canSetStandard={false}
            onChange={onChangeRest}
          />
        </View>
      ) : null}
      {pending ? <Option icon="swap" label="Cambiar ejercicio" onPress={onSwap} /> : null}
      {exercise.sets.length > 1 && !last.isCompleted ? (
        <Option icon="trash" label="Quitar la última serie" onPress={onRemoveLastSet} />
      ) : null}
      {pending ? <Option icon="skip" label="Saltar hoy" onPress={onSkip} /> : null}
    </View>
  );
}

function Option({
  icon,
  label,
  value,
  expanded,
  onPress,
}: {
  icon: IconName;
  label: string;
  value?: string;
  expanded?: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}: ${value}` : label}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      haptic={false}
      pressScale={0.98}
      style={{
        minHeight: 54,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      <Icon name={icon} size={20} color={colors.text.secondary} />
      <Text weight="semibold" style={{ flex: 1 }}>
        {label}
      </Text>
      {value ? (
        <Text tone="secondary" numeric>
          {value}
        </Text>
      ) : null}
    </PressableScale>
  );
}
