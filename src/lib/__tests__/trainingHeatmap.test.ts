import { describe, expect, test } from '@jest/globals';

import { buildExercisePerformance } from '@/lib/progressInsights';
import {
  HEATMAP_WEEKS,
  buildTrainingHeatmap,
  levelForSets,
  strengthRecord,
} from '@/lib/trainingHeatmap';

import { makeExercise, makeSet, makeWorkout } from './helpers/fixtures';

const at = (month: number, day: number, hour = 12) =>
  new Date(2026, month - 1, day, hour).toISOString();
// Miércoles 23 de diciembre de 2026.
const NOW = new Date(2026, 11, 23, 12);
const withSets = (startedAt: string, count: number, extra = {}) =>
  makeWorkout({
    startedAt,
    exercises: [makeExercise({ sets: Array.from({ length: count }, () => makeSet(extra)) })],
  });

describe('buildTrainingHeatmap', () => {
  test('dibuja semanas completas de lunes a domingo hasta la actual', () => {
    const { weeks, workouts } = buildTrainingHeatmap([], NOW);
    expect(weeks).toHaveLength(HEATMAP_WEEKS);
    expect(weeks.every((week) => week.days.length === 7)).toBe(true);
    const last = weeks[HEATMAP_WEEKS - 1];
    expect(last.days[0].key).toBe('2026-12-21');
    expect(last.days.map((day) => day.isFuture)).toEqual([
      false, false, false, true, true, true, true,
    ]);
    expect(last.days.filter((day) => day.isToday).map((day) => day.key)).toEqual(['2026-12-23']);
    expect(workouts).toBe(0);
  });

  test('el tono sale de las series efectivas y suma las sesiones del día', () => {
    const map = buildTrainingHeatmap(
      [
        withSets(at(12, 21, 0), 8),
        withSets(at(12, 21, 23), 8),
        withSets(at(12, 22), 30, { isWarmup: true }),
        withSets(at(12, 24), 5),
        withSets('no-es-fecha', 5),
        withSets(at(1, 2), 5),
      ],
      NOW,
    );
    const days = map.weeks[HEATMAP_WEEKS - 1].days;
    expect(days.map((day) => day.level)).toEqual([3, 1, 0, 0, 0, 0, 0]);
    expect(map).toMatchObject({ workouts: 3, daysTrained: 2 });
  });

  test('los cortes de tono son fijos', () => {
    expect([0, 8, 9, 14, 15, 20, 21].map(levelForSets)).toEqual([1, 1, 2, 2, 3, 3, 4]);
  });
});

describe('strengthRecord', () => {
  const record = (...sessions: [string, number][]) =>
    strengthRecord(
      buildExercisePerformance(
        sessions.map(([startedAt, weightKg]) => withSets(startedAt, 1, { weightKg })),
      )[0],
      NOW.getTime(),
    );

  test('compara con el récord anterior a los 90 días', () => {
    expect(record([at(5, 1), 70], [at(6, 1), 60], [at(12, 1), 80])).toEqual({
      bestKg: 80,
      gainKg: 10,
    });
  });

  test('sin historial previo compara con la primera sesión', () => {
    expect(record([at(11, 1), 50], [at(12, 1), 57.5])).toEqual({ bestKg: 57.5, gainKg: 7.5 });
  });

  test('no inventa subidas ni muestra bajadas', () => {
    expect(record([at(5, 1), 90], [at(12, 1), 80])).toEqual({ bestKg: 90, gainKg: 0 });
    expect(record([at(12, 1), 0])).toEqual({ bestKg: 0, gainKg: 0 });
  });
});
