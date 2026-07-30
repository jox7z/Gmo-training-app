import {
  PEEK_COOLDOWN_MS,
  PEEK_IDLE_MS,
  PEEK_MAX_PER_SESSION,
  nextPeekDelay,
} from '../gmoPeek';

describe('nextPeekDelay', () => {
  it('la primera vez solo espera la inactividad', () => {
    expect(nextPeekDelay({ count: 0, lastPeekAt: null }, 1_000)).toBe(PEEK_IDLE_MS);
  });

  it('respeta la pausa entre visitas', () => {
    const session = { count: 1, lastPeekAt: 0 };
    expect(nextPeekDelay(session, 60_000)).toBe(PEEK_COOLDOWN_MS - 60_000);
    expect(nextPeekDelay(session, PEEK_COOLDOWN_MS - 5_000)).toBe(PEEK_IDLE_MS);
    expect(nextPeekDelay(session, PEEK_COOLDOWN_MS * 3)).toBe(PEEK_IDLE_MS);
  });

  it('se calla al llegar al tope de la sesión', () => {
    expect(nextPeekDelay({ count: PEEK_MAX_PER_SESSION, lastPeekAt: 0 }, 1e9)).toBeNull();
  });

  it('un reloj que retrocede no alarga la espera', () => {
    expect(nextPeekDelay({ count: 1, lastPeekAt: 1e9 }, 0)).toBe(PEEK_COOLDOWN_MS);
  });
});
