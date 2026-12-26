import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { WorkoutRow } from '@/components/profile/WorkoutRow';
import { FlatRow } from '@/components/ui/FlatRow';
import { IconButton } from '@/components/ui/IconButton';
import { SectionTitle } from '@/components/ui/PosterTitle';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { useMonthHistory } from '@/lib/queries/workouts';
import {
  buildTrainingCalendarMonth,
  canNavigateToNextTrainingMonth,
  clampTrainingMonth,
  shiftTrainingMonth,
  type TrainingCalendarDay,
} from '@/lib/trainingCalendar';
import { formatWeight } from '@/lib/units';
import { formatTrainingTime, workoutSeconds } from '@/lib/weeklyActivity';
import { bestSet } from '@/lib/workoutHistory';
import type { Unit } from '@/store/app';
import type { Workout } from '@/store/workouts';
import { colors, radius, spacing } from '@/theme/tokens';

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;

interface Props {
  today: Date;
  unit: Unit;
  onOpenWorkout: (workout: Workout) => void;
}

/** Mes con los días entrenados; al tocar uno, sus entrenos salen debajo. */
export function MonthlyTrainingCalendar({ today, unit, onOpenWorkout }: Props) {
  const [month, setMonth] = useState(() => clampTrainingMonth(new Date()));
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const { history, isLoading, isError, retry } = useMonthHistory(month);

  const calendar = useMemo(
    () => buildTrainingCalendarMonth(history, month, endOfDay(today)),
    [history, month, today],
  );
  const weeks = Array.from({ length: 6 }, (_, row) => calendar.days.slice(row * 7, row * 7 + 7))
    // La sexta semana suele ser entera del mes siguiente.
    .filter((week) => week.some((day) => day.inMonth));
  const selected =
    calendar.days.find((day) => day.inMonth && day.key === selectedKey && day.workoutCount > 0) ?? null;
  const seconds = calendar.days
    .filter((day) => day.inMonth)
    .flatMap((day) => day.workouts)
    .reduce((total, workout) => total + workoutSeconds(workout), 0);

  const shift = (delta: number) => {
    setMonth((current) => shiftTrainingMonth(current, delta));
    setSelectedKey(null);
  };

  const summary = isLoading
    ? 'Cargando…'
    : calendar.workoutCount === 0
      ? isError
        ? ''
        : 'Sin entrenos'
      : `${calendar.workoutCount} ${calendar.workoutCount === 1 ? 'entreno' : 'entrenos'} · ${formatTrainingTime(seconds)}`;

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={styles.header}>
        <IconButton
          name="chevron-left"
          accessibilityLabel="Mes anterior"
          onPress={() => shift(-1)}
          haptic={false}
          style={styles.arrow}
        />
        <View accessible accessibilityLiveRegion="polite" style={styles.month}>
          <Text variant="headline" style={{ fontSize: 17, lineHeight: 24 }}>
            {formatMonth(calendar.anchor)}
          </Text>
          <Text variant="caption" tone="secondary" numeric>{summary}</Text>
        </View>
        <IconButton
          name="chevron-right"
          accessibilityLabel="Mes siguiente"
          onPress={() => shift(1)}
          disabled={!canNavigateToNextTrainingMonth(month)}
          haptic={false}
          style={styles.arrow}
        />
      </View>

      <View style={{ gap: spacing.xs }}>
        <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {WEEKDAYS.map((weekday) => (
            <Text key={weekday} variant="caption" tone="muted" style={styles.weekday}>
              {weekday}
            </Text>
          ))}
        </View>
        {weeks.map((week) => (
          <View key={week[0].key} style={styles.week}>
            {week.map((day) => (
              <CalendarDay
                key={day.key}
                day={day}
                selected={day.key === selected?.key}
                onPress={() => setSelectedKey(day.key === selectedKey ? null : day.key)}
              />
            ))}
          </View>
        ))}
      </View>

      {isError ? (
        <FlatRow title="No se pudo cargar este mes" value="Reintentar" onPress={() => void retry()} />
      ) : selected ? (
        <View>
          <SectionTitle style={{ borderBottomWidth: 0 }}>{formatDay(selected.date)}</SectionTitle>
          {selected.workouts.map((workout) => (
            <View key={workout.id}>
              <WorkoutRow workout={workout} when={formatTime(workout.startedAt)} onPress={onOpenWorkout} />
              <Exercises workout={workout} unit={unit} />
            </View>
          ))}
        </View>
      ) : calendar.workoutCount > 0 ? (
        <Text tone="secondary" style={{ textAlign: 'center' }}>
          Toca un día marcado para ver su entreno.
        </Text>
      ) : null}
    </View>
  );
}

function Exercises({ workout, unit }: { workout: Workout; unit: Unit }) {
  return (
    <View style={styles.exercises}>
      {workout.exercises.map((exercise) => {
        const best = bestSet(exercise);
        if (!best) return null;
        const load =
          best.weightKg > 0 ? `${formatWeight(best.weightKg, unit)} × ${best.reps}` : `${best.reps} reps`;
        return (
          <View
            key={exercise.id}
            accessible
            accessibilityLabel={`${exercise.exerciseName}, mejor serie ${load}`}
            style={styles.exercise}
          >
            <Text tone="secondary" style={{ flex: 1 }}>{exercise.exerciseName}</Text>
            <Text numeric>{load}</Text>
          </View>
        );
      })}
    </View>
  );
}

function CalendarDay({
  day,
  selected,
  onPress,
}: {
  day: TrainingCalendarDay;
  selected: boolean;
  onPress: () => void;
}) {
  if (!day.inMonth) return <View style={styles.day} />;
  const trained = day.workoutCount > 0;
  const count = `${day.workoutCount} ${day.workoutCount === 1 ? 'entreno' : 'entrenos'}`;

  return (
    <PressableScale
      accessibilityRole={trained ? 'button' : 'text'}
      accessibilityLabel={`${formatDay(day.date)}${day.isToday ? ', hoy' : ''}, ${trained ? count : 'sin entrenos'}`}
      accessibilityHint={trained ? 'Muestra lo que entrenaste ese día' : undefined}
      accessibilityState={trained ? { selected } : undefined}
      onPress={onPress}
      disabled={!trained}
      haptic={false}
      pressScale={0.94}
      style={[
        styles.day,
        { backgroundColor: trained ? colors.heat[2] : colors.bg.card },
        day.isFuture && { backgroundColor: 'transparent' },
        day.isToday && { borderWidth: 1, borderColor: colors.text.primary },
        selected && { backgroundColor: colors.action.DEFAULT },
      ]}
    >
      <Text
        numeric
        maxFontSizeMultiplier={1.4}
        weight={trained ? 'bold' : 'regular'}
        tone={selected ? 'ink' : trained ? 'primary' : 'muted'}
      >
        {day.dayOfMonth}
      </Text>
    </PressableScale>
  );
}

/** `today` puede ser de hace horas: así entra también lo que se acaba de terminar. */
function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59);
}

function formatMonth(date: Date): string {
  const label = date.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(' de ', ' ');
  return label.charAt(0).toLocaleUpperCase('es') + label.slice(1);
}

function formatDay(date: Date): string {
  const label = date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
  return label.charAt(0).toLocaleUpperCase('es') + label.slice(1);
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  month: { flex: 1, alignItems: 'center' },
  arrow: { width: 44, height: 44 },
  week: { flexDirection: 'row', gap: spacing.xs },
  weekday: { flex: 1, textAlign: 'center' },
  day: {
    flex: 1,
    minHeight: 44,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  exercises: { gap: spacing.sm, paddingBottom: spacing.lg },
  exercise: { flexDirection: 'row', gap: spacing.md },
});
