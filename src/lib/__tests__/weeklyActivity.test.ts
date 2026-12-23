import { describe, expect, test } from '@jest/globals';

import {
  ACTIVITY_WEEKS,
  formatTrainingTime,
  sessionDayLabel,
  weeklyActivity,
  workoutSeconds,
} from '@/lib/weeklyActivity';

import { makeWorkout } from './helpers/fixtures';

const at = (year: number, month: number, day: number, hour = 12) =>
  new Date(year, month - 1, day, hour).toISOString();

// Miércoles 23 de diciembre de 2026.
const NOW = new Date(2026, 11, 23, 12);

describe('weeklyActivity', () => {
  test('devuelve siempre las 12 semanas y la última es la actual', () => {
    const weeks = weeklyActivity([], NOW);
    expect(weeks).toHaveLength(ACTIVITY_WEEKS);
    expect(weeks[11].key).toBe('2026-12-21');
    expect(weeks[0].key).toBe('2026-10-05');
    expect(weeks.every((week) => week.seconds === 0)).toBe(true);
  });

  test('suma por semana local, con el corte en lunes', () => {
    const weeks = weeklyActivity(
      [
        makeWorkout({ startedAt: at(2026, 12, 21, 0), durationSeconds: 1800 }),
        makeWorkout({ startedAt: at(2026, 12, 23), durationSeconds: 3600 }),
        makeWorkout({ startedAt: at(2026, 12, 20, 23), durationSeconds: 600 }),
      ],
      NOW,
    );
    expect(weeks[11]).toMatchObject({ workouts: 2, seconds: 5400 });
    expect(weeks[10]).toMatchObject({ workouts: 1, seconds: 600 });
  });

  test('ignora fechas rotas, futuras o anteriores a la ventana', () => {
    const weeks = weeklyActivity(
      [
        makeWorkout({ startedAt: 'no-es-fecha', durationSeconds: 60 }),
        makeWorkout({ startedAt: at(2027, 2, 1), durationSeconds: 60 }),
        makeWorkout({ startedAt: at(2026, 9, 1), durationSeconds: 60 }),
      ],
      NOW,
    );
    expect(weeks.reduce((total, week) => total + week.workouts, 0)).toBe(0);
  });

  test('nombra cada mes una sola vez', () => {
    const labels = weeklyActivity([], NOW).map((week) => week.monthLabel);
    expect(labels.filter(Boolean)).toEqual(['oct', 'nov', 'dic']);
  });

  test('sin duración registrada usa de inicio a fin', () => {
    const base = { startedAt: at(2026, 12, 23, 10), endedAt: at(2026, 12, 23, 11) };
    expect(workoutSeconds({ ...base, durationSeconds: 900 })).toBe(900);
    expect(workoutSeconds(base)).toBe(3600);
    expect(workoutSeconds({ ...base, durationSeconds: Number.NaN })).toBe(3600);
    expect(workoutSeconds({ startedAt: base.startedAt })).toBe(0);
  });
});

describe('textos del perfil', () => {
  test('tiempo en minutos u horas', () => {
    expect(formatTrainingTime(0)).toBe('0 min');
    expect(formatTrainingTime(45 * 60)).toBe('45 min');
    expect(formatTrainingTime(3600)).toBe('1 h');
    expect(formatTrainingTime(165 * 60)).toBe('2,8 h');
    expect(formatTrainingTime(3599)).toBe('1 h');
  });

  test('día de la sesión', () => {
    expect(sessionDayLabel(at(2026, 12, 23, 1), NOW)).toBe('Hoy');
    expect(sessionDayLabel(at(2026, 12, 22, 23), NOW)).toBe('Ayer');
    expect(sessionDayLabel(at(2026, 12, 20), NOW)).toBe('Domingo');
    expect(sessionDayLabel(at(2026, 12, 16), NOW)).toBe('16 dic');
    expect(sessionDayLabel(at(2025, 12, 16), NOW)).toBe('16 dic 2025');
    expect(sessionDayLabel('nada', NOW)).toBe('');
  });
});
