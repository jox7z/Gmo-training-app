/**
 * Mejores tiempos de "Ruta" por tamaño de tablero. Solo viven en este teléfono:
 * no suman puntos ni se suben al servidor.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { PUZZLE_TIME_LIMIT_MS } from '@/lib/pathPuzzle';

export const PATH_PUZZLE_STATS_KEY = 'gmo:ruta:v1';

export interface PathPuzzleStats {
  version: 1;
  /** Mejor tiempo en ms, con el lado del tablero como clave. */
  bestMs: Record<string, number>;
}

function emptyStats(): PathPuzzleStats {
  return { version: 1, bestMs: {} };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidTime(value: unknown): value is number {
  return typeof value === 'number' && value > 0 && value <= PUZZLE_TIME_LIMIT_MS;
}

/** Valida lo guardado; ante cualquier forma inesperada devuelve datos vacíos. */
export function parsePathPuzzleStats(raw: string | null): PathPuzzleStats {
  if (!raw) return emptyStats();
  try {
    const data: unknown = JSON.parse(raw);
    if (!isPlainObject(data) || data.version !== 1 || !isPlainObject(data.bestMs)) {
      return emptyStats();
    }
    const bestMs: Record<string, number> = {};
    for (const [size, ms] of Object.entries(data.bestMs)) {
      if (/^[1-9]\d?$/.test(size) && isValidTime(ms)) bestMs[size] = ms;
    }
    return { version: 1, bestMs };
  } catch {
    return emptyStats();
  }
}

/** Devuelve los datos con el tiempo aplicado solo si mejora el anterior. */
export function recordBestTime(
  stats: PathPuzzleStats,
  size: number,
  ms: number,
): PathPuzzleStats {
  const previous = stats.bestMs[size];
  if (!isValidTime(ms) || (previous !== undefined && previous <= ms)) return stats;
  return { version: 1, bestMs: { ...stats.bestMs, [size]: ms } };
}

export async function loadPathPuzzleStats(): Promise<PathPuzzleStats> {
  try {
    return parsePathPuzzleStats(await AsyncStorage.getItem(PATH_PUZZLE_STATS_KEY));
  } catch {
    return emptyStats();
  }
}

/** Guarda el tiempo y devuelve los datos resultantes, aunque falle el disco. */
export async function savePathPuzzleTime(size: number, ms: number): Promise<PathPuzzleStats> {
  const next = recordBestTime(await loadPathPuzzleStats(), size, ms);
  try {
    await AsyncStorage.setItem(PATH_PUZZLE_STATS_KEY, JSON.stringify(next));
  } catch {
    // El récord del juego es opcional; no interrumpe el descanso.
  }
  return next;
}

/** Borra los mejores tiempos (cerrar sesión o cambiar de cuenta: nada se hereda). */
export async function clearPathPuzzleStats(): Promise<void> {
  try {
    await AsyncStorage.removeItem(PATH_PUZZLE_STATS_KEY);
  } catch (error) {
    console.warn('[Ruta] No se pudieron borrar los mejores tiempos.', error);
  }
}
