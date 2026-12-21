import { describe, expect, jest, test } from '@jest/globals';

import { ACHIEVEMENTS } from '@/lib/achievements';
import { migrateAchievementSnapshot } from '@/lib/achievementPersistence';
import {
  normalizeWeeklyGoalDays,
  weeklyTrainingProgress,
} from '@/lib/weeklyStreak';

import { makeWorkout } from './helpers/fixtures';

function localWorkout(year: number, month: number, day: number, hour = 12) {
  return makeWorkout({
    startedAt: new Date(year, month - 1, day, hour).toISOString(),
  });
}

const NOW_THURSDAY = new Date(2026, 6, 16, 12);

describe('weeklyStreak', () => {
  test('normaliza objetivos corruptos al rango de una semana', () => {
    expect(normalizeWeeklyGoalDays(undefined)).toBe(1);
    expect(normalizeWeeklyGoalDays(Number.NaN)).toBe(1);
    expect(normalizeWeeklyGoalDays(0)).toBe(1);
    expect(normalizeWeeklyGoalDays(4.9)).toBe(4);
    expect(normalizeWeeklyGoalDays(10)).toBe(7);
  });

  test('cuenta días civiles locales únicos, no cantidad de workouts', () => {
    const progress = weeklyTrainingProgress(
      [
        localWorkout(2026, 7, 13, 8),
        localWorkout(2026, 7, 13, 20),
        localWorkout(2026, 7, 14),
      ],
      3,
      NOW_THURSDAY,
    );

    expect(progress.daysThisWeek).toBe(2);
    expect(progress.streakWeeks).toBe(0);
  });

  test('semana actual incompleta conserva racha cerrada anterior', () => {
    const history = [
      // Semana 29 jun–5 jul.
      localWorkout(2026, 6, 29),
      localWorkout(2026, 7, 1),
      localWorkout(2026, 7, 3),
      // Semana 6–12 jul.
      localWorkout(2026, 7, 6),
      localWorkout(2026, 7, 8),
      localWorkout(2026, 7, 10),
      // Semana actual todavía bajo objetivo.
      localWorkout(2026, 7, 13),
      localWorkout(2026, 7, 14),
    ];

    expect(weeklyTrainingProgress(history, 3, NOW_THURSDAY)).toEqual({
      weeklyGoalDays: 3,
      daysThisWeek: 2,
      streakWeeks: 2,
      protectorsAvailable: 0,
      protectedWeeks: [],
    });
  });

  test('incluye semana actual apenas alcanza objetivo', () => {
    const history = [
      localWorkout(2026, 7, 6),
      localWorkout(2026, 7, 8),
      localWorkout(2026, 7, 10),
      localWorkout(2026, 7, 13),
      localWorkout(2026, 7, 14),
      localWorkout(2026, 7, 16),
    ];

    expect(weeklyTrainingProgress(history, 3, NOW_THURSDAY).streakWeeks).toBe(2);
  });

  test('lunes siguiente rompe racha si semana anterior cerró bajo objetivo', () => {
    const history = [
      localWorkout(2026, 7, 6),
      localWorkout(2026, 7, 8),
      localWorkout(2026, 7, 10),
      localWorkout(2026, 7, 13),
      localWorkout(2026, 7, 14),
    ];
    const nextMonday = new Date(2026, 6, 20, 12);

    expect(weeklyTrainingProgress(history, 3, nextMonday).streakWeeks).toBe(0);
  });

  test('cambio de objetivo reevalúa todo historial y omite fechas inválidas', () => {
    const history = [
      localWorkout(2026, 7, 6),
      localWorkout(2026, 7, 8),
      localWorkout(2026, 7, 13),
      localWorkout(2026, 7, 14),
      makeWorkout({ startedAt: 'fecha-inválida' }),
    ];

    expect(weeklyTrainingProgress(history, 2, NOW_THURSDAY).streakWeeks).toBe(2);
    expect(weeklyTrainingProgress(history, 3, NOW_THURSDAY).streakWeeks).toBe(0);
  });

  test('logro de racha ignora contador persistido congelado', () => {
    const streakTrack = ACHIEVEMENTS.find((achievement) => achievement.id === 'streak-weeks');

    expect(streakTrack?.measure({
      history: [],
      weeklyGoalDays: 4,
      streakWeeks: 99,
    })).toBe(0);
  });

  test('migra tiers de racha antiguos sin borrar otros logros', () => {
    expect(migrateAchievementSnapshot({
      unlocked: {
        'streak-4': '2026-06-01T12:00:00.000Z',
        'workouts-10': '2026-06-02T12:00:00.000Z',
      },
      seeded: true,
    })).toEqual({
      unlocked: {
        'workouts-10': '2026-06-02T12:00:00.000Z',
      },
      seeded: false,
    });

    expect(migrateAchievementSnapshot({
      version: 3,
      unlocked: { 'streak-4': '2026-07-01T12:00:00.000Z' },
      seeded: true,
    }).unlocked).toHaveProperty('streak-4');
  });

  test('versión 2 resiembra en silencio la racha tras el protector', () => {
    expect(migrateAchievementSnapshot({
      version: 2,
      unlocked: {
        'streak-4': '2026-07-01T12:00:00.000Z',
        'workouts-10': '2026-06-02T12:00:00.000Z',
      },
      seeded: true,
    })).toEqual({
      unlocked: { 'workouts-10': '2026-06-02T12:00:00.000Z' },
      seeded: false,
    });
  });
});

/** Workout el lunes de la semana `weeksBack` antes de la semana actual (13 jul). */
function weekWorkout(weeksBack: number) {
  return localWorkout(2026, 7, 13 - 7 * weeksBack);
}

/** Semanas cumplidas (objetivo 1) a partir de los offsets indicados. */
function metWeeks(...weeksBack: number[]) {
  return weeksBack.map(weekWorkout);
}

function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let k = from; k <= to; k++) out.push(k);
  return out;
}

describe('protector de racha', () => {
  test('4 semanas seguidas cumplidas ganan un protector', () => {
    const progress = weeklyTrainingProgress(metWeeks(...range(1, 4)), 1, NOW_THURSDAY);

    expect(progress.streakWeeks).toBe(4);
    expect(progress.protectorsAvailable).toBe(1);
    expect(progress.protectedWeeks).toEqual([]);
  });

  test('3 semanas no ganan protector y una semana fallada reinicia', () => {
    const history = metWeeks(2, 3, 4);

    expect(weeklyTrainingProgress(history, 1, NOW_THURSDAY)).toMatchObject({
      streakWeeks: 0,
      protectorsAvailable: 0,
      protectedWeeks: [],
    });
  });

  test('protector salva una semana fallada cerrada y la racha continúa', () => {
    // Cumplidas: semanas -6..-3; fallada: -2 (29 jun); cumplida: -1.
    const history = metWeeks(1, 3, 4, 5, 6);
    const progress = weeklyTrainingProgress(history, 1, NOW_THURSDAY);

    expect(progress.streakWeeks).toBe(5);
    expect(progress.protectorsAvailable).toBe(0);
    expect(progress.protectedWeeks).toEqual(['2026-06-29']);
  });

  test('la semana protegida no suma a la racha ni a las 4 seguidas', () => {
    // 4 cumplidas, fallada, 3 cumplidas: sin protector nuevo todavía.
    const history = metWeeks(1, 2, 3, 5, 6, 7, 8);
    const progress = weeklyTrainingProgress(history, 1, NOW_THURSDAY);

    expect(progress.streakWeeks).toBe(7);
    expect(progress.protectorsAvailable).toBe(0);

    const withFourth = weeklyTrainingProgress(
      [...history, weekWorkout(0)],
      1,
      NOW_THURSDAY,
    );
    expect(withFourth.streakWeeks).toBe(8);
    expect(withFourth.protectorsAvailable).toBe(1);
  });

  test('dos semanas falladas con un solo protector reinician la racha', () => {
    const history = metWeeks(3, 4, 5, 6);

    expect(weeklyTrainingProgress(history, 1, NOW_THURSDAY)).toMatchObject({
      streakWeeks: 0,
      protectorsAvailable: 0,
      protectedWeeks: [],
    });
  });

  test('el banco acumula como máximo 2 protectores', () => {
    expect(
      weeklyTrainingProgress(metWeeks(...range(1, 8)), 1, NOW_THURSDAY).protectorsAvailable,
    ).toBe(2);
    expect(
      weeklyTrainingProgress(metWeeks(...range(1, 16)), 1, NOW_THURSDAY).protectorsAvailable,
    ).toBe(2);
  });

  test('dos protectores salvan dos semanas falladas seguidas', () => {
    // 8 cumplidas (-10..-3), falladas -2 y -1.
    const progress = weeklyTrainingProgress(metWeeks(...range(3, 10)), 1, NOW_THURSDAY);

    expect(progress.streakWeeks).toBe(8);
    expect(progress.protectorsAvailable).toBe(0);
    expect(progress.protectedWeeks).toEqual(['2026-06-29', '2026-07-06']);
  });

  test('la semana actual incompleta no consume protector (gracia)', () => {
    const progress = weeklyTrainingProgress(metWeeks(...range(1, 4)), 1, NOW_THURSDAY);

    expect(progress.daysThisWeek).toBe(0);
    expect(progress.protectorsAvailable).toBe(1);
    expect(progress.protectedWeeks).toEqual([]);
  });

  test('la semana actual cumplida cuenta para ganar el protector', () => {
    const progress = weeklyTrainingProgress(metWeeks(0, 1, 2, 3), 1, NOW_THURSDAY);

    expect(progress.streakWeeks).toBe(4);
    expect(progress.protectorsAvailable).toBe(1);
  });

  test('el logro de racha usa la racha protegida', () => {
    const streakTrack = ACHIEVEMENTS.find((achievement) => achievement.id === 'streak-weeks');
    jest.useFakeTimers({ now: NOW_THURSDAY });
    try {
      expect(streakTrack?.measure({
        history: metWeeks(1, 3, 4, 5, 6),
        weeklyGoalDays: 1,
      })).toBe(5);
    } finally {
      jest.useRealTimers();
    }
  });
});
