import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { GmoCharacter } from '@/components/GmoCharacter';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import { Text } from '@/components/ui/Text';
import { gmoGainsForStreak } from '@/lib/gmoScenes';
import { useAppStore } from '@/store/app';
import { spacing } from '@/theme/tokens';

interface MascotStateProps {
  title: string;
  description: string;
  children?: ReactNode;
  mascotSize?: number;
  style?: StyleProp<ViewStyle>;
}

/** Estado vacío: GMO saluda una vez e invita a dar el primer paso. */
export function MascotState({
  title,
  description,
  children,
  mascotSize = 152,
  style,
}: MascotStateProps) {
  const gains = gmoGainsForStreak(useAppStore((s) => s.streakWeeks));
  const accessories = useGmoAccessories();

  return (
    <View style={[{ alignItems: 'center', gap: spacing.md }, style]}>
      <GmoCharacter scene="hello" gains={gains} size={mascotSize} accessories={accessories} />
      <Text variant="heading" weight="bold" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      <Text variant="caption" tone="secondary" style={{ textAlign: 'center' }}>
        {description}
      </Text>
      {children}
    </View>
  );
}
