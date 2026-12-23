import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

import { colors } from '@/theme/tokens';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sources(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** Colores con significado fuera de la app: marca ajena, discos reales y el dibujo de GMO. */
const OWN_COLORS = ['tokens.ts', 'GmoCharacter.tsx', 'PlateCalculatorModal.tsx', 'OAuthButtons.tsx'];

describe('paleta "Crema manda"', () => {
  test('la tinta se lee sobre crema y naranja', () => {
    expect(contrast(colors.ink, colors.action.DEFAULT)).toBeGreaterThan(7);
    expect(contrast(colors.ink, colors.primary.DEFAULT)).toBeGreaterThan(4.5);
  });

  test('textos y acento pasan AA sobre los fondos', () => {
    for (const bg of [colors.bg.base, colors.bg.elevated, colors.bg.card]) {
      for (const text of [colors.text.secondary, colors.text.muted, colors.primary.DEFAULT, colors.danger]) {
        expect(contrast(text, bg)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  test('ninguna pantalla se inventa un color', () => {
    const root = join(__dirname, '../../..');
    const strays = [...sources(join(root, 'app')), ...sources(join(root, 'src'))]
      .filter((path) => !OWN_COLORS.some((name) => path.endsWith(name)))
      .flatMap((path) =>
        [...readFileSync(path, 'utf8').matchAll(/['"]#([0-9a-f]{3,8})['"]/gi)]
          .filter(([, hex]) => !/^(f{3}|f{6}|0{3}|0{6})$/i.test(hex))
          .map(([hex]) => `${path.slice(root.length + 1)} ${hex}`),
      );
    expect(strays).toEqual([]);
  });
});
