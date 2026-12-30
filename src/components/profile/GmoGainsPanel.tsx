import { useEffect, useMemo, useRef, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { GmoCharacter } from '@/components/GmoCharacter';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { accessoriesForRank, type AccessoryId } from '@/lib/gmoAccessories';
import {
  GMO_GAIN_WEEKS,
  TAP_SECRET,
  gmoGainsForStreak,
  gmoLine,
  nextGmoGainWeeks,
  isTankScene,
  pickTapReaction,
  sceneDuration,
  type GmoScene,
} from '@/lib/gmoScenes';
import { useMotion } from '@/theme/motion';
import { spacing, type RankId } from '@/theme/tokens';

const SECRET_TAPS = 5;
const SECRET_WINDOW_MS = 2000;

const ACCESSORY_NAMES: Record<AccessoryId, string> = {
  sweatband: 'cinta',
  wristbands: 'muñequeras',
  chain: 'cadena',
  sunglasses: 'gafas de sol',
  antennaDiamond: 'diamante',
  gloves: 'guantes',
  belt: 'cinturón',
  cape: 'capa',
};

/** Los brazos y accesorios de GMO. Quieto; solo reacciona cuando lo tocan. */
export function GmoGainsPanel({
  streakWeeks,
  rank,
  style,
}: {
  streakWeeks: number;
  /** Rango ya resuelto con `resolveUserRank`. */
  rank: RankId;
  style?: StyleProp<ViewStyle>;
}) {
  const { reduce } = useMotion();
  const [tap, setTap] = useState<{ count: number; scene: GmoScene }>({
    count: 0,
    scene: 'idle',
  });
  const recentTaps = useRef<number[]>([]);
  const lastReaction = useRef<GmoScene | null>(null);
  // Se quita la camisa al terminar: debajo están los accesorios que dice llevar.
  useEffect(() => {
    if (!isTankScene(tap.scene)) return;
    const timer = setTimeout(
      () => setTap(({ count }) => ({ count, scene: 'idle' })),
      sceneDuration(tap.scene) + 1200,
    );
    return () => clearTimeout(timer);
  }, [tap]);
  const accessories = useMemo(() => accessoriesForRank(rank), [rank]);
  const gains = gmoGainsForStreak(streakWeeks);
  const next = nextGmoGainWeeks(streakWeeks);
  const level = `Brazos nivel ${gains} de ${GMO_GAIN_WEEKS.length}`;
  const goal =
    next === null ? 'Brazos al máximo' : `Siguiente nivel con ${next} semanas seguidas`;
  const wearing =
    accessories.length > 0
      ? `Lleva: ${accessories.map((id) => ACCESSORY_NAMES[id]).join(', ')}`
      : 'Gana accesorios al subir de rango';
  const line = reduce && tap.count > 0 ? gmoLine('tap', tap.count - 1) : null;

  const react = () => {
    const now = Date.now();
    const taps = [...recentTaps.current.filter((at) => now - at <= SECRET_WINDOW_MS), now];
    const secret = taps.length >= SECRET_TAPS;
    recentTaps.current = secret ? [] : taps;
    const scene = secret ? TAP_SECRET : pickTapReaction(lastReaction.current, Math.random);
    lastReaction.current = scene;
    setTap((previous) => ({ count: previous.count + 1, scene }));
  };

  return (
    <Card
      variant="section"
      padding="md"
      style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }, style]}
    >
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Toca a GMO"
        accessibilityHint="Reacciona"
        onPress={react}
        haptic={false}
        style={{ minWidth: 44, minHeight: 44 }}
      >
        {/* La clave reinicia la escena en cada toque. */}
        <GmoCharacter
          key={tap.count}
          scene={tap.scene}
          gains={gains}
          accessories={accessories}
          size={96}
          play={tap.count > 0}
        />
      </PressableScale>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text weight="bold">Tus brazos de GMO</Text>
        <Text tone="secondary">{level}</Text>
        <Text variant="caption" tone="muted">{goal}</Text>
        <Text variant="caption" tone="muted">{wearing}</Text>
        {line !== null && (
          <Text weight="semibold" accessibilityLabel={`GMO dice: ${line}`}>
            {line}
          </Text>
        )}
      </View>
    </Card>
  );
}
