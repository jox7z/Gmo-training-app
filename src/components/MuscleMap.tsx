import { useMemo } from 'react';
import Body, {
  type ExtendedBodyPart,
  type Slug,
} from 'react-native-body-highlighter';

import { colors as tokens } from '@/theme/tokens';

export type MuscleKey =
  | 'chest'
  | 'back'
  | 'front_delt'
  | 'lateral_delt'
  | 'rear_delt'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core';

export interface MuscleMapPressEvent {
  slug: Slug;
  /** Una silueta agrupa los tres deltoides bajo el mismo slug. */
  muscles: readonly MuscleKey[];
  side?: 'left' | 'right';
}

interface Props {
  view: 'front' | 'back';
  colors: Partial<Record<MuscleKey, string>>;
  /** Ancho aproximado en px; la altura conserva la proporción de la silueta. */
  size?: number;
  gender?: 'male' | 'female';
  /**
   * Peso visual por músculo cuando varios grupos comparten un slug.
   * Gana el valor mayor; los empates usan un orden fijo, nunca el orden del objeto.
   */
  colorPriority?: Partial<Record<MuscleKey, number>>;
  selectedMuscles?: readonly MuscleKey[];
  onBodyPartPress?: (event: MuscleMapPressEvent) => void;
}

export const MUSCLE_SLUGS: Readonly<Record<MuscleKey, readonly Slug[]>> = {
  chest: ['chest'],
  back: ['trapezius', 'upper-back', 'lower-back'],
  front_delt: ['deltoids'],
  lateral_delt: ['deltoids'],
  rear_delt: ['deltoids'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  quads: ['quadriceps'],
  hamstrings: ['hamstring'],
  glutes: ['gluteal'],
  calves: ['calves'],
  core: ['abs', 'obliques'],
};

/** Partes sin músculo propio en la app: siempre en contorno. */
const PLAIN_SLUGS: readonly Slug[] = [
  'head',
  'hair',
  'neck',
  'forearm',
  'hands',
  'adductors',
  'knees',
  'tibialis',
  'ankles',
  'feet',
];
const ALL_SLUGS: readonly Slug[] = [...Object.values(MUSCLE_SLUGS).flat(), ...PLAIN_SLUGS];

const MUSCLE_ORDER = Object.keys(MUSCLE_SLUGS) as MuscleKey[];
/** Ancho del lienzo de la librería: pasa grosores en px a unidades del dibujo. */
const CANVAS_WIDTH = 724;
/** Por debajo de este ancho las líneas se empastan: silueta rellena, sin trazo. */
const LINE_MIN_SIZE = 72;
const SOLID_FILL = 'rgba(255,255,255,0.07)';
/** Casi transparente y no `none`: así el interior sigue recibiendo toques. */
const LINE_FILL = 'rgba(0,0,0,0.01)';

const MUSCLES_BY_SLUG = MUSCLE_ORDER.reduce(
  (result, muscle) => {
    for (const slug of MUSCLE_SLUGS[muscle]) {
      result[slug] = [...(result[slug] ?? []), muscle];
    }
    return result;
  },
  {} as Partial<Record<Slug, MuscleKey[]>>,
);

/**
 * Muñeco a línea crema, como los dibujos de los ejercicios: lo que tiene color va relleno
 * y lo demás queda en contorno. Un músculo sin color en `colors` no se rellena.
 */
export function MuscleMap({
  view,
  colors,
  size = 180,
  gender = 'male',
  colorPriority,
  selectedMuscles = [],
  onBodyPartPress,
}: Props) {
  const lined = size >= LINE_MIN_SIZE;
  const px = CANVAS_WIDTH / size;
  const data = useMemo(() => {
    const candidatesBySlug = new Map<
      Slug,
      { muscle: MuscleKey; color: string; priority: number; order: number }[]
    >();

    MUSCLE_ORDER.forEach((muscle, order) => {
      const color = colors[muscle];
      if (!color) return;

      for (const slug of MUSCLE_SLUGS[muscle]) {
        const candidates = candidatesBySlug.get(slug) ?? [];
        candidates.push({
          muscle,
          color,
          priority: colorPriority?.[muscle] ?? 0,
          order,
        });
        candidatesBySlug.set(slug, candidates);
      }
    });

    const filled = Array.from(candidatesBySlug.entries()).map(([slug, candidates]) => {
      const selected = [...candidates].sort(
        (a, b) => b.priority - a.priority || b.order - a.order,
      )[0];
      const isSelected = (MUSCLES_BY_SLUG[slug] ?? []).some((muscle) =>
        selectedMuscles.includes(muscle),
      );

      return {
        slug,
        color: selected.color,
        // El relleno separa bien los músculos: solo el elegido lleva borde.
        styles: {
          fill: selected.color,
          stroke: isSelected ? tokens.text.primary : 'none',
          strokeWidth: isSelected ? 2.5 * px : 0,
        },
      } satisfies ExtendedBodyPart;
    });
    if (!lined) return filled;

    // La librería trae un gris propio en cada parte: hay que darle estilo a todas.
    const outline = { fill: LINE_FILL, stroke: tokens.text.primary, strokeWidth: 1.2 * px };
    return [
      ...ALL_SLUGS.filter((slug) => !candidatesBySlug.has(slug)).map((slug) => ({
        slug,
        // El elegido se marca aunque no tenga relleno.
        styles: (MUSCLES_BY_SLUG[slug] ?? []).some((muscle) => selectedMuscles.includes(muscle))
          ? { ...outline, strokeWidth: 3 * px }
          : outline,
      })),
      ...filled,
    ];
  }, [colorPriority, colors, lined, px, selectedMuscles]);

  const handleBodyPartPress = onBodyPartPress
    ? (part: ExtendedBodyPart, side?: 'left' | 'right') => {
        if (!part.slug) return;
        const muscles = MUSCLES_BY_SLUG[part.slug];
        if (!muscles?.length) return;
        onBodyPartPress({ slug: part.slug, muscles, side });
      }
    : undefined;

  return (
    <Body
      data={data}
      side={view}
      gender={gender}
      scale={size / 200}
      defaultFill={SOLID_FILL}
      border="none"
      onBodyPartPress={handleBodyPartPress}
    />
  );
}
