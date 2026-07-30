/**
 * Genera los 9 emblemas de rango como arte vectorial original de GMO y los
 * exporta a assets/ranks/<id>.png (560×560, fondo transparente) más el atlas
 * assets/brand/rank-atlas-master.png.
 *
 * Cada rango tiene silueta propia: debe reconocerse sin color y a 24 px.
 * Uso: node scripts/generate-rank-emblems.mjs [carpeta-de-salida]
 */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const C = 280;
const LIGHT = [-0.5, -0.866];

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};
/** pal = [oscuro, medio, claro]; t de -1 (sombra) a 1 (luz). */
const shade = (pal, t) => (t < 0 ? mix(pal[1], pal[0], Math.min(1, -t)) : mix(pal[1], pal[2], Math.min(1, t)));
const pts = (p) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const poly = (p, fill, extra = '') => `<polygon points="${pts(p)}" fill="${fill}" ${extra}/>`;
const flip = (p) => p.map(([x, y]) => [2 * C - x, y]);
const scale = (p, k, [cx, cy]) => p.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
const polar = (r, deg, [cx, cy] = [C, C]) => [
  cx + r * Math.cos((deg * Math.PI) / 180),
  cy + r * Math.sin((deg * Math.PI) / 180),
];
const ngon = (n, r, start = -90, c) => Array.from({ length: n }, (_, i) => polar(r, start + (i * 360) / n, c));
const star = (n, r1, r2, c, start = -90) =>
  Array.from({ length: n * 2 }, (_, i) => polar(i % 2 ? r2 : r1, start + (i * 180) / n, c));

/** Luz de la cara entre a y b, con la normal apuntando fuera de `c`. */
function facing(a, b, c) {
  let n = [b[1] - a[1], a[0] - b[0]];
  const len = Math.hypot(...n) || 1;
  n = n.map((v) => v / len);
  const m = [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]];
  if (n[0] * m[0] + n[1] * m[1] < 0) n = n.map((v) => -v);
  return n[0] * LIGHT[0] + n[1] * LIGHT[1];
}

const INK = '#0B0908';
/** Polígono biselado: un borde facetado alrededor de una cara interior. */
function bevel(p, k, c, pal, face) {
  const inner = scale(p, k, c);
  let out = poly(p, pal[0], `stroke="${INK}" stroke-width="10" stroke-linejoin="round"`);
  p.forEach((a, i) => {
    const j = (i + 1) % p.length;
    const fill = shade(pal, facing(a, p[j], c));
    out += poly([a, p[j], inner[j], inner[i]], fill, `stroke="${fill}" stroke-width="0.8"`);
  });
  return out + poly(inner, face ?? pal[0], `stroke="${mix(pal[0], INK, 0.5)}" stroke-width="3"`);
}

/** Gema: facetas desde el borde hasta una mesa central. */
function gem(p, k, c, pal) {
  const table = scale(p, k, c);
  let out = poly(p, pal[0], `stroke="${INK}" stroke-width="8" stroke-linejoin="round"`);
  p.forEach((a, i) => {
    const j = (i + 1) % p.length;
    const f = facing(a, p[j], c);
    const mid = [(table[i][0] + table[j][0]) / 2, (table[i][1] + table[j][1]) / 2];
    out += poly([a, p[j], mid], shade(pal, f));
    out += poly([a, mid, table[i]], shade(pal, f * 0.6 + 0.3));
    out += poly([p[j], mid, table[j]], shade(pal, f * 0.6 - 0.25));
  });
  return out + poly(table, shade(pal, 0.35)) + poly([table[0], table[1], c], shade(pal, 0.85)) +
    poly([table.at(-1), table[0], c], shade(pal, 1));
}

/** Hoja afilada partida por un nervio central: una cara clara y otra oscura. */
function blade(base, tip, width, pal, belly = 0.32) {
  const d = [tip[0] - base[0], tip[1] - base[1]];
  const len = Math.hypot(...d);
  const n = [(-d[1] / len) * width, (d[0] / len) * width];
  const m = [base[0] + d[0] * belly, base[1] + d[1] * belly];
  const l = [m[0] + n[0], m[1] + n[1]];
  const r = [m[0] - n[0], m[1] - n[1]];
  const lit = (n[0] * LIGHT[0] + n[1] * LIGHT[1]) / width;
  return poly([base, l, tip, r], pal[0], `stroke="${INK}" stroke-width="8" stroke-linejoin="round"`) +
    poly([base, l, tip], shade(pal, lit * 0.95)) + poly([base, r, tip], shade(pal, -lit * 0.95));
}
const blades = (list, pal) =>
  list.map(([b, t, w, belly]) => blade(b, t, w, pal, belly) + blade(...[flip([b, t])].flat(), w, pal, belly)).join('');

/** Mancuerna: marca común a los nueve rangos. */
function dumbbell(cy, s, pal) {
  const plate = (x, w, h) => {
    const p = [[x - w, cy - h + 6 * s], [x - w + 6 * s, cy - h], [x + w - 6 * s, cy - h], [x + w, cy - h + 6 * s],
      [x + w, cy + h - 6 * s], [x + w - 6 * s, cy + h], [x - w + 6 * s, cy + h], [x - w, cy + h - 6 * s]];
    return poly(p, pal[1], `stroke="${INK}" stroke-width="${5 * s}" stroke-linejoin="round"`) +
      poly([p[0], p[1], p[2], p[3], [x + w, cy], [x - w, cy]], shade(pal, 0.75)) +
      poly([[x - w, cy], [x + w, cy], p[4], p[5], p[6], p[7]], shade(pal, -0.35)) +
      poly([p[0], p[1], [x - w + 6 * s, cy + h], p[7]], shade(pal, 1), 'opacity="0.55"');
  };
  const bar = [[C - 40 * s, cy - 8 * s], [C + 40 * s, cy - 8 * s], [C + 40 * s, cy + 8 * s], [C - 40 * s, cy + 8 * s]];
  return poly(bar, shade(pal, -0.2), `stroke="${INK}" stroke-width="${5 * s}"`) +
    poly([bar[0], bar[1], [C + 40 * s, cy], [C - 40 * s, cy]], shade(pal, 0.9)) +
    [-1, 1].map((d) => plate(C + d * 70 * s, 9 * s, 24 * s) + plate(C + d * 48 * s, 13 * s, 40 * s)).join('');
}

const SHIELD = [[280, 128], [326, 152], [392, 150], [388, 290], [352, 370], [280, 432], [208, 370], [172, 290], [168, 150], [234, 152]];
const SC = [280, 268];

const P = {
  iron: ['#24272C', '#5F666F', '#B4BBC4'],
  bronze: ['#4A2410', '#B4672F', '#F5BC85'],
  silver: ['#39424D', '#98A5B3', '#FBFDFF'],
  gold: ['#6B3F05', '#E0A020', '#FFF0A0'],
  plat: ['#12564F', '#4FBFAF', '#E2FFF8'],
  platRim: ['#50686A', '#B9D0CF', '#FFFFFF'],
  ice: ['#073C9E', '#1F8FF5', '#C4F3FF'],
  ember: ['#6A0E06', '#F0402A', '#FFC08A'],
  coal: ['#120C0B', '#3A2A27', '#8C6A62'],
  violet: ['#2A0F6B', '#7C3FEA', '#DCC4FF'],
  obsidian: ['#1C1440', '#54439A', '#C3B4F5'],
  ivory: ['#A39A88', '#EFE8DA', '#FFFFFF'],
};

function laurel() {
  let out = '';
  for (let i = 0; i < 8; i += 1) {
    const a = 118 + i * 17;
    const b = polar(212, a, [280, 290]);
    out += blades([[b, polar(258, a + 15, [280, 290]), 15, 0.45], [b, polar(176, a + 20, [280, 290]), 13, 0.45]], P.gold);
  }
  return out;
}

const ART = {
  // Disco de hierro: el punto de partida, sin adornos.
  rookie: () =>
    bevel(ngon(12, 176, -75), 0.84, [C, C], P.iron, '#3A3F46') +
    bevel(ngon(12, 122, -75), 0.93, [C, C], P.iron, '#1D2024') + dumbbell(C, 1.02, P.iron),

  // Cabeza hexagonal de mancuerna con dos galones.
  bronze: () =>
    blades([[[300, 400], [372, 496], 24, 0.4]], P.bronze) +
    bevel(ngon(6, 206, -90), 0.82, [C, C], P.bronze, '#2E170C') +
    [168, 204].map((y, i) => poly([[214, y + 32], [280, y], [346, y + 32], [346, y + 52], [280, y + 20], [214, y + 52]],
      shade(P.bronze, 0.7 - i * 0.6))).join('') +
    dumbbell(316, 1.12, P.bronze),

  // Escudo con un par de alas.
  silver: () =>
    blades([[[368, 300], [500, 214], 24], [[360, 250], [528, 120], 32]], P.silver) +
    bevel(SHIELD, 0.83, SC, P.silver, '#1C2229') + dumbbell(266, 1.02, P.silver) +
    gem([[280, 336], [302, 362], [280, 392], [258, 362]], 0.5, [280, 363], P.silver),

  // Escudo, alas dobles y corona.
  gold: () =>
    blades([[[350, 356], [462, 354], 20], [[364, 312], [512, 264], 26], [[362, 258], [540, 150], 34]], P.gold) +
    blades([[[322, 168], [352, 74], 17]], P.gold) + blade([280, 170], [280, 42], 24, P.gold) +
    bevel(SHIELD, 0.83, SC, P.gold, '#3A2206') + dumbbell(266, 1.02, P.gold) +
    gem([[280, 336], [304, 362], [280, 396], [256, 362]], 0.5, [280, 364], P.gold),

  // Estrella de ocho puntas.
  platinum: () =>
    bevel(star(8, 236, 168, [C, C]), 0.8, [C, C], P.platRim, '#15403C') +
    bevel(ngon(8, 158, -67.5), 0.86, [C, C], P.plat, '#0C2B28') + dumbbell(C, 1.12, P.platRim) +
    [0, 90, 180, 270].map((a) => { const c = polar(194, a - 90); return gem(ngon(4, 19, -90, c), 0.5, c, P.plat); }).join(''),

  // Diamante tallado con esquirlas.
  diamond: () => {
    const girdle = 208;
    const top = [[182, 112], [246, 112], [314, 112], [378, 112]];
    const mid = [[94, girdle], [196, girdle], [280, girdle], [364, girdle], [466, girdle]];
    const tip = [280, 466];
    const f = (p, t) => poly(p, shade(P.ice, t), `stroke="${shade(P.ice, t)}" stroke-width="1"`);
    return blades([[[420, 330], [502, 262], 17], [[376, 398], [458, 374], 14], [[404, 138], [474, 80], 17]], P.ice) +
      poly([top[0], top[3], mid[4], tip, mid[0]], P.ice[0], `stroke="${INK}" stroke-width="12" stroke-linejoin="round"`) +
      f([top[0], mid[0], mid[1]], 0.75) + f([top[0], top[1], mid[1]], 1) + f([top[1], mid[1], mid[2]], 0.35) +
      f([top[1], top[2], mid[2]], 0.85) + f([top[2], mid[2], mid[3]], 0.1) + f([top[2], top[3], mid[3]], 0.5) +
      f([top[3], mid[3], mid[4]], -0.3) + f([mid[0], mid[1], tip], 0.35) + f([mid[1], mid[2], tip], -0.1) +
      f([mid[2], mid[3], tip], -0.45) + f([mid[3], mid[4], tip], -0.85) +
      poly([mid[0], mid[4], [462, 214], [98, 214]], '#FFFFFF', 'opacity="0.55"') + dumbbell(274, 0.98, P.ivory);
  },

  // Brasa: escudo de carbón envuelto en llamas.
  elite: () =>
    blades([[[236, 190], [196, 66], 30], [[190, 250], [92, 120], 34], [[186, 320], [54, 236], 30], [[206, 372], [92, 356], 22]], P.ember) +
    blade([280, 190], [280, 24], 36, P.ember) +
    bevel([[280, 120], [372, 176], [398, 284], [350, 388], [280, 468], [210, 388], [162, 284], [188, 176]], 0.82, [280, 290], P.ember, '#1A0B09') +
    dumbbell(290, 1.08, P.ember) + gem([[280, 360], [300, 384], [280, 416], [260, 384]], 0.5, [280, 386], P.ember),

  // Coloso: cuernos y placas de obsidiana con núcleo violeta.
  titan: () => {
    const horn = [[356, 180], [432, 168], [486, 104], [478, 26], [534, 118], [506, 214], [420, 262], [366, 252]];
    const side = (p) => bevel(p, 0.8, [452, 168], P.obsidian, '#1A1430');
    const flipped = (p) => bevel(flip(p), 0.8, [108, 168], P.obsidian, '#1A1430');
    return side(horn) + flipped(horn) +
      blades([[[380, 300], [520, 282], 26], [[372, 350], [490, 382], 23], [[340, 400], [420, 474], 20]], P.violet) +
      blade([280, 170], [280, 58], 30, P.violet) +
      bevel([[280, 120], [356, 146], [412, 214], [398, 340], [340, 432], [280, 506], [220, 432], [162, 340], [148, 214], [204, 146]], 0.82, [280, 290], P.obsidian, '#120D22') +
      bevel([[280, 178], [350, 214], [358, 310], [280, 426], [202, 310], [210, 214]], 0.9, [280, 290], P.violet, '#1B1038') +
      dumbbell(278, 0.94, P.violet);
  },

  // Sol, laurel y corona: la cima.
  olympus: () =>
    Array.from({ length: 13 }, (_, i) => -180 + i * 15)
      .map((a, i) => blade(polar(120, a, [280, 250]), polar(i % 2 ? 196 : 240, a, [280, 250]), i % 2 ? 10 : 16, i % 2 ? P.ember : P.gold)).join('') +
    laurel() +
    bevel(SHIELD.map(([x, y]) => [x, y + 24]), 0.84, [280, 292], P.gold, '#F3ECDD') +
    dumbbell(296, 1.0, P.gold) +
    bevel([[196, 168], [184, 82], [236, 122], [280, 46], [324, 122], [376, 82], [364, 168]], 0.78, [280, 138], P.gold, '#C9820F') +
    gem([[280, 104], [300, 130], [280, 160], [260, 130]], 0.5, [280, 131], P.ember) +
    gem([[280, 372], [302, 398], [280, 432], [258, 398]], 0.5, [280, 400], P.ember),
};

/** Altura o anchura máxima visible: los primeros rangos ocupan algo menos. */
const FIT = { rookie: 440, bronze: 490 };

const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560" width="560" height="560">${body}</svg>`;

const out = process.argv[2] ?? join(ROOT, 'assets', 'ranks');
await mkdir(out, { recursive: true });
const tiles = [];
for (const [i, [id, draw]] of Object.entries(ART).entries()) {
  // Doble densidad y reducción: bordes limpios entre facetas contiguas.
  const art = await sharp(Buffer.from(svg(draw())), { density: 144 }).png().toBuffer();
  const fit = FIT[id] ?? 544;
  const trimmed = await sharp(art).trim({ background: '#00000000' }).resize(fit, fit, { fit: 'inside' }).toBuffer();
  const png = await sharp({ create: { width: 560, height: 560, channels: 4, background: '#00000000' } })
    .composite([{ input: trimmed, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toBuffer();
  await sharp(png).toFile(join(out, `${id}.png`));
  tiles.push({ input: await sharp(png).resize(400, 400).toBuffer(), left: (i % 3) * 418, top: Math.floor(i / 3) * 418 });
}
const atlas = process.argv[2] ? join(out, 'atlas.png') : join(ROOT, 'assets', 'brand', 'rank-atlas-master.png');
await sharp({ create: { width: 1254, height: 1254, channels: 4, background: '#00000000' } })
  .composite(tiles)
  .png({ compressionLevel: 9 })
  .toFile(atlas);
console.log(`9 emblemas → ${out}`);
