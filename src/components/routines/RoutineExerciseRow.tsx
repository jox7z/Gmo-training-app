import { useState } from 'react';
import { useRouter } from 'expo-router';
import { AccessibilityInfo, Platform, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { ExerciseThumb } from '@/components/ExerciseThumb';
import { IconButton } from '@/components/ui/IconButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { RestTimerPicker } from '@/components/workout/RestTimerPicker';
import { exerciseById, MUSCLE_GROUP_LABELS } from '@/data/exercises';
import type { RoutineDayExercise } from '@/store/routines';
import { resolveRest, restLabel, spokenRest } from '@/lib/restTimer';
import { useRestPreference } from '@/store/restPreference';
import { colors, fontSize, radius, spacing } from '@/theme/tokens';

const MAX_SETS = 20;

interface Props {
  exercise: RoutineDayExercise;
  onChangeSets: (sets: number) => void;
  onChangeRest: (seconds: number | undefined) => void;
  onRemove: () => void;
}

/** Ejercicio de una sesión: dibujo, nombre y series. Sin animación al cambiar de sesión. */
export function RoutineExerciseRow({ exercise, onChangeSets, onChangeRest, onRemove }: Props) {
  const router = useRouter();
  const { exerciseId, targetSets, targetRepsMin, targetRepsMax, restTimerSeconds } = exercise;
  const [restOpen, setRestOpen] = useState(false);
  const rest = resolveRest(restTimerSeconds, useRestPreference((state) => state.standard));
  const known = exerciseById(exerciseId);
  const name = known?.name ?? exerciseId;
  const detail = [known && MUSCLE_GROUP_LABELS[known.muscle], `${targetRepsMin}-${targetRepsMax} reps`]
    .filter(Boolean)
    .join(' · ');

  const changeSets = (sets: number) => {
    onChangeSets(sets);
    // La región viva del total solo existe en Android.
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(`${sets} ${sets === 1 ? 'serie' : 'series'}`);
    }
  };

  return (
    <View style={{ paddingVertical: spacing.md, borderTopWidth: 1, borderTopColor: colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <PressableScale
          accessibilityRole={known ? 'button' : 'image'}
          accessibilityLabel={known ? `Ver ${name}` : name}
          accessibilityHint={known ? 'Muestra cómo se hace y qué músculos trabaja' : undefined}
          disabled={!known}
          haptic={false}
          onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: exerciseId, from: 'editor' } })}
        >
          <ExerciseThumb exerciseId={exerciseId} size={72} transition={0} decorative />
        </PressableScale>

        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text weight="semibold" numberOfLines={2}>{name}</Text>
              <Text variant="caption" tone="muted">{detail}</Text>
            </View>
            <IconButton
              name="close"
              accessibilityLabel={`Quitar ${name}`}
              onPress={onRemove}
              haptic={false}
              iconColor={colors.text.secondary}
              style={{ width: 44, height: 44, marginRight: -spacing.md }}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xs }}>
            <SetButton
              symbol="−"
              label={`Quitar una serie de ${name}`}
              disabled={targetSets <= 1}
              onPress={() => changeSets(targetSets - 1)}
            />
            <Text
              weight="bold"
              numeric
              // Con letra muy grande, el botón de sumar se saldría de la pantalla.
              maxFontSizeMultiplier={1.3}
              accessibilityLiveRegion="polite"
              style={{ minWidth: 68, textAlign: 'center' }}
            >
              {targetSets} {targetSets === 1 ? 'serie' : 'series'}
            </Text>
            <SetButton
              symbol="+"
              label={`Agregar una serie de ${name}`}
              disabled={targetSets >= MAX_SETS}
              onPress={() => changeSets(targetSets + 1)}
            />
          </View>
        </View>
      </View>

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`Descanso de ${name}: ${spokenRest(rest ?? 0)}`}
        accessibilityState={{ expanded: restOpen }}
        onPress={() => setRestOpen((open) => !open)}
        haptic={false}
        pressScale={0.98}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 }}
      >
        <Icon name="clock" size={16} color={colors.text.secondary} />
        <Text variant="caption" tone="secondary" numeric>
          Descanso: {restLabel(rest)}
        </Text>
        <View style={{ transform: [{ rotate: restOpen ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron-right" size={14} color={colors.text.muted} />
        </View>
      </PressableScale>
      {restOpen ? <RestTimerPicker value={restTimerSeconds} onChange={onChangeRest} /> : null}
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
      <Text weight="bold" maxFontSizeMultiplier={1.3} style={{ fontSize: fontSize.lg, lineHeight: 24 }}>
        {symbol}
      </Text>
    </PressableScale>
  );
}
