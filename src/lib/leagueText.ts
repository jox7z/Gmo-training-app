/**
 * Textos puros de la pantalla de liga: fechas, cierre, resumen del lunes y las
 * frases de GMO. Sin React; solo describen datos confirmados por el servidor.
 */
import type { LeagueMember, LeagueResult } from '@/lib/repos/leagues';

const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
] as const;

const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] as const;

/** `YYYY-MM-DD` como fecha local (nunca UTC, para no correr el día). */
function parseLocalDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** "semana del 21 al 27 de diciembre". */
export function weekRangeText(weekStart: string, weekEnd: string): string {
  const start = parseLocalDate(weekStart);
  const end = parseLocalDate(weekEnd);
  if (!start || !end) return 'semana actual';
  const from =
    start.getMonth() === end.getMonth()
      ? `${start.getDate()}`
      : `${start.getDate()} de ${MONTHS[start.getMonth()]}`;
  return `semana del ${from} al ${end.getDate()} de ${MONTHS[end.getMonth()]}`;
}

/** Día y hora locales del cierre; en casi todo el mundo cae en lunes. */
export function closesAtText(closesAt: string): string {
  const date = new Date(closesAt);
  if (Number.isNaN(date.getTime())) return 'Cierra el lunes';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `Cierra el ${WEEKDAYS[date.getDay()]} a las ${hours}:${minutes}`;
}

export function pointsText(points: number): string {
  return `${points.toLocaleString()} ${points === 1 ? 'punto' : 'puntos'}`;
}

/** El lunes a las 12 UTC aún no se ha cerrado: el último resultado puede ser más antiguo. */
function isPreviousWeek(weekStart: string, now: Date): boolean {
  const start = parseLocalDate(weekStart);
  if (!start) return false;
  const previous = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  previous.setDate(previous.getDate() - ((previous.getDay() + 6) % 7) - 7);
  return start.getTime() === previous.getTime();
}

export function recapTitle(result: LeagueResult, now: Date = new Date()): string {
  const range = weekRangeText(result.weekStart, result.weekEnd);
  const when = isPreviousWeek(result.weekStart, now)
    ? 'Semana pasada'
    : range.charAt(0).toUpperCase() + range.slice(1);
  const of = result.memberCount > 0 ? ` de ${result.memberCount}` : '';
  return `${when}: ${result.position}.º${of} · ${pointsText(result.weekPoints)}`;
}

/** Frases estáticas de GMO en la liga. */
export const LEAGUE_GMO_LINES = {
  podium: 'Podio. Lo sabía.',
  near: (gap: number) => `A ${pointsText(gap)} del podio.`,
} as const;

const NEAR_LAST_POSITION = 6;
const NEAR_MAX_GAP = 30;

/** `null` cuando no hay nada cierto que decir (p. ej. el 3.º está oculto). */
export function leagueGmoLine(members: readonly LeagueMember[]): string | null {
  const me = members.find((member) => member.isMe);
  if (!me || me.weekPoints <= 0) return null;
  if (me.position <= 3) return LEAGUE_GMO_LINES.podium;
  if (me.position > NEAR_LAST_POSITION) return null;
  const third = members.find((member) => member.position === 3);
  if (!third) return null;
  const gap = third.weekPoints - me.weekPoints;
  return gap > 0 && gap <= NEAR_MAX_GAP ? LEAGUE_GMO_LINES.near(gap) : null;
}
