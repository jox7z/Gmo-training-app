/**
 * Registro factual de una sesión terminada.
 *
 * Muestra lo guardado por el usuario sin estimar máximos, declarar mejoras ni
 * convertir una sesión plana o peor en una recomendación automática.
 */

import { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { ExerciseThumb } from '@/components/ExerciseThumb';
import { Text } from '@/components/ui/Text';
import { hasValidSetPerformance } from '@/lib/workoutValidation';
import { formatWeight, toDisplay } from '@/lib/units';
import { useAppStore, type Unit } from '@/store/app';
import type { Workout } from '@/store/workouts';
import { colors, fontSize, radius, spacing } from '@/theme/tokens';
import { workoutTitle } from '@/lib/workoutHistory';

interface Props {
  visible: boolean;
  workout: Workout | null;
  onClose: () => void;
}

export function WorkoutResultsModal({ visible, workout, onClose }: Props) {
  const unit = useAppStore((state) => state.profile?.unit ?? 'kg');

  const data = useMemo(() => {
    if (!workout) return null;

    const exercises = workout.exercises
      .map((exercise) => ({
        exercise,
        sets: exercise.sets.filter(
          (set) =>
            set.isCompleted === true &&
            set.isWarmup !== true &&
            hasValidSetPerformance(set),
        ),
      }))
      .filter((entry) => entry.sets.length > 0);
    const sets = exercises.flatMap((entry) => entry.sets);
    const durationSeconds = recordedDurationSeconds(workout);

    return {
      exercises,
      durationSeconds,
      setCount: sets.length,
      totalReps: sets.reduce((total, set) => total + set.reps, 0),
      workKg: sets.reduce(
        (total, set) => total + Math.max(0, set.weightKg) * set.reps,
        0,
      ),
    };
  }, [workout]);

  if (!workout || !data) return null;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <View>
            <Text variant="caption" tone="muted">Historial</Text>
            <Text weight="bold" style={styles.headerTitle}>Registro de la sesión</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar registro de la sesión"
            onPress={onClose}
            hitSlop={spacing.sm}
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
          >
            <Icon name="close" size={spacing.lg} color={colors.text.secondary} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={styles.heroCopy}>
              <Text variant="title" numberOfLines={2}>
                {workoutTitle(workout)}
              </Text>
              <Text variant="caption" tone="muted" style={styles.heroDate}>
                {formatDateEs(workout.startedAt)}
              </Text>
            </View>
          </View>

          <View>
            <View style={styles.statRow}>
              <SessionStat label="Duración" value={formatDuration(data.durationSeconds)} />
              <SessionStat label="Ejercicios" value={String(data.exercises.length)} />
              <SessionStat label="Series" value={String(data.setCount)} />
            </View>
            <View style={styles.secondaryStats}>
              <SessionStat label="Repeticiones" value={formatNumber(data.totalReps)} />
              {data.workKg > 0 ? (
                <SessionStat label="Trabajo" value={formatWork(data.workKg, unit)} />
              ) : null}
            </View>
          </View>

          <View style={styles.listHeader}>
            <Text variant="heading">Ejercicios registrados</Text>
            <Text variant="caption" tone="muted">
              Solo series efectivas completadas
            </Text>
          </View>

          <View style={styles.exerciseList}>
            {data.exercises.map(({ exercise, sets }) => (
              <View key={exercise.id}>
                <View style={styles.exerciseHeader}>
                  <ExerciseThumb exerciseId={exercise.exerciseId} size={48} decorative />
                  <View style={styles.exerciseCopy}>
                    <Text weight="bold" numberOfLines={1}>{exercise.exerciseName}</Text>
                    <Text variant="caption" tone="muted">
                      {sets.length} {sets.length === 1 ? 'serie' : 'series'}
                    </Text>
                  </View>
                  <Text weight="semibold" numeric>{bestSet(sets, unit)}</Text>
                </View>

                <View style={styles.setList}>
                  {sets.map((set, index) => (
                    <View key={set.id ?? `${exercise.id}-set-${index}`} style={styles.setRow}>
                      <Text variant="caption" tone="muted" style={styles.setLabel}>
                        Serie {index + 1}
                      </Text>
                      <Text variant="caption" weight="semibold" numeric style={styles.setValue}>
                        {set.reps} reps · {formatWeight(set.weightKg, unit)}
                        {isValidDuration(set.durationSeconds)
                          ? ` · ${formatDuration(set.durationSeconds)}`
                          : ''}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>

          <Text variant="caption" tone="muted" style={styles.footerNote}>
            Valores guardados en esta sesión.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

/** La serie más pesada y, a igual peso, la de más repeticiones. */
function bestSet(sets: Workout['exercises'][number]['sets'], unit: Unit): string {
  const best = sets.reduce((top, set) =>
    set.weightKg > top.weightKg || (set.weightKg === top.weightKg && set.reps > top.reps) ? set : top,
  );
  return best.weightKg > 0 ? `${formatWeight(best.weightKg, unit)} × ${best.reps}` : `${best.reps} reps`;
}

function SessionStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text variant="caption" tone="muted">{label}</Text>
      <Text variant="heading" numeric numberOfLines={1} style={styles.statValue}>
        {value}
      </Text>
    </View>
  );
}

function elapsedSeconds(workout: Workout): number {
  if (!workout.endedAt) return 0;
  const start = Date.parse(workout.startedAt);
  const end = Date.parse(workout.endedAt);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.max(0, Math.round((end - start) / 1000));
}

function recordedDurationSeconds(workout: Workout): number {
  return isValidDuration(workout.durationSeconds)
    ? workout.durationSeconds
    : elapsedSeconds(workout);
}

function isValidDuration(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function formatDateEs(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatDuration(value: number): string {
  const seconds = Math.max(0, Math.round(value));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${seconds}s`;
}

function formatWork(workKg: number, unit: 'kg' | 'lb'): string {
  return `${formatNumber(toDisplay(workKg, unit))} ${unit}·rep`;
}

function formatNumber(value: number): string {
  return value.toLocaleString('es-ES', { maximumFractionDigits: 1 });
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg.base,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    marginTop: 2,
    fontSize: fontSize.lg,
  },
  closeButton: {
    width: spacing['2xl'],
    height: spacing['2xl'],
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg.elevated,
  },
  pressed: {
    opacity: 0.7,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  heroCopy: {
    flex: 1,
  },
  heroDate: {
    marginTop: spacing.xs,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  secondaryStats: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  stat: {
    flex: 1,
    minWidth: 0,
  },
  statValue: {
    marginTop: spacing.xs,
  },
  listHeader: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  exerciseList: {
    gap: spacing.xl,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  exerciseCopy: {
    flex: 1,
  },
  setList: {
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: spacing.xl,
  },
  setLabel: {
    width: spacing['4xl'],
  },
  setValue: {
    flex: 1,
  },
  footerNote: {
    marginTop: spacing.lg,
    textAlign: 'center',
  },
});
