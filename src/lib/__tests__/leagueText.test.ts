import { daysLeftText, leagueStanding, recapTitle, weekRangeText } from '@/lib/leagueText';
import type { LeagueMember, LeagueResult } from '@/lib/repos/leagues';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const member = (position: number, weekPoints: number, isMe = false): LeagueMember => ({
  userId: `u${position}`,
  username: `u${position}`,
  displayName: `U${position}`,
  position,
  weekPoints,
  isMe,
});

const result: LeagueResult = {
  leagueId: 'l1',
  rank: 'bronze',
  weekStart: '2026-12-14',
  weekEnd: '2026-12-20',
  position: 2,
  weekPoints: 60,
  bonusPoints: 30,
  memberCount: 18,
  closedAt: '2026-12-21T12:15:00Z',
};

describe('leagueText', () => {
  it('describe la semana, también entre dos meses', () => {
    expect(weekRangeText('2026-12-21', '2026-12-27')).toBe('semana del 21 al 27 de diciembre');
    expect(weekRangeText('2026-12-28', '2027-01-03')).toBe(
      'semana del 28 de diciembre al 3 de enero',
    );
    expect(weekRangeText('x', 'y')).toBe('semana actual');
  });

  it('cuenta los días que quedan en fecha local', () => {
    expect(daysLeftText('2026-12-27', new Date(2026, 11, 23, 23, 59))).toBe('quedan 4 días');
    expect(daysLeftText('2026-12-27', new Date(2026, 11, 26))).toBe('queda 1 día');
    expect(daysLeftText('2026-12-27', new Date(2026, 11, 27, 22))).toBe('termina hoy');
    expect(daysLeftText('2026-12-27', new Date(2026, 11, 28, 3))).toBe('repartiendo el podio');
    expect(daysLeftText('nada')).toBe('termina el domingo');
  });

  it('solo dice "Semana pasada" si el resultado es de la semana anterior', () => {
    expect(recapTitle(result, new Date(2026, 11, 22))).toBe('Semana pasada: 2.º de 18 · 60 puntos');
    expect(recapTitle(result, new Date(2026, 11, 28))).toBe(
      'Semana del 14 al 20 de diciembre: 2.º de 18 · 60 puntos',
    );
  });

  it('celebra el podio solo con puntos', () => {
    expect(leagueStanding([member(3, 20, true)])).toBe('En el podio. Lo sabía.');
    expect(leagueStanding([member(1, 0, true)])).toBe('0 puntos esta semana');
    expect(leagueStanding([member(1, 50)])).toBeNull();
  });

  it('cuenta la distancia al podio solo entre 4.º y 6.º y hasta 30 puntos', () => {
    expect(leagueStanding([member(3, 50), member(4, 40, true)])).toBe('A 10 puntos del podio');
    expect(leagueStanding([member(3, 20), member(4, 20, true)])).toBe('Empate con el 3.º');
    expect(leagueStanding([member(3, 60), member(4, 20, true)])).toBe('20 puntos esta semana');
    expect(leagueStanding([member(3, 30), member(7, 20, true)])).toBe('20 puntos esta semana');
  });

  it('no inventa la distancia si el 3.º está oculto', () => {
    expect(leagueStanding([member(2, 50), member(4, 40, true)])).toBe('40 puntos esta semana');
  });
});
