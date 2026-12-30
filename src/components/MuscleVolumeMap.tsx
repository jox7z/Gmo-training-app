import { Fragment, useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { MuscleMap, type MuscleKey } from '@/components/MuscleMap';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { MUSCLE_GROUP_LABELS } from '@/data/exercises';
import { colorsOnSide, musclesOnSide } from '@/lib/exerciseThumb';
import {
  MUSCLE_VOLUME_GROUPS,
  WELL_TRAINED_SETS,
  type MuscleVolumeResult,
  type VolumeMuscleGroup,
} from '@/lib/muscleVolume';
import { colors, radius, spacing } from '@/theme/tokens';

/** Encendido desde 10 series; con menos, apagado; sin ninguna, el músculo queda en línea. */
const LIT = colors.primary.DEFAULT;
const DIM = colors.heat[2];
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
  const [tappedBar, setTappedBar] = useState(false);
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

  const selectFromMap = (muscles: readonly MuscleKey[]) => {
    setTappedBar(false);
    setChosen(
      muscles.filter((muscle): muscle is VolumeMuscleGroup => MUSCLE_VOLUME_GROUPS.includes(muscle)),
    );
  };

  // El detalle sale donde se tocó: bajo el muñeco, o bajo la fila de esa barra.
  const detail =
    selected.length > 0 ? (
      <View accessibilityLiveRegion="polite" style={styles.detail}>
        {selected.map((result) => (
          <MuscleDetail key={result.muscle} result={result} frequencyUnit={frequencyUnit} />
        ))}
      </View>
    ) : null;
  const columns = width < 360 ? 1 : 2;
  const chosenIndex = sorted.findIndex((result) => selectedMuscles.includes(result.muscle));
  const detailAfter = Math.min(
    sorted.length - 1,
    chosenIndex - (chosenIndex % columns) + columns - 1,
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
        Media de series por semana. Toca un músculo para ver sus ejercicios.
      </Text>

      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        style={styles.maps}
      >
        {(['front', 'back'] as const).map((view) => (
          <View key={view} style={{ alignItems: 'center' }}>
            <MuscleMap
              view={view}
              colors={colorsOnSide(fills, view)}
              colorPriority={priorities}
              selectedMuscles={musclesOnSide(selectedMuscles, view)}
              gender={gender}
              size={mapWidth}
              onBodyPartPress={({ muscles }) => selectFromMap(musclesOnSide(muscles, view))}
            />
            <Text variant="caption" tone="secondary">
              {view === 'front' ? 'Frente' : 'Espalda'}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.legend}>
        <Legend color={LIT} label={`${WELL_TRAINED_SETS} o más`} />
        <Legend color={DIM} label={`Menos de ${WELL_TRAINED_SETS}`} />
        <Legend label="Sin series" />
      </View>

      {tappedBar ? null : detail}

      {isEmpty ? (
        <Text variant="caption" tone="secondary" style={styles.empty}>
          Agrega ejercicios y series, y aquí se encienden los músculos que trabajan.
        </Text>
      ) : (
        <View style={styles.bars}>
          {sorted.map((result, index) => (
            <Fragment key={result.muscle}>
            <MuscleBar
              result={result}
              selected={selectedMuscles.includes(result.muscle)}
              fullWidth={columns === 1}
              onPress={() => {
                setTappedBar(true);
                setChosen(selectedMuscles.includes(result.muscle) ? [] : [result.muscle]);
              }}
            />
            {tappedBar && chosenIndex >= 0 && index === detailAfter ? detail : null}
            </Fragment>
          ))}
        </View>
      )}

      <Text variant="caption" tone="muted" style={{ marginTop: spacing.lg }}>
        El músculo principal de un ejercicio cuenta 1 serie; los que ayudan, media. {WELL_TRAINED_SETS}{' '}
        es una referencia general, no una meta tuya.
      </Text>
    </Card>
  );
}

function Legend({ color, label }: { color?: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <View
        style={{
          width: 12,
          height: 12,
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: color ?? colors.text.primary,
          backgroundColor: color,
        }}
      />
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </View>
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
      accessibilityLabel={`${label}, ${trained ? `${setsLabel(totalSets)} por semana` : 'sin series'}`}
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
            {setsLabel(exercise.equivalentSets)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const formatSets = (value: number) => value.toLocaleString('es-ES', { maximumFractionDigits: 1 });

const setsLabel = (value: number) => `${formatSets(value)} ${value === 1 ? 'serie' : 'series'}`;

const styles = StyleSheet.create({
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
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
    width: '100%',
    gap: spacing.lg,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  exerciseRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
});
