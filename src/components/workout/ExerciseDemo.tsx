import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { useReduceMotion } from '@/components/ui/useReduceMotion';

const FRAME_MS = 1100;
/** Margen para conocer la preferencia del sistema antes de partir la vista. */
const SETTLE_MS = 300;

interface Props {
  frames: readonly number[];
  name: string;
  /** Color de la línea; por defecto, el crema del dibujo. */
  tintColor?: string;
}

/**
 * Explica el movimiento alternando posición inicial y final. Cambia en seco,
 * sin fundido: dos dibujos de línea superpuestos se leen como un borrón.
 * Con Reduce Motion muestra las dos posiciones juntas y quietas.
 *
 * Montar con `key={exerciseId}` para empezar siempre por la posición inicial.
 */
export function ExerciseDemo({ frames, name, tintColor }: Props) {
  const reduceMotion = useReduceMotion();
  const [index, setIndex] = useState(0);
  const [settled, setSettled] = useState(false);
  const moves = frames.length > 1;

  useEffect(() => {
    if (!moves) return;
    if (reduceMotion) {
      const timer = setTimeout(() => setSettled(true), SETTLE_MS);
      return () => clearTimeout(timer);
    }
    const interval = setInterval(() => setIndex((i) => (i + 1) % frames.length), FRAME_MS);
    return () => clearInterval(interval);
  }, [frames.length, moves, reduceMotion]);

  const sideBySide = moves && reduceMotion && settled;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        moves ? `Posición inicial y final de ${name}` : `Posición de ${name}`
      }
      style={sideBySide ? styles.row : styles.stack}
    >
      {frames.map((source, i) => (
        <Image
          key={source}
          source={source}
          accessible={false}
          contentFit="contain"
          tintColor={tintColor}
          cachePolicy="memory-disk"
          style={
            sideBySide
              ? styles.half
              : [StyleSheet.absoluteFill, { opacity: i === (reduceMotion ? 0 : index) ? 1 : 0 }]
          }
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { flex: 1 },
  row: { flex: 1, flexDirection: 'row' },
  half: { flex: 1, height: '100%' },
});
