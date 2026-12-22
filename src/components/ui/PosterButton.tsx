import * as Haptics from 'expo-haptics';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors, radius } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

interface Props {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

/** Botón principal de las pantallas cartel: pastilla ancha con la letra de GMO. */
export function PosterButton({ title, onPress, disabled, accessibilityHint, style }: Props) {
  return (
    <PressableScale
      onPress={onPress}
      pressScale={0.97}
      haptic={Haptics.ImpactFeedbackStyle.Medium}
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      accessibilityState={{ disabled: Boolean(disabled) }}
      accessibilityHint={accessibilityHint}
      style={[
        {
          minHeight: 64,
          alignSelf: 'stretch',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 20,
          borderRadius: radius.pill,
          backgroundColor: colors.action.DEFAULT,
        },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      <Text
        variant="headline"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.4}
        style={{ color: colors.ink }}
      >
        {title}
      </Text>
    </PressableScale>
  );
}
