import { View } from 'react-native';

import { DayDot } from '@/components/ui/DayDot';
import { FlatRow } from '@/components/ui/FlatRow';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { type HomeDayStatus } from '@/lib/homeToday';
import { WEEKDAYS, type WeekPlanEntry, type WeekPlanStatus } from '@/lib/weeklyPlan';
import { spacing } from '@/theme/tokens';

const STATUS_LABELS: Partial<Record<WeekPlanStatus, string>> = {
  done: 'Hecho',
  today: 'Hoy',
  missed: 'Pendiente',
};

function dotStatus({ status, isToday }: WeekPlanEntry): HomeDayStatus {
  if (status === 'done') return 'trained';
  if (isToday) return 'today';
  return status === 'rest' ? 'free' : 'planned';
}

interface Props {
  week: WeekPlanEntry[];
  /** false = la rutina aún no tiene días de la semana asignados. */
  planned: boolean;
  /** Con una sesión en curso no se puede empezar otra. */
  disabled: boolean;
  onStartDay: (dayId: string) => void;
  onAssign: () => void;
}

/** Semana de lunes a domingo; tocar un día lo empieza, también fuera de fecha. */
export function WeekPlanList({ week, planned, disabled, onStartDay, onAssign }: Props) {
  if (!planned) {
    return (
      <FlatRow
        divider={false}
        title="Asignar días"
        subtitle="Mientras tanto se alternan en orden"
        accessibilityHint="Elige qué entrenas cada día de la semana"
        onPress={onAssign}
      />
    );
  }

  return (
    <View>
      {week.map((entry) => {
        const { label, short } = WEEKDAYS[entry.weekday];
        const name = entry.day?.name ?? 'Descanso';
        const empty = !!entry.day && entry.day.exercises.length === 0;
        const startable = !!entry.day && !empty;
        const status = empty
          ? 'Sin ejercicios'
          : (STATUS_LABELS[entry.status] ?? (entry.isToday ? 'Hoy' : undefined));
        return (
          <PressableScale
            key={entry.weekday}
            disabled={disabled || !startable}
            onPress={() => entry.day && onStartDay(entry.day.id)}
            haptic={false}
            pressScale={0.98}
            accessibilityRole={startable ? 'button' : 'text'}
            accessibilityLabel={[label, name, status].filter(Boolean).join(', ')}
            accessibilityHint={startable && !disabled ? 'Empieza este día' : undefined}
            accessibilityState={{ disabled: disabled || !startable }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.lg,
              minHeight: 52,
              paddingVertical: spacing.xs,
            }}
          >
            <DayDot short={short} status={dotStatus(entry)} size={38} />
            <Text
              weight={entry.day ? 'semibold' : 'regular'}
              tone={entry.day ? 'primary' : 'muted'}
              numberOfLines={1}
              style={{ flex: 1 }}
            >
              {name}
            </Text>
            {status ? <Text variant="caption" tone="secondary">{status}</Text> : null}
          </PressableScale>
        );
      })}
    </View>
  );
}
