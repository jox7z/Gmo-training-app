/**
 * GmoCharacter — GMO dibujado por piezas y animado.
 *
 * Cada pieza es un SVG fijo dentro de una vista que rota o escala sobre su
 * articulación. Solo se animan transformaciones y opacidad en el hilo de UI: el
 * dibujo nunca se vuelve a pintar. La coreografía vive en `src/lib/gmoScenes.ts`
 * y qué accesorios toca por rango, en `src/lib/gmoAccessories.ts`.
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
  withRepeat,
  withSequence,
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

import type { AccessoryId } from '@/lib/gmoAccessories';
import {
  BASE_POSE,
  EYES,
  MOUTH,
  SPARKS_MS,
  SPARKS_START_MS,
  finalPose,
  loopStart,
  sceneDuration,
  trackFor,
  valueAt,
  type GmoGains,
  type GmoKeyframe,
  type GmoPose,
  type GmoScene,
} from '@/lib/gmoScenes';
import { useMotion } from '@/theme/motion';
import { colors, gradients } from '@/theme/tokens';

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

const NO_ACCESSORIES: readonly AccessoryId[] = [];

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

/** Espejo de mano con su reflejo. Dibujado del revés: el brazo levantado lo endereza. */
function Mirror({ pose: { scoop }, k }: { pose: PoseValues; k: number }) {
  const style = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, scoop.value * 3)),
    transform: [{ scale: Math.max(0, scoop.value) }],
  }));

  return (
    <Joint pivot={[288, 322]} k={k} style={style}>
      <Art box={[244, 322, 88, 122]} k={k}>
        <Rect x={282} y={324} width={12} height={38} rx={5} fill={colors.ember[700]} />
        <Circle cx={288} cy={400} r={41} fill={colors.ember[500]} />
        <Circle cx={288} cy={400} r={33} fill="#B9C2CC" />
        <G transform="rotate(194 288 400)">
          <Path d="M288 384v-9" stroke="#3A3836" strokeWidth={4} />
          <Circle cx={288} cy={374} r={5} fill={INK.red} />
          <Rect x={266} y={382} width={44} height={42} rx={12} fill={INK.cream} />
          <Rect x={271} y={388} width={34} height={30} rx={8} fill={INK.screen} />
          <Path
            d="M276 398l8 2M300 398l-8 2"
            stroke={INK.red}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Path
            d="M282 409c5 2 9 0 12-4"
            stroke={INK.red}
            strokeWidth={3}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M263 392c2-8 6-13 12-17"
            stroke="#FFFFFF"
            strokeOpacity={0.8}
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
          />
        </G>
      </Art>
    </Joint>
  );
}

/** Lo que GMO puede llevar en la mano derecha. */
type HandProp = 'scoop' | 'mirror';

function Forearm({
  side,
  pose,
  prop,
  accessories,
  k,
}: {
  side: 'r' | 'l';
  pose: PoseValues;
  prop?: HandProp;
  accessories: readonly AccessoryId[];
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
      {accessories.includes('wristbands') && (
        <Art box={[268, 290, 40, 18]} k={k}>
          <Rect x={270} y={292} width={36} height={13} rx={4} fill={colors.metal.silver.DEFAULT} />
          <Path d="M272 298.5h32" stroke={colors.metal.silver.dark} strokeWidth={3} />
        </Art>
      )}
      <Joint pivot={[288, 318]} k={k} style={handStyle}>
        {prop === 'scoop' && <Scoop pose={pose} k={k} />}
        {prop === 'mirror' && <Mirror pose={pose} k={k} />}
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
        {accessories.includes('gloves') && (
          <Art box={[262, 292, 50, 48]} k={k}>
            <Rect x={269} y={302} width={38} height={36} rx={15} fill={colors.ember[500]} />
            <Ellipse cx={272} cy={316} rx={7} ry={10} fill={colors.ember[500]} />
            <Path
              d="M276 318c2 6 1 10-2 13M282 310c6-4 13-4 18 0"
              stroke={colors.ember[700]}
              strokeWidth={3}
              strokeLinecap="round"
              fill="none"
            />
            <Rect x={271} y={296} width={34} height={11} rx={4} fill={colors.ember[700]} />
          </Art>
        )}
      </Joint>
    </Joint>
  );
}

/**
 * Copia del antebrazo derecho que se ve solo mientras GMO come: el resto del
 * brazo sigue detrás del cuerpo.
 */
function FrontForearm({
  pose,
  accessories,
  k,
}: {
  pose: PoseValues;
  accessories: readonly AccessoryId[];
  k: number;
}) {
  const { rShoulder, front } = pose;
  const style = useAnimatedStyle(() => ({
    opacity: front.value > 0.5 ? 1 : 0,
    transform: [{ rotate: `${rShoulder.value}deg` }],
  }));

  return (
    <Joint pivot={[288, 192]} k={k} style={style}>
      <Forearm side="r" pose={pose} prop="scoop" accessories={accessories} k={k} />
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
  prop,
  accessories,
  k,
}: {
  side: 'r' | 'l';
  pose: PoseValues;
  gains: GmoGains;
  prop?: HandProp;
  accessories: readonly AccessoryId[];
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
      <Forearm
        side={side}
        pose={pose}
        prop={prop}
        accessories={accessories}
        k={k}
      />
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

/**
 * Capa de Olympus: sale de los hombros y asoma a los lados del torso hasta las
 * rodillas. El bajo sube por el centro para que las piernas queden libres.
 */
function Cape({ k }: { k: number }) {
  return (
    <Art box={[44, 108, 312, 214]} k={k}>
      <Path
        d="M126 116q-32 6-42 42L50 304q26 14 52-4q24 12 46-8q52-34 104 0q22 20 46 8q26 18 52 4l-34-146q-10-36-42-42z"
        fill={colors.ember[300]}
      />
      <Path
        d="M100 160l-24 132M300 160l24 132"
        stroke={gradients.olympus[0]}
        strokeWidth={9}
        strokeLinecap="round"
      />
      {/* Cuello levantado: se ve que cuelga de arriba. */}
      <Path d="M132 116L88 112l12 40zM268 116l44-4-12 40z" fill={gradients.olympus[0]} />
    </Art>
  );
}

/** Accesorios que se mueven con la cabeza-torso. Se dibujan sobre la carcasa. */
function BodyGear({ accessories, k }: { accessories: readonly AccessoryId[]; k: number }) {
  const frame = gradients.platinum[1];

  return (
    <>
      {accessories.includes('sweatband') && (
        <Art box={[108, 92, 180, 30]} k={k}>
          <Path
            d="M131 102q67-7 134 0q10 6 14 16q-81-10-162 0q4-10 14-16z"
            fill={colors.metal.bronze.DEFAULT}
          />
          <Path
            d="M122 111q76-10 152 0"
            stroke={colors.metal.bronze.dark}
            strokeWidth={3}
            fill="none"
          />
        </Art>
      )}
      {/* Las gafas van subidas a la frente: los ojos siguen libres. */}
      {accessories.includes('sunglasses') && (
        <Art box={[108, 96, 180, 38]} k={k}>
          <Path
            d="M151 108L118 116M245 108l33 8M190 108q8-6 16 0"
            stroke={frame}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
          />
          {[149, 205].map((x) => (
            <G key={x}>
              <Rect
                x={x}
                y={103}
                width={42}
                height={25}
                rx={11}
                fill={INK.screen}
                stroke={frame}
                strokeWidth={4}
              />
              <Path
                d={`M${x + 9} 112l9-4`}
                stroke="#FFFFFF"
                strokeOpacity={0.7}
                strokeWidth={3}
                strokeLinecap="round"
              />
            </G>
          ))}
        </Art>
      )}
      {accessories.includes('chain') && (
        <Art box={[108, 232, 180, 50]} k={k}>
          <Path
            d="M113 240c30 36 140 36 170 0"
            stroke={colors.metal.gold.dark}
            strokeWidth={3}
            fill="none"
          />
          <Path
            d="M113 240c30 36 140 36 170 0"
            stroke={colors.metal.gold.DEFAULT}
            strokeWidth={8}
            strokeLinecap="round"
            strokeDasharray="1 11"
            fill="none"
          />
          <Circle
            cx={198}
            cy={268}
            r={10}
            fill={colors.metal.gold.DEFAULT}
            stroke={colors.metal.gold.dark}
            strokeWidth={3}
          />
        </Art>
      )}
      {accessories.includes('belt') && (
        <Art box={[108, 244, 180, 38]} k={k}>
          <Path
            d="M114 250q84 8 168 0q-4 16-16 22q-68 8-136 0q-12-6-16-22z"
            fill={gradients.titan[1]}
          />
          <Path
            d="M128 263q70 8 140 0"
            stroke={gradients.titan[0]}
            strokeWidth={3}
            strokeDasharray="7 5"
            fill="none"
          />
          <Rect
            x={183}
            y={252}
            width={30}
            height={24}
            rx={5}
            fill="none"
            stroke={colors.metal.silver.light}
            strokeWidth={6}
          />
        </Art>
      )}
    </>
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
  /** Accesorios por rango (`accessoriesForRank`). Memoiza la lista al pasarla. */
  accessories?: readonly AccessoryId[];
  /** Sin etiqueta es decorativo y el lector de pantalla lo ignora. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export const GmoCharacter = memo(function GmoCharacter({
  scene = 'idle',
  gains = 1,
  size = 152,
  play = true,
  accessories = NO_ACCESSORIES,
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
  const isRecord = scene === 'record' || scene === 'recordLoop';
  const eats = isRecord || scene === 'homeLoop' || scene === 'tapScoop';

  const tracks = useMemo(
    () =>
      // Las piezas sin movimiento vuelven a la base: no heredan la escena anterior.
      POSE_KEYS.map((key): [keyof GmoPose, GmoKeyframe[], number] => [
        key,
        trackFor(scene, key),
        BASE_POSE[key],
      ]),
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
      const from = loopStart(scene);
      const once = withTiming(total, { duration: total, easing: Easing.linear });
      clock.value =
        from === null
          ? once
          : withSequence(
              once,
              withTiming(from, { duration: 0 }),
              withRepeat(
                withTiming(total, { duration: total - from, easing: Easing.linear }),
                -1,
                false,
              ),
            );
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

  const antennaPiece = (
    <Joint pivot={[200, 98]} k={k} style={antennaStyle}>
      <Art box={[181, 31, 38, 69]} k={k}>
        <Rect x={194} y={62} width={12} height={36} rx={4} fill="url(#gmo-dark)" />
        <Circle cx={200} cy={50} r={17} fill="url(#gmo-ball)" />
      </Art>
      {accessories.includes('antennaDiamond') && (
        <Art box={[186, 14, 44, 32]} k={k}>
          <Path d="M192 22h16l6 8-14 15-14-15z" fill={gradients.diamond[1]} />
          <Path d="M186 30h28M195 22l5 23 5-23" stroke="#FFFFFF" strokeWidth={1.5} fill="none" />
          <Path d="M220 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#FFFFFF" />
        </Art>
      )}
    </Joint>
  );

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
      {isRecord &&
        Array.from({ length: SPARK_COUNT }, (_, i) => (
          <Spark key={i} index={i} clock={clock} k={k} />
        ))}

      <Joint k={k} style={jumpStyle}>
        {accessories.includes('cape') && (
          <Joint pivot={[200, 300]} k={k} style={bodyStyle}>
            <Cape k={k} />
          </Joint>
        )}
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
          {scene !== 'tapSpin' && antennaPiece}

          <Joint k={k} style={{ transform: [{ scaleX: -1 }] }}>
            <Arm side="l" pose={pose} gains={gains} accessories={accessories} k={k} />
          </Joint>
          <Arm
            side="r"
            pose={pose}
            gains={gains}
            prop={eats ? 'scoop' : scene === 'egoLoop' ? 'mirror' : undefined}
            accessories={accessories}
            k={k}
          />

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
          <BodyGear accessories={accessories} k={k} />
          {/* Al girar, la antena pasa por delante de la frente. */}
          {scene === 'tapSpin' && antennaPiece}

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
            {eats && (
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
          {eats && <FrontForearm pose={pose} accessories={accessories} k={k} />}
        </Joint>
      </Joint>
    </View>
  );
});
