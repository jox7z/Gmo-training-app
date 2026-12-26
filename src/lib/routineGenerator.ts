import { Goal } from '@/store/app';

/** Sesiones distintas para una frecuencia semanal; se reparten con `spreadWeekdays`. */
export function pickSplit(days: number): { id: string; dayNames: string[] } {
  if (days <= 3) return { id: 'full_body', dayNames: ['Full Body'] };
  if (days === 4) return { id: 'upper_lower', dayNames: ['Upper', 'Lower'] };
  if (days === 5) return { id: 'ppl_upper_lower', dayNames: ['Push', 'Pull', 'Legs', 'Upper', 'Lower'] };
  return { id: 'ppl', dayNames: ['Push', 'Pull', 'Legs'] };
}

interface GoalProfile {
  min: number;
  max: number;
  sets: number;
  rest: number;
}

const GOAL_PROFILES: Record<Goal, GoalProfile> = {
  strength: { min: 4, max: 6, sets: 5, rest: 180 },
  hypertrophy: { min: 6, max: 10, sets: 4, rest: 90 },
  fat_loss: { min: 12, max: 15, sets: 3, rest: 45 },
  general: { min: 8, max: 12, sets: 3, rest: 90 },
};

const ALL_GOALS = Object.keys(GOAL_PROFILES) as Goal[];

/** Influencia (0..1) de cada objetivo; la suma siempre es 1. */
export function getGoalWeights(goals: Goal[]): Record<Goal, number> {
  const list = goals.length ? goals : (['hypertrophy'] as Goal[]);
  const weights = ALL_GOALS.reduce((acc, g) => ({ ...acc, [g]: 0 }), {} as Record<Goal, number>);
  for (const g of list) weights[g] += 1 / list.length;
  return weights;
}

function blend(goals: Goal[], pick: (p: GoalProfile) => number): number {
  const weights = getGoalWeights(goals);
  return ALL_GOALS.reduce((acc, g) => acc + weights[g] * pick(GOAL_PROFILES[g]), 0);
}

/** Combina varios objetivos en un único rango de reps + series. */
export function repsForMultipleGoals(goals: Goal[]): { min: number; max: number; sets: number } {
  const min = Math.max(1, Math.round(blend(goals, (p) => p.min)));
  const max = Math.max(min + 1, Math.round(blend(goals, (p) => p.max)));
  const sets = Math.max(2, Math.round(blend(goals, (p) => p.sets)));
  return { min, max, sets };
}

/** Descanso equilibrado según la mezcla de objetivos, redondeado a 15s. */
export function restSecondsForMultipleGoals(goals: Goal[]): number {
  return Math.max(30, Math.round(blend(goals, (p) => p.rest) / 15) * 15);
}

const GOAL_LABELS: Record<Goal, string> = {
  strength: 'fuerza',
  hypertrophy: 'hipertrofia',
  fat_loss: 'pérdida de grasa',
  general: 'salud general',
};

export function labelGoals(goals: Goal[]): string {
  const list = goals.length ? goals : (['hypertrophy'] as Goal[]);
  return list.map((g) => GOAL_LABELS[g]).join(' + ');
}
