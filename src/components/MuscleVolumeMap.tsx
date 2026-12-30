import { useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { MuscleMap, type MuscleKey, type MuscleMapPressEvent } from '@/components/MuscleMap';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { MUSCLE_GROUP_LABELS } from '@/data/exercises';
import {
  MUSCLE_VOLUME_GROUPS,
  WELL_TRAINED_SETS,
  type MuscleVolumeResult,
  type VolumeMuscleGroup,
} from '@/lib/muscleVolume';
import { colors, radius, spacing } from '@/theme/tokens';

/** Encendido desde 10 series; con menos, apagado; sin ninguna, el músculo queda en línea. */
const LIT = colors.primary.DEFAULT;
const DIM = colors.heat[1];
/** Series que llenan la barra entera. */
const BAR_MAX = 24;
const MAX_MAP_WIDTH = 172;

const muscleColor = (totalSets: number) => (totalSets >= WELL_TRAINED_SETS ? LIT : DIM);

interface Props {
  results: readonly MuscleVolumeResult[];
  gender?: 'male' | 'female';
  /** Unidad de la frecuencia: "días/semana", "sesiones"… */
  frequencyUnit?: string;
  style?: StyleProp<ViewStyle>;
}

/** Qué músculos trabaja la rutina y cuánto. El color y la barra dicen lo mismo que el número. */
export function MuscleVolumeMap({ results, gender = 'male', frequencyUnit = 'veces', style }: Props) {
  const { width } = useWindowDimensions();
  const [chosen, setChosen] = useState<readonly VolumeMuscleGroup[]>([]);
  const mapWidth = Math.min(MAX_MAP_WIDTH, (width - spacing.lg * 2 - spacing.sm) / 2);

  const { sorted, fills, priorities } = useMemo(() => {
    const trained = results.filter((result) => result.totalSets > 0);
    return {
      sorted: [...results].sort((a, b) => b.totalSets - a.totalSets),
      fills: Object.fromEntries(
        trained.map((result) => [result.muscle, muscleColor(result.totalSets)]),
      ) as Partial<Record<MuscleKey, string>>,
      priorities: Object.fromEntries(
        trained.map((result) => [result.muscle, result.totalSets]),
      ) as Partial<Record<MuscleKey, number>>,
    };
  }, [results]);

  // Al editar la rutina, un músculo elegido puede quedarse sin series.
  const selected = sorted.filter(
    (result) => result.totalSets > 0 && chosen.includes(result.muscle),
  );
  const selectedMuscles = selected.map((result) => result.muscle);
  const isEmpty = sorted.every((result) => result.totalSets === 0);

  const selectFromMap = ({ muscles }: MuscleMapPressEvent) =>
    setChosen(
      muscles.filter((muscle): muscle is VolumeMuscleGroup => MUSCLE_VOLUME_GROUPS.includes(muscle)),
    );

  return (
    <Card variant="section" padding="lg" style={style}>
      <Text variant="headline" accessibilityRole="header">
        Lo que trabaja{' '}
        <Text variant="headline" tone="brand">
          tu rutina
        </Text>
      </Text>
      <Text variant="caption" tone="secondary" style={{ marginTop: spacing.xs }}>
        Series por semana. Encendido: {WELL_TRAINED_SETS} o más.
      </Text>

      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        style={styles.maps}
      >
        {(['front', 'back'] as const).map((view) => (
          <MuscleMap
            key={view}
            view={view}
            colors={fills}
            colorPriority={priorities}
            selectedMuscles={selectedMuscles}
            gender={gender}
            size={mapWidth}
            onBodyPartPress={selectFromMap}
          />
        ))}
      </View>

      {isEmpty ? (
        <Text variant="caption" tone="secondary" style={styles.empty}>
          Agrega ejercicios y series, y aquí se encienden los músculos que trabajan.
        </Text>
      ) : (
        <View style={styles.bars}>
          {sorted.map((result) => (
            <MuscleBar
              key={result.muscle}
              result={result}
              selected={selectedMuscles.includes(result.muscle)}
              fullWidth={width < 360}
              onPress={() =>
                setChosen(selectedMuscles.includes(result.muscle) ? [] : [result.muscle])
              }
            />
          ))}
        </View>
      )}

      {selected.length > 0 ? (
        <View accessibilityLiveRegion="polite" style={styles.detail}>
          {selected.map((result) => (
            <MuscleDetail key={result.muscle} result={result} frequencyUnit={frequencyUnit} />
          ))}
        </View>
      ) : null}

      <Text variant="caption" tone="muted" style={{ marginTop: spacing.lg }}>
        El músculo principal de un ejercicio cuenta 1 serie; los que ayudan, media. {WELL_TRAINED_SETS}{' '}
        es una referencia general, no una meta tuya.
      </Text>
    </Card>
  );
}

function MuscleBar({
  result,
  selected,
  fullWidth,
  onPress,
}: {
  result: MuscleVolumeResult;
  selected: boolean;
  fullWidth: boolean;
  onPress: () => void;
}) {
  const { totalSets } = result;
  const label = MUSCLE_GROUP_LABELS[result.muscle];
  const trained = totalSets > 0;

  return (
    <PressableScale
      onPress={onPress}
      disabled={!trained}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${trained ? `${formatSets(totalSets)} series por semana` : 'sin series'}`}
      accessibilityHint={trained ? 'Muestra los ejercicios que lo trabajan' : undefined}
      accessibilityState={{ selected, disabled: !trained }}
      haptic={false}
      pressScale={0.97}
      style={[styles.bar, { width: fullWidth ? '100%' : '46.5%' }]}
    >
      <View style={styles.barHeading}>
        <Text
          variant="caption"
          weight={selected ? 'bold' : 'semibold'}
          tone={trained ? 'primary' : 'muted'}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ flex: 1 }}
        >
          {label}
        </Text>
        <Text weight="bold" numeric tone={trained ? 'primary' : 'muted'}>
          {formatSets(totalSets)}
        </Text>
      </View>
      <View style={[styles.track, selected && { borderColor: colors.text.primary }]}>
        <View
          style={{
            width: `${Math.min(1, totalSets / BAR_MAX) * 100}%`,
            height: '100%',
            borderRadius: radius.sm,
            backgroundColor: muscleColor(totalSets),
          }}
        />
        <View style={styles.mark} />
      </View>
    </PressableScale>
  );
}

function MuscleDetail({
  result,
  frequencyUnit,
}: {
  result: MuscleVolumeResult;
  frequencyUnit: string;
}) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Text weight="bold">
        {MUSCLE_GROUP_LABELS[result.muscle]}{' '}
        <Text variant="caption" tone="secondary" numeric>
          {result.frequency.toLocaleString('es-ES')} {frequencyUnit}
        </Text>
      </Text>
      {result.exercises.map((exercise) => (
        <View key={exercise.exerciseId} style={styles.exerciseRow}>
          <Text variant="caption" style={{ flex: 1 }}>
            {exercise.exerciseName}
          </Text>
          <Text variant="caption" tone="secondary" numeric>
            {formatSets(exercise.equivalentSets)} series
          </Text>
        </View>
      ))}
    </View>
  );
}

const formatSets = (value: number) => value.toLocaleString('es-ES', { maximumFractionDigits: 1 });

const styles = StyleSheet.create({
  maps: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginVertical: spacing.lg,
  },
  empty: {
    textAlign: 'center',
  },
  bars: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bar: {
    minHeight: 48,
    justifyContent: 'center',
    gap: spacing.sm,
  },
  barHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  track: {
    height: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: colors.bg.track,
  },
  mark: {
    position: 'absolute',
    left: `${(WELL_TRAINED_SETS / BAR_MAX) * 100}%`,
    top: -4,
    width: 2,
    height: 16,
    backgroundColor: colors.text.muted,
  },
  detail: {
    gap: spacing.lg,
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  exerciseRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
});
