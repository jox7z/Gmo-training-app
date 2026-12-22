import { parseSeenRecap, shouldShowRecap } from '@/lib/leagueRecap';

jest.mock('@react-native-async-storage/async-storage', () => ({}));

describe('leagueRecap', () => {
  it('lee la liga vista y descarta datos corruptos', () => {
    expect(parseSeenRecap('{"version":1,"leagueId":"a"}')).toBe('a');
    for (const raw of [null, '', 'x', 'null', '[]', '{"version":2,"leagueId":"a"}', '{"version":1}']) {
      expect(parseSeenRecap(raw)).toBeNull();
    }
  });

  it('muestra solo un resultado no visto, ya leído el disco', () => {
    const result = { leagueId: 'b' };
    expect(shouldShowRecap(result, null)).toBe(true);
    expect(shouldShowRecap(result, 'a')).toBe(true);
    expect(shouldShowRecap(result, 'b')).toBe(false);
    expect(shouldShowRecap(result, undefined)).toBe(false);
    expect(shouldShowRecap(null, null)).toBe(false);
  });
});
