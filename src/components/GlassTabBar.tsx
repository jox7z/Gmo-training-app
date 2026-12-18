/**
 * GlassTabBar — cápsula flotante de navegación principal.
 *
 * iOS 26+: cristal real (Liquid Glass) con `expo-glass-effect`.
 * Android, web e iOS anteriores: desenfoque + velo con la misma forma.
 * "Reducir transparencia": cápsula opaca. "Reducir movimiento": la burbuja
 * de la pestaña activa salta sin deslizarse.
 */
import { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, glass, radius, spacing } from '@/theme/tokens';
import { TabIcon } from '@/components/TabIcon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { useReduceMotion } from '@/components/ui/useReduceMotion';
import { useReduceTransparency } from '@/components/ui/useReduceTransparency';
import type { MainTabName } from '@/store/mainTabs';

/** Alto de la cápsula. Las pantallas reservan su espacio con `TAB_BAR_CLEARANCE`. */
export const GLASS_TAB_BAR_HEIGHT = 62;
const ROW_PADDING = spacing.xs;
const LENS_SPRING = { damping: 22, stiffness: 260, mass: 0.8 } as const;

// Se consulta una vez: la disponibilidad no cambia durante la sesión.
const LIQUID_GLASS =
  Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

/** Distancia de la cápsula al borde inferior de la pantalla. */
export function glassTabBarBottom(insetBottom: number): number {
  return Math.max(insetBottom - spacing.sm, spacing.md);
}

interface Props {
  tabs: readonly { key: MainTabName; label: string }[];
  activeIndex: number;
  onTabPress: (index: number) => void;
  insetBottom: number;
}

export function GlassTabBar({ tabs, activeIndex, onTabPress, insetBottom }: Props) {
  const reduceMotion = useReduceMotion();
  const reduceTransparency = useReduceTransparency();
  const [rowWidth, setRowWidth] = useState(0);
  const lensX = useSharedValue(0);

  const itemWidth = rowWidth > 0 ? (rowWidth - ROW_PADDING * 2) / tabs.length : 0;

  useEffect(() => {
    if (itemWidth <= 0) return;
    const target = ROW_PADDING + activeIndex * itemWidth;
    lensX.value = reduceMotion ? target : withSpring(target, LENS_SPRING);
  }, [activeIndex, itemWidth, lensX, reduceMotion]);

  const lensStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: lensX.value }],
  }));

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    setRowWidth(e.nativeEvent.layout.width);
  }, []);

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

        <View
          accessibilityRole="tablist"
          accessibilityLabel="Navegación principal"
          onLayout={handleLayout}
          style={styles.row}
        >
          {itemWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[styles.lens, { width: itemWidth }, lensStyle]}
            />
          )}

          {tabs.map((tab, i) => {
            const active = activeIndex === i;
            const color = active ? colors.primary.DEFAULT : colors.text.muted;
            return (
              <PressableScale
                key={tab.key}
                onPress={() => onTabPress(i)}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: active }}
                haptic={active ? false : Haptics.ImpactFeedbackStyle.Light}
                pressScale={0.92}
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
              </PressableScale>
            );
          })}
        </View>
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
