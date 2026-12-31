import type { Workout } from '@/store/workouts';
import { describe, expect, test } from '@jest/globals';

import { toDisplay } from '@/lib/units';
import {
  countRecords,
  detectSetRecord,
  exerciseTopWeight,
  getPreviousSetValue,
} from '@/lib/workoutCompare';

import { makeExercise, makeSet, makeWorkout } from './helpers/fixtures';

describe('workoutCompare', () => {
  test('ignora calentamiento, series pendientes y peso corporal al elegir el top set', () => {
    const exercise = makeExercise({
      sets: [
        makeSet({ weightKg: 200, reps: 3, isWarmup: true }),
        makeSet({ weightKg: 100, reps: 5, isCompleted: false }),
        makeSet({ weightKg: 0, reps: 20 }),
        makeSet({ weightKg: 80, reps: 6 }),
        makeSet({ weightKg: 80, reps: 8 }),
      ],
    });

    expect(exerciseTopWeight(exercise)).toBe(80);
  });

  test('devuelve null con historial vacío, fecha inválida o índice inválido', () => {
    const current = makeWorkout({ routineDayId: 'push' });

    expect(getPreviousSetValue([], current, 'bench-press', 0)).toBeNull();
    expect(
      getPreviousSetValue(
        [makeWorkout({ startedAt: '2026-07-18T12:00:00.000Z' })],
        makeWorkout({ startedAt: 'fecha-inválida' }),
        'bench-press',
        0,
      ),
    ).toBeNull();
    expect(getPreviousSetValue([], current, 'bench-press', -1)).toBeNull();
    expect(getPreviousSetValue([], current, 'bench-press', 0.5)).toBeNull();
  });

  test('recupera solo series laborales y usa la última como fallback manteniendo kg', () => {
    const previous = makeWorkout({
      id: 'anterior',
      startedAt: '2026-07-18T12:00:00.000Z',
      exercises: [
        makeExercise({
          sets: [
            makeSet({ weightKg: 20, reps: 10, isWarmup: true }),
            makeSet({ weightKg: 100, reps: 5 }),
            makeSet({ weightKg: 110, reps: 3, isCompleted: false }),
          ],
        }),
      ],
    });
    const current = makeWorkout({
      id: 'actual',
      startedAt: '2026-07-19T12:00:00.000Z',
    });

    const value = getPreviousSetValue(
      [previous],
      current,
      'bench-press',
      2,
    );

    expect(value).toEqual({
      weightKg: 100,
      reps: 5,
      sourceSetIndex: 0,
      usedFallback: true,
      sessionId: 'anterior',
    });
    expect(toDisplay(value?.weightKg ?? 0, 'kg')).toBe(100);
    expect(toDisplay(value?.weightKg ?? 0, 'lb')).toBeCloseTo(220.462, 3);
  });

  describe('récord de la serie recién guardada', () => {
    const past = (...sets: [weightKg: number, reps: number][]) => [
      makeWorkout({
        id: 'histórico',
        startedAt: '2026-07-18T12:00:00.000Z',
        exercises: [
          makeExercise({
            sets: sets.map(([weightKg, reps], i) => makeSet({ id: `h${i}`, weightKg, reps })),
          }),
        ],
      }),
    ];
    /** La última serie es la que se acaba de guardar. */
    const record = (history: Workout[], ...sets: [weightKg: number, reps: number, warmup?: boolean][]) =>
      detectSetRecord(
        history,
        makeWorkout({
          id: 'actual',
          startedAt: '2026-07-19T12:00:00.000Z',
          exercises: [
            makeExercise({
              sets: sets.map(([weightKg, reps, isWarmup = false], i) =>
                makeSet({ id: `a${i}`, weightKg, reps, isWarmup, isCompleted: i < sets.length - 1 }),
              ),
            }),
          ],
        }),
        0,
        sets.length - 1,
      );

    test('más peso que nunca', () => {
      expect(record(past([80, 8]), [82.5, 5])).toEqual({ kind: 'weight', gain: 2.5 });
      expect(record(past([80, 8]), [80, 8])).toBeNull();
      // La segunda serie igual ya no supera a la primera de hoy.
      expect(record(past([80, 8]), [85, 5], [85, 5])).toBeNull();
    });

    test('más repeticiones con el mismo peso', () => {
      expect(record(past([80, 8]), [80, 10])).toEqual({ kind: 'reps', gain: 2 });
      expect(record(past([80, 8]), [80, 9], [80, 9])).toBeNull();
      expect(record(past([80, 8]), [80, 9], [80, 10])).toEqual({ kind: 'reps', gain: 1 });
      // Peso corporal: solo cuentan las repeticiones.
      expect(record(past([0, 10]), [0, 12])).toEqual({ kind: 'reps', gain: 2 });
    });

    test('el trofeo se queda en la primera serie que lo logró', () => {
      const current = {
        id: 'actual',
        exercises: [
          makeExercise({
            sets: [10, 10].map((reps, i) => makeSet({ id: `a${i}`, weightKg: 80, reps })),
          }),
        ],
      };
      expect(detectSetRecord(past([80, 8]), current, 0, 0)).toEqual({ kind: 'reps', gain: 2 });
      expect(detectSetRecord(past([80, 8]), current, 0, 1)).toBeNull();
    });

    test('en la lista no celebra menos de lo ya hecho hoy, aunque esté más abajo', () => {
      const current = {
        id: 'actual',
        exercises: [
          makeExercise({
            sets: [
              makeSet({ id: 'a0', weightKg: 82.5, reps: 8, isCompleted: false }),
              makeSet({ id: 'a1', weightKg: 85, reps: 8 }),
            ],
          }),
        ],
      };
      expect(detectSetRecord(past([80, 8]), current, 0, 0, true)).toBeNull();
      // El trofeo sigue la misma regla cuando la serie ya está marcada.
      current.exercises[0].sets[0].isCompleted = true;
      expect(detectSetRecord(past([80, 8]), current, 0, 0)).toBeNull();
      expect(detectSetRecord(past([80, 8]), current, 0, 1)).toEqual({ kind: 'weight', gain: 2.5 });
      current.exercises[0].sets[0].isCompleted = false;
      expect(detectSetRecord(past([80, 8]), current, 0, 1, true)).toEqual({ kind: 'weight', gain: 5 });
    });

    test('cambiar de kg a lb no inventa un récord', () => {
      // 62,5 kg se ve como 138 lb; al escribir 138 se guardan 62,596 kg.
      expect(record(past([62.5, 8]), [62.596, 8])).toBeNull();
    });

    test('no celebra sin una marca que comparar', () => {
      expect(record([], [80, 8])).toBeNull();
      expect(record(past([80, 8]), [60, 15])).toBeNull();
      expect(record(past([80, 10], [75, 8]), [75, 9])).toBeNull();
      expect(record(past([0, 10]), [10, 5])).toBeNull();
      expect(record(past([80, 8]), [100, 8, true])).toBeNull();
    });
  });
});

test('el resumen cuenta ejercicios con marca nueva, no series', () => {
  const past = [
    makeWorkout({ id: 'p', exercises: [makeExercise({ sets: [makeSet({ weightKg: 80, reps: 8 })] })] }),
  ];
  const now = makeWorkout({
    id: 'n',
    exercises: [
      makeExercise({ sets: [makeSet({ weightKg: 82, reps: 8 }), makeSet({ weightKg: 85, reps: 6 })] }),
      // Sin historial no hay marca que superar.
      makeExercise({ exerciseId: 'squat', sets: [makeSet({ weightKg: 100, reps: 5 })] }),
    ],
  });
  expect(countRecords([now, ...past], now)).toBe(1);
  expect(countRecords([now], now)).toBe(0);
});
