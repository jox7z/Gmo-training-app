import { View } from 'react-native';

import { spacing } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

/** Opciones en texto, sin caja: la activa en crema y las demás apagadas. */
export function TextTabs<T extends string>({
  options,
  value,
  onValueChange,
  accessibilityLabel,
}: {
  options: readonly { value: T; label: string; disabled?: boolean }[];
  value: T;
  onValueChange: (value: T) => void;
  accessibilityLabel: string;
}) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={{ flexDirection: 'row', columnGap: spacing.lg }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressableScale
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected, disabled: Boolean(option.disabled) }}
            disabled={option.disabled}
            onPress={() => onValueChange(option.value)}
            haptic={false}
            pressScale={0.96}
            hitSlop={{ left: spacing.xs, right: spacing.xs }}
            style={{
              minHeight: 44,
              justifyContent: 'center',
              opacity: option.disabled ? 0.4 : 1,
            }}
          >
            <Text variant="caption" weight="semibold" tone={selected ? 'primary' : 'muted'}>
              {option.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
