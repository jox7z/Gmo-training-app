/**
 * Ruta — rompecabezas de camino para el descanso.
 *
 * Un solo trazo debe recorrer todas las casillas del tablero, moviéndose en
 * horizontal o vertical, y pasar por los números en orden (1 → 2 → 3…).
 * Diseño y niveles propios: los tableros se generan aquí, siempre con solución.
 *
 * Puro y determinista por semilla: se prueba sin interfaz.
 */

/** Duración máxima de una partida. */
export const PUZZLE_TIME_LIMIT_MS = 180_000;

export interface Checkpoint {
  cell: number;
  /** 1 = inicio; el mayor = final. */
  order: number;
}

export interface PathPuzzle {
  size: number;
  /** Una solución válida (casillas en orden). */
  solution: number[];
  checkpoints: Checkpoint[];
}

/** Generador pseudoaleatorio pequeño y reproducible (mulberry32). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Casillas vecinas (arriba, abajo, izquierda, derecha) de `cell`. */
export function neighbors(size: number, cell: number): number[] {
  const row = Math.floor(cell / size);
  const col = cell % size;
  const out: number[] = [];
  if (row > 0) out.push(cell - size);
  if (row < size - 1) out.push(cell + size);
  if (col > 0) out.push(cell - 1);
  if (col < size - 1) out.push(cell + 1);
  return out;
}

function serpentine(size: number): number[] {
  const path: number[] = [];
  for (let row = 0; row < size; row += 1) {
    for (let i = 0; i < size; i += 1) {
      const col = row % 2 === 0 ? i : size - 1 - i;
      path.push(row * size + col);
    }
  }
  return path;
}

/**
 * Camino hamiltoniano aleatorio con el método "backbite": se parte de una
 * serpiente y se repite "unir un extremo con un vecino e invertir el tramo".
 * Cada paso conserva un camino válido que cubre todo el tablero.
 */
function randomHamiltonianPath(size: number, rng: () => number): number[] {
  let path = serpentine(size);
  const steps = size * size * size * 12;
  for (let s = 0; s < steps; s += 1) {
    if (rng() < 0.5) path.reverse();
    const last = path.length - 1;
    const end = path[last];
    const options = neighbors(size, end).filter((n) => n !== path[last - 1]);
    if (options.length === 0) continue;
    const pick = options[Math.floor(rng() * options.length)];
    const j = path.indexOf(pick);
    path = [...path.slice(0, j + 1), ...path.slice(j + 1).reverse()];
  }
  return path;
}

export function generatePuzzle({
  size,
  seed,
  checkpointCount = size + 1,
}: {
  size: number;
  seed: number;
  checkpointCount?: number;
}): PathPuzzle {
  const rng = createRng(seed);
  const solution = randomHamiltonianPath(size, rng);
  const total = solution.length;
  const count = Math.max(2, Math.min(checkpointCount, total));
  const interior = new Set<number>();
  while (interior.size < count - 2) {
    interior.add(1 + Math.floor(rng() * (total - 2)));
  }
  const positions = [0, ...[...interior].sort((a, b) => a - b), total - 1];
  return {
    size,
    solution,
    checkpoints: positions.map((pos, i) => ({ cell: solution[pos], order: i + 1 })),
  };
}

function checkpointOrder(puzzle: PathPuzzle, cell: number): number | null {
  return puzzle.checkpoints.find((c) => c.cell === cell)?.order ?? null;
}

function lastOrderReached(puzzle: PathPuzzle, path: readonly number[]): number {
  let reached = 0;
  for (const cell of path) {
    const order = checkpointOrder(puzzle, cell);
    if (order !== null) reached = order;
  }
  return reached;
}

/**
 * Aplica un paso del dedo sobre `cell` y devuelve el camino nuevo:
 * - vacío: solo empieza en el 1;
 * - casilla ya trazada: recorta el camino hasta ella (también "volver atrás");
 * - casilla vecina libre: avanza si no es un número fuera de turno;
 * - cualquier otra: no cambia nada.
 */
export function stepPath(puzzle: PathPuzzle, path: readonly number[], cell: number): number[] {
  if (path.length === 0) {
    return cell === puzzle.checkpoints[0].cell ? [cell] : [];
  }
  const existing = path.indexOf(cell);
  if (existing >= 0) return path.slice(0, existing + 1);
  const last = path[path.length - 1];
  if (!neighbors(puzzle.size, last).includes(cell)) return [...path];
  const order = checkpointOrder(puzzle, cell);
  if (order !== null && order !== lastOrderReached(puzzle, path) + 1) return [...path];
  return [...path, cell];
}

/** Todas las casillas, en orden, terminando en el último número. */
export function isComplete(puzzle: PathPuzzle, path: readonly number[]): boolean {
  const total = puzzle.size * puzzle.size;
  if (path.length !== total || new Set(path).size !== total) return false;
  const finalCheckpoint = puzzle.checkpoints[puzzle.checkpoints.length - 1];
  return (
    path[path.length - 1] === finalCheckpoint.cell &&
    lastOrderReached(puzzle, path) === finalCheckpoint.order
  );
}
