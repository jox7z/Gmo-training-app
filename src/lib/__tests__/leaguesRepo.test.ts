import {
  getMyLastLeagueResult,
  getMyLeague,
  mapLeagueResult,
  mapMyLeague,
  setLeagueOptOut,
} from '@/lib/repos/leagues';

const mockRpc = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: { rpc: (...args: unknown[]) => mockRpc(...args) },
}));

const leagueRow = {
  league_id: 'g1',
  rank: 'legend',
  week_start: '2026-12-21',
  week_end: '2026-12-27',
  closes_at: '2026-12-28T12:00:00+00:00',
  members: [
    { user_id: 'u3', username: 'eva', display_name: '', avatar_url: null, week_points: 10, position: 4, is_me: false },
    { user_id: 'u1', username: 'ana', display_name: 'Ana', avatar_url: 'https://x/a.jpg', week_points: 40, position: 1, is_me: true },
    { user_id: null, position: 2 },
    { user_id: 'u9', position: 0 },
  ],
};

beforeEach(() => jest.clearAllMocks());

describe('ligas semanales', () => {
  it('mapea la liga, normaliza el rango y ordena por puesto', () => {
    const mapped = mapMyLeague({ opt_out: false, league: leagueRow });
    expect(mapped.optOut).toBe(false);
    expect(mapped.league).toMatchObject({
      leagueId: 'g1', rank: 'olympus', weekStart: '2026-12-21', weekEnd: '2026-12-27',
    });
    expect(mapped.league?.members).toEqual([
      { userId: 'u1', username: 'ana', displayName: 'Ana', avatarUrl: 'https://x/a.jpg', weekPoints: 40, position: 1, isMe: true },
      // Un bloqueado oculto deja el hueco del puesto 2-3: se respeta el puesto real.
      { userId: 'u3', username: 'eva', displayName: 'eva', avatarUrl: undefined, weekPoints: 10, position: 4, isMe: false },
    ]);
  });

  it('sin inscripción o excluido devuelve league null', () => {
    expect(mapMyLeague({ opt_out: true, league: null })).toEqual({ optOut: true, league: null });
    expect(mapMyLeague(null)).toEqual({ optOut: false, league: null });
    expect(mapMyLeague({ opt_out: false, league: { ...leagueRow, rank: 'nope' } }).league).toBeNull();
  });

  it('mapea el último resultado y rechaza filas incompletas', () => {
    expect(mapLeagueResult({
      league_id: 'g0', rank: 'bronze', week_start: '2026-12-14', week_end: '2026-12-20',
      position: 2, week_points: 50, bonus_points: 30, member_count: 18,
      closed_at: '2026-12-21T12:15:00+00:00',
    })).toEqual({
      leagueId: 'g0', rank: 'bronze', weekStart: '2026-12-14', weekEnd: '2026-12-20',
      position: 2, weekPoints: 50, bonusPoints: 30, memberCount: 18,
      closedAt: '2026-12-21T12:15:00+00:00',
    });
    expect(mapLeagueResult(null)).toBeNull();
    expect(mapLeagueResult({ league_id: 'g0', rank: 'bronze' })).toBeNull();
  });

  it('llama a las RPC con el contrato de live y propaga errores', async () => {
    mockRpc.mockResolvedValueOnce({ data: { opt_out: false, league: leagueRow }, error: null });
    expect((await getMyLeague()).league?.leagueId).toBe('g1');
    expect(mockRpc).toHaveBeenLastCalledWith('get_my_league');

    mockRpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await getMyLastLeagueResult()).toBeNull();
    expect(mockRpc).toHaveBeenLastCalledWith('get_my_last_league_result');

    mockRpc.mockResolvedValueOnce({ data: true, error: null });
    expect(await setLeagueOptOut(true)).toBe(true);
    expect(mockRpc).toHaveBeenLastCalledWith('set_league_opt_out', { p_opt_out: true });

    mockRpc.mockResolvedValueOnce({ data: null, error: { code: '42501' } });
    await expect(getMyLeague()).rejects.toEqual({ code: '42501' });
  });
});
