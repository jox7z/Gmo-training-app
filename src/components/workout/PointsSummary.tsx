import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { RankEmblem } from '@/components/RankEmblem';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { useReduceMotion } from '@/components/ui/useReduceMotion';
import { runHapticSafely } from '@/lib/haptics';
import { rankChange, rankProgress } from '@/lib/rankProgress';
import { colors, radius, spacing } from '@/theme/tokens';
import { easing as motionEasing } from '@/theme/motion';

/** `pending`: guardando; `settled`: puntos confirmados; `unconfirmed`: guardado, sin leer puntos; `failed`: sin subir. */
export type PointsStatus = 'pending' | 'settled' | 'unconfirmed' | 'failed';

interface Props {
  pointsBefore: number;
  pointsNow: number;
  status: PointsStatus;
  /** Falso mientras los logros tapan el resumen: la subida de rango espera. */
  ceremonyReady: boolean;
}

const COUNT_MS = 600;
const BAR_HEIGHT = spacing.sm;

/**
 * Sección "Puntos" del resumen. Los puntos los da el servidor: nunca se
 * muestra un número hasta que el store lo confirma.
 */
export function PointsSummary({ pointsBefore, pointsNow, status, ceremonyReady }: Props) {
  const reduceMotion = useReduceMotion();
  const change = rankChange(pointsBefore, pointsNow);
  const progress = rankProgress(Math.max(pointsBefore, pointsNow));
  const confirmed = status === 'settled' && change.gained > 0;

  return (
    <Card variant="section" padding="md" style={{ gap: spacing.md, marginBottom: spacing.lg }}>
      <Text variant="heading" weight="bold">Puntos</Text>

      {status === 'pending' && (
        <Text tone="secondary" accessibilityLiveRegion="polite">Sumando puntos…</Text>
      )}
      {status === 'failed' && (
        <Text tone="secondary">Se sumarán cuando se suba tu entreno</Text>
      )}
      {status === 'unconfirmed' && (
        <Text tone="secondary">Tus puntos se actualizarán en unos momentos</Text>
      )}
      {status === 'settled' && change.gained === 0 && (
        <Text tone="secondary">Sin puntos nuevos en este entreno</Text>
      )}

      {confirmed && (
        <>
          <GainedValue gained={change.gained} reduceMotion={reduceMotion} />
          <RankBar
            fromFraction={change.promoted ? 0 : rankProgress(pointsBefore).fraction}
            toFraction={progress.fraction}
            reduceMotion={reduceMotion}
          />
          <Text tone="secondary" variant="caption">
            {progress.next
              ? `Te faltan ${progress.pointsToNext.toLocaleString()} puntos para ${progress.next.label}`
              : 'Rango máximo'}
          </Text>
        </>
      )}

      {confirmed && change.promoted && ceremonyReady && (
        <RankUpMoment rankId={change.to} label={progress.rank.label} reduceMotion={reduceMotion} />
      )}
    </Card>
  );
}

function GainedValue({ gained, reduceMotion }: { gained: number; reduceMotion: boolean }) {
  const [shown, setShown] = useState(0);
  const value = useSharedValue(0);

  useAnimatedReaction(
    () => Math.round(value.value),
    (current, previous) => {
      if (current !== previous) runOnJS(setShown)(current);
    },
  );

  useEffect(() => {
    if (reduceMotion) return;
    value.set(withTiming(gained, { duration: COUNT_MS, easing: motionEasing.decelerate }));
  }, [gained, reduceMotion, value]);

  return (
    <Text
      variant="headline"
      numeric
      accessible
      accessibilityLabel={`Sumaste ${gained} puntos`}
      accessibilityLiveRegion="polite"
    >
      {`+${reduceMotion ? gained : shown} puntos`}
    </Text>
  );
}

function RankBar({
  fromFraction,
  toFraction,
  reduceMotion,
}: {
  fromFraction: number;
  toFraction: number;
  reduceMotion: boolean;
}) {
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const fill = useSharedValue(reduceMotion ? clamp(toFraction) : clamp(fromFraction));

  useEffect(() => {
    if (reduceMotion) return;
    fill.value = withTiming(clamp(toFraction), { duration: COUNT_MS, easing: motionEasing.decelerate });
  }, [toFraction, reduceMotion, fill]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${(reduceMotion ? clamp(toFraction) : fill.value) * 100}%`,
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Progreso hacia el siguiente rango"
      accessibilityValue={{ text: `${Math.round(clamp(toFraction) * 100)} por ciento` }}
      style={{
        height: BAR_HEIGHT,
        borderRadius: radius.sm,
        backgroundColor: colors.borderStrong,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={[{ height: '100%', backgroundColor: colors.text.primary }, fillStyle]}
      />
    </View>
  );
}

function RankUpMoment({
  rankId,
  label,
  reduceMotion,
}: {
  rankId: Parameters<typeof RankEmblem>[0]['rankId'];
  label: string;
  reduceMotion: boolean;
}) {
  const scale = useSharedValue(reduceMotion ? 1 : 0.8);
  const fired = useRef(false);

  useEffect(() => {
    if (!reduceMotion) {
      scale.value = withSpring(1, { damping: 14, stiffness: 160 });
    }
    if (!fired.current) {
      fired.current = true;
      void runHapticSafely(() =>
        // Distinta del aviso de fin de entreno, que ya usa `Success`.
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
      );
    }
  }, [reduceMotion, scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={`Subiste a ${label}`}
      style={{ alignItems: 'center', gap: spacing.sm, paddingTop: spacing.md }}
    >
      <Animated.View style={style}>
        <RankEmblem rankId={rankId} size={96} accessible={false} />
      </Animated.View>
      <Text variant="heading" weight="bold">{`Subiste a ${label}`}</Text>
    </View>
  );
}
