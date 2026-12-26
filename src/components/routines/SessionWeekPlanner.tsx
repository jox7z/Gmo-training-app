import { View } from 'react-native';

import { WeekdaySelector } from '@/components/routines/WeekdaySelector';
import { Text } from '@/components/ui/Text';
import type { RoutineDay } from '@/store/routines';
import { colors, spacing } from '@/theme/tokens';

interface Props {
  days: RoutineDay[];
  onChange: (days: RoutineDay[]) => void;
}

/** Todas las sesiones de una rutina, cada una con los días en que toca. */
export function SessionWeekPlanner({ days, onChange }: Props) {
  return (
    <View>
      {days.map((day, index) => (
        <View
          key={day.id}
          style={{
            gap: spacing.md,
            paddingVertical: spacing.lg,
            borderTopWidth: index === 0 ? 0 : 1,
            borderTopColor: colors.border,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.md }}>
            <Text weight="bold" style={{ flex: 1 }}>{day.name}</Text>
            <Text variant="caption" tone="secondary">
              {day.weekdays ? `${day.exercises.length} ejercicios` : 'Sin días'}
            </Text>
          </View>
          <WeekdaySelector days={days} dayId={day.id} onChange={onChange} />
        </View>
      ))}
      {days.length > 1 ? (
        <Text variant="caption" tone="secondary">
          Si marcas un día que ya es de otra sesión, pasa a esta.
        </Text>
      ) : null}
    </View>
  );
}
