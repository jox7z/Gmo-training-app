import { useEffect } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GmoCharacter } from '@/components/GmoCharacter';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import { Text } from '@/components/ui/Text';
import { recordGain, recordSet, recordTitle } from '@/components/workout/LivePrBanner';
import type { GmoGains } from '@/lib/gmoScenes';
import type { SetRecord } from '@/lib/workoutCompare';
import type { Unit } from '@/store/app';
import { enter, exit, spring } from '@/theme/motion';
import { colors, spacing } from '@/theme/tokens';

/** Alcanza para que GMO termine su celebración; un toque la cierra antes. */
const VISIBLE_MS = 4000;

interface Props {
  exerciseName: string;
  weightKg: number;
  reps: number;
  record: SetRecord;
  unit: Unit;
  gains: GmoGains;
  onDone: () => void;
}

/**
 * Récord a pantalla completa al guardar la serie. El descanso sigue corriendo debajo y
 * `LivePrBanner` deja el dato a la vista cuando esto se cierra.
 */
export function PrCelebration({ exerciseName, weightKg, reps, record, unit, gains, onDone }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const accessories = useGmoAccessories();
  const title = recordTitle(record);
  const mark = recordSet(weightKg, reps, unit);
  const gain = recordGain(record, unit);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${title} en ${exerciseName}: ${mark}, ${gain}`);
  }, [exerciseName, gain, mark, title]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let gone = false;
    // Con lector de pantalla no se cierra sola: da tiempo a oírla entera.
    // En web la consulta siempre responde que sí, haya o no lector.
    (Platform.OS === 'web' ? Promise.resolve(false) : AccessibilityInfo.isScreenReaderEnabled())
      .catch(() => false)
      .then((reading) => {
        if (!reading && !gone) timer = setTimeout(onDone, VISIBLE_MS);
      });
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [onDone]);

  return (
    <Animated.View
      entering={enter()}
      exiting={exit()}
      accessibilityViewIsModal
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.primary.DEFAULT }]}
    >
      <Pressable
        onPress={onDone}
        accessibilityRole="button"
        accessibilityLabel={`${title} en ${exerciseName}: ${mark}, ${gain}`}
        accessibilityHint="Cierra la celebración"
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.lg,
        }}
      >
        <Text variant="title" weight="black" tone="ink" maxFontSizeMultiplier={1.2} style={{ textAlign: 'center' }}>
          {title}
        </Text>
        <GmoCharacter
          scene="record"
          gains={gains}
          size={Math.min(260, height * 0.3)}
          accessories={accessories}
        />
        <Animated.View
          entering={ZoomIn.springify()
            .damping(spring.celebrate.damping)
            .stiffness(spring.celebrate.stiffness)
            .reduceMotion(ReduceMotion.System)}
          style={{ alignSelf: 'stretch' }}
        >
          <Text
            variant="metricLg"
            numeric
            tone="ink"
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.2}
            style={{ textAlign: 'center' }}
          >
            {gain}
          </Text>
        </Animated.View>
        <Text variant="headline" tone="ink" numberOfLines={2} style={{ textAlign: 'center' }}>
          {exerciseName}
        </Text>
        <Text weight="bold" tone="ink" numeric>
          {mark}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
