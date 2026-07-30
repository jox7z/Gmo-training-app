import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { Icon } from '@/components/Icon';
import type { SocialLayout } from '@/components/social/SocialStreamColumn';
import { Text } from '@/components/ui/Text';
import { MUSCLE_GROUP_LABELS } from '@/data/exercises';
import { exerciseImage } from '@/data/exerciseImages';
import {
  workoutPostRows,
  type WorkoutPostMetadata,
  type WorkoutPostRow,
} from '@/lib/workoutPostMetadata';
import { formatWeight, toDisplay } from '@/lib/units';
import { useAppStore } from '@/store/app';
import { colors, radius, spacing } from '@/theme/tokens';

interface Props {
  title: string;
  subtitle?: string;
  metadata: WorkoutPostMetadata;
  layout?: SocialLayout;
}

/** Resumen de una sesión: título, una línea de datos y ejercicios. Sin cajas. */
export function WorkoutShareCard({ title, subtitle, metadata, layout = 'contained' }: Props) {
  const unit = useAppStore((state) => state.profile?.unit ?? 'kg');
  const stats = [
    metadata.durationSeconds !== undefined
      ? { label: 'Tiempo', value: formatDuration(metadata.durationSeconds) }
      : null,
    metadata.workingSetCount !== undefined
      ? { label: 'Series', value: formatNumber(metadata.workingSetCount) }
      : metadata.totalReps !== undefined
        ? { label: 'Reps', value: formatNumber(metadata.totalReps) }
        : metadata.exerciseCount !== undefined
          ? { label: 'Ejercicios', value: formatNumber(metadata.exerciseCount) }
          : null,
    metadata.volumeKg !== undefined && metadata.volumeKg > 0
      ? {
          label: 'Trabajo',
          value: `${formatNumber(Math.round(toDisplay(metadata.volumeKg, unit)))} ${unit}·rep`,
        }
      : null,
    metadata.prs.length > 0
      ? { label: 'Récords', value: formatNumber(metadata.prs.length), record: true }
      : null,
  ].filter((item): item is { label: string; value: string; record?: boolean } => item !== null);
  const muscles = metadata.muscleGroups
    .slice(0, 3)
    .map((muscle) => (MUSCLE_GROUP_LABELS as Record<string, string>)[muscle] ?? muscle);
  const detail = [subtitle, ...muscles].filter(Boolean).join(' · ');
  const { rows, hidden } = workoutPostRows(metadata);

  return (
    <View style={[styles.root, layout === 'stream' && styles.streamInset]}>
      <View style={styles.heading}>
        <Text variant="heading" numberOfLines={2}>{title}</Text>
        {detail ? (
          <Text variant="caption" tone="muted" numberOfLines={2}>{detail}</Text>
        ) : null}
      </View>

      {stats.length > 0 ? (
        <View style={styles.stats}>
          {stats.map((stat) => (
            <View key={stat.label} accessible accessibilityLabel={`${stat.label}: ${stat.value}`}>
              <Text variant="caption" tone="muted">{stat.label}</Text>
              <View style={styles.statValue}>
                {stat.record ? (
                  <Icon name="trophy" size={14} color={colors.metal.gold.DEFAULT} />
                ) : null}
                <Text weight="semibold" numeric numberOfLines={1}>{stat.value}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {rows.length > 0 ? (
        <View style={styles.exercises}>
          {rows.map((row, index) => (
            <ExerciseRow key={`${row.exerciseId ?? row.name}-${index}`} row={row} unit={unit} />
          ))}
          {hidden > 0 ? (
            <Text variant="caption" tone="muted" style={styles.more}>
              y {hidden} ejercicios más
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function ExerciseRow({ row, unit }: { row: WorkoutPostRow; unit: 'kg' | 'lb' }) {
  const image = row.exerciseId ? exerciseImage(row.exerciseId) : undefined;
  return (
    <View style={styles.row}>
      <View style={styles.thumb}>
        {image ? (
          <Image source={image} contentFit="contain" accessible={false} style={styles.thumbImage} />
        ) : (
          <Icon name="dumbbell" size={16} color={colors.text.muted} />
        )}
      </View>
      <View style={styles.rowCopy}>
        <Text numberOfLines={1}>{row.name}</Text>
        {row.workingSetCount || row.pr ? (
          <View style={styles.rowMeta}>
            {row.workingSetCount ? (
              <Text variant="caption" tone="muted" numeric>
                {row.workingSetCount} {row.workingSetCount === 1 ? 'serie' : 'series'}
              </Text>
            ) : null}
            {row.pr ? (
              <Text
                variant="caption"
                weight="semibold"
                numeric
                numberOfLines={1}
                style={styles.record}
              >
                Récord: {formatWeight(row.pr.weightKg, unit)} × {row.pr.reps}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function formatDuration(value: number): string {
  const seconds = Math.max(0, Math.round(value));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${seconds}s`;
}

function formatNumber(value: number): string {
  return value.toLocaleString('es-ES', { maximumFractionDigits: 1 });
}

const THUMB = 40;

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  streamInset: { paddingHorizontal: spacing.lg },
  heading: { gap: 2 },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.xl,
    rowGap: spacing.sm,
  },
  statValue: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  exercises: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: radius.full,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceVeil,
  },
  thumbImage: { width: THUMB - spacing.sm, height: THUMB - spacing.sm },
  rowCopy: { flex: 1, minWidth: 0 },
  rowMeta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.sm },
  record: { color: colors.metal.gold.DEFAULT, flexShrink: 1 },
  more: { paddingLeft: THUMB + spacing.md },
});
