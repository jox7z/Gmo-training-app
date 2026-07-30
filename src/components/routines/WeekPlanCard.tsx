import { View, type ViewStyle } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { WEEKDAYS, type WeekPlanEntry, type WeekPlanStatus } from '@/lib/weeklyPlan';
import { colors, spacing } from '@/theme/tokens';

const STATUS_LABELS: Partial<Record<WeekPlanStatus, string>> = {
  done: 'Hecho',
  today: 'Hoy',
  missed: 'Pendiente',
};

interface Props {
  week: WeekPlanEntry[];
  /** false = la rutina aún no tiene días de la semana asignados. */
  planned: boolean;
  /** Con una sesión en curso no se puede empezar otra. */
  disabled: boolean;
  onStartDay: (dayId: string) => void;
  onAssign: () => void;
  style?: ViewStyle;
}

/** Semana de lunes a domingo; tocar un día lo empieza, también fuera de fecha. */
export function WeekPlanCard({ week, planned, disabled, onStartDay, onAssign, style }: Props) {
  return (
    <Card variant="section" padding="lg" style={style}>
      <Text variant="heading">Tu semana</Text>
      {!planned ? (
        <>
          <Text variant="caption" tone="secondary" style={{ marginTop: spacing.xs }}>
            Elige qué entrenas cada día. Mientras tanto, los días se alternan en orden.
          </Text>
          <Button
            title="Asignar días"
            variant="secondary"
            size="sm"
            onPress={onAssign}
            style={{ marginTop: spacing.md, alignSelf: 'flex-start' }}
          />
        </>
      ) : (
        <View style={{ marginTop: spacing.sm }}>
          {week.map((entry) => {
            const label = WEEKDAYS[entry.weekday].label;
            const name = entry.day?.name ?? 'Descanso';
            const empty = !!entry.day && entry.day.exercises.length === 0;
            const startable = !!entry.day && !empty;
            const status = empty ? 'Sin ejercicios' : STATUS_LABELS[entry.status];
            return (
              <PressableScale
                key={entry.weekday}
                disabled={disabled || !startable}
                onPress={() => entry.day && onStartDay(entry.day.id)}
                accessibilityRole={startable ? 'button' : 'text'}
                accessibilityLabel={[label, name, status].filter(Boolean).join(', ')}
                accessibilityHint={startable && !disabled ? 'Empieza este día' : undefined}
                accessibilityState={{ disabled: disabled || !startable }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  minHeight: 44,
                  paddingVertical: spacing.sm,
                  borderTopWidth: entry.weekday === 0 ? 0 : 1,
                  borderTopColor: colors.border,
                }}
              >
                <Text
                  variant="caption"
                  weight={entry.isToday ? 'bold' : 'regular'}
                  tone={entry.isToday ? 'primary' : 'muted'}
                  style={{ width: 80 }}
                >
                  {label}
                </Text>
                <Text
                  weight={entry.day ? 'semibold' : 'regular'}
                  tone={entry.day ? 'primary' : 'muted'}
                  numberOfLines={1}
                  style={{ flex: 1 }}
                >
                  {name}
                </Text>
                {status ? (
                  <Text
                    variant="caption"
                    weight="semibold"
                    tone={entry.status === 'today' && !empty ? 'brand' : 'secondary'}
                  >
                    {status}
                  </Text>
                ) : null}
              </PressableScale>
            );
          })}
        </View>
      )}
    </Card>
  );
}
