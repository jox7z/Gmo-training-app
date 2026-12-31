import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { GmoCharacter } from '@/components/GmoCharacter';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import { Text } from '@/components/ui/Text';
import { gmoGainsForStreak } from '@/lib/gmoScenes';
import { useAppStore } from '@/store/app';
import { duration } from '@/theme/motion';
import { colors, spacing } from '@/theme/tokens';

/** Lo que tarda GMO en chocar el puño. */
const VISIBLE_MS = 2200;

export interface FinishedExercise {
  name: string;
  done: number;
  total: number;
}

/**
 * GMO entre un ejercicio y el siguiente, nunca encima de la tarea: el descanso ya corre
 * debajo y un toque lo quita. El lector de pantalla solo oye el aviso y sigue en lo suyo.
 */
export function ExerciseDone({ exercise, onDone }: { exercise: FinishedExercise; onDone: () => void }) {
  const accessories = useGmoAccessories();
  const gains = gmoGainsForStreak(useAppStore((state) => state.streakWeeks));
  const { name, done, total } = exercise;

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${name}, listo. Van ${done} de ${total}`);
    const timer = setTimeout(onDone, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [done, name, onDone, total]);

  return (
    <Animated.View
      entering={FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(duration.fast).reduceMotion(ReduceMotion.System)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg.base }]}
    >
      <Pressable
        onPress={onDone}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }}
      >
        <GmoCharacter scene="end" gains={gains} size={220} accessories={accessories} />
        <Text
          variant="title"
          weight="black"
          numberOfLines={4}
          maxFontSizeMultiplier={1.2}
          style={{ textAlign: 'center', marginTop: spacing.xl }}
        >
          {name},{'\n'}listo.
        </Text>
        <Text tone="secondary" numeric style={{ marginTop: spacing.md }}>
          Van {done} de {total}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
