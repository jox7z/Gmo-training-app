/**
 * Badge — etiqueta de estado, en texto y sin caja. Un tono = un significado; el color nunca es el
 * único portador de información, siempre acompaña a un texto legible.
 */
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { Text } from './Text';
import { colors, spacing } from '@/theme/tokens';

type Tone = 'brand' | 'accent' | 'success' | 'muted' | 'danger';

interface Props {
  label: string;
  tone?: Tone;
  /** Refuerza el estado con un glifo, para no depender solo del color. */
  icon?: IconName;
  /** Texto blanco para badges pequeños sobre superficies de color. */
  highContrast?: boolean;
  style?: StyleProp<ViewStyle>;
}

const toneMap: Record<Tone, string> = {
  brand: colors.primary.DEFAULT,
  accent: colors.primary.DEFAULT,
  success: colors.success,
  muted: colors.text.secondary,
  danger: colors.danger,
};

export function Badge({
  label,
  tone = 'muted',
  icon,
  highContrast = false,
  style,
}: Props) {
  const foreground = highContrast ? colors.text.primary : toneMap[tone];
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xs,
          alignSelf: 'flex-start',
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={spacing.md} color={foreground} /> : null}
      <Text variant="caption" weight="semibold" style={{ color: foreground }}>
        {label}
      </Text>
    </View>
  );
}
