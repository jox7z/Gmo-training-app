import {
  BASE_POSE,
  GMO_LINES,
  GMO_SCENES,
  SPARKS_START_MS,
  finalPose,
  gmoGainsForStreak,
  gmoLine,
  sceneDuration,
  trackFor,
  valueAt,
  type GmoPose,
  type GmoScene,
} from '../gmoScenes';

const scenes = Object.keys(GMO_SCENES) as GmoScene[];
const same = (t: number) => t;
const linear = { bounce: same, soft: same, drop: same, launch: same };
const keys = Object.keys(BASE_POSE) as (keyof GmoPose)[];

describe('escenas de GMO', () => {
  it('cada valor empieza en la base y acaba en la pose final, sin solaparse', () => {
    for (const scene of scenes) {
      const end = finalPose(scene);
      for (const key of keys) {
        const track = trackFor(scene, key);
        track.forEach((frame, i) => {
          expect(frame.end).toBeGreaterThanOrEqual(frame.start);
          if (i) expect(frame.start).toBeGreaterThanOrEqual(track[i - 1].end);
        });
        expect(valueAt(track, BASE_POSE[key], 0, linear)).toBe(BASE_POSE[key]);
        expect(valueAt(track, BASE_POSE[key], sceneDuration(scene), linear)).toBe(end[key]);
      }
    }
  });

  it('interpola dentro del movimiento y se mantiene quieto en las esperas', () => {
    const track = [
      { start: 100, end: 200, from: 0, to: 10, ease: 'soft' as const },
      { start: 300, end: 300, from: 10, to: 4, ease: 'soft' as const },
    ];
    expect([0, 99, 150, 200, 299, 300, 900].map((t) => valueAt(track, 0, t, linear))).toEqual([
      0, 0, 5, 10, 10, 4, 4,
    ]);
  });

  it('las caras cambian de golpe', () => {
    expect(trackFor('rest', 'mouth').every((f) => f.start === f.end)).toBe(true);
  });

  it('en el récord primero come, luego salta y las bandas revientan al caer', () => {
    const [jump, fall] = trackFor('record', 'y');
    const [powder] = trackFor('record', 'powder');
    const [near, away] = trackFor('record', 'front');
    expect(powder.end).toBeLessThan(jump.start);
    expect(SPARKS_START_MS).toBe(fall.end);
    // El antebrazo solo pasa por delante mientras come.
    expect(near.start).toBeLessThan(powder.start);
    expect(away).toMatchObject({ to: 0, start: fall.start });
    expect(finalPose('record')).toMatchObject({ scoop: 1, powder: 0, crumbs: 1, bands: 0 });
  });
});

it('los brazos crecen a las 4, 8 y 12 semanas', () => {
  expect([0, 3, 4, 7, 8, 11, 12, 60, NaN, -2].map(gmoGainsForStreak)).toEqual([
    0, 0, 1, 1, 2, 2, 3, 3, 0, 0,
  ]);
});

it('las frases no se repiten seguidas y toleran una semilla inválida', () => {
  for (const moment of Object.keys(GMO_LINES) as (keyof typeof GMO_LINES)[]) {
    for (let seed = 0; seed < 20; seed += 1) {
      expect(gmoLine(moment, seed)).not.toBe(gmoLine(moment, seed + 1));
    }
  }
  expect(gmoLine('rest', NaN)).toBe(GMO_LINES.rest[0]);
});
