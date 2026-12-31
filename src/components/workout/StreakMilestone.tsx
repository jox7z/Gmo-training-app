import { useEffect } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GmoCharacter } from '@/components/GmoCharacter';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import { PosterButton } from '@/components/ui/PosterButton';
import { Text } from '@/components/ui/Text';
import { gmoGainsForStreak, gmoLine } from '@/lib/gmoScenes';
import { colors, spacing } from '@/theme/tokens';

/** Hito de racha: a las 4, 8 y 12 semanas a GMO le crecen los brazos. Una vez por hito. */
export function StreakMilestone({ weeks, onDone }: { weeks: number; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  // Atrás en Android es "Seguir": cerrar aquí se saltaría el resumen.
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onDone();
      return true;
    });
    return () => back.remove();
  }, [onDone]);
  const accessories = useGmoAccessories();
  const phrase = gmoLine('gains', gmoGainsForStreak(weeks) - 1);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg.base,
        paddingTop: insets.top,
        paddingBottom: insets.bottom + spacing.xl,
        paddingHorizontal: spacing.xl,
      }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        <GmoCharacter scene="gains" gains={gmoGainsForStreak(weeks)} size={240} accessories={accessories} />
        <View accessible accessibilityRole="header" accessibilityLabel={`${weeks} semanas seguidas`} style={{ alignItems: 'center' }}>
          <Text
            variant="metricLg"
            tone="brand"
            maxFontSizeMultiplier={1.2}
            style={{ fontSize: 64, lineHeight: 80, marginTop: spacing.lg }}
          >
            {weeks}
          </Text>
          <Text variant="title" weight="black" maxFontSizeMultiplier={1.2} style={{ textAlign: 'center' }}>
            semanas seguidas
          </Text>
        </View>
        <Text
          tone="secondary"
          accessibilityLabel={`GMO dice: ${phrase}`}
          style={{ textAlign: 'center', marginVertical: spacing.lg }}
        >
          {phrase}
        </Text>
      </ScrollView>
      <PosterButton title="Seguir" onPress={onDone} />
    </View>
  );
}
