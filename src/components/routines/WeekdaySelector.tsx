import { View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { toggleWeekday, WEEKDAYS } from '@/lib/weeklyPlan';
import type { RoutineDay } from '@/store/routines';
import { colors, radius, spacing } from '@/theme/tokens';

interface Props {
  days: RoutineDay[];
  /** Sesión a la que se le marcan los días. */
  dayId: string;
  onChange: (days: RoutineDay[]) => void;
}

/** Siete días para marcar en cuáles toca una sesión; se pueden elegir varios. */
export function WeekdaySelector({ days, dayId, onChange }: Props) {
  const session = days.find((day) => day.id === dayId);
  return (
    <View style={{ flexDirection: 'row', gap: spacing.xs }}>
      {WEEKDAYS.map(({ value, label, short }) => {
        const selected = session?.weekdays?.includes(value) ?? false;
        const owner = selected ? undefined : days.find((day) => day.weekdays?.includes(value));
        return (
          <PressableScale
            key={value}
            accessibilityRole="checkbox"
            accessibilityLabel={`${session?.name}, ${label}${owner ? `, ahora es de ${owner.name}` : ''}`}
            accessibilityHint={owner ? `Pasa el ${label.toLowerCase()} a ${session?.name}` : undefined}
            accessibilityState={{ checked: selected }}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange(toggleWeekday(days, dayId, value));
            }}
            haptic={false}
            pressScale={0.95}
            style={{
              flex: 1,
              minHeight: 44,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.sm,
              borderWidth: 1,
              borderColor: selected ? colors.action.DEFAULT : colors.border,
              backgroundColor: selected
                ? colors.action.DEFAULT
                : owner
                  ? colors.bg.raised
                  : 'transparent',
            }}
          >
            <Text
              weight="bold"
              maxFontSizeMultiplier={1.4}
              tone={selected ? 'ink' : owner ? 'secondary' : 'muted'}
            >
              {short}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
