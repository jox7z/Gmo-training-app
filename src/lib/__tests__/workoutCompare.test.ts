import type { Workout } from '@/store/workouts';
import { describe, expect, test } from '@jest/globals';

import { toDisplay } from '@/lib/units';
import {
  detectSetRecord,
  exerciseTopWeight,
  getCarriedWeightForSet,
  getPreviousSetValue,
} from '@/lib/workoutCompare';

import { makeExercise, makeSet, makeWorkout } from './helpers/fixtures';

describe('workoutCompare', () => {
  test('arrastra el peso de la serie laboral completada anterior por id estable', () => {
    const exercise = makeExercise({
      sets: [
        makeSet({ id: 'serie-1', weightKg: 72.5, isCompleted: true }),
        makeSet({ id: 'serie-2', weightKg: 20, isCompleted: false }),
      ],
    });

    expect(getCarriedWeightForSet(exercise, 'serie-2')).toBe(72.5);
  });

  test('no sobrescribe una serie editada o completada', () => {
    const exercise = makeExercise({
      sets: [
        makeSet({ id: 'serie-1', weightKg: 80, isCompleted: true }),
        makeSet({ id: 'serie-2', weightKg: 85, isCompleted: false }),
      ],
    });

    expect(
      getCarriedWeightForSet(exercise, 'serie-2', new Set(['serie-2'])),
    ).toBeNull();
    exercise.sets[1] = { ...exercise.sets[1], isCompleted: true };
    expect(getCarriedWeightForSet(exercise, 'serie-2')).toBeNull();
  });

  test('no arrastra calentamientos, ids obsoletos ni pesos de otro ejercicio', () => {
    const firstExercise = makeExercise({
      sets: [
        makeSet({
          id: 'calentamiento',
          weightKg: 30,
          isWarmup: true,
          isCompleted: true,
        }),
        makeSet({ id: 'serie-1', weightKg: 20, isCompleted: false }),
      ],
    });
    const otherExercise = makeExercise({
      sets: [
        makeSet({ id: 'otra-serie', weightKg: 100, isCompleted: true }),
      ],
    });

    expect(getCarriedWeightForSet(firstExercise, 'serie-1')).toBeNull();
    expect(getCarriedWeightForSet(otherExercise, 'serie-1')).toBeNull();
    expect(getCarriedWeightForSet(firstExercise, 'id-obsoleto')).toBeNull();
  });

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

    test('no celebra sin una marca que comparar', () => {
      expect(record([], [80, 8])).toBeNull();
      expect(record(past([80, 8]), [60, 15])).toBeNull();
      expect(record(past([80, 10], [75, 8]), [75, 9])).toBeNull();
      expect(record(past([0, 10]), [10, 5])).toBeNull();
      expect(record(past([80, 8]), [100, 8, true])).toBeNull();
    });
  });
});
