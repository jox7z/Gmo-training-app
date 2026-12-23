import * as Haptics from 'expo-haptics';
import { ActivityIndicator, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

interface Props {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  /** Cambia el título por un indicador y no acepta toques. */
  loading?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

/** Botón principal de las pantallas cartel: pastilla ancha con la letra de GMO. */
export function PosterButton({ title, onPress, disabled, loading, accessibilityHint, style }: Props) {
  return (
    <PressableScale
      onPress={onPress}
      pressScale={0.97}
      haptic={Haptics.ImpactFeedbackStyle.Medium}
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled || loading}
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }}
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
        disabled && !loading && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.ink} />
      ) : (
        <Text
          variant="headline"
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.4}
          style={{ color: colors.ink }}
        >
          {title}
        </Text>
      )}
    </PressableScale>
  );
}
