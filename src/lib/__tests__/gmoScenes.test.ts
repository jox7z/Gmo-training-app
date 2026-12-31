import {
  BASE_POSE,
  EYES,
  GMO_LINES,
  GMO_SCENES,
  MOUTH,
  SPARKS_START_MS,
  TAP_REACTIONS,
  TAP_SECRET,
  finalPose,
  isTankScene,
  wearsTankAt,
  gmoGainsForStreak,
  gmoLine,
  loopStart,
  nextGmoGainWeeks,
  pickTapReaction,
  summaryHero,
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

describe('GMO en bucle (descanso e inicio)', () => {
  it.each(['restLoop', 'tankLoop', 'recordLoop', 'homeLoop', 'egoLoop'] as const)('%s se repite sin saltos', (scene) => {
    const from = loopStart(scene)!;
    const total = sceneDuration(scene);
    expect(from).toBeGreaterThan(0);
    for (const key of keys) {
      const track = trackFor(scene, key);
      expect(valueAt(track, BASE_POSE[key], from, linear)).toBe(
        valueAt(track, BASE_POSE[key], total, linear),
      );
    }
  });

  it.each(['restLoop', 'tankLoop', 'recordLoop', 'homeLoop', 'egoLoop'] as const)('%s nunca se queda congelado', (scene) => {
    const total = sceneDuration(scene);
    const pose = (time: number) =>
      keys.map((key) => valueAt(trackFor(scene, key), BASE_POSE[key], time, linear)).join();
    // Más de 1,5 s sin mover nada se ve como una imagen fija.
    for (let time = 0; time + 1500 < total; time += 100) {
      const seen = [0, 300, 600, 900, 1200, 1500].map((step) => pose(time + step));
      expect(new Set(seen).size).toBeGreaterThan(1);
    }
  });

  it('las demás escenas se reproducen una sola vez', () => {
    for (const scene of scenes) {
      if (!scene.endsWith('Loop')) expect(loopStart(scene)).toBeNull();
    }
  });
});

describe('camisa de tirantes', () => {
  it('sale en uno de cada cinco entrenos y nunca en el primero', () => {
    expect(Array.from({ length: 15 }, (_, i) => i + 1).filter(wearsTankAt)).toEqual([3, 8, 13]);
  });

  it('solo la llevan sus escenas', () => {
    expect(scenes.filter(isTankScene)).toEqual(['tank', 'tankLoop', 'tapTank']);
  });
});

describe('escenas de protagonismo', () => {
  const at = (scene: GmoScene, key: keyof GmoPose, time: number) =>
    valueAt(trackFor(scene, key), BASE_POSE[key], time, linear);

  it.each([
    ['rankup', 2600],
    ['gains', 2800],
  ] as const)('%s es finita y mantiene la pose final', (scene, ms) => {
    const total = sceneDuration(scene);
    expect(total).toBe(ms);
    // La pose final es la que se muestra con Reducir movimiento.
    const end = finalPose(scene);
    for (const key of keys) {
      expect(at(scene, key, total)).toBe(end[key]);
      expect(at(scene, key, total + 1000)).toBe(end[key]);
      expect(at(scene, key, 399)).toBe(BASE_POSE[key]);
    }
  });

  it('en el cambio de rango salta y acaba señalando hacia arriba, sin scoop', () => {
    expect(Math.min(...trackFor('rankup', 'y').map((f) => f.to))).toBe(-28);
    expect(finalPose('rankup')).toMatchObject({
      y: 0,
      scaleX: 1,
      scaleY: 1,
      rShoulder: -120,
      rElbow: -10,
      rHand: 1.4,
      lShoulder: -30,
      lElbow: 78,
      lookX: 8,
      lookY: -6,
      antenna: 0,
      eyes: EYES.smug,
      mouth: MOUTH.smirk,
    });
  });

  it('en las ganancias acaba en doble bíceps', () => {
    const end = finalPose('gains');
    expect(end).toMatchObject({ eyes: EYES.happy, mouth: MOUTH.grin, antenna: 0 });
    expect(end.lShoulder).toBe(end.rShoulder);
    expect(end.lElbow).toBe(end.rElbow);
    expect(end.lFlex).toBe(end.rFlex);
    expect(end.rFlex).toBeGreaterThan(1);
  });

  it('las bandas solo revientan en el récord', () => {
    for (const scene of ['rankup', 'gains'] as const) {
      for (const key of ['bands', 'scoop', 'front'] as const) {
        expect(trackFor(scene, key)).toEqual([]);
      }
    }
  });
});

describe('reacciones al toque', () => {
  const taps: GmoScene[] = [...TAP_REACTIONS, TAP_SECRET];

  it.each(taps)('%s es corta y vuelve a la pose neutra', (scene) => {
    const total = sceneDuration(scene);
    expect(total).toBeGreaterThan(0);
    expect(total).toBeLessThanOrEqual(1600);
    // La pose final es la que se muestra con Reducir movimiento.
    expect(finalPose(scene)).toEqual(BASE_POSE);
    for (const key of keys) {
      expect(valueAt(trackFor(scene, key), BASE_POSE[key], total, linear)).toBe(BASE_POSE[key]);
    }
  });

  it('el sorteo nunca repite la anterior ni saca la secreta', () => {
    for (const previous of [null, ...taps]) {
      const seen = new Set<GmoScene>();
      for (const value of [0, 0.19, 0.2, 0.39, 0.5, 0.74, 0.75, 0.999999, 1]) {
        const next = pickTapReaction(previous, () => value);
        expect(TAP_REACTIONS).toContain(next);
        expect(next).not.toBe(previous);
        seen.add(next);
      }
      expect(seen.size).toBe(TAP_REACTIONS.filter((tap) => tap !== previous).length);
    }
  });
});

describe('frases nuevas de GMO', () => {
  const pools = [
    'rankup',
    'gains',
    'goal',
    'onboardingWelcome',
    'onboardingFinal',
    'rankingInfo',
  ] as const;

  it('existen y no hablan de cuerpo, peso, descanso ni promesas', () => {
    for (const pool of pools) {
      expect(GMO_LINES[pool].length).toBeGreaterThan(0);
      for (const line of GMO_LINES[pool]) {
        expect(line).not.toMatch(/peso|kilos|gordo|flaco|descansa|garantiz|perder|pierdes|\{/i);
      }
    }
  });
});

it('los brazos crecen a las 4, 8 y 12 semanas', () => {
  expect([0, 3, 4, 7, 8, 11, 12, 60, NaN, -2].map(gmoGainsForStreak)).toEqual([
    0, 0, 1, 1, 2, 2, 3, 3, 0, 0,
  ]);
});

it('dice cuántas semanas faltan para el siguiente nivel de brazos', () => {
  expect([0, 3, 4, 8, 11, 12, 60, NaN].map(nextGmoGainWeeks)).toEqual([
    4, 4, 8, 12, 12, null, null, 4,
  ]);
});

it('el resumen elige un solo momento: rango, brazos, meta y choque', () => {
  const none = { promoted: false, gainsUp: false, goalMet: false, tank: false };
  expect(summaryHero({ promoted: true, gainsUp: true, goalMet: true, tank: true })).toEqual({
    scene: 'rankup',
    line: 'rankup',
  });
  expect(summaryHero({ ...none, gainsUp: true, goalMet: true })).toEqual({
    scene: 'gains',
    line: 'gains',
  });
  expect(summaryHero({ ...none, goalMet: true, tank: true })).toEqual({ scene: 'end', line: 'goal' });
  expect(summaryHero({ ...none, tank: true })).toEqual({ scene: 'tank', line: 'tank' });
  expect(summaryHero(none)).toEqual({ scene: 'end', line: 'end' });
});

it('las frases no se repiten seguidas y toleran una semilla inválida', () => {
  for (const moment of Object.keys(GMO_LINES) as (keyof typeof GMO_LINES)[]) {
    expect(GMO_LINES[moment].length).toBeGreaterThan(0);
    // Los momentos de una sola frase no pueden alternar.
    if (GMO_LINES[moment].length < 2) continue;
    for (let seed = 0; seed < 20; seed += 1) {
      expect(gmoLine(moment, seed)).not.toBe(gmoLine(moment, seed + 1));
    }
  }
  expect(gmoLine('rest', NaN)).toBe(GMO_LINES.rest[0]);
});
