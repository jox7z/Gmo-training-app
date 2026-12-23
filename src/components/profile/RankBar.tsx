import { View } from 'react-native';

import { colors, radius } from '@/theme/tokens';

/** Avance hacia el siguiente rango. Decorativa: los números van en texto al lado. */
export function RankBar({ fraction, height = 8 }: { fraction: number; height?: number }) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{
        height,
        borderRadius: radius.full,
        backgroundColor: colors.bg.track,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${Math.round(Math.min(1, Math.max(0, fraction)) * 100)}%`,
          height: '100%',
          borderRadius: radius.full,
          backgroundColor: colors.primary.DEFAULT,
        }}
      />
    </View>
  );
}
