import { View } from 'react-native';

import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { WEEKDAYS } from '@/lib/weeklyPlan';
import type { RoutineDay, Weekday } from '@/store/routines';
import { colors, radius, spacing } from '@/theme/tokens';

interface Props {
  days: RoutineDay[];
  activeDayId: string;
  onChange: (weekday: Weekday | undefined) => void;
}

/** Fija el día activo a un día de la semana; tocar el elegido lo libera. */
export function WeekdaySelector({ days, activeDayId, onChange }: Props) {
  const current = days.find((day) => day.id === activeDayId)?.weekday;
  return (
    <View>
      <Text variant="label" tone="muted">Día de la semana</Text>
      <View style={{ flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm }}>
        {WEEKDAYS.map(({ value, label, short }) => {
          const selected = value === current;
          const owner = days.find((day) => day.weekday === value && day.id !== activeDayId);
          return (
            <PressableScale
              key={value}
              accessibilityRole="button"
              accessibilityLabel={owner ? `${label}, ocupado por ${owner.name}` : label}
              accessibilityHint={owner ? 'Intercambia los dos días' : undefined}
              accessibilityState={{ selected }}
              onPress={() => onChange(selected ? undefined : value)}
              pressScale={0.95}
              style={{
                flex: 1,
                minHeight: 44,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: selected ? colors.primary.DEFAULT : colors.border,
                backgroundColor: selected
                  ? colors.primary.DEFAULT
                  : owner
                  ? colors.bg.elevated
                  : 'transparent',
              }}
            >
              <Text weight="bold" tone={selected ? 'primary' : owner ? 'secondary' : 'muted'}>
                {short}
              </Text>
            </PressableScale>
          );
        })}
      </View>
      <Text variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
        Si eliges un día ocupado, se intercambian.
      </Text>
    </View>
  );
}
