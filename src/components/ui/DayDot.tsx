import { View } from 'react-native';

import type { HomeDayStatus } from '@/lib/homeToday';
import { colors, radius } from '@/theme/tokens';
import { Text } from './Text';

const DOT_STYLE: Record<HomeDayStatus, { fill: string; border: string; ink: string }> = {
  trained: { fill: colors.primary.DEFAULT, border: colors.primary.DEFAULT, ink: colors.ink },
  today: { fill: colors.text.primary, border: colors.text.primary, ink: colors.ink },
  planned: { fill: 'transparent', border: colors.primary.DEFAULT, ink: colors.text.primary },
  free: { fill: colors.bg.raised, border: colors.bg.raised, ink: colors.text.secondary },
};

/** Un día de la semana. Sin `label` es decorativo: la fila que lo contiene ya lo cuenta. */
export function DayDot({
  short,
  status,
  label,
  size = 42,
}: {
  short: string;
  status: HomeDayStatus;
  label?: string;
  size?: number;
}) {
  const tone = DOT_STYLE[status];
  return (
    <View
      accessible={Boolean(label)}
      accessibilityLabel={label}
      style={{
        width: size,
        height: size,
        borderRadius: radius.full,
        borderWidth: 2,
        borderColor: tone.border,
        backgroundColor: tone.fill,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text weight="bold" maxFontSizeMultiplier={1.2} style={{ color: tone.ink }}>
        {short}
      </Text>
    </View>
  );
}
