import { useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter, type Href } from 'expo-router';

import { Icon } from '@/components/Icon';
import { TimeSeriesChart } from '@/components/TimeSeriesChart';
import { WorkoutResultsModal } from '@/components/WorkoutResultsModal';
import { ExerciseProgressPicker } from '@/components/progress/ExerciseProgressPicker';
import { SectionTitle } from '@/components/ui/PosterTitle';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { TextTabs } from '@/components/ui/TextTabs';
import { exerciseById } from '@/data/exercises';
import {
  buildExercisePerformance,
  buildPerformanceTimeline,
  performanceMetricValue,
  resolvePerformanceMetric,
  type ExercisePerformance,
  type PerformanceMetric,
  type PerformanceRange,
} from '@/lib/progressInsights';
import { STRENGTH_GAIN_DAYS, strengthRecord } from '@/lib/trainingHeatmap';
import { toDisplay } from '@/lib/units';
import type { Unit } from '@/store/app';
import type { Workout } from '@/store/workouts';
import { colors, spacing } from '@/theme/tokens';

const VISIBLE_EXERCISES = 3;

const METRIC_OPTIONS: readonly { value: PerformanceMetric; label: string }[] = [
  { value: 'weight', label: 'Carga' },
  { value: 'reps', label: 'Reps' },
  { value: 'duration', label: 'Tiempo' },
];

const RANGE_OPTIONS: readonly { value: PerformanceRange; label: string }[] = [
  { value: '30d', label: '30 d' },
  { value: '90d', label: '90 d' },
  { value: 'all', label: 'Todo' },
];

/** Ejercicios más entrenados con su récord; al tocar uno se abre su gráfica debajo. */
export function StrengthSection({ history, unit }: { history: Workout[]; unit: Unit }) {
  // `undefined`: aún sin elegir (se abre el primero). `null`: todo cerrado.
  const [openId, setOpenId] = useState<string | null | undefined>(undefined);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const performance = useMemo(() => buildExercisePerformance(history), [history]);
  const rows = useMemo(() => {
    const top = [...performance]
      .sort((a, b) => b.sessions.length - a.sessions.length || b.latest.ms - a.latest.ms)
      .slice(0, VISIBLE_EXERCISES);
    const picked = performance.find((item) => item.exerciseId === pickedId);
    return picked && !top.includes(picked) ? [picked, ...top] : top;
  }, [performance, pickedId]);
  const visibleId = openId === undefined ? rows[0]?.exerciseId : openId;

  return (
    <View>
      <SectionTitle>Fuerza</SectionTitle>

      {rows.length === 0 ? (
        <Text tone="secondary" style={styles.empty}>
          Completa una serie para empezar a registrar tu rendimiento.
        </Text>
      ) : (
        rows.map((item, index) => (
          <ExerciseRow
            key={item.exerciseId}
            item={item}
            history={history}
            unit={unit}
            divider={index > 0}
            open={item.exerciseId === visibleId}
            onToggle={() =>
              setOpenId(item.exerciseId === visibleId ? null : item.exerciseId)
            }
          />
        ))
      )}

      {performance.length > VISIBLE_EXERCISES ? (
        <ExerciseProgressPicker
          items={performance}
          selectedId={visibleId ?? null}
          rowLabel="Todos los ejercicios"
          onSelect={(item) => {
            setPickedId(item.exerciseId);
            setOpenId(item.exerciseId);
          }}
        />
      ) : null}
    </View>
  );
}

function ExerciseRow({
  item,
  history,
  unit,
  divider,
  open,
  onToggle,
}: {
  item: ExercisePerformance;
  history: Workout[];
  unit: Unit;
  divider: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const { bestKg, gainKg } = useMemo(() => strengthRecord(item), [item]);
  const value =
    bestKg > 0
      ? formatMetricValue(bestKg, 'weight', unit)
      : formatMetricValue(
          Math.max(...item.sessions.map((session) => session.totalReps)),
          'reps',
          unit,
        );
  const gain = gainKg > 0 ? `+${formatMetricValue(gainKg, 'weight', unit)}` : null;

  return (
    <View style={divider && styles.divider}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${bestKg > 0 ? 'mayor carga' : 'más repeticiones en una sesión'} ${value}${
          gain ? `, ${gain} en los últimos ${STRENGTH_GAIN_DAYS} días` : ''
        }`}
        accessibilityHint={open ? 'Cierra su gráfica' : 'Muestra su gráfica'}
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        haptic={false}
        pressScale={0.98}
        style={styles.row}
      >
        <Text weight="semibold" numberOfLines={2} style={styles.name}>{item.name}</Text>
        {gain ? <Text variant="caption" tone="brand" weight="semibold" numeric>{gain}</Text> : null}
        <Text weight="bold" numeric>{value}</Text>
      </PressableScale>
      {open ? <ExerciseChart item={item} history={history} unit={unit} /> : null}
    </View>
  );
}

function ExerciseChart({
  item,
  history,
  unit,
}: {
  item: ExercisePerformance;
  history: Workout[];
  unit: Unit;
}) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [metricOverride, setMetricOverride] = useState<PerformanceMetric | null>(null);
  const [range, setRange] = useState<PerformanceRange>('90d');
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const metric = resolvePerformanceMetric(item, metricOverride);

  const chartData = useMemo(
    () =>
      buildPerformanceTimeline(item, metric, range).map((point) => ({
        id: point.workoutId,
        ms: point.ms,
        value: point.value,
      })),
    [item, metric, range],
  );
  const metricOptions = useMemo(
    () =>
      METRIC_OPTIONS.map((option) => ({
        ...option,
        disabled: !item.sessions.some(
          (session) => performanceMetricValue(session, option.value) !== null,
        ),
      })),
    [item],
  );

  return (
    <View style={styles.chart}>
      <TimeSeriesChart
        data={chartData}
        chartWidth={width - spacing.lg * 2}
        chartHeight={spacing['4xl'] * 2 + spacing['3xl']}
        formatLabel={(value) => formatMetricValue(value, metric, unit)}
        accessibilityLabel={`Evolución de ${item.name}, ${metricLabel(metric)}`}
        formatPointAccessibilityLabel={(point) =>
          `${item.name}, ${metricLabel(metric)}, ${formatMetricValue(point.value, metric, unit)}, ${formatChartDate(point.ms)}`
        }
        onPointPress={(point) => {
          const workout = history.find((entry) => entry.id === point.id);
          if (workout) setSelectedWorkout(workout);
        }}
        emptyMessage="Necesitas al menos 2 sesiones con este dato."
      />

      <View style={styles.controls}>
        <TextTabs
          options={metricOptions}
          value={metric}
          onValueChange={setMetricOverride}
          accessibilityLabel="Dato real de rendimiento"
        />
        <TextTabs
          options={RANGE_OPTIONS}
          value={range}
          onValueChange={setRange}
          accessibilityLabel="Rango de tiempo"
        />
      </View>

      {exerciseById(item.exerciseId) ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Abrir historial completo de ${item.name}`}
          accessibilityHint="Muestra información, sesiones y récords del ejercicio"
          onPress={() => router.push(`/exercise/${item.exerciseId}` as Href)}
          haptic={false}
          pressScale={0.98}
          style={styles.details}
        >
          <Text variant="caption" tone="brand" weight="semibold">Ver historial completo</Text>
          <Icon name="chevron-right" size={spacing.md} color={colors.primary.DEFAULT} />
        </PressableScale>
      ) : null}

      <WorkoutResultsModal
        visible={selectedWorkout !== null}
        workout={selectedWorkout}
        onClose={() => setSelectedWorkout(null)}
      />
    </View>
  );
}

function metricLabel(metric: PerformanceMetric): string {
  if (metric === 'weight') return 'Mayor carga completada';
  if (metric === 'reps') return 'Repeticiones totales';
  return 'Tiempo activo de las series';
}

function formatMetricValue(
  value: number,
  metric: PerformanceMetric,
  unit: Unit,
): string {
  if (metric === 'duration') return formatSeconds(value);
  if (metric === 'reps') return `${Math.round(value)} reps`;
  const converted = formatNumber(toDisplay(value, unit));
  return `${converted} ${unit}`;
}

function formatSeconds(value: number): string {
  const seconds = Math.max(0, Math.round(value));
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return minutes > 0 ? `${minutes}m ${remainder}s` : `${remainder}s`;
}

function formatNumber(value: number): string {
  return value.toLocaleString('es-ES', { maximumFractionDigits: 1 });
}

function formatChartDate(ms: number): string {
  return new Date(ms).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const styles = StyleSheet.create({
  empty: {
    marginTop: spacing.lg,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  name: {
    flex: 1,
  },
  chart: {
    paddingBottom: spacing.md,
  },
  controls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: spacing.lg,
  },
  details: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
