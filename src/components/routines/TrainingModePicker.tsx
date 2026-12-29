import { useState } from 'react';
import { View } from 'react-native';

import { SessionWeekPlanner } from '@/components/routines/SessionWeekPlanner';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { hasFixedDays, spreadWeekdays } from '@/lib/weeklyPlan';
import type { Routine, RoutineDay } from '@/store/routines';
import { colors, radius, spacing } from '@/theme/tokens';

interface Props {
  days: RoutineDay[];
  /** Meta semanal: con ella se proponen los primeros días. */
  perWeek: number;
  /** Días que tenía antes de ir en orden. */
  lastWeekdays?: Routine['lastWeekdays'];
  /** `ready` es falso con "Días fijos" y ninguno marcado. */
  onChange: (days: RoutineDay[], ready: boolean) => void;
}

const planned = (days: readonly RoutineDay[]) => days.some((day) => day.weekdays);

/** En orden (sin días) o con días fijos. Volver a días fijos recupera lo marcado. */
export function TrainingModePicker({ days, perWeek, lastWeekdays, onChange }: Props) {
  const [fixed, setFixed] = useState(() => hasFixedDays(days));
  const [marked, setMarked] = useState(() => {
    if (planned(days)) return days;
    const remembered = days.map((day) => ({ ...day, weekdays: lastWeekdays?.[day.id] }));
    return planned(remembered) ? remembered : spreadWeekdays(days, perWeek);
  });

  const choose = (next: boolean) => {
    if (next === fixed) return;
    setFixed(next);
    if (next) onChange(marked, planned(marked));
    else onChange(days.map((day) => ({ ...day, weekdays: undefined })), true);
  };

  return (
    <View accessibilityRole="radiogroup" style={{ gap: spacing.md }}>
      <Option
        title="En orden"
        text={
          days.length > 1
            ? `Después de ${days[0].name} toca ${days[1].name}, entrenes el día que entrenes.`
            : 'Entrenas cuando puedas, sin días pendientes.'
        }
        selected={!fixed}
        onPress={() => choose(false)}
      />
      <Option
        title="Días fijos"
        text="Cada sesión tiene sus días. Para quien va siempre los mismos."
        selected={fixed}
        onPress={() => choose(true)}
      />
      {fixed ? (
        <SessionWeekPlanner
          days={days}
          onChange={(next) => {
            setMarked(next);
            onChange(next, planned(next));
          }}
        />
      ) : null}
      {fixed && !planned(days) ? (
        <Text variant="caption" tone="brand">Marca al menos un día o elige “En orden”.</Text>
      ) : null}
    </View>
  );
}

function Option({
  title,
  text,
  selected,
  onPress,
}: {
  title: string;
  text: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityLabel={`${title}. ${text}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      haptic={false}
      pressScale={0.98}
      style={{
        flexDirection: 'row',
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: selected ? colors.action.DEFAULT : colors.border,
        backgroundColor: colors.bg.card,
      }}
    >
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text weight="bold">{title}</Text>
        <Text variant="caption" tone="secondary">{text}</Text>
      </View>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: radius.full,
          borderWidth: selected ? 7 : 2,
          borderColor: selected ? colors.action.DEFAULT : colors.borderStrong,
        }}
      />
    </PressableScale>
  );
}
