/**
 * Último resumen de liga que el usuario ya cerró. Solo vive en este teléfono.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export const LEAGUE_RECAP_KEY = 'gmo:league-recap:v1';

/** Valida lo guardado; ante cualquier forma inesperada no hay nada visto. */
export function parseSeenRecap(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as { version?: unknown; leagueId?: unknown } | null;
    return data?.version === 1 && typeof data.leagueId === 'string' ? data.leagueId : null;
  } catch {
    return null;
  }
}

/** `seen === undefined` mientras se lee el disco: no se muestra para no parpadear. */
export function shouldShowRecap<T extends { leagueId: string }>(
  result: T | null | undefined,
  seen: string | null | undefined,
): result is T {
  return Boolean(result) && seen !== undefined && result?.leagueId !== seen;
}

export async function loadSeenRecap(): Promise<string | null> {
  try {
    return parseSeenRecap(await AsyncStorage.getItem(LEAGUE_RECAP_KEY));
  } catch {
    return null;
  }
}

export async function saveSeenRecap(leagueId: string): Promise<void> {
  try {
    await AsyncStorage.setItem(LEAGUE_RECAP_KEY, JSON.stringify({ version: 1, leagueId }));
  } catch (error) {
    console.warn('[Liga] No se pudo guardar el resumen visto.', error);
  }
}

/** Cerrar sesión o cambiar de cuenta: nada se hereda. */
export async function clearLeagueRecap(): Promise<void> {
  try {
    await AsyncStorage.removeItem(LEAGUE_RECAP_KEY);
  } catch (error) {
    console.warn('[Liga] No se pudo borrar el resumen visto.', error);
  }
}
