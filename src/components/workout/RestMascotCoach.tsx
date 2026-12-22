import { View, type StyleProp, type ViewStyle } from 'react-native';

import { GmoCharacter } from '@/components/GmoCharacter';
import { Text } from '@/components/ui/Text';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import type { GmoGains } from '@/lib/gmoScenes';
import { spacing } from '@/theme/tokens';

interface RestMascotCoachProps {
  phrase: string;
  /** `record` cuando la serie recién guardada es un récord. */
  scene?: 'rest' | 'record';
  gains?: GmoGains;
  mascotSize?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * GMO durante el descanso: una animación finita y una sola frase.
 * No comunica información necesaria; el récord lo anuncia `LivePrBanner`.
 */
export function RestMascotCoach({
  phrase,
  scene = 'rest',
  gains,
  mascotSize = 120,
  style,
}: RestMascotCoachProps) {
  const accessories = useGmoAccessories();

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`GMO dice: ${phrase}`}
      style={[{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl }, style]}
    >
      <GmoCharacter scene={scene} gains={gains} size={mascotSize} accessories={accessories} />
      <Text
        variant="body"
        weight="semibold"
        tone="secondary"
        style={{ maxWidth: 280, textAlign: 'center' }}
      >
        {phrase}
      </Text>
    </View>
  );
}
