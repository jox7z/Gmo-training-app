import { useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { GmoCharacter } from '@/components/GmoCharacter';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { GMO_GAIN_WEEKS, gmoGainsForStreak, nextGmoGainWeeks } from '@/lib/gmoScenes';
import { spacing } from '@/theme/tokens';

/** Los brazos de GMO según la racha. Quieto; al tocarlo flexiona una vez. */
export function GmoGainsPanel({
  streakWeeks,
  style,
}: {
  streakWeeks: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [taps, setTaps] = useState(0);
  const gains = gmoGainsForStreak(streakWeeks);
  const next = nextGmoGainWeeks(streakWeeks);
  const level = `Brazos nivel ${gains} de ${GMO_GAIN_WEEKS.length}`;
  const goal =
    next === null ? 'Brazos al máximo' : `Siguiente nivel con ${next} semanas seguidas`;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Tus brazos de GMO. ${level}. ${goal}`}
      accessibilityHint="GMO flexiona una vez"
      onPress={() => setTaps((count) => count + 1)}
      haptic={false}
      pressScale={0.98}
      style={style}
    >
      <Card
        variant="section"
        padding="md"
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
      >
        {/* La clave reinicia la escena en cada toque. */}
        <GmoCharacter
          key={taps}
          scene={taps > 0 ? 'rest' : 'idle'}
          gains={gains}
          size={96}
          play={taps > 0}
        />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text weight="bold">Tus brazos de GMO</Text>
          <Text tone="secondary">{level}</Text>
          <Text variant="caption" tone="muted">{goal}</Text>
        </View>
      </Card>
    </PressableScale>
  );
}
