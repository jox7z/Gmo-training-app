import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions, type HostInstance } from 'react-native';

import { Icon } from '@/components/Icon';
import { MuscleMap, type MuscleKey } from '@/components/MuscleMap';
import { MuscleMilestoneSelector } from '@/components/progress/MuscleMilestoneSelector';
import { WorkoutResultsModal } from '@/components/WorkoutResultsModal';
import { ColorScale } from '@/components/progress/TrainingHeatmap';
import { SectionTitle } from '@/components/ui/PosterTitle';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { colorsOnSide, musclesOnSide } from '@/lib/exerciseThumb';
import {
  buildMuscleMilestones,
  MILESTONE_LEVEL_LABELS,
  MILESTONE_MUSCLES,
  type LiftMilestone,
  type MilestoneLevel,
  type MilestoneMuscle,
  type MuscleMilestoneContribution,
  type MuscleMilestoneResult,
} from '@/lib/muscleMilestones';
import { formatWeight } from '@/lib/units';
import type { Unit } from '@/store/app';
import type { Workout } from '@/store/workouts';
import { colors, radius, spacing } from '@/theme/tokens';

const LEVEL_COLORS: Readonly<Record<MilestoneLevel, string>> = {
  0: colors.borderStrong,
  1: colors.heat[0],
  2: colors.heat[1],
  3: colors.heat[2],
  4: colors.heat[3],
  5: colors.heat[4],
  6: colors.heat[5],
  7: colors.heat[6],
};

const LEVEL_SCALE = ([1, 2, 3, 4, 5, 6, 7] as const).map((level) => LEVEL_COLORS[level]);

interface Props {
  history: readonly Workout[];
  gender?: 'male' | 'female';
  unit: Unit;
}

export function MuscleMilestoneMap({
  history,
  gender = 'male',
  unit,
}: Props) {
  const { width } = useWindowDimensions();
  const mapSize = Math.min(172, (width - spacing.lg * 2 - spacing.sm) / 2);
  const summary = useMemo(() => buildMuscleMilestones(history), [history]);
  // `undefined`: sin elegir, se muestra el músculo de mayor nivel. `null`: todos.
  const [chosenMuscle, setSelectedMuscle] =
    useState<MilestoneMuscle | null | undefined>(undefined);
  const topMuscle = useMemo(
    () =>
      summary.muscles.reduce<MuscleMilestoneResult | null>(
        (best, result) => (result.level > (best?.level ?? 0) ? result : best),
        null,
      )?.muscle ?? null,
    [summary.muscles],
  );
  const selectedMuscle = chosenMuscle === undefined ? topMuscle : chosenMuscle;
  const [selectorVisible, setSelectorVisible] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const selectorReturnFocusTarget = useRef<HostInstance | number | null>(null);
  const resultByMuscle = useMemo(
    () =>
      new Map(
        summary.muscles.map((result) => [result.muscle, result] as const),
      ),
    [summary.muscles],
  );
  const mapColors = useMemo(
    () =>
      Object.fromEntries(
        // Sin registro queda en contorno, sin relleno.
        summary.muscles
          .filter((result) => result.level > 0)
          .map((result) => [result.muscle, LEVEL_COLORS[result.level]]),
      ) as Partial<Record<MuscleKey, string>>,
    [summary.muscles],
  );
  const mapPriorities = useMemo(
    () =>
      Object.fromEntries(
        summary.muscles.map((result) => [
          result.muscle,
          result.level,
        ]),
      ) as Record<MuscleKey, number>,
    [summary.muscles],
  );
  const selectedResult = selectedMuscle
    ? resultByMuscle.get(selectedMuscle) ?? null
    : null;
  const openWorkout = (workoutId: string) => {
    const workout = history.find((candidate) => candidate.id === workoutId);
    if (workout) setSelectedWorkout(workout);
  };

  const handleMapPress = (muscles: readonly MuscleKey[]) => {
    const candidates = muscles
      .filter(
        (muscle): muscle is MilestoneMuscle =>
          MILESTONE_MUSCLES.includes(muscle as MilestoneMuscle),
      )
      .map((muscle) => resultByMuscle.get(muscle))
      .filter(
        (result): result is MuscleMilestoneResult => result !== undefined,
      )
      .sort(
        (a, b) =>
          b.level - a.level ||
          MILESTONE_MUSCLES.indexOf(a.muscle) -
            MILESTONE_MUSCLES.indexOf(b.muscle),
      );
    const current = candidates.find(
      (result) => result.muscle === selectedMuscle,
    );
    const next = current ?? candidates[0];
    if (next) setSelectedMuscle(next.muscle);
  };

  return (
    <>
      <View>
        <SectionTitle>Músculos</SectionTitle>

        <View style={styles.maps}>
          <BodyView
            label="Frente"
            view="front"
            size={mapSize}
            colors={mapColors}
            priorities={mapPriorities}
            selectedMuscle={selectedMuscle}
            gender={gender}
            onPress={handleMapPress}
          />
          <BodyView
            label="Espalda"
            view="back"
            size={mapSize}
            colors={mapColors}
            priorities={mapPriorities}
            selectedMuscle={selectedMuscle}
            gender={gender}
            onPress={handleMapPress}
          />
        </View>

        <ColorScale
          from={MILESTONE_LEVEL_LABELS[1]}
          to={MILESTONE_LEVEL_LABELS[7]}
          scale={LEVEL_SCALE}
          style={styles.scale}
        />

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={
            selectedResult
              ? `Cambiar músculo. Seleccionado: ${selectedResult.muscleLabel}, ${selectedResult.levelLabel}`
              : 'Elegir músculo del mapa'
          }
          accessibilityHint="Abre un selector buscable con filtros de hitos"
          accessibilityState={{ expanded: selectorVisible }}
          onPress={(event) => {
            selectorReturnFocusTarget.current = event.currentTarget;
            setSelectorVisible(true);
          }}
          haptic={false}
          pressScale={0.98}
          style={[styles.selectorRow, styles.rowDivider]}
        >
          <Text weight="bold" style={styles.selectorCopy}>
            {selectedResult?.muscleLabel ?? 'Todos los músculos'}
          </Text>
          {selectedResult ? (
            <LevelLabel level={selectedResult.level} label={selectedResult.levelLabel} />
          ) : null}
          <Icon name="chevron-right" size={spacing.lg} color={colors.text.muted} />
        </PressableScale>

        {selectedResult ? (
          <MuscleDetail result={selectedResult} unit={unit} onOpenWorkout={openWorkout} />
        ) : (
          summary.lifts.map((lift) => (
            <LiftRow key={lift.exerciseId} lift={lift} unit={unit} onOpenWorkout={openWorkout} />
          ))
        )}

        <Text variant="caption" tone="muted" style={styles.disclaimer}>
          Según tu mayor carga en press de banca, sentadilla, peso muerto y press militar.
        </Text>
      </View>

      <MuscleMilestoneSelector
        visible={selectorVisible}
        results={summary.muscles}
        selectedMuscle={selectedMuscle}
        onSelect={setSelectedMuscle}
        onClose={() => setSelectorVisible(false)}
        returnFocusTarget={selectorReturnFocusTarget.current}
      />

      <WorkoutResultsModal
        visible={selectedWorkout !== null}
        workout={selectedWorkout}
        onClose={() => setSelectedWorkout(null)}
      />
    </>
  );
}

function BodyView({
  label,
  view,
  size,
  colors: muscleColors,
  priorities,
  selectedMuscle,
  gender,
  onPress,
}: {
  label: string;
  view: 'front' | 'back';
  size: number;
  colors: Partial<Record<MuscleKey, string>>;
  priorities: Record<MuscleKey, number>;
  selectedMuscle: MilestoneMuscle | null;
  gender: 'male' | 'female';
  onPress: (muscles: readonly MuscleKey[]) => void;
}) {
  return (
    <View style={styles.bodyColumn}>
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        style={styles.bodyMap}
      >
        <MuscleMap
          view={view}
          colors={colorsOnSide(muscleColors, view)}
          colorPriority={priorities}
          selectedMuscles={musclesOnSide(selectedMuscle ? [selectedMuscle] : [], view)}
          gender={gender}
          size={size}
          onBodyPartPress={({ muscles }) => onPress(musclesOnSide(muscles, view))}
        />
      </View>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </View>
  );
}

function LiftRow({
  lift,
  unit,
  onOpenWorkout,
}: {
  lift: LiftMilestone;
  unit: Unit;
  onOpenWorkout: (workoutId: string) => void;
}) {
  const evidence = lift.evidence;

  return (
    <PressableScale
      accessibilityRole={evidence ? 'button' : undefined}
      accessibilityLabel={`${lift.exerciseName}, ${lift.levelLabel}, ${
        evidence
          ? `carga máxima ${formatWeight(evidence.weightKg, unit)}, ${evidence.reps} repeticiones, ${formatEvidenceDate(evidence.workoutStartedAt)}, ${evidence.workoutName}`
          : 'sin serie válida registrada'
      }`}
      accessibilityHint={evidence ? 'Abre el registro de esta sesión' : undefined}
      disabled={!evidence}
      onPress={() => {
        if (evidence) onOpenWorkout(evidence.workoutId);
      }}
      haptic={false}
      pressScale={0.98}
      style={[styles.liftRow, styles.rowDivider]}
    >
      <View style={styles.liftCopy}>
        <Text weight="bold">{lift.exerciseName}</Text>
        <Text variant="caption" tone="muted">
          {evidence
            ? `${formatWeight(evidence.weightKg, unit)} × ${evidence.reps} reps`
            : 'Sin serie válida registrada'}
        </Text>
        {evidence ? (
          <Text variant="caption" tone="secondary">
            {formatEvidenceDate(evidence.workoutStartedAt)} ·{' '}
            {evidence.workoutName}
          </Text>
        ) : null}
      </View>
      <LevelLabel level={lift.level} label={lift.levelLabel} />
      {evidence ? (
        <Icon
          name="chevron-right"
          size={spacing.lg}
          color={colors.text.secondary}
        />
      ) : null}
    </PressableScale>
  );
}

function MuscleDetail({
  result,
  unit,
  onOpenWorkout,
}: {
  result: MuscleMilestoneResult;
  unit: Unit;
  onOpenWorkout: (workoutId: string) => void;
}) {
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityLabel={`Detalle de ${result.muscleLabel}, ${result.levelLabel}`}
    >
      {result.contributions.length > 0 ? (
        <View>
          {result.contributions.map((contribution) => (
            <ContributionRow
              key={`${contribution.exerciseId}-${contribution.role}`}
              contribution={contribution}
              unit={unit}
              onOpenWorkout={onOpenWorkout}
            />
          ))}
        </View>
      ) : (
        <View style={styles.noContribution}>
          <Icon name="info" size={spacing.lg} color={colors.text.muted} />
          <Text variant="caption" tone="muted" style={styles.noContributionText}>
            Ninguno de los cuatro levantamientos base usa este grupo como
            principal o secundario.
          </Text>
        </View>
      )}
    </View>
  );
}

function ContributionRow({
  contribution,
  unit,
  onOpenWorkout,
}: {
  contribution: MuscleMilestoneContribution;
  unit: Unit;
  onOpenWorkout: (workoutId: string) => void;
}) {
  const { evidence } = contribution;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${contribution.exerciseName}, ${
        contribution.role === 'primary' ? 'evidencia principal' : 'evidencia secundaria'
      }, ${formatWeight(evidence.weightKg, unit)}, ${evidence.reps} repeticiones, ${formatEvidenceDate(evidence.workoutStartedAt)}, ${evidence.workoutName}`}
      accessibilityHint="Abre el registro de esta sesión"
      onPress={() => onOpenWorkout(evidence.workoutId)}
      haptic={false}
      pressScale={0.98}
      style={[styles.contributionRow, styles.rowDivider]}
    >
      <View style={styles.contributionCopy}>
        <Text weight="semibold">{contribution.exerciseName}</Text>
        <Text variant="caption" tone="muted">
          {contribution.role === 'primary' ? 'Principal' : 'Secundario'}
          {` · ${formatWeight(evidence.weightKg, unit)} × ${evidence.reps} reps`}
        </Text>
        <Text variant="caption" tone="secondary">
          {formatEvidenceDate(evidence.workoutStartedAt)} ·{' '}
          {evidence.workoutName}
        </Text>
      </View>
      <LevelLabel
        level={contribution.level}
        label={contribution.levelLabel}
      />
      <Icon
        name="chevron-right"
        size={spacing.lg}
        color={colors.text.secondary}
      />
    </PressableScale>
  );
}

function formatEvidenceDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Fecha sin datos';
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function LevelLabel({ level, label }: { level: MilestoneLevel; label: string }) {
  return (
    <View style={styles.levelLabel}>
      <View style={[styles.levelDot, { backgroundColor: LEVEL_COLORS[level] }]} />
      <Text variant="caption" weight="semibold">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scale: {
    marginVertical: spacing.lg,
  },
  selectorRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 56,
  },
  selectorCopy: {
    flex: 1,
  },
  disclaimer: {
    marginTop: spacing.md,
  },
  levelLabel: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  maps: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-evenly',
    marginTop: spacing.lg,
  },
  bodyColumn: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.sm,
    minWidth: 0,
  },
  bodyMap: {
    alignItems: 'center',
    minHeight: 44,
    minWidth: 44,
  },
  liftRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: spacing['4xl'],
    paddingVertical: spacing.md,
  },
  liftCopy: {
    flex: 1,
    gap: spacing.xs,
    minWidth: 0,
  },
  rowDivider: {
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  contributionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: spacing['3xl'] + spacing.sm,
    paddingVertical: spacing.sm,
  },
  contributionCopy: {
    flex: 1,
    gap: spacing.xs,
    minWidth: 0,
  },
  noContribution: {
    alignItems: 'center',
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
  noContributionText: {
    flex: 1,
  },
  levelDot: {
    borderRadius: radius.full,
    height: spacing.sm,
    width: spacing.sm,
  },
});
