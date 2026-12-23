import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useToday } from '@/lib/useToday';
import { formatTrainingTime, weeklyActivity } from '@/lib/weeklyActivity';
import type { Workout } from '@/store/workouts';
import { colors, radius, spacing } from '@/theme/tokens';

const BAR_AREA = 96;
const EMPTY_BAR = 3;

/** Tiempo entrenado por semana. Naranja lo pasado, crema la semana en curso. */
export function WeeklyActivityChart({
  history,
  style,
}: {
  history: readonly Workout[];
  style?: StyleProp<ViewStyle>;
}) {
  const today = useToday();
  const weeks = useMemo(() => weeklyActivity(history, today), [history, today]);
  const max = Math.max(...weeks.map((week) => week.seconds), 1);
  const current = weeks[weeks.length - 1];
  const time = formatTrainingTime(current.seconds);
  const activeWeeks = weeks.filter((week) => week.workouts > 0).length;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${time} esta semana. Entrenaste ${activeWeeks} de las últimas ${weeks.length} semanas.`}
      style={style}
    >
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: spacing.sm }}>
        <Text variant="title" weight="black">{time}</Text>
        <Text tone="secondary">esta semana</Text>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: spacing.sm,
          height: BAR_AREA,
          marginTop: spacing.md,
        }}
      >
        {weeks.map((week, index) => (
          <View
            key={week.key}
            style={{
              flex: 1,
              height: Math.max(EMPTY_BAR, (week.seconds / max) * BAR_AREA),
              borderRadius: radius.md,
              backgroundColor:
                week.seconds === 0
                  ? colors.bg.track
                  : index === weeks.length - 1
                    ? colors.action.DEFAULT
                    : colors.primary.DEFAULT,
            }}
          />
        ))}
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, height: 18 }}>
        {weeks.map((week) => (
          <View key={week.key} style={{ flex: 1 }}>
            {week.monthLabel ? (
              // Más ancha que su barra: la etiqueta sale por la derecha.
              <View style={{ position: 'absolute', left: 0, width: 40 }}>
                <Text variant="caption" tone="muted" maxFontSizeMultiplier={1.2} numberOfLines={1}>
                  {week.monthLabel}
                </Text>
              </View>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}
