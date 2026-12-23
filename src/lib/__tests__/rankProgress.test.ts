import { formatPoints, rankProgress, rankChange } from '@/lib/rankProgress';

describe('rankProgress', () => {
  it('calcula el siguiente rango y lo que falta', () => {
    expect(rankProgress(380)).toMatchObject({
      rank: { id: 'bronze' },
      next: { id: 'silver' },
      pointsToNext: 120,
    });
    expect(rankProgress(380).fraction).toBeCloseTo(0.6);
  });

  it('empieza en Rookie y trata valores inválidos como 0', () => {
    expect(rankProgress(0)).toMatchObject({ rank: { id: 'rookie' }, pointsToNext: 200, fraction: 0 });
    expect(rankProgress(-5).rank.id).toBe('rookie');
    expect(rankProgress(Number.NaN).rank.id).toBe('rookie');
  });

  it('en el umbral exacto ya pertenece al rango nuevo', () => {
    expect(rankProgress(1000)).toMatchObject({ rank: { id: 'gold' }, pointsToNext: 1000, fraction: 0 });
  });

  it('Olympus no tiene siguiente rango', () => {
    expect(rankProgress(25000)).toMatchObject({ rank: { id: 'olympus' }, next: null, pointsToNext: 0, fraction: 1 });
  });
});

describe('rankChange', () => {
  it('detecta puntos ganados y ascenso', () => {
    expect(rankChange(190, 200)).toEqual({ gained: 10, promoted: true, from: 'rookie', to: 'bronze' });
  });

  it('sin ascenso cuando sigue en el mismo rango', () => {
    expect(rankChange(210, 250)).toEqual({ gained: 40, promoted: false, from: 'bronze', to: 'bronze' });
  });

  it('nunca muestra puntos negativos ni descensos', () => {
    expect(rankChange(600, 500)).toEqual({ gained: 0, promoted: false, from: 'silver', to: 'silver' });
  });
});

describe('formatPoints', () => {
  it('separa los miles también con cuatro cifras', () => {
    expect(['0', '550', '1.450', '20.000']).toEqual([0, 550, 1450, 20000].map(formatPoints));
    expect(formatPoints(1234567)).toBe('1.234.567');
  });
});
