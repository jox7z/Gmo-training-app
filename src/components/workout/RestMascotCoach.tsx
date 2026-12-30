import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { GmoCharacter } from '@/components/GmoCharacter';
import { Text } from '@/components/ui/Text';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import type { GmoGains } from '@/lib/gmoScenes';
import { spacing } from '@/theme/tokens';

interface RestMascotCoachProps {
  phrase: string;
  /** `record` cuando la serie recién guardada es un récord; `tank`, con la camisa enorme. */
  scene?: 'rest' | 'record' | 'tank';
  gains?: GmoGains;
  mascotSize?: number;
  play?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * GMO durante el descanso: posa, respira y vuelve a posar hasta la siguiente
 * serie, con una sola frase. Con Reducir movimiento se queda en la primera pose.
 * No comunica información necesaria; el récord lo anuncia `LivePrBanner`.
 */
export function RestMascotCoach({
  phrase,
  scene = 'rest',
  gains,
  mascotSize = 120,
  play = true,
  style,
}: RestMascotCoachProps) {
  const accessories = useGmoAccessories();
  const still = useReducedMotion();

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`GMO dice: ${phrase}`}
      style={[{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl }, style]}
    >
      <GmoCharacter
        scene={still ? scene : `${scene}Loop`}
        gains={gains}
        size={mascotSize}
        play={play}
        accessories={accessories}
      />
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
