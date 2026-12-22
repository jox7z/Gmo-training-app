import { normalizeRankId } from '@/lib/rankMilestone';
import { supabase } from '@/lib/supabase';
import type { RankId } from '@/theme/tokens';

/**
 * Ligas semanales (migración 0060, live `20261222003100`). Todo lo calcula el
 * servidor: grupos de hasta 20 usuarios del mismo rango, semana local de lunes
 * a domingo y podio +50/+30/+20 al cierre. El cliente solo lee y cambia la
 * exclusión voluntaria.
 */

export interface LeagueMember {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  weekPoints: number;
  /** Puesto real en el grupo; puede saltar números si se ocultan bloqueados. */
  position: number;
  isMe: boolean;
}

export interface League {
  leagueId: string;
  rank: RankId;
  /** Fechas locales `YYYY-MM-DD` (lunes y domingo). */
  weekStart: string;
  weekEnd: string;
  /** ISO UTC: momento en que el cierre semanal puede procesar el grupo. */
  closesAt: string;
  members: LeagueMember[];
}

export interface MyLeague {
  optOut: boolean;
  /** `null` hasta el primer día de entreno premiado de la semana. */
  league: League | null;
}

export interface LeagueResult {
  leagueId: string;
  rank: RankId;
  weekStart: string;
  weekEnd: string;
  position: number;
  weekPoints: number;
  bonusPoints: number;
  memberCount: number;
  closedAt: string;
}

type Row = Record<string, unknown>;

function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function int(value: unknown, fallback = 0): number {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : fallback;
}

export function mapLeagueMember(raw: unknown): LeagueMember | null {
  if (!isRow(raw)) return null;
  const userId = str(raw.user_id);
  const position = int(raw.position);
  if (!userId || position < 1) return null;
  return {
    userId,
    username: str(raw.username) ?? '',
    displayName: str(raw.display_name) ?? str(raw.username) ?? 'Atleta',
    avatarUrl: str(raw.avatar_url) ?? undefined,
    weekPoints: int(raw.week_points),
    position,
    isMe: raw.is_me === true,
  };
}

export function mapLeague(raw: unknown): League | null {
  if (!isRow(raw)) return null;
  const leagueId = str(raw.league_id);
  const rank = normalizeRankId(raw.rank);
  const weekStart = str(raw.week_start);
  const weekEnd = str(raw.week_end);
  const closesAt = str(raw.closes_at);
  if (!leagueId || !rank || !weekStart || !weekEnd || !closesAt) return null;
  const members = (Array.isArray(raw.members) ? raw.members : [])
    .map(mapLeagueMember)
    .filter((m): m is LeagueMember => m !== null)
    .sort((a, b) => a.position - b.position);
  return { leagueId, rank, weekStart, weekEnd, closesAt, members };
}

export function mapMyLeague(raw: unknown): MyLeague {
  if (!isRow(raw)) return { optOut: false, league: null };
  return { optOut: raw.opt_out === true, league: mapLeague(raw.league) };
}

export function mapLeagueResult(raw: unknown): LeagueResult | null {
  if (!isRow(raw)) return null;
  const leagueId = str(raw.league_id);
  const rank = normalizeRankId(raw.rank);
  const weekStart = str(raw.week_start);
  const weekEnd = str(raw.week_end);
  const closedAt = str(raw.closed_at);
  const position = int(raw.position);
  if (!leagueId || !rank || !weekStart || !weekEnd || !closedAt || position < 1) return null;
  return {
    leagueId,
    rank,
    weekStart,
    weekEnd,
    position,
    weekPoints: int(raw.week_points),
    bonusPoints: int(raw.bonus_points),
    memberCount: int(raw.member_count),
    closedAt,
  };
}

export async function getMyLeague(): Promise<MyLeague> {
  const { data, error } = await supabase.rpc('get_my_league');
  if (error) throw error;
  return mapMyLeague(data);
}

export async function getMyLastLeagueResult(): Promise<LeagueResult | null> {
  const { data, error } = await supabase.rpc('get_my_last_league_result');
  if (error) throw error;
  return mapLeagueResult(data);
}

/** Devuelve el valor que confirmó el servidor. */
export async function setLeagueOptOut(optOut: boolean): Promise<boolean> {
  const { data, error } = await supabase.rpc('set_league_opt_out', { p_opt_out: optOut });
  if (error) throw error;
  return data === true;
}
