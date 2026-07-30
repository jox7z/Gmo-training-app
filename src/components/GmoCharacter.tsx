/**
 * GmoCharacter — GMO dibujado por piezas y animado.
 *
 * Cada pieza es un SVG fijo dentro de una vista que rota o escala sobre su
 * articulación. Solo se animan transformaciones y opacidad en el hilo de UI: el
 * dibujo nunca se vuelve a pintar. La coreografía vive en `src/lib/gmoScenes.ts`.
 */
import { memo, useEffect, useMemo, type ComponentProps, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import {
  BASE_POSE,
  EYES,
  MOUTH,
  SPARKS_MS,
  SPARKS_START_MS,
  finalPose,
  sceneDuration,
  trackFor,
  valueAt,
  type GmoGains,
  type GmoKeyframe,
  type GmoPose,
  type GmoScene,
} from '@/lib/gmoScenes';
import { useMotion } from '@/theme/motion';
import { colors } from '@/theme/tokens';

/** Lienzo del dibujo, en unidades propias. El cuerpo queda centrado. */
const STAGE = { x: -30, y: 0, width: 460, height: 372 };

const INK = {
  red: '#FF3A24',
  cream: '#FFF6EA',
  screen: '#060606',
  groove: '#1C1B1A',
  shine: '#716D6A',
  ground: '#1B1A19',
} as const;

const EASE = {
  bounce: Easing.bezierFn(0.34, 1.56, 0.64, 1),
  soft: Easing.bezierFn(0.3, 0, 0.2, 1),
  drop: Easing.bezierFn(0.5, 0, 0.9, 0.5),
  launch: Easing.bezierFn(0.1, 0.8, 0.3, 1),
};

const POSE_KEYS = Object.keys(BASE_POSE) as (keyof GmoPose)[];

type PoseValues = { [K in keyof GmoPose]: SharedValue<number> };
type Box = readonly [x: number, y: number, width: number, height: number];

/** Trozo de dibujo recortado a su caja. */
function Art({
  box: [x, y, width, height],
  k,
  children,
}: {
  box: Box;
  k: number;
  children: ReactNode;
}) {
  return (
    <View style={{ position: 'absolute', left: (x - STAGE.x) * k, top: (y - STAGE.y) * k }}>
      <Svg width={width * k} height={height * k} viewBox={`${x} ${y} ${width} ${height}`}>
        <Defs>
          <LinearGradient id="gmo-cream" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF6EA" />
            <Stop offset="0.6" stopColor="#F6E5D3" />
            <Stop offset="1" stopColor="#D9C1AA" />
          </LinearGradient>
          <LinearGradient id="gmo-limb" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#DCC5AF" />
            <Stop offset="0.45" stopColor="#FFF3E6" />
            <Stop offset="1" stopColor="#EAD5C1" />
          </LinearGradient>
          <LinearGradient id="gmo-dark" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#5B5856" />
            <Stop offset="1" stopColor="#2D2B2A" />
          </LinearGradient>
          <RadialGradient id="gmo-ball" cx="0.35" cy="0.3" r="0.8">
            <Stop offset="0" stopColor="#FF8A70" />
            <Stop offset="0.45" stopColor="#FF3A24" />
            <Stop offset="1" stopColor="#C41F10" />
          </RadialGradient>
          <RadialGradient id="gmo-muscle" cx="0.62" cy="0.4" r="0.75">
            <Stop offset="0" stopColor="#FFFAF3" />
            <Stop offset="0.6" stopColor="#F6E5D3" />
            <Stop offset="1" stopColor="#DCC3AB" />
          </RadialGradient>
        </Defs>
        {children}
      </Svg>
    </View>
  );
}

/** Capa del tamaño del lienzo que gira o escala sobre `pivot`. */
function Joint({
  pivot = [200, 186],
  k,
  style,
  children,
}: {
  pivot?: readonly [number, number];
  k: number;
  style: ComponentProps<typeof Animated.View>['style'];
  children: ReactNode;
}) {
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          width: STAGE.width * k,
          height: STAGE.height * k,
          transformOrigin: [(pivot[0] - STAGE.x) * k, (pivot[1] - STAGE.y) * k, 0],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Scoop que sale del puño. El polvo mengua hacia el borde cuando se lo come. */
function Scoop({ pose: { scoop, powder }, k }: { pose: PoseValues; k: number }) {
  const scoopStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, scoop.value * 3)),
    transform: [{ scale: Math.max(0, scoop.value) }],
  }));
  const powderStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, powder.value * 3)),
    transform: [{ scaleX: Math.max(0, powder.value) }],
  }));
  const gold = colors.metal.gold.DEFAULT;

  return (
    <Joint pivot={[288, 322]} k={k} style={scoopStyle}>
      <Joint pivot={[276, 358]} k={k} style={powderStyle}>
        <Art box={[254, 340, 24, 36]} k={k}>
          <Path d="M276 344c-10 0-12 4-14 8-7 3-7 9 0 13 2 5 5 7 14 7z" fill="#FFFFFF" />
        </Art>
      </Joint>
      <Art box={[268, 324, 38, 54]} k={k}>
        <Rect x={284} y={326} width={8} height={24} rx={3} fill={colors.metal.gold.dark} />
        <Path d="M274 343l20 3c8 5 8 19 0 24l-20 3z" fill={gold} />
        <Rect x={271} y={340} width={6} height={36} rx={3} fill={colors.metal.gold.dark} />
      </Art>
    </Joint>
  );
}

function Forearm({
  side,
  pose,
  withScoop,
  k,
}: {
  side: 'r' | 'l';
  pose: PoseValues;
  withScoop: boolean;
  k: number;
}) {
  const elbow = pose[`${side}Elbow`];
  const { rHand } = pose;
  const elbowStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${elbow.value}deg` }] }));
  const handStyle = useAnimatedStyle(() => ({
    transform: [{ scale: side === 'r' ? rHand.value : 1 }],
  }));

  return (
    <Joint pivot={[288, 262]} k={k} style={elbowStyle}>
      <Art box={[268, 252, 40, 62]} k={k}>
        <Path d="M276 262c0-7 24-7 24 0l5 40c1 10-35 10-34 0z" fill="url(#gmo-limb)" />
      </Art>
      <Joint pivot={[288, 318]} k={k} style={handStyle}>
        {withScoop && <Scoop pose={pose} k={k} />}
        <Art box={[268, 300, 40, 38]} k={k}>
          <Rect x={271} y={303} width={34} height={32} rx={12} fill="url(#gmo-dark)" />
          <Path
            d="M280 319v11M288 320v11M296 319v11"
            stroke={INK.groove}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <Path
            d="M273 315c8-6 20-6 28 0"
            stroke={INK.shine}
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
          />
        </Art>
      </Joint>
    </Joint>
  );
}

/**
 * Copia del antebrazo derecho que se ve solo mientras GMO come: el resto del
 * brazo sigue detrás del cuerpo.
 */
function FrontForearm({ pose, k }: { pose: PoseValues; k: number }) {
  const { rShoulder, front } = pose;
  const style = useAnimatedStyle(() => ({
    opacity: front.value > 0.5 ? 1 : 0,
    transform: [{ rotate: `${rShoulder.value}deg` }],
  }));

  return (
    <Joint pivot={[288, 192]} k={k} style={style}>
      <Forearm side="r" pose={pose} withScoop k={k} />
      <Art box={[272, 246, 32, 32]} k={k}>
        <Circle cx={288} cy={262} r={13} fill="url(#gmo-dark)" />
      </Art>
    </Joint>
  );
}

function Arm({
  side,
  pose,
  gains,
  withScoop = false,
  k,
}: {
  side: 'r' | 'l';
  pose: PoseValues;
  gains: GmoGains;
  withScoop?: boolean;
  k: number;
}) {
  const shoulder = pose[`${side}Shoulder`];
  const flex = pose[`${side}Flex`];
  const { bands } = pose;
  const bulk = 0.5 + gains * 0.25;

  const shoulderStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${shoulder.value}deg` }],
  }));
  const tricepsStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: bulk * (1 + flex.value * 0.12) }, { scaleY: 0.85 + bulk * 0.15 }],
  }));
  const bicepsStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: bulk * (1 + flex.value * 0.5) }, { scaleY: 0.8 + bulk * 0.2 }],
  }));
  const bandStyle = useAnimatedStyle(() => {
    const away = 1 - bands.value;
    return {
      opacity: Math.max(0, Math.min(1, bands.value)),
      transform: [
        { translateX: away * 34 * k },
        { translateY: away * -46 * k },
        { rotate: `${away * 140}deg` },
        { scale: 1 - away * 0.3 },
      ],
    };
  });

  return (
    <Joint pivot={[288, 192]} k={k} style={shoulderStyle}>
      <Forearm side={side} pose={pose} withScoop={withScoop} k={k} />
      <Joint pivot={[286, 229]} k={k} style={tricepsStyle}>
        <Art box={[266, 202, 30, 54]} k={k}>
          <Ellipse cx={281} cy={229} rx={13} ry={25} fill="#DCC5AF" />
        </Art>
      </Joint>
      <Art box={[274, 190, 28, 74]} k={k}>
        <Rect x={276} y={192} width={24} height={70} rx={12} fill="url(#gmo-limb)" />
      </Art>
      <Joint pivot={[290, 229]} k={k} style={bicepsStyle}>
        <Art box={[278, 204, 38, 50]} k={k}>
          <Ellipse cx={297} cy={229} rx={17} ry={23} fill="url(#gmo-muscle)" />
          <Path
            d="M306 217c5 6 6 15 2 22"
            stroke="#C9AE95"
            strokeWidth={2.5}
            strokeLinecap="round"
            fill="none"
          />
        </Art>
      </Joint>
      <Joint pivot={[292, 208]} k={k} style={bandStyle}>
        <Art box={[270, 202, 37, 13]} k={k}>
          <Rect x={272} y={204} width={33} height={9} rx={3} fill={INK.red} />
        </Art>
      </Joint>
      <Art box={[272, 176, 32, 100]} k={k}>
        <Circle cx={288} cy={262} r={13} fill="url(#gmo-dark)" />
        <Circle cx={288} cy={192} r={15} fill="url(#gmo-dark)" />
      </Art>
    </Joint>
  );
}

/** Una expresión: visible solo cuando su índice es el activo. */
function Face({
  current,
  index,
  k,
  children,
}: {
  current: SharedValue<number>;
  index: number;
  k: number;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: Math.round(current.value) === index ? 1 : 0,
  }));
  return (
    <Joint k={k} style={style}>
      <Art box={[140, 140, 120, 108]} k={k}>
        {children}
      </Art>
    </Joint>
  );
}

const SPARK_COUNT = 14;

function Spark({ index, clock, k }: { index: number; clock: SharedValue<number>; k: number }) {
  const angle = Math.PI * (1 + index / (SPARK_COUNT - 1));
  const radius = 175 + (index % 3) * 18;
  const dx = Math.cos(angle) * radius * k;
  const dy = Math.sin(angle) * radius * 0.85 * k;

  const style = useAnimatedStyle(() => {
    const linear = Math.max(0, Math.min(1, (clock.value - SPARKS_START_MS) / SPARKS_MS));
    const p = 1 - Math.pow(1 - linear, 3);
    return {
      opacity: interpolate(p, [0, 0.05, 0.65, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: dx * p },
        { translateY: dy * p + 26 * k * p * p },
        { rotate: `${index * 70 * p}deg` },
        { scale: interpolate(p, [0, 0.65, 1], [1, 1, 0.3]) },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: (197 - STAGE.x) * k,
          top: 170 * k,
          width: 6 * k,
          height: (index % 2 ? 6 : 14) * k,
          borderRadius: 2 * k,
          backgroundColor: colors.metal.gold.DEFAULT,
        },
        style,
      ]}
    />
  );
}

function usePoseValues(initial: GmoPose): PoseValues {
  return {
    rShoulder: useSharedValue(initial.rShoulder),
    rElbow: useSharedValue(initial.rElbow),
    lShoulder: useSharedValue(initial.lShoulder),
    lElbow: useSharedValue(initial.lElbow),
    rFlex: useSharedValue(initial.rFlex),
    lFlex: useSharedValue(initial.lFlex),
    rHand: useSharedValue(initial.rHand),
    y: useSharedValue(initial.y),
    tilt: useSharedValue(initial.tilt),
    scaleX: useSharedValue(initial.scaleX),
    scaleY: useSharedValue(initial.scaleY),
    antenna: useSharedValue(initial.antenna),
    lookX: useSharedValue(initial.lookX),
    lookY: useSharedValue(initial.lookY),
    eyes: useSharedValue(initial.eyes),
    mouth: useSharedValue(initial.mouth),
    scoop: useSharedValue(initial.scoop),
    powder: useSharedValue(initial.powder),
    crumbs: useSharedValue(initial.crumbs),
    front: useSharedValue(initial.front),
    bands: useSharedValue(initial.bands),
  };
}

interface GmoCharacterProps {
  scene?: GmoScene;
  gains?: GmoGains;
  /** Alto del dibujo; el ancho es proporcional para que quepan los brazos. */
  size?: number;
  /** Mantiene la pose inicial hasta que sea `true` (p. ej. con un modal encima). */
  play?: boolean;
  /** Sin etiqueta es decorativo y el lector de pantalla lo ignora. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export const GmoCharacter = memo(function GmoCharacter({
  scene = 'idle',
  gains = 1,
  size = 152,
  play = true,
  accessibilityLabel,
  style,
}: GmoCharacterProps) {
  const { reduce } = useMotion();
  // `reduce` empieza en `true` hasta que responde el sistema. Este valor es
  // síncrono y evita enseñar un instante la pose final antes de animar.
  const startsReduced = useReducedMotion();
  const pose = usePoseValues(startsReduced ? finalPose(scene) : BASE_POSE);
  const clock = useSharedValue(startsReduced ? sceneDuration(scene) : 0);
  const k = size / STAGE.height;
  // Al asomarse, el borde de la pantalla le tapa medio cuerpo: no hay suelo.
  const hasLegs = scene !== 'peek';

  const tracks = useMemo(
    () =>
      POSE_KEYS.map((key): [keyof GmoPose, GmoKeyframe[], number] => [
        key,
        trackFor(scene, key),
        BASE_POSE[key],
      ]).filter(([, frames]) => frames.length > 0),
    [scene],
  );

  // Un solo reloj mueve todas las piezas: con fotogramas perdidos no se desfasan.
  useAnimatedReaction(
    () => clock.value,
    (time) => {
      for (const [key, frames, initial] of tracks) {
        pose[key].value = valueAt(frames, initial, time, EASE);
      }
    },
    [tracks],
  );

  useEffect(() => {
    const total = sceneDuration(scene);
    cancelAnimation(clock);
    clock.value = reduce && startsReduced ? total : 0;
    if (play && !reduce && total > 0) {
      clock.value = withTiming(total, { duration: total, easing: Easing.linear });
    }
    return () => cancelAnimation(clock);
  }, [clock, play, reduce, scene, startsReduced]);

  const { y, tilt, scaleX, scaleY, antenna, lookX, lookY, eyes, mouth, crumbs } = pose;
  const jumpStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value * k }] }));
  const shadowStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 + y.value / 160 }] }));
  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${tilt.value}deg` },
      { scaleX: scaleX.value },
      { scaleY: scaleY.value },
    ],
  }));
  const antennaStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${antenna.value}deg` }],
  }));
  const lookStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: lookX.value * k }, { translateY: lookY.value * k }],
  }));
  const crumbsStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, crumbs.value)),
  }));

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      style={[{ width: STAGE.width * k, height: size, pointerEvents: 'none' }, style]}
    >
      {hasLegs && (
        <Joint pivot={[200, 350]} k={k} style={shadowStyle}>
          <Art box={[102, 340, 196, 20]} k={k}>
            <Ellipse cx={200} cy={350} rx={96} ry={9} fill={INK.ground} />
          </Art>
        </Joint>
      )}
      {scene === 'record' &&
        Array.from({ length: SPARK_COUNT }, (_, i) => (
          <Spark key={i} index={i} clock={clock} k={k} />
        ))}

      <Joint k={k} style={jumpStyle}>
        {hasLegs && (
          <Art box={[130, 266, 140, 82]} k={k}>
            {[165, 237].map((x) => (
              <G key={x} transform={`translate(${x} 0)`}>
                <Rect x={-12} y={268} width={24} height={44} rx={6} fill="url(#gmo-dark)" />
                <Path d="M-30 338v-8c0-16 12-26 28-26s30 10 30 26v8z" fill="url(#gmo-dark)" />
                <Rect x={-33} y={332} width={64} height={14} rx={7} fill="url(#gmo-cream)" />
              </G>
            ))}
          </Art>
        )}

        <Joint pivot={[200, 300]} k={k} style={bodyStyle}>
          <Joint pivot={[200, 98]} k={k} style={antennaStyle}>
            <Art box={[181, 31, 38, 69]} k={k}>
              <Rect x={194} y={62} width={12} height={36} rx={4} fill="url(#gmo-dark)" />
              <Circle cx={200} cy={50} r={17} fill="url(#gmo-ball)" />
            </Art>
          </Joint>

          <Joint k={k} style={{ transform: [{ scaleX: -1 }] }}>
            <Arm side="l" pose={pose} gains={gains} k={k} />
          </Joint>
          <Arm side="r" pose={pose} gains={gains} withScoop={scene === 'record'} k={k} />

          <Art box={[106, 88, 188, 194]} k={k}>
            <Rect x={187} y={91} width={26} height={9} rx={4} fill="#3A3836" />
            <Rect x={110} y={96} width={182} height={184} rx={50} fill="#CDB39B" />
            <Rect x={108} y={94} width={180} height={182} rx={50} fill="url(#gmo-cream)" />
            <Rect x={129} y={117} width={138} height={134} rx={36} fill="#D8C0AA" />
            <Rect x={131} y={120} width={136} height={132} rx={34} fill={INK.screen} />
            <Path
              d="M146 132c10-7 22-8 40-8"
              stroke="#FFFFFF"
              strokeOpacity={0.12}
              strokeWidth={5}
              strokeLinecap="round"
              fill="none"
            />
          </Art>

          <Joint k={k} style={lookStyle}>
            <Face current={eyes} index={EYES.normal} k={k}>
              <Rect x={159} y={156} width={15} height={43} rx={7.5} fill={INK.red} />
              <Rect x={226} y={156} width={15} height={43} rx={7.5} fill={INK.red} />
            </Face>
            <Face current={eyes} index={EYES.smug} k={k}>
              <Path d="M154 180l26 5c0 12-4 18-12 18s-14-8-14-23z" fill={INK.red} />
              <Path d="M220 185l26-5c0 15-6 23-14 23s-12-6-12-18z" fill={INK.red} />
              <Path
                d="M222 160l26-9M153 168l24 3"
                stroke={INK.red}
                strokeWidth={8}
                strokeLinecap="round"
              />
            </Face>
            <Face current={eyes} index={EYES.happy} k={k}>
              <Path
                d="M152 188c4-18 25-18 29 0M219 188c4-18 25-18 29 0"
                stroke={INK.red}
                strokeWidth={10}
                strokeLinecap="round"
                fill="none"
              />
            </Face>
            <Face current={eyes} index={EYES.wink} k={k}>
              <Rect x={159} y={156} width={15} height={43} rx={7.5} fill={INK.red} />
              <Path
                d="M220 182c8 6 18 6 27 0"
                stroke={INK.red}
                strokeWidth={10}
                strokeLinecap="round"
                fill="none"
              />
            </Face>
            <Face current={mouth} index={MOUTH.smile} k={k}>
              <Path
                d="M184 213c7 9 25 9 32 0"
                stroke={INK.red}
                strokeWidth={8}
                strokeLinecap="round"
                fill="none"
              />
            </Face>
            <Face current={mouth} index={MOUTH.smirk} k={k}>
              <Path
                d="M181 219c14 3 28-1 37-12"
                stroke={INK.red}
                strokeWidth={8}
                strokeLinecap="round"
                fill="none"
              />
            </Face>
            <Face current={mouth} index={MOUTH.grin} k={k}>
              <Path d="M172 208h56c0 19-12 31-28 31s-28-12-28-31z" fill={INK.red} />
              <Path d="M178 208h44v7h-44z" fill={INK.cream} />
            </Face>
            <Face current={mouth} index={MOUTH.open} k={k}>
              <Ellipse cx={200} cy={221} rx={8} ry={9} fill={INK.red} />
            </Face>
            <Face current={mouth} index={MOUTH.wide} k={k}>
              <Ellipse cx={200} cy={219} rx={20} ry={17} fill={INK.red} />
            </Face>
            {scene === 'record' && (
              <Joint k={k} style={crumbsStyle}>
                <Art box={[158, 194, 84, 54]} k={k}>
                  <Circle cx={167} cy={216} r={4.5} fill="#FFFFFF" />
                  <Circle cx={172} cy={227} r={3} fill="#FFFFFF" />
                  <Circle cx={179} cy={236} r={4} fill="#FFFFFF" />
                  <Circle cx={233} cy={214} r={4} fill="#FFFFFF" />
                  <Circle cx={230} cy={225} r={5} fill="#FFFFFF" />
                  <Circle cx={221} cy={236} r={3} fill="#FFFFFF" />
                  <Circle cx={205} cy={243} r={3.5} fill="#FFFFFF" />
                </Art>
              </Joint>
            )}
          </Joint>
          {scene === 'record' && <FrontForearm pose={pose} k={k} />}
        </Joint>
      </Joint>
    </View>
  );
});
