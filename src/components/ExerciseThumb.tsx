import { memo, useMemo, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle, type LayoutChangeEvent } from 'react-native';
import { Image } from 'expo-image';

import { Icon } from '@/components/Icon';
import { MuscleMap, type MuscleKey } from '@/components/MuscleMap';
import { Text } from '@/components/ui/Text';
import { exerciseImage } from '@/data/exerciseImages';
import { exerciseMuscleMap, musclesOnSide, type ExerciseMuscleMap } from '@/lib/exerciseThumb';
import { useAppStore } from '@/store/app';
import { colors, radius, spacing } from '@/theme/tokens';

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
 * `pointerEvents="none"`: la librería pone `onPress` en cada trazo y, sin esto,
 * tocar la silueta se comería el toque de la fila.
 */
export function ExerciseSilhouette({
  map,
  width,
  view = map.view,
}: {
  map: ExerciseMuscleMap;
  width: number;
  /** Por defecto, la cara donde se ve mejor el músculo principal. */
  view?: ExerciseMuscleMap['view'];
}) {
  const gender = useAppStore((state) => state.profile?.sex ?? 'male');
  const fills: Partial<Record<MuscleKey, string>> = {};
  const priority: Partial<Record<MuscleKey, number>> = {};
  for (const muscle of musclesOnSide(map.secondary, view)) {
    fills[muscle] = colors.muscleRole.secondary;
    priority[muscle] = 1;
  }
  for (const muscle of musclesOnSide(map.primary, view)) {
    fills[muscle] = colors.muscleRole.primary;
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
  },
  fill: { width: '100%', height: '100%' },
});
