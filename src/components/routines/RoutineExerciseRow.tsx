import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { ExerciseThumb } from '@/components/ExerciseThumb';
import { IconButton } from '@/components/ui/IconButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { exerciseById } from '@/data/exercises';
import type { RoutineDayExercise } from '@/store/routines';
import { colors, radius, spacing } from '@/theme/tokens';

const MAX_SETS = 20;

interface Props {
  exercise: RoutineDayExercise;
  onChangeSets: (sets: number) => void;
  onRemove: () => void;
}

/** Ejercicio de una sesión: dibujo, nombre y series. Sin animación al cambiar de sesión. */
export function RoutineExerciseRow({ exercise, onChangeSets, onRemove }: Props) {
  const router = useRouter();
  const { exerciseId, targetSets } = exercise;
  const known = exerciseById(exerciseId);
  const name = known?.name ?? exerciseId;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.border,
      }}
    >
      <PressableScale
        accessibilityRole={known ? 'button' : 'image'}
        accessibilityLabel={known ? `Ver ${name}` : name}
        accessibilityHint={known ? 'Muestra cómo se hace y qué músculos trabaja' : undefined}
        disabled={!known}
        haptic={false}
        onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: exerciseId } })}
      >
        <ExerciseThumb exerciseId={exerciseId} size={72} transition={0} decorative />
      </PressableScale>

      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text weight="semibold" numberOfLines={2} style={{ flex: 1 }}>{name}</Text>
          <IconButton
            name="close"
            accessibilityLabel={`Quitar ${name}`}
            onPress={onRemove}
            haptic={false}
            iconColor={colors.text.secondary}
            style={{ width: 44, height: 44, marginRight: -spacing.md }}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <SetButton
            symbol="−"
            label={`Quitar una serie de ${name}`}
            disabled={targetSets <= 1}
            onPress={() => onChangeSets(targetSets - 1)}
          />
          <Text
            weight="bold"
            numeric
            accessibilityLiveRegion="polite"
            style={{ minWidth: 68, textAlign: 'center' }}
          >
            {targetSets} {targetSets === 1 ? 'serie' : 'series'}
          </Text>
          <SetButton
            symbol="+"
            label={`Agregar una serie de ${name}`}
            disabled={targetSets >= MAX_SETS}
            onPress={() => onChangeSets(targetSets + 1)}
          />
        </View>
      </View>
    </View>
  );
}

function SetButton({
  symbol,
  label,
  disabled,
  onPress,
}: {
  symbol: string;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      pressScale={0.9}
      style={[
        {
          width: 44,
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radius.full,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.bg.elevated,
        },
        disabled && { opacity: 0.4 },
      ]}
    >
      <Text weight="bold" maxFontSizeMultiplier={1.3} style={{ fontSize: 20, lineHeight: 24 }}>
        {symbol}
      </Text>
    </PressableScale>
  );
}
