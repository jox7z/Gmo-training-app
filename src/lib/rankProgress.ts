/**
 * Progreso de rango a partir de los puntos que da el servidor.
 *
 * Puro: no calcula puntos (eso es del servidor), solo dónde está el usuario
 * respecto a los umbrales de `RANKS` y qué cambió tras un entreno.
 */
import { RANKS, type RankId } from '@/theme/tokens';

type Rank = (typeof RANKS)[number];

export interface RankProgress {
  rank: Rank;
  /** `null` en Olympus. */
  next: Rank | null;
  pointsToNext: number;
  /** 0–1 dentro del tramo del rango actual. */
  fraction: number;
}

function safePoints(points: number): number {
  return Number.isFinite(points) && points > 0 ? Math.floor(points) : 0;
}

export function rankProgress(points: number): RankProgress {
  const p = safePoints(points);
  let index = 0;
  for (let i = 0; i < RANKS.length; i += 1) {
    if (p >= RANKS[i].min) index = i;
  }
  const rank = RANKS[index];
  const next = RANKS[index + 1] ?? null;
  if (!next) return { rank, next: null, pointsToNext: 0, fraction: 1 };
  const span = next.min - rank.min;
  return { rank, next, pointsToNext: next.min - p, fraction: span > 0 ? (p - rank.min) / span : 0 };
}

/** "1.450": el español no separa los miles de cuatro cifras por su cuenta. */
export function formatPoints(points: number): string {
  return String(safePoints(points)).replace(/\B(?=(\d{3})+$)/g, '.');
}

export interface RankChange {
  gained: number;
  promoted: boolean;
  from: RankId;
  to: RankId;
}

/** Los puntos nunca bajan: una lectura menor se trata como "sin cambios". */
export function rankChange(before: number, after: number): RankChange {
  const b = safePoints(before);
  const a = Math.max(b, safePoints(after));
  const from = rankProgress(b).rank.id;
  const to = rankProgress(a).rank.id;
  return { gained: a - b, promoted: from !== to, from, to };
}
