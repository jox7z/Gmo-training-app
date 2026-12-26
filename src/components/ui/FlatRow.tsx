import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/Icon';
import { colors, spacing } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

interface Props {
  title: string;
  /** Segunda línea, bajo el título. */
  subtitle?: string;
  /** Dato a la derecha, antes de la flecha. */
  value?: string;
  /** Emblema, foto o fecha a la izquierda. */
  leading?: ReactNode;
  /** Sustituye a la flecha: por ejemplo, un botón propio. */
  trailing?: ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** Gira la flecha cuando la fila despliega contenido debajo. */
  expanded?: boolean;
  /** Línea fina superior. Se quita en la primera fila bajo un `SectionTitle`. */
  divider?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Fila plana de las pestañas: sin caja, separada por una línea fina. */
export function FlatRow({
  title,
  subtitle,
  value,
  leading,
  trailing,
  accessibilityLabel,
  accessibilityHint,
  expanded,
  divider = true,
  onPress,
  style,
}: Props) {
  return (
    <View
      style={[
        { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
        divider && { borderTopWidth: 1, borderTopColor: colors.border },
        style,
      ]}
    >
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={
          accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ')
        }
        accessibilityHint={accessibilityHint}
        accessibilityState={expanded === undefined ? undefined : { expanded }}
        onPress={onPress}
        haptic={false}
        pressScale={0.98}
        style={{
          flex: 1,
          minHeight: 56,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingVertical: subtitle || leading ? spacing.md : spacing.sm,
        }}
      >
        {leading}
        <View style={{ flex: 1 }}>
          <Text weight="semibold" numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption" tone="secondary" numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {value ? (
          <Text tone="secondary" numeric numberOfLines={1} style={{ flexShrink: 1, maxWidth: '50%' }}>
            {value}
          </Text>
        ) : null}
        {trailing ? null : (
          <View style={expanded ? { transform: [{ rotate: '90deg' }] } : undefined}>
            <Icon name="chevron-right" size={spacing.lg} color={colors.text.muted} />
          </View>
        )}
      </PressableScale>
      {/* Fuera del botón: un control no puede ir dentro de otro. */}
      {trailing}
    </View>
  );
}
