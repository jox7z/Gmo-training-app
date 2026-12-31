/**
 * gmoScenes.ts — coreografía de GMO como datos puros.
 *
 * Cada escena es una lista de pasos con los valores que cambian. El componente
 * `GmoCharacter` la convierte en animaciones; aquí no hay React ni Reanimated.
 * Son finitas: se reproducen una vez y terminan en una pose estable. Las excepciones
 * son el descanso (`restLoop`, `recordLoop`), que dura lo que tarde el usuario, y el
 * cartel del inicio (`homeLoop`) y el creído de "¿La olvidaste?" (`egoLoop`).
 */
export type GmoScene =
  | 'idle'
  | 'rest'
  | 'restLoop'
  | 'tank'
  | 'tankLoop'
  | 'record'
  | 'recordLoop'
  | 'homeLoop'
  | 'end'
  | 'peek'
  | 'hello'
  | 'noLook'
  | 'egoLoop'
  | 'rankup'
  | 'gains'
  | TapReaction
  | typeof TAP_SECRET;
/** Reacciones a un toque del usuario. Nunca se lanzan solas. */
export const TAP_REACTIONS = ['tapWave', 'tapFlex', 'tapSpin', 'tapSleep', 'tapScoop', 'tapTank'] as const;
export type TapReaction = (typeof TAP_REACTIONS)[number];
/** Escondida: para 5 toques rápidos seguidos. No entra en el sorteo. */
export const TAP_SECRET = 'tapSecret';
/** 0 = brazos de principiante … 3 = máximo. */
export type GmoGains = 0 | 1 | 2 | 3;
export type GmoEase = 'bounce' | 'soft' | 'drop' | 'launch';

export const EYES = { normal: 0, smug: 1, happy: 2, wink: 3 } as const;
export const MOUTH = { smile: 0, smirk: 1, grin: 2, open: 3, wide: 4 } as const;

export interface GmoPose {
  /** Hombro y codo en grados; el brazo izquierdo usa los mismos signos en espejo. */
  rShoulder: number;
  rElbow: number;
  lShoulder: number;
  lElbow: number;
  /** Tensión del bíceps: 0 relajado, 1 apretado. */
  rFlex: number;
  lFlex: number;
  rHand: number;
  y: number;
  tilt: number;
  scaleX: number;
  scaleY: number;
  antenna: number;
  lookX: number;
  lookY: number;
  eyes: number;
  mouth: number;
  /** Scoop en la mano derecha, su polvo y los restos alrededor de la boca. */
  scoop: number;
  powder: number;
  crumbs: number;
  /** 1 mientras el antebrazo derecho pasa por delante de la cara. */
  front: number;
  bands: number;
}

interface GmoStep {
  /** Duración total del paso. */
  ms: number;
  pose: Partial<GmoPose>;
  /** Duración del movimiento si es menor que el paso. */
  move?: number;
  ease?: GmoEase;
}

export const BASE_POSE: GmoPose = {
  rShoulder: -14,
  rElbow: -12,
  lShoulder: -14,
  lElbow: -12,
  rFlex: 0,
  lFlex: 0,
  rHand: 1,
  y: 0,
  tilt: 0,
  scaleX: 1,
  scaleY: 1,
  antenna: 0,
  lookX: 0,
  lookY: 0,
  eyes: EYES.normal,
  mouth: MOUTH.smile,
  scoop: 0,
  powder: 1,
  crumbs: 0,
  front: 0,
  bands: 1,
};

/** Caras y capas: cambian de golpe, no se interpolan. */
const DISCRETE: readonly (keyof GmoPose)[] = ['eyes', 'mouth', 'front'];

const FLEX = { rShoulder: -100, rElbow: -96 };
const HAND_ON_HIP = { lShoulder: -30, lElbow: 78 };
/** Vuelta a la pose neutra al terminar una reacción. */
const REST_R = { rShoulder: -14, rElbow: -12 };
const REST_L = { lShoulder: -14, lElbow: -12 };
const NEUTRAL_FACE = { eyes: EYES.normal, mouth: MOUTH.smile };

// Se mira el bíceps y lo aprieta dos veces.
const REST: readonly GmoStep[] = [
  { ms: 450, pose: {} },
  { ms: 300, pose: { mouth: MOUTH.open, lookX: 9, lookY: 2, antenna: 8 } },
  { ms: 420, pose: { rShoulder: -96, rElbow: -50, tilt: 2, mouth: MOUTH.smirk }, move: 380, ease: 'soft' },
  { ms: 420, pose: { ...FLEX, ...HAND_ON_HIP, rFlex: 1, eyes: EYES.smug, tilt: 4, antenna: -10, lookX: 13, lookY: -2 } },
  { ms: 260, pose: { rFlex: 0.65, rElbow: -84 }, move: 220, ease: 'soft' },
  { ms: 300, pose: { rFlex: 1.15, rElbow: -102, scaleY: 1.015 } },
  { ms: 260, pose: { rFlex: 0.65, rElbow: -84, scaleY: 1 }, move: 220, ease: 'soft' },
  { ms: 500, pose: { ...FLEX, rFlex: 1.1, antenna: 0 } },
];

// Camisa de tirantes que le llega al piso: se la mira, posa igual, se la pisa y disimula.
const TANK: readonly GmoStep[] = [
  { ms: 500, pose: {} },
  { ms: 520, pose: { lookY: 9, mouth: MOUTH.open, antenna: 12 }, move: 320, ease: 'soft' },
  { ms: 420, pose: { lookX: 9, tilt: 3 }, move: 300, ease: 'soft' },
  { ms: 420, pose: { lookX: -9, tilt: -3 }, move: 300, ease: 'soft' },
  { ms: 480, pose: { ...FLEX, ...HAND_ON_HIP, rFlex: 1, eyes: EYES.smug, mouth: MOUTH.smirk, lookX: 13, lookY: -2, tilt: 4, antenna: -8 } },
  { ms: 260, pose: { rFlex: 0.65, rElbow: -84 }, move: 220, ease: 'soft' },
  { ms: 800, pose: { rFlex: 1.15, rElbow: -102 }, move: 300 },
  { ms: 240, pose: { tilt: 11, rShoulder: -80, rElbow: -20, lShoulder: -70, lElbow: -20, rFlex: 0, eyes: EYES.normal, mouth: MOUTH.wide, lookX: 0, lookY: 4 }, ease: 'drop' },
  { ms: 260, pose: { tilt: -8, antenna: 14 }, ease: 'soft' },
  { ms: 260, pose: { tilt: 5, antenna: -8 }, ease: 'soft' },
  { ms: 900, pose: { ...HAND_ON_HIP, ...REST_R, tilt: 0, lookY: 0, antenna: 0, eyes: EYES.wink, mouth: MOUTH.grin }, move: 420, ease: 'soft' },
];

// Se sirve un scoop, se lo come y revienta las bandas. Se queda con polvo en la cara.
const RECORD: readonly GmoStep[] = [
  { ms: 300, pose: {} },
  { ms: 420, pose: { rShoulder: -20, rElbow: 115, front: 1, scoop: 1, lookX: 4, lookY: 7, mouth: MOUTH.smirk, antenna: 8 } },
  { ms: 200, pose: {} },
  { ms: 360, pose: { rShoulder: 2, rElbow: 120, lookX: 0, lookY: 0, tilt: -3, mouth: MOUTH.wide }, move: 300, ease: 'soft' },
  { ms: 240, pose: { powder: 0, crumbs: 1, tilt: -7 }, move: 180, ease: 'soft' },
  { ms: 420, pose: { rShoulder: -14, rElbow: 60, tilt: 0, scaleX: 1.04, scaleY: 0.97, eyes: EYES.happy, mouth: MOUTH.smile, antenna: 0 }, move: 320, ease: 'soft' },
  { ms: 260, pose: { scaleY: 0.86, scaleX: 1.08, rShoulder: -10, rElbow: 60, lShoulder: 20, lElbow: -20 }, move: 220, ease: 'soft' },
  { ms: 300, pose: { y: -40, scaleY: 1.08, scaleX: 0.95, rShoulder: -125, rElbow: -20, lShoulder: -125, mouth: MOUTH.grin, antenna: -8 }, move: 260, ease: 'launch' },
  { ms: 170, pose: { y: 0, front: 0, scaleY: 0.9, scaleX: 1.06 }, ease: 'drop' },
  { ms: 460, pose: { scaleY: 1, scaleX: 1, ...FLEX, lShoulder: FLEX.rShoulder, lElbow: FLEX.rElbow, rFlex: 1.25, lFlex: 1.25, bands: 0, eyes: EYES.smug, mouth: MOUTH.smirk, antenna: 10 } },
  { ms: 400, pose: { antenna: 0 } },
];

/** Baja los brazos y recoge todo lo que cambian las poses del descanso. */
const SETTLE: GmoStep = {
  ms: 620,
  pose: {
    ...REST_R,
    ...REST_L,
    ...NEUTRAL_FACE,
    rFlex: 0,
    lFlex: 0,
    y: 0,
    tilt: 0,
    scaleX: 1,
    scaleY: 1,
    antenna: 0,
    lookX: 0,
    lookY: 0,
    front: 0,
    scoop: 0,
    crumbs: 0,
  },
  move: 460,
  ease: 'soft',
};

/** Respira y parpadea entre poses: descansa, pero nunca se queda congelado. */
const breathe = (lookX: number): readonly GmoStep[] => [
  { ms: 1100, pose: { scaleY: 1.025, scaleX: 0.992, antenna: 4, lookX }, ease: 'soft' },
  { ms: 1200, pose: { scaleY: 1, scaleX: 1, antenna: -3 }, ease: 'soft' },
  { ms: 130, pose: { eyes: EYES.happy } },
  { ms: 1000, pose: { eyes: EYES.normal, scaleY: 1.025, scaleX: 0.992, antenna: 4, lookX: 0 }, ease: 'soft' },
  { ms: 1100, pose: { scaleY: 1, scaleX: 1, antenna: 0 }, ease: 'soft' },
];

const DOUBLE_BICEPS: readonly GmoStep[] = [
  { ms: 480, pose: { ...FLEX, lShoulder: FLEX.rShoulder, lElbow: FLEX.rElbow, rFlex: 1.1, lFlex: 1.1, mouth: MOUTH.smirk, eyes: EYES.smug } },
  { ms: 280, pose: { rFlex: 0.7, lFlex: 0.7, rElbow: -84, lElbow: -84 }, ease: 'soft' },
  { ms: 900, pose: { rFlex: 1.25, lFlex: 1.25, rElbow: -102, lElbow: -102, scaleY: 1.02 }, move: 320 },
];

/** Ronda del descanso. Empieza y acaba en reposo para repetirse sin saltos. */
const REST_ROUTINE: readonly GmoStep[] = [
  ...breathe(8),
  ...DOUBLE_BICEPS,
  SETTLE,
  ...breathe(-8),
  // Se estira hacia un lado y hacia el otro.
  { ms: 620, pose: { rShoulder: -150, rElbow: -20, lShoulder: -150, lElbow: -20, scaleY: 1.04, eyes: EYES.happy, mouth: MOUTH.open }, ease: 'soft' },
  { ms: 760, pose: { tilt: -8 }, ease: 'soft' },
  { ms: 900, pose: { tilt: 8 }, ease: 'soft' },
  SETTLE,
  ...breathe(8),
  // Curl alterno, contando mentalmente.
  { ms: 420, pose: { rShoulder: -30, rElbow: -120, rFlex: 0.9, lookX: 8, mouth: MOUTH.grin }, ease: 'soft' },
  { ms: 420, pose: { ...REST_R, rFlex: 0, lShoulder: -30, lElbow: -120, lFlex: 0.9, lookX: -8 }, ease: 'soft' },
  { ms: 420, pose: { rShoulder: -30, rElbow: -120, rFlex: 0.9, ...REST_L, lFlex: 0, lookX: 8 }, ease: 'soft' },
  { ms: 420, pose: { ...REST_R, rFlex: 0, lShoulder: -30, lElbow: -120, lFlex: 0.9, lookX: -8 }, ease: 'soft' },
  SETTLE,
  ...breathe(-8),
  // Enseña el otro brazo.
  { ms: 480, pose: { lShoulder: FLEX.rShoulder, lElbow: FLEX.rElbow, lFlex: 1.1, rShoulder: -30, rElbow: 78, tilt: -4, lookX: -13, eyes: EYES.smug, mouth: MOUTH.smirk } },
  { ms: 260, pose: { lFlex: 0.65, lElbow: -84 }, ease: 'soft' },
  { ms: 700, pose: { lFlex: 1.15, lElbow: -102 }, move: 300 },
  { ms: 500, pose: { eyes: EYES.wink, mouth: MOUTH.grin } },
  SETTLE,
];

/** Ronda del inicio: presume de doble bíceps y luego se come un scoop. */
const HOME_ROUTINE: readonly GmoStep[] = [
  // La cara cambia de golpe: un respiro para repetirse sin salto.
  { ms: 40, pose: {} },
  ...DOUBLE_BICEPS,
  { ms: 320, pose: { rFlex: 0.7, lFlex: 0.7, rElbow: -84, lElbow: -84 }, ease: 'soft' },
  { ms: 1100, pose: { rFlex: 1.25, lFlex: 1.25, rElbow: -102, lElbow: -102, eyes: EYES.happy, mouth: MOUTH.grin }, move: 320 },
  SETTLE,
  ...breathe(8),
  { ms: 520, pose: { rShoulder: -20, rElbow: 115, front: 1, scoop: 1, lookX: 4, lookY: 7, mouth: MOUTH.smirk, antenna: 8 } },
  { ms: 420, pose: { rShoulder: 2, rElbow: 120, lookX: 0, lookY: 0, tilt: -3, mouth: MOUTH.wide }, move: 340, ease: 'soft' },
  { ms: 320, pose: { powder: 0, crumbs: 1, tilt: -7 }, move: 240, ease: 'soft' },
  { ms: 900, pose: { rShoulder: -14, rElbow: 60, tilt: 0, scaleX: 1.04, scaleY: 0.97, eyes: EYES.happy, mouth: MOUTH.smile, antenna: 0 }, move: 360, ease: 'soft' },
  SETTLE,
  // El scoop ya no se ve: se rellena para la próxima vuelta.
  { ms: 40, pose: { powder: 1 }, move: 0 },
  ...breathe(-8),
];

/** Cejas arriba, ojos entornados y la mirada hacia un lado: la cara que eligió el usuario. */
const COCKY = { eyes: EYES.smug, mouth: MOUTH.smirk, lookX: 13, lookY: -5, tilt: 4 };
const HANDS_ON_HIPS = { ...HAND_ON_HIP, rShoulder: HAND_ON_HIP.lShoulder, rElbow: HAND_ON_HIP.lElbow };

/** Ronda del creído: brazos en jarra, te mira de reojo y enseña el bíceps sin perder la cara. */
const EGO_ROUTINE: readonly GmoStep[] = [
  { ms: 40, pose: {} },
  { ms: 900, pose: { scaleY: 1.025, scaleX: 0.992, antenna: 5 }, ease: 'soft' },
  { ms: 900, pose: { scaleY: 1, scaleX: 1, antenna: 0 }, ease: 'soft' },
  // Te mira un momento, "pff", y vuelve a lo suyo.
  { ms: 700, pose: { lookX: -8, lookY: 2, tilt: -2, antenna: 6 }, move: 340, ease: 'soft' },
  { ms: 600, pose: { ...COCKY, antenna: 0 }, move: 400, ease: 'soft' },
  { ms: 480, pose: { ...FLEX, rFlex: 1 } },
  { ms: 260, pose: { rFlex: 0.65, rElbow: -84 }, ease: 'soft' },
  { ms: 1100, pose: { rFlex: 1.2, rElbow: -102 }, move: 320 },
  { ms: 620, pose: { ...HANDS_ON_HIPS, rFlex: 0 }, move: 480, ease: 'soft' },
];

export const GMO_SCENES: Record<GmoScene, readonly GmoStep[]> = {
  idle: [],
  rest: REST,
  restLoop: [...REST, SETTLE, ...REST_ROUTINE],
  tank: TANK,
  tankLoop: [...TANK, SETTLE, ...REST_ROUTINE],
  record: RECORD,
  recordLoop: [...RECORD, { ms: 1400, pose: {} }, SETTLE, ...REST_ROUTINE],
  // Se pone en jarra y mira a un lado, creído.
  egoLoop: [
    { ms: 300, pose: {} },
    { ms: 460, pose: { ...HANDS_ON_HIPS, ...COCKY } },
    ...EGO_ROUTINE,
  ],
  homeLoop: [{ ms: 300, pose: {} }, ...HOME_ROUTINE],
  // Choca el puño hacia la pantalla y guiña un ojo.
  end: [
    { ms: 450, pose: {} },
    { ms: 360, pose: { rShoulder: 30, rElbow: -95, tilt: -3, eyes: EYES.smug, mouth: MOUTH.smirk, ...HAND_ON_HIP }, move: 320, ease: 'soft' },
    { ms: 420, pose: { rShoulder: -52, rElbow: -44, rHand: 1.7, tilt: 4, rFlex: 0.35 } },
    { ms: 160, pose: { rShoulder: -60, rElbow: -34, rHand: 2 }, move: 130, ease: 'drop' },
    { ms: 380, pose: { rShoulder: -50, rElbow: -48, rHand: 1.7, eyes: EYES.wink, mouth: MOUTH.grin, antenna: 12, y: -5 } },
    { ms: 400, pose: { y: 0, antenna: 0 } },
  ],
  // Da un saltito, saluda con la mano y acaba con la otra en la cintura.
  hello: [
    { ms: 500, pose: {} },
    { ms: 200, pose: { scaleY: 0.92, scaleX: 1.04 }, ease: 'soft' },
    { ms: 240, pose: { y: -16, scaleY: 1.04, scaleX: 0.98, rShoulder: -120, rElbow: -40, eyes: EYES.happy, mouth: MOUTH.grin, antenna: -8 }, ease: 'launch' },
    { ms: 160, pose: { y: 0, scaleY: 1, scaleX: 1 }, ease: 'drop' },
    { ms: 230, pose: { rElbow: -82, tilt: 3 }, ease: 'soft' },
    { ms: 230, pose: { rElbow: -30 }, ease: 'soft' },
    { ms: 230, pose: { rElbow: -82 }, ease: 'soft' },
    { ms: 230, pose: { rElbow: -50, antenna: 6 }, ease: 'soft' },
    { ms: 360, pose: { ...HAND_ON_HIP, eyes: EYES.normal, mouth: MOUTH.smile, antenna: 0 } },
  ],
  // Se gira y cierra los ojos mientras alguien escribe su contraseña. No espía.
  noLook: [
    { ms: 60, pose: {} },
    { ms: 260, pose: { lookX: 12, tilt: 7, antenna: 14, mouth: MOUTH.smirk }, ease: 'soft' },
    { ms: 300, pose: { ...HAND_ON_HIP, eyes: EYES.happy, antenna: 0 }, ease: 'soft' },
  ],
  // Asoma medio cuerpo desde la derecha (sin piernas): mira a un lado, saluda dos veces y se queda esperando.
  peek: [
    { ms: 350, pose: { tilt: -24 }, ease: 'soft' },
    { ms: 350, pose: { lookX: -12, mouth: MOUTH.open, antenna: -10 } },
    { ms: 400, pose: { lShoulder: -138, lElbow: -40, lookX: -5, antenna: 6, mouth: MOUTH.smile } },
    { ms: 240, pose: { lElbow: -82 }, ease: 'soft' },
    { ms: 240, pose: { lElbow: -30 }, ease: 'soft' },
    { ms: 240, pose: { lElbow: -82 }, ease: 'soft' },
    { ms: 280, pose: { lElbow: -55, antenna: 0 }, ease: 'soft' },
    { ms: 900, pose: {} },
    { ms: 350, pose: { lShoulder: -30, lElbow: 78, eyes: EYES.smug, mouth: MOUTH.smirk, tilt: -20 } },
  ],
  // Nuevo rango: se agacha, salta con los brazos en V y señala hacia arriba.
  rankup: [
    { ms: 400, pose: {} },
    { ms: 200, pose: { scaleY: 0.9, scaleX: 1.05 }, ease: 'soft' },
    { ms: 360, pose: { y: -28, scaleY: 1, scaleX: 1, rShoulder: -135, rElbow: -20, lShoulder: -135, lElbow: -20, eyes: EYES.happy, mouth: MOUTH.grin, antenna: -10 }, move: 280, ease: 'launch' },
    { ms: 170, pose: { y: 0, scaleY: 0.93, scaleX: 1.04 }, ease: 'drop' },
    { ms: 270, pose: { scaleY: 1, scaleX: 1 } },
    { ms: 500, pose: { ...HAND_ON_HIP, rShoulder: -120, rElbow: -10, rHand: 1.4, lookX: 8, lookY: -6 } },
    { ms: 700, pose: { eyes: EYES.smug, mouth: MOUTH.smirk, antenna: 0 } },
  ],
  // Se mira un brazo, luego el otro, y presume con doble bíceps.
  gains: [
    { ms: 400, pose: {} },
    { ms: 400, pose: { lookX: 12, lookY: 3, mouth: MOUTH.open, antenna: 10 }, move: 260, ease: 'soft' },
    { ms: 400, pose: { lookX: -12 }, move: 260, ease: 'soft' },
    { ms: 500, pose: { ...FLEX, lShoulder: FLEX.rShoulder, lElbow: FLEX.rElbow, rFlex: 1.2, lFlex: 1.2, scaleY: 1.02, lookX: 0, lookY: 0, mouth: MOUTH.smirk } },
    { ms: 280, pose: { rFlex: 0.7, lFlex: 0.7, rElbow: -84, lElbow: -84, scaleY: 1 }, move: 220, ease: 'soft' },
    { ms: 320, pose: { rFlex: 1.25, lFlex: 1.25, rElbow: -102, lElbow: -102, scaleY: 1.02 } },
    { ms: 500, pose: { rElbow: FLEX.rElbow, lElbow: FLEX.rElbow, rFlex: 1.2, lFlex: 1.2, scaleY: 1, eyes: EYES.happy, mouth: MOUTH.grin, antenna: 0 } },
  ],
  // Reacciones al toque: 1,6 s como mucho y acaban en la pose neutra.
  // Saludo corto.
  tapWave: [
    { ms: 150, pose: { scaleY: 0.95, scaleX: 1.03 }, ease: 'soft' },
    { ms: 280, pose: { scaleY: 1, scaleX: 1, rShoulder: -120, rElbow: -40, eyes: EYES.happy, mouth: MOUTH.grin, antenna: -8 }, move: 240, ease: 'launch' },
    { ms: 190, pose: { rElbow: -82 }, ease: 'soft' },
    { ms: 190, pose: { rElbow: -30 }, ease: 'soft' },
    { ms: 190, pose: { rElbow: -82 }, ease: 'soft' },
    { ms: 400, pose: { ...REST_R, ...NEUTRAL_FACE, antenna: 0 }, move: 340, ease: 'soft' },
  ],
  // Un solo apretón de bíceps.
  tapFlex: [
    { ms: 260, pose: { rShoulder: -96, rElbow: -50, lookX: 10 }, ease: 'soft' },
    { ms: 280, pose: { ...FLEX, rFlex: 1.2, tilt: 4, eyes: EYES.smug, antenna: -10 } },
    { ms: 200, pose: { rFlex: 0.7, rElbow: -84 }, ease: 'soft' },
    { ms: 260, pose: { rFlex: 1.25, rElbow: -102, scaleY: 1.02 } },
    { ms: 500, pose: { ...REST_R, ...NEUTRAL_FACE, rFlex: 0, tilt: 0, scaleY: 1, lookX: 0, antenna: 0 }, move: 360, ease: 'soft' },
  ],
  // La antena da una vuelta entera y guiña un ojo.
  tapSpin: [
    { ms: 150, pose: { scaleY: 0.96 }, ease: 'soft' },
    { ms: 600, pose: { scaleY: 1, antenna: 360, lookY: -4, mouth: MOUTH.open }, move: 560, ease: 'soft' },
    // 360° y 0° se ven igual: vuelve sin desandar el giro.
    { ms: 80, pose: { antenna: 0 }, move: 0 },
    { ms: 400, pose: { eyes: EYES.wink, mouth: MOUTH.grin, lookY: 0 }, move: 200, ease: 'soft' },
    { ms: 300, pose: NEUTRAL_FACE },
  ],
  // Se queda dormido, ronca dos veces y abre un ojo.
  tapSleep: [
    { ms: 250, pose: { tilt: 6, antenna: 35, rShoulder: -6, rElbow: -6, lShoulder: -6, lElbow: -6 }, ease: 'soft' },
    { ms: 250, pose: { eyes: EYES.happy, mouth: MOUTH.open, scaleY: 0.96, scaleX: 1.02 }, ease: 'soft' },
    { ms: 250, pose: { mouth: MOUTH.smile, scaleY: 1, scaleX: 1 }, ease: 'soft' },
    { ms: 250, pose: { mouth: MOUTH.open, scaleY: 0.96, scaleX: 1.02 }, ease: 'soft' },
    { ms: 300, pose: { eyes: EYES.wink, mouth: MOUTH.smirk, scaleY: 1, scaleX: 1, tilt: 2, antenna: 10 } },
    { ms: 300, pose: { ...REST_R, ...REST_L, ...NEUTRAL_FACE, tilt: 0, antenna: 0 }, move: 240, ease: 'soft' },
  ],
  // Un bocado rápido de scoop, sin chispas ni bandas rotas.
  tapScoop: [
    // Las capas cambian de golpe: un respiro para que no salten en el instante 0.
    { ms: 40, pose: {} },
    { ms: 300, pose: { rShoulder: -20, rElbow: 115, front: 1, scoop: 1, lookY: 7, mouth: MOUTH.smirk }, ease: 'soft' },
    { ms: 280, pose: { rShoulder: 2, rElbow: 120, lookY: 0, tilt: -3, mouth: MOUTH.wide }, move: 240, ease: 'soft' },
    { ms: 220, pose: { powder: 0, crumbs: 1, tilt: -7 }, move: 160, ease: 'soft' },
    { ms: 340, pose: { rElbow: 60, tilt: 0, eyes: EYES.happy, mouth: MOUTH.smile }, move: 280, ease: 'soft' },
    { ms: 320, pose: { ...REST_R, ...NEUTRAL_FACE, front: 0, scoop: 0, crumbs: 0 }, move: 260, ease: 'soft' },
    // El scoop ya no se ve: se rellena para la próxima vez.
    { ms: 40, pose: { powder: 1 }, move: 0 },
  ],
  // Aparece con la camisa enorme, se la mira y casi se cae.
  tapTank: [
    { ms: 60, pose: {} },
    { ms: 340, pose: { lookY: 9, mouth: MOUTH.open, antenna: 10 }, move: 240, ease: 'soft' },
    { ms: 220, pose: { tilt: 10, lookY: 3, rShoulder: -80, rElbow: -20, lShoulder: -70, lElbow: -20, mouth: MOUTH.wide }, ease: 'drop' },
    { ms: 240, pose: { tilt: -7, antenna: -10 }, ease: 'soft' },
    { ms: 340, pose: { ...REST_R, ...REST_L, tilt: 0, lookY: 0, antenna: 0, eyes: EYES.wink, mouth: MOUTH.grin }, move: 300, ease: 'soft' },
    { ms: 300, pose: NEUTRAL_FACE },
  ],
  // Secreto: bailecito de lado a lado.
  tapSecret: [
    { ms: 150, pose: { scaleY: 0.92, scaleX: 1.05 }, ease: 'soft' },
    { ms: 220, pose: { y: -22, scaleY: 1.03, scaleX: 0.98, tilt: -8, rShoulder: -120, rElbow: -30, eyes: EYES.happy, mouth: MOUTH.grin, antenna: -12 }, move: 200, ease: 'launch' },
    { ms: 150, pose: { y: 0, scaleY: 0.94, scaleX: 1.04 }, ease: 'drop' },
    { ms: 220, pose: { y: -22, scaleY: 1.03, scaleX: 0.98, tilt: 8, ...REST_R, lShoulder: -120, lElbow: -30, antenna: 12 }, move: 200, ease: 'launch' },
    { ms: 150, pose: { y: 0, scaleY: 0.94, scaleX: 1.04 }, ease: 'drop' },
    { ms: 260, pose: { scaleY: 1, scaleX: 1, tilt: 0, rShoulder: -130, rElbow: -20, lShoulder: -130, lElbow: -20, eyes: EYES.wink, antenna: -10 } },
    { ms: 400, pose: { ...REST_R, ...REST_L, ...NEUTRAL_FACE, antenna: 0 }, move: 340, ease: 'soft' },
  ],
};

/** Escenas en las que lleva la camisa de tirantes. */
export function isTankScene(scene: GmoScene): boolean {
  return scene === 'tank' || scene === 'tankLoop' || scene === 'tapTank';
}

/** Al terminar sale en uno de cada cinco entrenos: más veces dejaría de hacer gracia. */
export function wearsTankAt(finishedWorkouts: number): boolean {
  return finishedWorkouts % 5 === 3;
}

export function finalPose(scene: GmoScene): GmoPose {
  return GMO_SCENES[scene].reduce<GmoPose>(
    (pose, step) => ({ ...pose, ...step.pose }),
    BASE_POSE,
  );
}

export interface GmoKeyframe {
  /** Milisegundos desde el inicio de la escena. */
  start: number;
  end: number;
  from: number;
  to: number;
  ease: GmoEase;
}

/** Movimientos de un solo valor, en tiempo absoluto de la escena. */
export function trackFor(scene: GmoScene, key: keyof GmoPose): GmoKeyframe[] {
  const frames: GmoKeyframe[] = [];
  let start = 0;
  let from = BASE_POSE[key];

  for (const step of GMO_SCENES[scene]) {
    const to = step.pose[key];
    if (to !== undefined) {
      const duration = DISCRETE.includes(key) ? 0 : Math.min(step.move ?? step.ms, step.ms);
      frames.push({ start, end: start + duration, from, to, ease: step.ease ?? 'bounce' });
      from = to;
    }
    start += step.ms;
  }

  return frames;
}

/**
 * Valor en el instante `time`. Todas las piezas se calculan con el mismo reloj:
 * si se pierden fotogramas, GMO salta junto en vez de desajustarse.
 */
export function valueAt(
  frames: readonly GmoKeyframe[],
  initial: number,
  time: number,
  easings: Record<GmoEase, (progress: number) => number>,
): number {
  'worklet';
  let value = initial;
  for (const frame of frames) {
    if (time < frame.start) break;
    if (time >= frame.end) {
      value = frame.to;
      continue;
    }
    const progress = (time - frame.start) / (frame.end - frame.start);
    return frame.from + (frame.to - frame.from) * easings[frame.ease](progress);
  }
  return value;
}

/** Reacción al azar que nunca repite la anterior. `rng` devuelve [0, 1). */
export function pickTapReaction(previous: GmoScene | null, rng: () => number): TapReaction {
  const pool = TAP_REACTIONS.filter((reaction) => reaction !== previous);
  return pool[Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)))];
}

/** Las chispas del récord saltan justo cuando revientan las bandas. */
export const SPARKS_START_MS = trackFor('record', 'bands')[0].start;
export const SPARKS_MS = 1100;

/** Duración completa, chispas incluidas. */
export function sceneDuration(scene: GmoScene): number {
  const steps = GMO_SCENES[scene].reduce((total, step) => total + step.ms, 0);
  return scene === 'record' ? Math.max(steps, SPARKS_START_MS + SPARKS_MS) : steps;
}

/**
 * Dónde vuelve a empezar una escena que se repite; `null` si se reproduce una vez.
 * La primera pose (o el récord) no se repite: solo la ronda.
 */
export function loopStart(scene: GmoScene): number | null {
  const routine =
    scene === 'homeLoop'
      ? HOME_ROUTINE
      : scene === 'egoLoop'
      ? EGO_ROUTINE
      : scene === 'restLoop' || scene === 'recordLoop' || scene === 'tankLoop'
        ? REST_ROUTINE
        : null;
  if (!routine) return null;
  return sceneDuration(scene) - routine.reduce((total, step) => total + step.ms, 0);
}

/** Semanas seguidas en las que crecen los brazos. */
export const GMO_GAIN_WEEKS = [4, 8, 12] as const;

export function gmoGainsForStreak(streakWeeks: number): GmoGains {
  if (!Number.isFinite(streakWeeks)) return 0;
  return GMO_GAIN_WEEKS.filter((weeks) => streakWeeks >= weeks).length as GmoGains;
}

/** Racha que da el siguiente nivel de brazos; `null` si ya están al máximo. */
export function nextGmoGainWeeks(streakWeeks: number): number | null {
  const thresholds: readonly number[] = GMO_GAIN_WEEKS;
  return thresholds[gmoGainsForStreak(streakWeeks)] ?? null;
}

/** Un solo momento por resumen: rango, brazos, meta semanal y, si no, el choque. */
export function summaryHero({
  promoted,
  gainsUp,
  goalMet,
  tank,
}: {
  promoted: boolean;
  gainsUp: boolean;
  goalMet: boolean;
  /** Le toca la camisa enorme; cualquier logro va antes. */
  tank: boolean;
}): { scene: 'rankup' | 'gains' | 'tank' | 'end'; line: 'rankup' | 'gains' | 'goal' | 'tank' | 'end' } {
  if (promoted) return { scene: 'rankup', line: 'rankup' };
  if (gainsUp) return { scene: 'gains', line: 'gains' };
  if (goalMet) return { scene: 'end', line: 'goal' };
  return tank ? { scene: 'tank', line: 'tank' } : { scene: 'end', line: 'end' };
}

/**
 * Frases de GMO. Creído pero cariñoso: presume de sí mismo, nunca se burla del
 * cuerpo ni del peso, no da consejos de descanso ni promete resultados.
 */
export const GMO_LINES = {
  rest: [
    'Respira. Yo me admiro.',
    'Tú respira. Yo poso.',
    'Mira este bíceps. De nada.',
    'Serie guardada. Ahora mírame a mí.',
    'No es vanidad. Es ingeniería.',
    'Con calma, yo vigilo las pesas.',
    '¿Te ayudo? No. Pero qué brazos, ¿eh?',
    'Toma agua. Yo tomo aceite.',
  ],
  tank: [
    'Talla única. La mía no.',
    'No es larga. Es elegante.',
    'Me dijeron que encogía al lavarla.',
    'Para la próxima, una menos larga.',
  ],
  record: [
    '¿Viste eso? Te lo enseñé yo.',
    'Este scoop va a tu salud.',
    'Polvo de tornillos. Receta secreta.',
    'Estoy orgulloso. No se lo digas a nadie.',
    'Se me rompieron las mangas.',
  ],
  end: [
    'Nada mal, humano.',
    'Choca. Con cuidado, que soy caro.',
    'Hoy entrenamos los dos. Sobre todo yo.',
    'Guardado. Ya puedes presumir.',
    'Te ganaste mi respeto. Un poco.',
  ],
  peek: [
    '¿Sigues ahí?',
    'Psst. ¿Hay alguien?',
    'Yo sigo aquí. ¿Y tú?',
  ],
  found: [
    'Ah, sí estabas.',
    'Te vi.',
    'Sabía que volverías.',
  ],
  rankup: [
    'Nuevo rango. Me lo apunto en el chasis.',
    'Subiste. Yo ya estaba arriba, pero bienvenido.',
    'Ya decía yo que este rango te sentaba bien.',
  ],
  gains: [
    'Mira esto. Mangas nuevas, por tu culpa.',
    'Semanas seguidas y se nota en mis brazos.',
  ],
  goal: [
    'Meta de la semana cumplida. Yo nunca dudé.',
    'Semana cerrada. Choca, con cuidado.',
  ],
  onboardingWelcome: ['Soy GMO. Tú pones la constancia, yo los brazos.'],
  onboardingFinal: ['Trato hecho. Te espero en el primer entreno.'],
  login: ['Pasa. Ya calenté por los dos.'],
  signup: ['Tú pones las ganas. Yo, los brazos.'],
  password: ['No miro. Palabra de robot.'],
  passwordReady: ['No miré, pero es fuerte.'],
  forgot: ['Yo nunca olvido nada. Y menos esta cara.'],
  resetCode: ['Te dejé 6 cifras. Si no las ves, mira en spam.'],
  confirmEmail: ['Abre el enlace del correo. Aquí te espero.'],
  newPassword: ['Que sea fuerte. Como yo.'],
  passwordSaved: ['Contraseña nueva. Los brazos, los de siempre.'],
  rankingInfo: ['Puntos por constancia. Ni yo puedo hacer trampa.'],
  // Respuesta al toque con Reducir movimiento: sustituye a la animación.
  tap: [
    'Aquí estoy.',
    '¿Me llamabas?',
    'Cuidado, que soy caro.',
    'Sí, sigo siendo yo.',
  ],
} as const;

/** Frase estable para una misma semilla; semillas seguidas nunca repiten. */
export function gmoLine(moment: keyof typeof GMO_LINES, seed: number): string {
  const lines = GMO_LINES[moment];
  const safe = Number.isFinite(seed) ? Math.abs(Math.trunc(seed)) : 0;
  return lines[safe % lines.length];
}
