import type { ReactNode } from 'react';
import { Text as NativeText, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, spacing } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

/** Titular de pestaña en dos colores, con el mismo tono que Inicio. */
export function PosterTitle({
  lead,
  accent,
  detail,
  actions,
  size = 30,
  lines = 1,
}: {
  lead: string;
  accent: string;
  detail?: string;
  actions?: ReactNode;
  size?: number;
  /** Los nombres largos pueden usar dos líneas. */
  lines?: number;
}) {
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Text
          variant="display"
          accessibilityRole="header"
          numberOfLines={lines}
          adjustsFontSizeToFit={lines === 1}
          maxFontSizeMultiplier={1.15}
          style={{ flex: 1, fontSize: size, lineHeight: Math.round(size * (lines === 1 ? 1.34 : 1.2)) }}
        >
          {lead ? `${lead} ` : ''}
          <NativeText style={{ color: colors.primary.DEFAULT }}>{accent}</NativeText>
        </Text>
        {actions}
      </View>
      {detail ? <Text tone="secondary">{detail}</Text> : null}
    </View>
  );
}

/** Título de sección con la línea fina que abre sus filas. */
export function SectionTitle({
  children,
  action,
  style,
}: {
  children: string;
  action?: { label: string; hint?: string; onPress: () => void };
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingBottom: spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      <Text variant="headline" accessibilityRole="header" style={{ flex: 1, fontSize: 17, lineHeight: 24 }}>
        {children}
      </Text>
      {action ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`${action.label}: ${children}`}
          accessibilityHint={action.hint}
          onPress={action.onPress}
          haptic={false}
          pressScale={0.96}
          hitSlop={{ top: spacing.md, bottom: spacing.md, left: spacing.md, right: spacing.sm }}
        >
          <Text variant="caption" weight="semibold" tone="brand">{action.label}</Text>
        </PressableScale>
      ) : null}
    </View>
  );
}
