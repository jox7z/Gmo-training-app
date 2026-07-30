/**
 * gmoPeek.ts — cuándo se asoma GMO si nadie toca la pantalla.
 *
 * El margen es corto porque muchos móviles apagan la pantalla a los 30 s. El
 * descanso entre visitas y el tope por sesión evitan que se vuelva pesado.
 */
export const PEEK_IDLE_MS = 20_000;
export const PEEK_COOLDOWN_MS = 5 * 60_000;
export const PEEK_MAX_PER_SESSION = 3;
/** Tiempo asomado si nadie responde. */
export const PEEK_VISIBLE_MS = 6_000;
/** Tiempo que se queda después de tocarlo. */
export const PEEK_FOUND_MS = 1_600;

export interface PeekSession {
  count: number;
  lastPeekAt: number | null;
}

/** Milisegundos hasta la próxima visita si no hay más toques; `null` = ninguna. */
export function nextPeekDelay(session: PeekSession, now: number): number | null {
  if (session.count >= PEEK_MAX_PER_SESSION) return null;
  if (session.lastPeekAt === null) return PEEK_IDLE_MS;
  // Si el reloj del sistema retrocede, no se alarga más allá de una pausa.
  const elapsed = Math.max(0, now - session.lastPeekAt);
  return Math.max(PEEK_IDLE_MS, PEEK_COOLDOWN_MS - elapsed);
}
