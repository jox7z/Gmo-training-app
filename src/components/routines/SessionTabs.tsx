import { ScrollView } from 'react-native';

import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import type { RoutineDay } from '@/store/routines';
import { spacing } from '@/theme/tokens';

/** Sesiones de una rutina en orden, empezando por la que toca. Sin caja ni subrayado. */
export function SessionTabs({
  days,
  selected,
  onSelect,
}: {
  days: readonly RoutineDay[];
  selected: string;
  onSelect: (dayId: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      accessibilityLabel="Sesiones de la rutina"
      style={{ marginHorizontal: -spacing.lg, flexGrow: 0 }}
      contentContainerStyle={{ gap: spacing.xl, paddingHorizontal: spacing.lg }}
    >
      {days.map((day) => (
        <PressableScale
          key={day.id}
          onPress={() => onSelect(day.id)}
          haptic={false}
          pressScale={0.96}
          accessibilityRole="tab"
          accessibilityLabel={day.name}
          accessibilityState={{ selected: day.id === selected }}
          style={{ minHeight: 44, maxWidth: 220, justifyContent: 'center' }}
        >
          <Text weight="semibold" numberOfLines={1} tone={day.id === selected ? 'primary' : 'muted'}>
            {day.name}
          </Text>
        </PressableScale>
      ))}
    </ScrollView>
  );
}
