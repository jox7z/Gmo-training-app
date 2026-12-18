/**
 * Genera las ilustraciones offline de los ejercicios a partir de dos fuentes
 * CC BY-SA 4.0 fijadas a un commit:
 *   w:<slug>  Workout Guide, de Bryl Lim  → fotogramas 1 y 3, o los indicados
 *             tras otro «:» (uno solo = ejercicio isométrico, sin animación)
 *   e:<id>    Everkinetic, de Greg Priday → relajación y tensión
 *
 * Salida en assets/exercises/:
 *   <id>-1.webp, <id>-2.webp  posición inicial y final (mismo encuadre)
 *   <id>.webp                 miniatura con trazo reforzado
 *   SOURCES.md                origen de cada dibujo (atribución)
 * y el mapa estático src/data/exerciseImages.ts.
 *
 * Los dibujos adaptados siguen siendo CC BY-SA 4.0. Un ejercicio sin
 * equivalente fiel queda fuera de MAP y la app muestra el icono: nunca se
 * asigna un movimiento distinto.
 *
 * Uso: node scripts/generate-exercise-art.mjs
 */
import sharp from 'sharp';
import { mkdir, readFile, rm, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets', 'exercises');
const CACHE = join(tmpdir(), 'gmo-exercise-art');
const WG_SHA = 'aac599224bb9780305239607ef98540b7e0ce389';
const EK_SHA = '446bb9a3d0c3beb6b84f7c9d77dfc8af707a2ab6';
/** Crema de la app (colors.text.primary). */
const INK = { r: 245, g: 239, b: 230 };

const MAP = {
  // ── pecho ──
  'bench-press': 'w:bench-press', 'incline-bench-press': 'w:incline-bench-press',
  'decline-bench-press': 'w:decline-bench-press', 'incline-db-press': 'w:incline-dumbbell-press',
  'flat-db-press': 'w:dumbbell-bench-press', 'decline-db-press': 'w:decline-dumbbell-press',
  'smith-bench-press': 'w:smith-machine-bench-press', 'chest-press-machine': 'w:machine-chest-press',
  'db-fly': 'w:dumbbell-fly', 'incline-db-fly': 'e:0062', 'cable-fly': 'w:cable-fly',
  'cable-crossover': 'e:0048', 'pec-deck': 'w:pec-deck', 'push-up': 'w:push-up', 'chest-dips': 'w:chest-dip',
  'smith-incline-press': 'e:0081', 'decline-chest-press-machine': 'e:0085', 'incline-cable-fly': 'w:incline-cable-fly',
  'wide-grip-bench-press': 'e:0082', 'one-arm-db-press': 'e:0068', 'incline-push-up': 'w:incline-push-up',
  'decline-push-up': 'w:decline-push-up', 'wide-push-up': 'w:wide-push-up',
  // ── espalda ──
  'pull-up': 'w:pull-up', 'chin-up': 'w:chin-up', 'assisted-pull-up': 'w:assisted-pull-up',
  'weighted-pull-up': 'w:weighted-pull-up', 'inverted-row': 'w:inverted-row', 'barbell-row': 'w:barbell-row',
  'pendlay-row': 'w:pendlay-row', 't-bar-row': 'w:t-bar-row', 'single-arm-db-row': 'w:one-arm-dumbbell-row',
  'two-arm-db-row': 'w:dumbbell-bent-over-row', 'chest-supported-row': 'w:chest-supported-row',
  'seated-cable-row': 'w:seated-row', 'seated-one-arm-cable-row': 'w:single-arm-cable-row',
  'machine-row': 'w:machine-row', 'reverse-grip-row': 'e:0026', 'lat-pulldown': 'w:lat-pulldown',
  'close-grip-lat-pulldown': 'w:close-grip-lat-pulldown', 'wide-grip-lat-pulldown': 'w:wide-grip-lat-pulldown',
  'underhand-pulldown': 'e:0093', 'v-bar-pulldown': 'e:0096', 'straight-arm-pulldown': 'w:straight-arm-pulldown',
  'db-pullover': 'e:0079', 'barbell-pullover': 'e:0045', 'face-pull': 'w:face-pull',
  'back-extension': 'w:back-extension', 'rack-pull': 'w:rack-pull', 'barbell-shrug': 'e:0030',
  'db-shrug': 'w:dumbbell-shrug', 'cable-shrug': 'e:0009',
  // ── hombro ──
  'overhead-press': 'w:overhead-press', 'seated-db-shoulder-press': 'w:seated-dumbbell-press',
  'seated-barbell-press': 'e:0004', 'single-arm-db-shoulder-press': 'e:0038', 'arnold-press': 'w:arnold-press',
  'machine-shoulder-press': 'w:machine-shoulder-press', 'push-press': 'w:push-press', 'landmine-press': 'w:landmine-press',
  'front-raise': 'w:front-raise', 'cable-front-raise': 'w:cable-front-raise', 'lateral-raise': 'w:lateral-raise',
  'cable-lateral-raise': 'w:cable-lateral-raise', 'machine-lateral-raise': 'w:machine-lateral-raise',
  'upright-row': 'w:upright-row', 'cable-upright-row': 'e:0015', 'db-upright-row': 'e:0016',
  'rear-delt-fly': 'w:rear-delt-fly', 'lying-rear-delt-raise': 'e:0023', 'reverse-pec-deck': 'w:reverse-pec-deck',
  'cable-rear-delt-fly': 'w:cable-rear-delt-fly',
  // ── brazos ──
  'biceps-curl': 'w:bicep-curl', 'barbell-curl': 'e:0211', 'wide-grip-barbell-curl': 'e:0250',
  'ez-bar-curl': 'w:ez-bar-curl', 'hammer-curl': 'w:hammer-curl', 'cable-hammer-curl': 'w:rope-hammer-curl',
  'cross-body-hammer-curl': 'e:0221', 'incline-db-curl': 'w:incline-dumbbell-curl', 'seated-db-curl': 'e:0243',
  'alternating-db-curl': 'e:0223', 'zottman-curl': 'e:0251', 'drag-curl': 'w:drag-curl',
  'preacher-curl': 'w:preacher-curl', 'cable-preacher-curl': 'e:0217', 'machine-preacher-curl': 'e:0236',
  'concentration-curl': 'w:concentration-curl', 'cable-curl': 'w:cable-curl', 'machine-biceps-curl': 'e:0253',
  'spider-curl': 'w:spider-curl', 'reverse-curl': 'w:reverse-curl', 'triceps-pushdown': 'w:tricep-pushdown',
  'rope-pushdown': 'w:rope-tricep-pushdown', 'v-bar-pushdown': 'e:0207', 'reverse-grip-pushdown': 'e:0189',
  'single-arm-pushdown': 'e:0166', 'skull-crusher': 'w:skull-crusher', 'ez-skull-crusher': 'e:0179',
  'db-skull-crusher': 'w:dumbbell-skull-crusher', 'close-grip-bench-press': 'w:close-grip-bench-press',
  'smith-close-grip-press': 'e:0195', 'overhead-cable-extension': 'w:overhead-tricep-extension',
  'overhead-db-extension': 'w:dumbbell-overhead-tricep-extension', 'seated-db-triceps-press': 'w:dumbbell-overhead-tricep-extension',
  'standing-overhead-barbell-extension': 'e:0201', 'triceps-kickback': 'w:tricep-kickback',
  'machine-triceps-extension': 'e:0210', 'bench-dips': 'w:bench-dip', 'dip-machine': 'e:0171',
  'parallel-bar-dip': 'w:dip', 'diamond-push-up': 'w:diamond-push-up',
  // ── piernas ──
  squat: 'w:squat', 'front-squat': 'w:front-squat', 'smith-squat': 'w:smith-machine-squat', 'hack-squat': 'e:0123',
  'goblet-squat': 'w:goblet-squat', 'box-squat': 'e:0133', 'dumbbell-squat': 'e:0130', 'plie-squat': 'e:0152',
  'sissy-squat': 'w:sissy-squat', 'leg-press': 'e:0127', 'narrow-stance-leg-press': 'e:0143',
  'leg-extension': 'w:leg-extension', lunges: 'w:forward-lunge', 'walking-lunges': 'w:walking-lunge',
  'reverse-lunge': 'w:reverse-lunge', 'barbell-lunge': 'e:0114', 'bulgarian-split-squat': 'w:bulgarian-split-squat',
  'step-up': 'w:step-up', 'barbell-step-up': 'e:0134', 'romanian-deadlift': 'w:romanian-deadlift',
  'db-romanian-deadlift': 'w:dumbbell-romanian-deadlift', 'stiff-leg-deadlift': 'e:0118',
  'smith-stiff-leg-deadlift': 'w:smith-machine-romanian-deadlift', 'single-leg-rdl': 'w:single-leg-romanian-deadlift',
  'leg-curl': 'w:lying-leg-curl', 'seated-leg-curl': 'w:seated-leg-curl', 'standing-leg-curl': 'e:0120',
  'good-morning': 'w:good-morning', 'nordic-curl': 'w:nordic-hamstring-curl', 'hip-thrust': 'w:hip-thrust',
  'glute-bridge': 'w:glute-bridge', 'barbell-glute-bridge': 'w:barbell-glute-bridge',
  'single-leg-glute-bridge': 'w:single-leg-glute-bridge', 'reverse-hyperextension': 'w:reverse-hyperextension',
  'sumo-deadlift': 'w:sumo-deadlift', 'cable-kickback': 'w:cable-kickback', 'glute-kickback': 'w:donkey-kick',
  'cable-pull-through': 'w:cable-pull-through', 'hip-abduction-machine': 'w:hip-abduction-machine',
  'standing-calf': 'w:standing-calf-raise', 'seated-calf-raise': 'w:seated-calf-raise',
  'calf-press': 'e:0273', 'single-leg-calf-raise': 'w:single-leg-calf-raise',
  'donkey-calf-raise': 'w:donkey-calf-raise',
  // ── core ──
  plank: 'w:plank:1', 'side-plank': 'w:side-plank:1', 'hanging-leg-raise': 'w:hanging-leg-raise',
  'captains-chair-leg-raise': 'w:captains-chair-knee-raise', 'lying-leg-raise': 'w:lying-leg-raise', crunch: 'w:crunch',
  'bicycle-crunch': 'w:bicycle-crunch', 'reverse-crunch': 'w:reverse-crunch', 'oblique-crunch': 'e:0289',
  'decline-sit-up': 'w:decline-sit-up', 'cable-crunch': 'w:cable-crunch', 'russian-twist': 'w:russian-twist',
  'mountain-climbers': 'w:mountain-climber:1,2', 'dead-bug': 'w:dead-bug', 'ab-wheel': 'w:ab-wheel',
  'pallof-press': 'w:pallof-press', 'cable-woodchopper': 'w:cable-woodchop', 'weighted-side-bend': 'w:dumbbell-side-bend',
  'v-up': 'w:v-up',
  // ── cuerpo completo ──
  deadlift: 'w:deadlift', 'trap-bar-deadlift': 'w:trap-bar-deadlift', 'kettlebell-swing': 'w:kettlebell-swing',
  'farmers-walk': 'w:farmer-carry', burpee: 'w:burpee',
};

async function download(path, url) {
  const file = join(CACHE, path);
  try {
    return await readFile(file);
  } catch {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    const body = Buffer.from(await response.arrayBuffer());
    await writeFile(file, body);
    return body;
  }
}

function sourceFiles(source) {
  const [kind, key, picked = '1,3'] = source.split(':');
  if (kind === 'w') {
    return picked.split(',').map((n) => ({
      cache: `w-${key}-${n}.svg`,
      path: `bryllim/workout-guide/${WG_SHA}/packages/workout-guide/assets/${key}/frame-${n}.svg`,
    }));
  }
  return ['relaxation', 'tension'].map((pose) => ({
    cache: `e-${key}-${pose}.svg`,
    path: `everkinetic/data/${EK_SHA}/dist/svg/${key}-${pose}.svg`,
  }));
}

const CANVAS = 1024;

/** Devuelve la máscara del trazo (0–255) sobre un lienzo cuadrado. */
async function lineMask(svg, kind) {
  // En pasos separados: sharp reordena flatten/negate respecto a resize.
  let art = sharp(svg, { density: 200, limitInputPixels: false });
  art = kind === 'w' ? art.ensureAlpha().extractChannel(3) : art.flatten({ background: '#ffffff' }).greyscale();
  const { data, info } = await art.toColourspace('b-w').raw().toBuffer({ resolveWithObject: true });
  if (kind === 'e') for (let i = 0; i < data.length; i += 1) data[i] = 255 - data[i];
  return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
    .resize(CANVAS, CANVAS, { fit: 'contain', background: '#000000' })
    .toColourspace('b-w').raw().toBuffer();
}

/** Borra motas sueltas: ensucian el dibujo y descuadran el encuadre. */
function despeckle(mask) {
  const seen = new Uint8Array(mask.length);
  for (let start = 0; start < mask.length; start += 1) {
    if (seen[start] || mask[start] < 40) continue;
    const blob = [start];
    seen[start] = 1;
    for (let k = 0; k < blob.length; k += 1) {
      const i = blob[k];
      for (const j of [i - 1, i + 1, i - CANVAS, i + CANVAS]) {
        if (j >= 0 && j < mask.length && !seen[j] && mask[j] >= 40) { seen[j] = 1; blob.push(j); }
      }
    }
    if (blob.length < 60) for (const i of blob) mask[i] = 0;
  }
  return mask;
}

function bounds(masks) {
  let [x0, y0, x1, y1] = [CANVAS, CANVAS, 0, 0];
  for (const mask of masks) {
    for (let i = 0; i < mask.length; i += 1) {
      if (mask[i] < 40) continue;
      const x = i % CANVAS;
      const y = (i - x) / CANVAS;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

/** Distancia euclídea² de cada píxel al más cercano con inside[i] === 1. */
function distance2(inside, size) {
  const INF = 1e12;
  const grid = Float64Array.from(inside, (v) => (v ? 0 : INF));
  const f = new Float64Array(size);
  const v = new Int32Array(size);
  const z = new Float64Array(size + 1);
  const pass = (offset, stride) => {
    for (let q = 0; q < size; q += 1) f[q] = grid[offset + q * stride];
    let k = 0;
    v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < size; q += 1) {
      let x = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (x <= z[k]) { k -= 1; x = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k += 1; v[k] = q; z[k] = x; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < size; q += 1) {
      while (z[k + 1] < q) k += 1;
      grid[offset + q * stride] = (q - v[k]) ** 2 + f[v[k]];
    }
  };
  for (let x = 0; x < size; x += 1) pass(x, size);
  for (let y = 0; y < size; y += 1) pass(y * size, 1);
  return grid;
}

/** Lleva el trazo a un grosor medio común: las fuentes mezclan finos y gruesos. */
function evenStroke(mask, size, target) {
  const on = Uint8Array.from(mask, (v) => (v > 100 ? 1 : 0));
  let area = 0;
  let edge = 0;
  for (let i = 0; i < on.length; i += 1) {
    area += on[i];
    if (i % size && on[i] !== on[i - 1]) edge += 1;
    if (i >= size && on[i] !== on[i - size]) edge += 1;
  }
  const width = (2 * area) / Math.max(1, edge * (Math.PI / 4));
  const grow = Math.max(0, (target - width) / 2);
  const d = distance2(on, size);
  return Buffer.from(Uint8Array.from(d, (v) => Math.round(255 * Math.min(1, Math.max(0, grow + 1 - Math.sqrt(v))))));
}

/** Recorta al encuadre común, iguala el trazo y lo tiñe de crema. */
async function paint(mask, box, size, oversample, stroke) {
  const big = size * oversample;
  const pad = Math.round(big * 0.04);
  const work = await sharp(mask, { raw: { width: CANVAS, height: CANVAS, channels: 1 } })
    .extract(box)
    .resize(big - 2 * pad, big - 2 * pad, { fit: 'contain', background: '#000000' })
    .extend({ top: pad, left: pad, bottom: pad, right: pad, background: '#000000' })
    .toColourspace('b-w').raw().toBuffer();
  const alpha = await sharp(evenStroke(work, big, stroke * oversample), { raw: { width: big, height: big, channels: 1 } })
    .resize(size, size).toColourspace('b-w').raw().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 3, background: INK } })
    .joinChannel(alpha, { raw: { width: size, height: size, channels: 1 } })
    .webp({ quality: 70, alphaQuality: 80, effort: 6 })
    .toBuffer();
}

await mkdir(CACHE, { recursive: true });
await mkdir(OUT, { recursive: true });
const ids = Object.keys(MAP);
const art = [];
for (const id of ids) {
  const files = sourceFiles(MAP[id]);
  const svgs = await Promise.all(
    files.map((file) => download(file.cache, `https://raw.githubusercontent.com/${file.path}`)),
  );
  const masks = await Promise.all(svgs.map(async (svg) => despeckle(await lineMask(svg, MAP[id][0]))));
  const box = bounds(masks);
  art.push({
    id,
    frames: await Promise.all(masks.map((mask) => paint(mask, box, 480, 2, 3.4))),
    thumb: await paint(masks[0], bounds([masks[0]]), 144, 4, 2.6),
  });
}

// Solo se toca la carpeta cuando todo se ha descargado y dibujado.
for (const file of await readdir(OUT)) if (file.endsWith('.webp')) await rm(join(OUT, file));
for (const { id, frames, thumb } of art) {
  await writeFile(join(OUT, `${id}.webp`), thumb);
  for (const [i, frame] of frames.entries()) await writeFile(join(OUT, `${id}-${i + 1}.webp`), frame);
}

const credit = (source) => {
  const [kind, key] = source.split(':');
  return kind === 'w'
    ? `[Workout Guide · ${key}](https://github.com/bryllim/workout-guide/tree/${WG_SHA}/packages/workout-guide/assets/${key})`
    : `[Everkinetic · ${key}](https://github.com/everkinetic/data/blob/${EK_SHA}/dist/svg/${key}-relaxation.svg)`;
};
await writeFile(join(OUT, 'SOURCES.md'), `# Origen de las ilustraciones

Generado por \`scripts/generate-exercise-art.mjs\`. No editar a mano.

Todos los dibujos de esta carpeta son adaptaciones con licencia
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) de
[Workout Guide](https://github.com/bryllim/workout-guide) (Bryl Lim, con arte de
Everkinetic) y [Everkinetic](https://github.com/everkinetic/data) (Greg Priday).

Cambios: conversión a WebP, recorte al mismo encuadre, trazo más grueso y color crema.

| Ejercicio | Origen |
|---|---|
${ids.map((id) => `| ${id} | ${credit(MAP[id])} |`).join('\n')}
`);

await writeFile(join(ROOT, 'src', 'data', 'exerciseImages.ts'), `/**
 * Generado por \`scripts/generate-exercise-art.mjs\`. No editar a mano.
 *
 * Mapa estático de ilustraciones offline: Metro solo resuelve \`require()\` con
 * rutas literales. Las claves son Exercise.id; los ejercicios sin dibujo fiel
 * no aparecen y la interfaz muestra el icono de mancuerna.
 *
 * Arte CC BY-SA 4.0 de Workout Guide y Everkinetic: assets/exercises/SOURCES.md.
 */
interface ExerciseArt {
  thumb: number;
  /** Posición inicial y final; una sola en ejercicios isométricos. */
  frames: readonly number[];
}

const EXERCISE_ART: Record<string, ExerciseArt> = {
${art.map(({ id, frames }) => `  '${id}': {
    thumb: require('../../assets/exercises/${id}.webp'),
    frames: [${frames.map((_, i) => `require('../../assets/exercises/${id}-${i + 1}.webp')`).join(', ')}],
  },`).join('\n')}
};

/** Miniatura del ejercicio, o \`undefined\` si no hay dibujo. */
export function exerciseImage(id: string): number | undefined {
  return EXERCISE_ART[id]?.thumb;
}

/** Posiciones que explican el movimiento, o \`undefined\` si no hay dibujo. */
export function exerciseFrames(id: string): readonly number[] | undefined {
  return EXERCISE_ART[id]?.frames;
}
`);
console.log(`${ids.length} ejercicios ilustrados`);
