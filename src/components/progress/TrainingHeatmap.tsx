import { memo, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import type { HeatmapLevel, TrainingHeatmap as Heatmap } from '@/lib/trainingHeatmap';
import { colors, spacing } from '@/theme/tokens';

const GAP = 4;
const DAY_COLUMN = 18;
const MAX_CELL = 20;
const DAY_LABELS = ['L', '', 'X', '', 'V', '', 'D'] as const;

const LEVEL_COLORS: Readonly<Record<HeatmapLevel, string>> = {
  0: colors.bg.track,
  1: colors.heat[0],
  2: colors.heat[2],
  3: colors.heat[4],
  4: colors.heat[5],
};

/** Días entrenados de los últimos meses. Los cuadros son pequeños: todo el mapa es un botón. */
export const TrainingHeatmap = memo(function TrainingHeatmap({
  data,
  onPress,
  style,
}: {
  data: Heatmap;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const [width, setWidth] = useState(0);
  const columns = data.weeks.length;
  const cell = Math.min(MAX_CELL, (width - DAY_COLUMN - GAP * (columns - 1)) / columns);
  const step = cell + GAP;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Entrenaste ${data.daysTrained} ${data.daysTrained === 1 ? 'día' : 'días'} en las últimas ${columns} semanas`}
      accessibilityHint="Abre el calendario del mes para ver cada entreno"
      onPress={onPress}
      haptic={false}
      pressScale={0.99}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[{ minHeight: 160 }, style]}
    >
      {cell > 0 ? (
        <>
          <View style={{ height: 20 }}>
            {data.weeks.map((week, index) =>
              week.monthLabel ? (
                <Text
                  key={week.key}
                  variant="label"
                  tone="muted"
                  maxFontSizeMultiplier={1.2}
                  style={{ position: 'absolute', left: DAY_COLUMN + index * step }}
                >
                  {week.monthLabel}
                </Text>
              ) : null,
            )}
          </View>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ width: DAY_COLUMN }}>
              {DAY_LABELS.map((label, index) => (
                <View key={index} style={{ height: step, justifyContent: 'center', paddingBottom: GAP }}>
                  <Text variant="label" tone="muted" maxFontSizeMultiplier={1}>{label}</Text>
                </View>
              ))}
            </View>
            <Svg width={step * columns - GAP} height={step * 7 - GAP}>
              {data.weeks.map((week, column) =>
                week.days.map((day, row) => {
                  if (day.isFuture) return null;
                  const inset = day.isToday ? 1 : 0;
                  return (
                    <Rect
                      key={day.key}
                      x={column * step + inset}
                      y={row * step + inset}
                      width={cell - inset * 2}
                      height={cell - inset * 2}
                      rx={4}
                      fill={LEVEL_COLORS[day.level]}
                      stroke={day.isToday ? colors.action.DEFAULT : undefined}
                      strokeWidth={day.isToday ? 2 : 0}
                    />
                  );
                }),
              )}
            </Svg>
          </View>
          <ColorScale
            from="Menos series"
            to="Más"
            scale={Object.values(LEVEL_COLORS)}
            style={{ marginTop: spacing.md }}
          />
        </>
      ) : null}
    </PressableScale>
  );
});

export function ColorScale({
  from,
  to,
  scale,
  style,
}: {
  from: string;
  to: string;
  scale: readonly string[];
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: GAP },
        style,
      ]}
    >
      <Text variant="caption" tone="secondary" style={{ marginRight: GAP }}>{from}</Text>
      {scale.map((color) => (
        <View key={color} style={{ width: 13, height: 13, borderRadius: 3, backgroundColor: color }} />
      ))}
      <Text variant="caption" tone="secondary" style={{ marginLeft: GAP }}>{to}</Text>
    </View>
  );
}
