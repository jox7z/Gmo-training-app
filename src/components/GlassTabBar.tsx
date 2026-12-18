/**
 * GlassTabBar — cápsula flotante de navegación principal.
 *
 * iOS 26+: cristal real (Liquid Glass) con `expo-glass-effect`.
 * Android, web e iOS anteriores: desenfoque + velo con la misma forma.
 * "Reducir transparencia": cápsula opaca.
 *
 * La burbuja (`lens`) vive en el hilo de UI:
 * - sigue el deslizamiento del PagerView fotograma a fotograma (`progress`);
 * - se estira entre pestañas como una gota y vuelve a su forma al llegar;
 * - se puede arrastrar con el dedo por la cápsula y suelta en la pestaña más cercana.
 * "Reducir movimiento": sin estiramiento ni rebote; la burbuja salta.
 */
import { useCallback, useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { colors, glass, radius, spacing } from '@/theme/tokens';
import { TabIcon } from '@/components/TabIcon';
import { Text } from '@/components/ui/Text';
import { useReduceMotion } from '@/components/ui/useReduceMotion';
import { useReduceTransparency } from '@/components/ui/useReduceTransparency';
import type { MainTabName } from '@/store/mainTabs';

/** Alto de la cápsula. Las pantallas reservan su espacio con `TAB_BAR_CLEARANCE`. */
export const GLASS_TAB_BAR_HEIGHT = 62;
const ROW_PADDING = spacing.xs;
/** Resorte corto y poco amortiguado: llega rápido con un rebote leve. */
const LENS_SPRING = { damping: 18, stiffness: 320, mass: 0.7 } as const;
const STRETCH_X = 0.22;
const SQUASH_Y = 0.08;
const LIFT = 0.08;

// Se consulta una vez: la disponibilidad no cambia durante la sesión.
const LIQUID_GLASS =
  Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

/** Distancia de la cápsula al borde inferior de la pantalla. */
export function glassTabBarBottom(insetBottom: number): number {
  return Math.max(insetBottom - spacing.sm, spacing.md);
}

function selectionHaptic() {
  Haptics.selectionAsync().catch(() => {});
}

interface Props {
  tabs: readonly { key: MainTabName; label: string }[];
  activeIndex: number;
  /** Página del PagerView en coma flotante (posición + desplazamiento). */
  progress: SharedValue<number>;
  onTabPress: (index: number) => void;
  insetBottom: number;
}

export function GlassTabBar({ tabs, activeIndex, progress, onTabPress, insetBottom }: Props) {
  const reduceMotion = useReduceMotion();
  const reduceTransparency = useReduceTransparency();
  const count = tabs.length;

  const itemWidth = useSharedValue(0);
  const dragging = useSharedValue(0);
  const dragX = useSharedValue(0);
  const dragIndex = useSharedValue(0);
  const releaseOffset = useSharedValue(0);
  const lifted = useSharedValue(0);
  const motion = useSharedValue(reduceMotion ? 0 : 1);

  useEffect(() => {
    motion.value = reduceMotion ? 0 : 1;
  }, [motion, reduceMotion]);

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      itemWidth.value = (e.nativeEvent.layout.width - ROW_PADDING * 2) / count;
    },
    [count, itemWidth],
  );

  const lift = useCallback(
    (up: boolean) => {
      // Al empezar un arrastre la pulsación se cancela: la burbuja sigue levantada.
      if (!up && dragging.value) return;
      lifted.value = reduceMotion ? 0 : withSpring(up ? 1 : 0, LENS_SPRING);
    },
    [dragging, lifted, reduceMotion],
  );

  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .onStart((e) => {
      const w = itemWidth.value;
      if (w <= 0) return;
      dragging.value = 1;
      releaseOffset.value = 0;
      dragX.value = Math.min(Math.max(e.x - w / 2, ROW_PADDING), ROW_PADDING + (count - 1) * w);
      dragIndex.value = Math.round(progress.value);
      if (motion.value) lifted.value = withSpring(1, LENS_SPRING);
    })
    .onUpdate((e) => {
      const w = itemWidth.value;
      if (w <= 0 || !dragging.value) return;
      dragX.value = Math.min(Math.max(e.x - w / 2, ROW_PADDING), ROW_PADDING + (count - 1) * w);
      const index = Math.round((dragX.value - ROW_PADDING) / w);
      if (index !== dragIndex.value) {
        dragIndex.value = index;
        runOnJS(selectionHaptic)();
      }
    })
    .onFinalize(() => {
      const w = itemWidth.value;
      if (!dragging.value || w <= 0) return;
      const target = Math.min(Math.max(Math.round((dragX.value - ROW_PADDING) / w), 0), count - 1);
      // La burbuja parte de donde la soltó el dedo y se asienta mientras la página llega.
      releaseOffset.value = dragX.value - (ROW_PADDING + progress.value * w);
      releaseOffset.value = motion.value ? withSpring(0, LENS_SPRING) : 0;
      dragging.value = 0;
      lifted.value = motion.value ? withSpring(0, LENS_SPRING) : 0;
      runOnJS(onTabPress)(target);
    });

  const lensStyle = useAnimatedStyle(() => {
    const w = itemWidth.value;
    const x = dragging.value
      ? dragX.value
      : ROW_PADDING + progress.value * w + releaseOffset.value;
    // 0 sobre una pestaña, 1 a mitad de camino: la gota se estira al viajar.
    const frac = progress.value - Math.floor(progress.value);
    const travel = dragging.value ? 0 : Math.sin(Math.PI * frac) * motion.value;
    const grow = 1 + LIFT * lifted.value;
    return {
      width: w,
      opacity: w > 0 ? 1 : 0,
      transform: [
        { translateX: x },
        { scaleX: (1 + STRETCH_X * travel) * grow },
        { scaleY: (1 - SQUASH_Y * travel) * grow },
      ],
    };
  });

  const useLiquidGlass = LIQUID_GLASS && !reduceTransparency;
  const Capsule = useLiquidGlass ? GlassView : View;
  const capsuleProps = useLiquidGlass
    ? { glassEffectStyle: 'regular' as const, colorScheme: 'dark' as const }
    : {};

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dock, { bottom: glassTabBarBottom(insetBottom) }]}
    >
      <Capsule
        {...capsuleProps}
        style={[
          styles.capsule,
          !useLiquidGlass && styles.capsuleFallback,
          reduceTransparency && styles.capsuleOpaque,
        ]}
      >
        {!useLiquidGlass && !reduceTransparency && (
          <>
            <BlurView
              tint={glass.tabBar.tint}
              intensity={glass.tabBar.intensity}
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
            />
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.veil]} />
          </>
        )}

        <GestureDetector gesture={pan}>
          <View
            accessibilityRole="tablist"
            accessibilityLabel="Navegación principal"
            onLayout={handleLayout}
            style={styles.row}
          >
            <Animated.View pointerEvents="none" style={[styles.lens, lensStyle]} />

            {tabs.map((tab, i) => {
              const active = activeIndex === i;
              const color = active ? colors.primary.DEFAULT : colors.text.muted;
              return (
                // Sin escala propia: la respuesta táctil es la burbuja, como en iOS.
                <Pressable
                  key={tab.key}
                  onPressIn={() => lift(true)}
                  onPressOut={() => lift(false)}
                  onPress={() => {
                    if (active) return;
                    selectionHaptic();
                    onTabPress(i);
                  }}
                  accessibilityRole="tab"
                  accessibilityLabel={tab.label}
                  accessibilityState={{ selected: active }}
                  style={styles.item}
                >
                  <TabIcon name={tab.key} color={color} focused={active} />
                  <Text
                    variant="caption"
                    tone={active ? 'brand' : 'muted'}
                    weight={active ? 'bold' : 'semibold'}
                    numberOfLines={1}
                    // "Comunidad" no cabe entera a 11 px en pantallas de 360.
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </GestureDetector>
      </Capsule>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
  },
  // Cápsula real: la geometría de píldora es la forma del componente, no decoración.
  capsule: {
    height: GLASS_TAB_BAR_HEIGHT,
    borderRadius: radius.pill,
  },
  capsuleFallback: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.tabBar.hairline,
  },
  capsuleOpaque: {
    backgroundColor: colors.bg.raised,
  },
  veil: {
    backgroundColor: glass.tabBar.overlay,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ROW_PADDING,
  },
  lens: {
    position: 'absolute',
    left: 0,
    top: ROW_PADDING,
    bottom: ROW_PADDING,
    borderRadius: radius.pill,
    backgroundColor: glass.tabBar.lens,
  },
  item: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs / 2,
  },
});
