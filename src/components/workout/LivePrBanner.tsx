import { useEffect } from 'react';
import { View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated from 'react-native-reanimated';

import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { formatWeight } from '@/lib/units';
import type { SetRecord } from '@/lib/workoutCompare';
import type { Unit } from '@/store/app';
import { colors, radius, spacing } from '@/theme/tokens';
import { enter, exit } from '@/theme/motion';

interface Props {
  exerciseName: string;
  weightKg: number;
  reps: number;
  record: SetRecord;
  unit: Unit;
  onDismiss: () => void;
}

export function recordTitle(record: SetRecord): string {
  return record.kind === 'weight' ? 'Récord de peso' : 'Récord de repeticiones';
}

/** "62.5 kg × 8"; sin peso, solo las repeticiones. */
export function recordSet(weightKg: number, reps: number, unit: Unit): string {
  return weightKg > 0 ? `${formatWeight(weightKg, unit)} × ${reps}` : `${reps} reps`;
}

export function recordGain(record: SetRecord, unit: Unit): string {
  return record.kind === 'weight'
    ? `+${formatWeight(record.gain, unit)}`
    : `+${record.gain} ${record.gain === 1 ? 'rep' : 'reps'}`;
}

export function LivePrBanner({
  exerciseName,
  weightKg,
  reps,
  record,
  unit,
  onDismiss,
}: Props) {
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);

  return (
    <Animated.View
      entering={enter()}
      exiting={exit()}
      style={{
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: colors.metal.gold.DEFAULT,
        backgroundColor: colors.bg.elevated,
      }}
    >
      <PressableScale
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel={`Cerrar aviso de récord personal en ${exerciseName}`}
        accessibilityHint="Oculta este aviso"
        haptic={Haptics.ImpactFeedbackStyle.Light}
        pressScale={0.98}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          padding: spacing.md,
          borderRadius: radius.sm,
        }}
      >
        <View
          style={{
            width: spacing['3xl'],
            height: spacing['3xl'],
            borderRadius: radius.sm,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary.muted,
          }}
        >
          <Icon name="trophy" size={24} color={colors.metal.gold.DEFAULT} />
        </View>

        <View style={{ flex: 1 }}>
          <Text
            variant="label"
            weight="bold"
            style={{ color: colors.metal.gold.DEFAULT }}
          >
            {recordTitle(record)}
          </Text>
          <Text weight="bold" numberOfLines={1}>
            {exerciseName}
          </Text>
          <Text variant="caption" tone="secondary" numeric>
            {recordSet(weightKg, reps, unit)} · {recordGain(record, unit)}
          </Text>
        </View>

        <Text variant="caption" tone="muted">
          Cerrar
        </Text>
      </PressableScale>
    </Animated.View>
  );
}
