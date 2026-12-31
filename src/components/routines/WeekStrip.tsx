import { View } from 'react-native';

import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { WEEKDAYS, type WeekPlanEntry } from '@/lib/weeklyPlan';
import type { Weekday } from '@/store/routines';
import { colors, radius, spacing } from '@/theme/tokens';

const SPOKEN = {
  done: 'hecho',
  today: 'sin hacer',
  missed: 'pendiente',
  upcoming: 'previsto',
  rest: undefined,
} as const;

interface Props {
  week: WeekPlanEntry[];
  today: Date;
  selected: Weekday;
  onSelect: (weekday: Weekday) => void;
}

/** La semana en una línea: elegido en crema, hoy con la letra naranja y lo hecho con un punto. */
export function WeekStrip({ week, today, selected, onSelect }: Props) {
  const current = week.find((entry) => entry.isToday)?.weekday ?? 0;

  return (
    <View accessibilityRole="tablist" accessibilityLabel="Días de la semana" style={{ flexDirection: 'row' }}>
      {week.map(({ weekday, day, isToday, status }) => {
        const { label, short } = WEEKDAYS[weekday];
        const chosen = weekday === selected;
        const date = new Date(
          today.getFullYear(),
          today.getMonth(),
          today.getDate() + weekday - current,
        ).getDate();
        return (
          <PressableScale
            key={weekday}
            onPress={() => onSelect(weekday)}
            haptic={false}
            pressScale={0.94}
            accessibilityRole="tab"
            accessibilityState={{ selected: chosen }}
            accessibilityLabel={[
              `${label} ${date}`,
              isToday && 'hoy',
              day?.name ?? 'Descanso',
              SPOKEN[status],
            ]
              .filter(Boolean)
              .join(', ')}
            style={{ flex: 1, alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xs }}
          >
            <Text
              variant="caption"
              weight="semibold"
              tone={isToday ? 'brand' : 'muted'}
              maxFontSizeMultiplier={1.2}
            >
              {short}
            </Text>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: radius.full,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: chosen ? colors.action.DEFAULT : 'transparent',
              }}
            >
              <Text
                weight="semibold"
                numeric
                tone={chosen ? 'ink' : day ? 'primary' : 'muted'}
                maxFontSizeMultiplier={1.2}
              >
                {date}
              </Text>
            </View>
            <View
              style={{
                width: 5,
                height: 5,
                borderRadius: radius.full,
                backgroundColor: status === 'done' ? colors.primary.DEFAULT : 'transparent',
              }}
            />
          </PressableScale>
        );
      })}
    </View>
  );
}
