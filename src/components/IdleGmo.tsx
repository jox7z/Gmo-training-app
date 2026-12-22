/**
 * IdleGmo — GMO se asoma por un costado cuando nadie toca la pantalla.
 *
 * Envuelve las pestañas para enterarse de cada toque sin consumirlo. La política
 * (cuánto esperar, cuántas veces) vive en `src/lib/gmoPeek.ts`.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, Keyboard, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { GmoCharacter } from '@/components/GmoCharacter';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import {
  PEEK_FOUND_MS,
  PEEK_VISIBLE_MS,
  nextPeekDelay,
  type PeekSession,
} from '@/lib/gmoPeek';
import { gmoGainsForStreak, gmoLine } from '@/lib/gmoScenes';
import { useAppStore } from '@/store/app';
import { duration, useMotion } from '@/theme/motion';
import { colors, radius, spacing } from '@/theme/tokens';

const GMO_SIZE = 176;
/** Parte del dibujo fuera de la pantalla: solo espía con un ojo. */
const HIDDEN_WIDTH = 126;

/** Vive en el módulo: cambiar de pantalla no reinicia la cuenta de la sesión. */
const session: PeekSession = { count: 0, lastPeekAt: null };

interface Peek {
  id: number;
  side: 'left' | 'right';
}

interface IdleGmoProps {
  /** `false` cuando otra pantalla (p. ej. un entrenamiento) tapa las pestañas. */
  enabled: boolean;
  /** Espacio inferior que ocupa la barra de pestañas. */
  bottom: number;
  children: ReactNode;
}

export function IdleGmo({ enabled, bottom, children }: IdleGmoProps) {
  const [peek, setPeek] = useState<Peek | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canPeek = useRef(false);

  const arm = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!canPeek.current) return;
    const delay = nextPeekDelay(session, Date.now());
    if (delay === null) return;

    timer.current = setTimeout(() => {
      void AccessibilityInfo.isScreenReaderEnabled()
        .catch(() => false)
        .then((reading) => {
          // Con lector de pantalla sería una interrupción, no una gracia.
          if (reading || !canPeek.current || Keyboard.isVisible()) return;
          session.count += 1;
          session.lastPeekAt = Date.now();
          setPeek({ id: session.count, side: session.count % 2 ? 'right' : 'left' });
        });
    }, delay);
  }, []);

  useEffect(() => {
    const refresh = (active: boolean) => {
      canPeek.current = enabled && active;
      if (!canPeek.current) setPeek(null);
      arm();
    };
    refresh(AppState.currentState === 'active');
    const app = AppState.addEventListener('change', (state) => refresh(state === 'active'));
    // Escribir no genera toques en la pantalla: al cerrar el teclado se empieza de cero.
    const keyboard = Keyboard.addListener('keyboardDidHide', arm);

    return () => {
      canPeek.current = false;
      if (timer.current) clearTimeout(timer.current);
      app.remove();
      keyboard.remove();
    };
  }, [arm, enabled]);

  const dismiss = useCallback(() => {
    setPeek(null);
    arm();
  }, [arm]);

  return (
    <View style={styles.fill}>
      <View
        style={styles.fill}
        // Se entera del toque antes que nadie y devuelve `false` para no quedárselo.
        onStartShouldSetResponderCapture={() => {
          dismiss();
          return false;
        }}
      >
        {children}
      </View>
      <PeekingGmo peek={peek} bottom={bottom} onDone={dismiss} />
    </View>
  );
}

function PeekingGmo({
  peek,
  bottom,
  onDone,
}: {
  peek: Peek | null;
  bottom: number;
  onDone: () => void;
}) {
  // Conserva la última visita mientras se esconde.
  const [shown, setShown] = useState<Peek | null>(null);
  if (peek && peek !== shown) setShown(peek);

  const gone = useCallback(() => setShown(null), []);
  if (!shown) return null;
  return (
    <Visit
      key={shown.id}
      peek={shown}
      leaving={peek === null}
      bottom={bottom}
      onDone={onDone}
      onGone={gone}
    />
  );
}

function Visit({
  peek,
  leaving,
  bottom,
  onDone,
  onGone,
}: {
  peek: Peek;
  leaving: boolean;
  bottom: number;
  onDone: () => void;
  onGone: () => void;
}) {
  const { reduce, spring } = useMotion();
  const [found, setFound] = useState(false);
  const gains = gmoGainsForStreak(useAppStore((s) => s.streakWeeks));
  const accessories = useGmoAccessories();
  const progress = useSharedValue(0);
  const fromRight = peek.side === 'right';
  const line = gmoLine(found ? 'found' : 'peek', peek.id - 1);

  useEffect(() => {
    cancelAnimation(progress);
    if (reduce) progress.value = leaving ? 0 : 1;
    else if (leaving) progress.value = withTiming(0, { duration: duration.base });
    else progress.value = withSpring(1, spring('enter'));

    if (!leaving) return;
    const timer = setTimeout(onGone, reduce ? 0 : duration.base);
    return () => clearTimeout(timer);
  }, [leaving, onGone, progress, reduce, spring]);

  useEffect(() => {
    if (leaving) return;
    const timer = setTimeout(onDone, found ? PEEK_FOUND_MS : PEEK_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [found, leaving, onDone]);

  const direction = fromRight ? 1 : -1;
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: (1 - progress.value) * direction * 220 }],
  }));
  const bubble = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, progress.value * 2 - 1)),
  }));

  return (
    <View style={[styles.layer, { bottom: bottom + spacing['3xl'] }]}>
      <View style={[styles.row, { flexDirection: fromRight ? 'row' : 'row-reverse' }]}>
        <Animated.View style={[styles.bubble, bubble]}>
          <Text variant="body" weight="semibold" style={styles.line}>
            {line}
          </Text>
        </Animated.View>
        <Animated.View
          style={[fromRight ? { marginRight: -HIDDEN_WIDTH } : { marginLeft: -HIDDEN_WIDTH }, slide]}
        >
          <PressableScale
            disabled={leaving || found}
            onPress={() => setFound(true)}
            accessibilityRole="button"
            accessibilityLabel={`GMO pregunta: ${line}`}
          >
            <View style={fromRight ? undefined : styles.mirror}>
              <GmoCharacter
                scene="peek"
                gains={gains}
                size={GMO_SIZE}
                accessories={accessories}
              />
            </View>
          </PressableScale>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  layer: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
    pointerEvents: 'box-none',
  },
  row: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    pointerEvents: 'box-none',
  },
  bubble: {
    flexShrink: 1,
    maxWidth: 190,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.text.primary,
    pointerEvents: 'none',
  },
  line: { color: colors.bg.base },
  mirror: { transform: [{ scaleX: -1 }] },
});
