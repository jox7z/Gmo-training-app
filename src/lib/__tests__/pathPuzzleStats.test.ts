import { parsePathPuzzleStats, recordBestTime } from '@/lib/pathPuzzleStats';

jest.mock('@react-native-async-storage/async-storage', () => ({}));

const empty = { version: 1, bestMs: {} };

describe('pathPuzzleStats', () => {
  it('lee tiempos válidos', () => {
    const raw = JSON.stringify({ version: 1, bestMs: { 5: 42_000, 6: 90_000 } });
    expect(parsePathPuzzleStats(raw).bestMs).toEqual({ 5: 42_000, 6: 90_000 });
  });

  it('descarta datos ausentes, corruptos o de otra versión', () => {
    for (const raw of [null, '', 'no-json', 'null', '[]', '{"version":2,"bestMs":{}}', '{"version":1,"bestMs":[]}']) {
      expect(parsePathPuzzleStats(raw)).toEqual(empty);
    }
  });

  it('descarta entradas imposibles sin perder las buenas', () => {
    const raw = JSON.stringify({
      version: 1,
      bestMs: { 5: 30_000, 6: -1, 7: 180_001, 8: '12', abc: 10 },
    });
    expect(parsePathPuzzleStats(raw).bestMs).toEqual({ 5: 30_000 });
  });

  it('solo sustituye el récord si el tiempo mejora', () => {
    const first = recordBestTime(parsePathPuzzleStats(null), 5, 50_000);
    expect(recordBestTime(first, 5, 60_000)).toBe(first);
    expect(recordBestTime(first, 5, 40_000).bestMs).toEqual({ 5: 40_000 });
    expect(recordBestTime(first, 6, 70_000).bestMs).toEqual({ 5: 50_000, 6: 70_000 });
  });
});
