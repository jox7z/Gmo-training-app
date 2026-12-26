import {
  EQUIPMENT_LABELS,
  MUSCLE_FILTER_GROUPS,
  MUSCLE_GROUP_LABELS,
  type Exercise,
  type MuscleGroup,
} from '@/data/exercises';
import { exerciseDatasetDetail } from '@/data/exerciseDatasetDetails';
import { normalizeExerciseProgressText as normalize } from '@/lib/exerciseProgressPicker';

/** Cómo llama la gente a un músculo, además de su nombre en la app. */
const ALIASES: Partial<Record<MuscleGroup, string>> = {
  core: 'abdominales abdomen abs',
  calves: 'pantorrillas',
  quads: 'muslo',
  hamstrings: 'femoral',
  back: 'dorsales',
};

/** Otros nombres del mismo movimiento en Latinoamérica. */
const SYNONYMS: Record<string, string> = {
  lagartija: 'flexion',
  desplante: 'zancada',
  desplant: 'zancada',
  estocada: 'zancada',
};

/** "Sentadillas" → "sentadilla", "extensiones" → "extension". */
function singular(word: string): string {
  if (word.length > 5 && /[^aeiou]es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word;
}

const indexCache = new Map<string, { name: string; text: string }>();

function indexOf(exercise: Exercise) {
  const cached = indexCache.get(exercise.id);
  if (cached) return cached;
  const groups = MUSCLE_FILTER_GROUPS.filter((group) => group.muscles.includes(exercise.muscle));
  const entry = {
    name: normalize(exercise.name),
    text: normalize(
      [
        exercise.name,
        MUSCLE_GROUP_LABELS[exercise.muscle],
        ...groups.map((group) => group.label),
        EQUIPMENT_LABELS[exercise.equipment],
        ALIASES[exercise.muscle] ?? '',
        // Muchos conocen el ejercicio por su nombre en inglés.
        exerciseDatasetDetail(exercise.id)?.sourceName ?? '',
        exercise.id.replace(/-/g, ' '),
      ].join(' '),
    ),
  };
  indexCache.set(exercise.id, entry);
  return entry;
}

/**
 * Busca por nombre, músculo o equipo, sin tildes ni mayúsculas y con las palabras
 * en cualquier orden. Primero lo que empieza igual, luego lo que lo contiene en el nombre.
 */
export function searchExercises(list: readonly Exercise[], query: string): readonly Exercise[] {
  const words = normalize(query).split(' ').filter(Boolean).map(singular).map((word) => SYNONYMS[word] ?? word);
  if (words.length === 0) return list;
  const phrase = words.join(' ');
  const rank = ({ name }: { name: string }) =>
    name.startsWith(phrase) ? 0 : words.every((word) => name.includes(word)) ? 1 : 2;
  return list
    .map((exercise) => ({ exercise, entry: indexOf(exercise) }))
    .filter(({ entry }) => words.every((word) => entry.text.includes(word)))
    .sort((a, b) => rank(a.entry) - rank(b.entry))
    .map(({ exercise }) => exercise);
}
