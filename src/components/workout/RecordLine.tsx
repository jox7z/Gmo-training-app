import { useEffect } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { GmoCharacter } from '@/components/GmoCharacter';
import { Icon } from '@/components/Icon';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import { Text } from '@/components/ui/Text';
import { gmoGainsForStreak } from '@/lib/gmoScenes';
import { formatWeight } from '@/lib/units';
import { useAppStore, type Unit } from '@/store/app';
import { useGmoPreference } from '@/store/gmoPreference';
import type { LivePr } from '@/store/workoutScreen';
import { duration } from '@/theme/motion';
import { colors, spacing } from '@/theme/tokens';

/** Da tiempo a que GMO termine de celebrarlo. */
const VISIBLE_MS = 5000;

interface Props {
  pr: LivePr;
  unit: Unit;
  /** En la lista es una sola línea, sin GMO. */
  compact?: boolean;
  onDone: () => void;
}

/** Aviso de récord: texto suelto, sin caja, que llega y se va solo. No hay que cerrarlo. */
export function RecordLine({ pr, unit, compact = false, onDone }: Props) {
  const accessories = useGmoAccessories();
  const gains = gmoGainsForStreak(useAppStore((state) => state.streakWeeks));
  const showGmo = useGmoPreference((state) => state.duringWorkout);
  const { kind, gain } = pr.record;
  const title = kind === 'weight' ? 'Récord de peso' : 'Récord de reps';
  const mark =
    pr.weightKg > 0 ? `${formatWeight(pr.weightKg, unit)} × ${pr.reps}` : `${pr.reps} reps`;
  const plus =
    kind === 'weight' ? `+${formatWeight(gain, unit)}` : `+${gain} ${gain === 1 ? 'rep' : 'reps'}`;

  useEffect(() => {
    const left = pr.at + VISIBLE_MS - Date.now();
    // Al volver de minimizar o cambiar de vista sigue lo que quedaba, sin repetir el anuncio.
    if (left > VISIBLE_MS - 1000) {
      AccessibilityInfo.announceForAccessibility(`${title} en ${pr.exerciseName}: ${mark}, ${plus}`);
    }
    const timer = setTimeout(onDone, Math.max(0, left));
    return () => clearTimeout(timer);
  }, [mark, onDone, plus, pr.at, pr.exerciseName, title]);

  return (
    <Animated.View
      entering={FadeInDown.duration(duration.base).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(duration.base).reduceMotion(ReduceMotion.System)}
      accessible
      accessibilityLabel={`${title}. ${mark}, ${plus}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
    >
      {compact ? (
        <Icon name="trophy" size={22} color={colors.metal.gold.DEFAULT} />
      ) : showGmo ? (
        <GmoCharacter scene="record" gains={gains} size={84} accessories={accessories} />
      ) : null}
      <View style={compact ? { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm } : { flex: 1 }}>
        <Text weight="bold" numberOfLines={compact ? 1 : 2} style={{ color: colors.metal.gold.DEFAULT }}>
          {compact ? 'Récord' : title}
        </Text>
        <Text variant={compact ? 'body' : 'caption'} tone="secondary" numeric numberOfLines={compact ? 1 : 2}>
          {compact ? mark : `${mark} · ${plus}`}
        </Text>
      </View>
      {compact ? (
        <Text weight="bold" numeric>
          {plus}
        </Text>
      ) : null}
    </Animated.View>
  );
}
