import {
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Icon, type IconName } from '@/components/Icon';
import { colors, radius, spacing } from '@/theme/tokens';
import { PressableScale } from './PressableScale';

type IconButtonVariant = 'ghost' | 'surface' | 'primary';
type IconButtonSize = 'sm' | 'md' | 'lg';

export interface IconButtonProps {
  name: IconName;
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: (event: GestureResponderEvent) => void;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  selected?: boolean;
  disabled?: boolean;
  filled?: boolean;
  iconColor?: string;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const sizeMap: Record<IconButtonSize, { button: number; icon: number }> = {
  sm: {
    button: spacing['2xl'] + spacing.sm,
    icon: spacing.lg,
  },
  md: {
    button: spacing['3xl'],
    icon: spacing.lg + spacing.xs,
  },
  lg: {
    button: spacing['3xl'] + spacing.sm,
    icon: spacing.xl,
  },
};

export function IconButton({
  name,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  variant = 'ghost',
  size = 'md',
  selected = false,
  disabled = false,
  filled = false,
  iconColor,
  haptic = true,
  style,
  testID,
}: IconButtonProps) {
  const dimensions = sizeMap[size];
  const foreground =
    iconColor ??
    (variant === 'primary'
      ? colors.ink
      : selected
        ? colors.text.primary
        : colors.text.secondary);

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, selected }}
      onPress={onPress}
      disabled={disabled}
      haptic={haptic ? Haptics.ImpactFeedbackStyle.Light : false}
      hitSlop={spacing.sm}
      pressScale={0.9}
      testID={testID}
      style={[
        styles.base,
        {
          width: dimensions.button,
          height: dimensions.button,
        },
        variant === 'surface' && styles.surface,
        variant === 'primary' && styles.primary,
        selected && variant !== 'primary' && styles.selected,
        style,
      ]}
    >
      {/* La opacidad animada de PressableScale pisaría esta en el contenedor. */}
      <View style={disabled && styles.disabled}>
        <Icon
          name={name}
          size={dimensions.icon}
          color={foreground}
          filled={filled || selected}
        />
      </View>
    </PressableScale>
  );
}

const styles = {
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  surface: {
    backgroundColor: colors.bg.elevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  primary: {
    backgroundColor: colors.action.DEFAULT,
  },
  selected: {
    backgroundColor: colors.bg.raised,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  disabled: {
    opacity: 0.45,
  },
} satisfies Record<string, ViewStyle>;
