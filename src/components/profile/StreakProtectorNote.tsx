import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/ui/Text';
import { WEEKS_PER_STREAK_PROTECTOR } from '@/lib/weeklyStreak';

/**
 * Protectores de racha disponibles + cómo se ganan. Solo presentación: el valor
 * llega derivado de `weeklyTrainingProgress` vía `useAppStore`.
 */
export function StreakProtectorNote({
  protectorsAvailable,
  style,
}: {
  protectorsAvailable: number;
  style?: StyleProp<ViewStyle>;
}) {
  const info = `Se gana cada ${WEEKS_PER_STREAK_PROTECTOR} semanas seguidas cumpliendo tu meta y salva una semana fallada.`;

  return (
    <View
      accessible
      accessibilityLabel={`Protector de racha: ${protectorsAvailable}. ${info}`}
      style={[{ gap: 2 }, style]}
    >
      <Text variant="caption" tone="secondary" weight="bold">
        Protector de racha: {protectorsAvailable}
      </Text>
      <Text variant="caption" tone="muted">
        {info}
      </Text>
    </View>
  );
}
