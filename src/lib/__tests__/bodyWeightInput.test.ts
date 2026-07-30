import { convertBodyWeightInput, parseBodyWeightInput } from '@/lib/units';

describe('peso corporal en el registro', () => {
  it('guarda siempre en kg', () => {
    expect(parseBodyWeightInput('165', 'lb')).toBe(74.84);
    expect(parseBodyWeightInput('75', 'kg')).toBe(75);
    expect(parseBodyWeightInput('75,5', 'kg')).toBe(75.5);
  });

  it.each(['', 'abc', '0'])('rechaza "%s"', (value) =>
    expect(parseBodyWeightInput(value, 'kg')).toBeNull());

  it('convierte el número visible y vuelve al original', () => {
    expect(convertBodyWeightInput('75', 'kg', 'lb')).toBe('165.3');
    expect(convertBodyWeightInput('165.3', 'lb', 'kg')).toBe('75');
    expect(convertBodyWeightInput('75', 'kg', 'kg')).toBe('75');
    expect(convertBodyWeightInput('', 'kg', 'lb')).toBe('');
  });
});
