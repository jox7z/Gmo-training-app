import { bestSet, isBeyondLocalHistory, monthRange, workoutTitle } from '@/lib/workoutHistory';

import { makeExercise, makeSet, makeWorkout } from './helpers/fixtures';

jest.mock('@react-native-async-storage/async-storage', () => ({}));

describe('historial de entrenos', () => {
  it('nombra la sesión por su día, y por sus músculos si no tiene nombre', () => {
    expect(workoutTitle(makeWorkout({ routineName: 'Upper / Lower · Upper' }))).toBe('Upper');
    expect(workoutTitle(makeWorkout({ routineName: 'Pierna' }))).toBe('Pierna');
    expect(workoutTitle(makeWorkout({ routineName: undefined }))).toBe('Pecho');
    expect(workoutTitle(makeWorkout({ routineName: undefined, exercises: [] }))).toBe('Entrenamiento libre');
  });

  it('elige la mejor serie hecha, sin calentamiento ni series pendientes', () => {
    const exercise = makeExercise({
      sets: [
        makeSet({ weightKg: 100, reps: 3, isWarmup: true }),
        makeSet({ weightKg: 90, reps: 1, isCompleted: false }),
        makeSet({ weightKg: 9999, reps: 5 }),
        makeSet({ weightKg: 80, reps: 6 }),
        makeSet({ weightKg: 80, reps: 8 }),
        makeSet({ weightKg: 70, reps: 12 }),
      ],
    });
    expect(bestSet(exercise)).toMatchObject({ weightKg: 80, reps: 8 });
    expect(bestSet(makeExercise({ sets: [makeSet({ isCompleted: false })] }))).toBeNull();
  });

  it('el mes va de su primer día al primero del siguiente, en hora local', () => {
    expect(monthRange(new Date(2026, 11, 15, 12))).toEqual({
      from: new Date(2026, 11, 1).toISOString(),
      to: new Date(2027, 0, 1).toISOString(),
    });
  });

  it('solo pide a la nube los meses que el teléfono puede no tener completos', () => {
    const history = [20, 10].map((day) =>
      makeWorkout({ startedAt: new Date(2026, 6, day, 12).toISOString() }),
    );
    expect(isBeyondLocalHistory(history, new Date(2026, 5, 1), 2)).toBe(true);
    // El mes del entreno más viejo puede estar a medias.
    expect(isBeyondLocalHistory(history, new Date(2026, 6, 1), 2)).toBe(true);
    expect(isBeyondLocalHistory(history, new Date(2026, 7, 1), 2)).toBe(false);
    // Un entreno suelto más viejo no significa que lo de en medio esté.
    const gap = [...history, makeWorkout({ startedAt: new Date(2026, 0, 5, 12).toISOString() })];
    expect(isBeyondLocalHistory(gap, new Date(2026, 3, 1), 2)).toBe(true);
    // Por debajo del límite, el teléfono ya lo tiene todo.
    expect(isBeyondLocalHistory(history, new Date(2026, 5, 1), 3)).toBe(false);
  });
});
