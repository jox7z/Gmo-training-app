import { memo, useMemo, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle, type LayoutChangeEvent } from 'react-native';
import { Image } from 'expo-image';

import { Icon } from '@/components/Icon';
import { MuscleMap, type MuscleKey } from '@/components/MuscleMap';
import { Text } from '@/components/ui/Text';
import { exerciseImage } from '@/data/exerciseImages';
import { exerciseMuscleMap, type ExerciseMuscleMap } from '@/lib/exerciseThumb';
import { colors, radius, spacing } from '@/theme/tokens';

/** Principal y ayudantes de un ejercicio. No es la escala de volumen (`colors.heat`). */
export const MUSCLE_ROLE_COLORS = {
  primary: colors.primary.DEFAULT,
  secondary: colors.ember[200],
} as const;

interface Props {
  exerciseId?: string;
  size: number;
  style?: StyleProp<ViewStyle>;
  /** Lado del dibujo cuando va con margen dentro del cuadro. */
  imageSize?: number;
  contentFit?: 'cover' | 'contain';
  transition?: number;
  /** Para filas que ya traen su propia etiqueta accesible. */
  decorative?: boolean;
}

/**
 * Miniatura de ejercicio: dibujo incluido en la app; si no hay, mapa muscular;
 * si el id no es del catálogo, mancuerna. Sin animaciones: vive en listas.
 */
export const ExerciseThumb = memo(function ExerciseThumb({
  exerciseId,
  size,
  style,
  imageSize,
  contentFit = 'cover',
  transition = 120,
  decorative = false,
}: Props) {
  const image = exerciseId ? exerciseImage(exerciseId) : undefined;
  const map = image === undefined ? exerciseMuscleMap(exerciseId) : null;
  const labelled = map !== null && !decorative;

  return (
    <View
      accessible={labelled}
      accessibilityRole={labelled ? 'image' : undefined}
      accessibilityLabel={labelled ? map.label : undefined}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
      style={[styles.thumb, { width: size, height: size }, style]}
    >
      {image !== undefined ? (
        <Image
          source={image}
          style={imageSize ? { width: imageSize, height: imageSize } : styles.fill}
          contentFit={contentFit}
          cachePolicy="memory-disk"
          recyclingKey={exerciseId}
          transition={transition}
          accessible={false}
        />
      ) : map ? (
        // La silueta mide el doble de alto que de ancho.
        <ExerciseSilhouette map={map} width={Math.floor((size - spacing.xs) / 2)} />
      ) : (
        <Icon name="dumbbell" size={Math.round(size * 0.42)} color={colors.text.muted} />
      )}
    </View>
  );
});

/**
 * Versión grande para la ficha y el entreno activo: ocupa el alto que le deje el
 * padre. Los ids sin datos musculares muestran la mancuerna.
 */
export const ExerciseMuscleFigure = memo(function ExerciseMuscleFigure({
  exerciseId,
}: {
  exerciseId: string;
}) {
  const map = useMemo(() => exerciseMuscleMap(exerciseId), [exerciseId]);
  const [box, setBox] = useState({ width: 0, height: 0 });

  if (!map) {
    return (
      <View style={styles.figure}>
        <Icon name="dumbbell" size={48} color={colors.text.muted} />
      </View>
    );
  }

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setBox({ width, height });
  };
  const width = Math.floor(Math.min(box.width, box.height / 2));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={map.label}
      style={styles.figureRoot}
    >
      <View style={styles.figureArea} onLayout={onLayout}>
        {/* Absoluto: la silueta no altera la medida que la dimensiona. */}
        <View style={[StyleSheet.absoluteFill, styles.figure]}>
          {width > 0 ? <ExerciseSilhouette map={map} width={width} /> : null}
        </View>
      </View>
      <Text variant="caption" tone="muted" style={styles.caption}>
        Músculos que trabaja
      </Text>
    </View>
  );
});

/**
 * `pointerEvents="none"`: la librería pone `onPress` en cada trazo y, sin esto,
 * tocar la silueta se comería el toque de la fila.
 */
export function ExerciseSilhouette({
  map,
  width,
  view = map.view,
  gender,
}: {
  map: ExerciseMuscleMap;
  width: number;
  /** Por defecto, la cara donde se ve mejor el músculo principal. */
  view?: ExerciseMuscleMap['view'];
  gender?: 'male' | 'female';
}) {
  const fills: Partial<Record<MuscleKey, string>> = {};
  const priority: Partial<Record<MuscleKey, number>> = {};
  for (const muscle of map.secondary) {
    fills[muscle] = MUSCLE_ROLE_COLORS.secondary;
    priority[muscle] = 1;
  }
  for (const muscle of map.primary) {
    fills[muscle] = MUSCLE_ROLE_COLORS.primary;
    priority[muscle] = 2;
  }

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <MuscleMap
        view={view}
        colors={fills}
        colorPriority={priority}
        size={width}
        gender={gender}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.md,
    backgroundColor: colors.bg.elevated,
  },
  fill: { width: '100%', height: '100%' },
  figureRoot: { flex: 1, gap: spacing.xs },
  figureArea: { flex: 1, minHeight: 0 },
  figure: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  caption: { textAlign: 'center' },
});
