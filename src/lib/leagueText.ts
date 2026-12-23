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

/** Días que quedan de la semana local (lunes a domingo); el podio se reparte el lunes. */
export function daysLeftText(weekEnd: string, now: Date = new Date()): string {
  const end = parseLocalDate(weekEnd);
  if (!end) return 'termina el domingo';
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((end.getTime() - today.getTime()) / 86_400_000);
  if (days < 0) return 'repartiendo el podio';
  if (days === 0) return 'termina hoy';
  return days === 1 ? 'queda 1 día' : `quedan ${days} días`;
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

const NEAR_LAST_POSITION = 6;
const NEAR_MAX_GAP = 30;

/** Lo que se lee bajo tu puesto. La distancia solo sale cuando está al alcance y es cierta. */
export function leagueStanding(members: readonly LeagueMember[]): string | null {
  const me = members.find((member) => member.isMe);
  if (!me) return null;
  if (me.weekPoints > 0 && me.position <= 3) return 'En el podio. Lo sabía.';
  const third = members.find((member) => member.position === 3);
  const gap = third ? third.weekPoints - me.weekPoints : -1;
  if (me.weekPoints > 0 && me.position <= NEAR_LAST_POSITION && gap >= 0 && gap <= NEAR_MAX_GAP) {
    return gap === 0 ? 'Empate con el 3.º' : `A ${pointsText(gap)} del podio`;
  }
  return `${pointsText(me.weekPoints)} esta semana`;
}
