import {
  PUZZLE_TIME_LIMIT_MS,
  createRng,
  generatePuzzle,
  isComplete,
  neighbors,
  stepPath,
} from '@/lib/pathPuzzle';

function solve(seed: number, size = 5) {
  const puzzle = generatePuzzle({ size, seed });
  let path: number[] = [];
  for (const cell of puzzle.solution) path = stepPath(puzzle, path, cell);
  return { puzzle, path };
}

describe('pathPuzzle', () => {
  it('límite de 3 minutos', () => {
    expect(PUZZLE_TIME_LIMIT_MS).toBe(180_000);
  });

  it('el generador es determinista por semilla', () => {
    expect(generatePuzzle({ size: 5, seed: 7 })).toEqual(generatePuzzle({ size: 5, seed: 7 }));
    expect(generatePuzzle({ size: 5, seed: 7 }).solution).not.toEqual(
      generatePuzzle({ size: 5, seed: 8 }).solution,
    );
  });

  it.each([5, 6])('la solución recorre todas las casillas %i×%i sin repetir y en pasos adyacentes', (size) => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const { solution } = generatePuzzle({ size, seed });
      expect(solution).toHaveLength(size * size);
      expect(new Set(solution).size).toBe(size * size);
      for (let i = 1; i < solution.length; i += 1) {
        expect(neighbors(size, solution[i - 1])).toContain(solution[i]);
      }
    }
  });

  it('los números van en orden sobre la solución, empezando y terminando en sus extremos', () => {
    const puzzle = generatePuzzle({ size: 6, seed: 3 });
    const { solution, checkpoints } = puzzle;
    expect(checkpoints[0].cell).toBe(solution[0]);
    expect(checkpoints[checkpoints.length - 1].cell).toBe(solution[solution.length - 1]);
    const positions = checkpoints.map((c) => solution.indexOf(c.cell));
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(checkpoints.map((c) => c.order)).toEqual(checkpoints.map((_, i) => i + 1));
  });

  it('trazar la solución completa el tablero', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const { puzzle, path } = solve(seed);
      expect(isComplete(puzzle, path)).toBe(true);
    }
  });

  it('completa con todo lleno y los números en orden, aunque no acabe en el último', () => {
    const puzzle = { size: 2, solution: [0, 2, 3, 1], checkpoints: [{ cell: 0, order: 1 }, { cell: 1, order: 2 }] };
    expect(isComplete(puzzle, [0, 1, 3, 2])).toBe(true);
    expect(isComplete(puzzle, [0, 1, 3])).toBe(false);
  });

  it('solo se empieza en el 1', () => {
    const puzzle = generatePuzzle({ size: 5, seed: 11 });
    expect(stepPath(puzzle, [], puzzle.solution[3])).toEqual([]);
    expect(stepPath(puzzle, [], puzzle.checkpoints[0].cell)).toEqual([puzzle.checkpoints[0].cell]);
  });

  it('rechaza saltos, casillas repetidas y números fuera de orden', () => {
    const puzzle = generatePuzzle({ size: 5, seed: 4 });
    const start = [puzzle.checkpoints[0].cell];
    const far = [...Array(25).keys()].find((c) => !neighbors(5, start[0]).includes(c) && c !== start[0])!;
    expect(stepPath(puzzle, start, far)).toEqual(start);
    // Un número que no toca todavía no se puede pisar.
    const late = puzzle.checkpoints[2].cell;
    let path = start;
    for (const cell of neighbors(5, start[0])) {
      if (cell === late) expect(stepPath(puzzle, path, cell)).toEqual(path);
    }
    path = stepPath(puzzle, start, puzzle.solution[1]);
    expect(stepPath(puzzle, path, path[0])).toEqual([path[0]]);
  });

  it('volver a la casilla anterior deshace el último paso', () => {
    const { puzzle } = solve(5);
    let path: number[] = [];
    for (const cell of puzzle.solution.slice(0, 4)) path = stepPath(puzzle, path, cell);
    expect(stepPath(puzzle, path, path[2])).toEqual(path.slice(0, 3));
  });

  it('tocar una casilla ya trazada recorta el camino hasta ahí', () => {
    const { puzzle } = solve(9);
    let path: number[] = [];
    for (const cell of puzzle.solution.slice(0, 6)) path = stepPath(puzzle, path, cell);
    expect(stepPath(puzzle, path, path[1])).toEqual(path.slice(0, 2));
  });

  it('el generador de números aleatorios da valores en [0, 1)', () => {
    const rng = createRng(42);
    for (let i = 0; i < 100; i += 1) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
