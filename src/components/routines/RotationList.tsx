import { View } from 'react-native';

import { DayDot } from '@/components/ui/DayDot';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import type { RotationEntry } from '@/lib/routineSchedule';
import { daysAgoLabel } from '@/lib/weeklyActivity';
import { spacing } from '@/theme/tokens';

interface Props {
  entries: RotationEntry[];
  today: Date;
  /** Con una sesión en curso no se puede empezar otra. */
  disabled: boolean;
  onStartDay: (dayId: string) => void;
}

/** Sesiones en el orden en que vienen, con cuándo se hizo cada una. Tocar una la empieza. */
export function RotationList({ entries, today, disabled, onStartDay }: Props) {
  return (
    <View>
      {entries.map(({ day, lastAt }, index) => {
        const empty = day.exercises.length === 0;
        const isNext = index === 0 && !empty;
        const when = empty ? 'Sin ejercicios' : lastAt ? daysAgoLabel(lastAt, today) : undefined;
        return (
          <PressableScale
            key={day.id}
            disabled={disabled || empty}
            onPress={() => onStartDay(day.id)}
            haptic={false}
            pressScale={0.98}
            accessibilityRole={empty ? 'text' : 'button'}
            accessibilityLabel={[`${index + 1}, ${day.name}`, isNext && 'te toca', when]
              .filter(Boolean)
              .join(', ')}
            accessibilityHint={empty || disabled ? undefined : 'Empieza esta sesión'}
            accessibilityState={{ disabled: disabled || empty }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.lg,
              minHeight: 52,
              paddingVertical: spacing.xs,
            }}
          >
            <DayDot short={String(index + 1)} status={isNext ? 'today' : 'free'} size={38} />
            <Text
              weight="semibold"
              tone={isNext ? 'primary' : 'secondary'}
              numberOfLines={2}
              style={{ flex: 1 }}
            >
              {day.name}
            </Text>
            {when ? <Text variant="caption" tone="secondary">{when}</Text> : null}
          </PressableScale>
        );
      })}
    </View>
  );
}
