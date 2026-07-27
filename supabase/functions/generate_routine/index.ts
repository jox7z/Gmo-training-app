// supabase/functions/generate_routine/index.ts
// Genera una rutina personalizada combinando heurísticas + Gemini para el reasoning.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

type Goal = 'strength' | 'hypertrophy' | 'fat_loss' | 'general';

interface Input {
  level: 'beginner' | 'intermediate' | 'advanced';
  goals: Goal[];
  daysPerWeek: number;
  weightKg: number;
  heightCm: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors() });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } },
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ error: 'unauthorized' }, 401);

  const input = (await req.json()) as Input;
  const goals = normalizeGoals(input.goals);
  const split = pickSplit(input.daysPerWeek);
  const days = buildDays(split, input, goals);

  const goalsText = goals.join(', ');
  const reasoningPrompt = `Explica en 3 frases por qué recomendarías un split ${split.label} a un atleta ${input.level} con objetivos ${goalsText} entrenando ${input.daysPerWeek} días/semana. Responde en español.`;
  let reasoning = `Split ${split.label} elegido para ${input.daysPerWeek} días con objetivos ${goalsText}.`;
  try {
    reasoning = await geminiText(reasoningPrompt);
  } catch (_) {
    // sin IA, mantenemos texto por defecto
  }

  return json({ split: split.id, days, reasoning });
});

function pickSplit(days: number) {
  if (days <= 3) return { id: 'full_body', label: 'Full Body', dayNames: Array(days).fill('Full Body') };
  if (days === 4) return { id: 'upper_lower', label: 'Upper / Lower', dayNames: ['Upper A', 'Lower A', 'Upper B', 'Lower B'] };
  if (days === 5) return { id: 'ppl_ul', label: 'PPL + Upper/Lower', dayNames: ['Push', 'Pull', 'Legs', 'Upper', 'Lower'] };
  return { id: 'ppl', label: 'PPL', dayNames: ['Push A', 'Pull A', 'Legs A', 'Push B', 'Pull B', 'Legs B'] };
}

function buildDays(split: ReturnType<typeof pickSplit>, input: Input, goals: Goal[]) {
  const r = repsForGoals(goals);
  const setsAdj = input.level === 'beginner' ? -1 : input.level === 'advanced' ? 1 : 0;
  return split.dayNames.map((name) => ({
    name,
    exercises: dayExercises(name).map((id) => ({
      exercise_id: id,
      target_sets: Math.max(2, r.sets + setsAdj),
      target_reps_min: r.min,
      target_reps_max: r.max,
      rest_seconds: r.rest,
    })),
  }));
}

const GOAL_PROFILES: Record<Goal, { min: number; max: number; sets: number; rest: number }> = {
  strength:    { min: 4,  max: 6,  sets: 5, rest: 180 },
  hypertrophy: { min: 6,  max: 10, sets: 4, rest: 90 },
  fat_loss:    { min: 12, max: 15, sets: 3, rest: 45 },
  general:     { min: 8,  max: 12, sets: 3, rest: 90 },
};

function normalizeGoals(goals: unknown): Goal[] {
  const list = Array.isArray(goals) ? goals.filter((g): g is Goal => g in GOAL_PROFILES) : [];
  return list.length ? list : ['hypertrophy'];
}

function getGoalWeights(goals: Goal[]): Record<Goal, number> {
  const weights = (Object.keys(GOAL_PROFILES) as Goal[]).reduce((acc, g) => ({ ...acc, [g]: 0 }), {} as Record<Goal, number>);
  for (const g of goals) weights[g] += 1 / goals.length;
  return weights;
}

function repsForGoals(goals: Goal[]) {
  const w = getGoalWeights(goals);
  const blend = (pick: (p: typeof GOAL_PROFILES[Goal]) => number) =>
    (Object.keys(GOAL_PROFILES) as Goal[]).reduce((acc, g) => acc + w[g] * pick(GOAL_PROFILES[g]), 0);

  const min = Math.max(1, Math.round(blend((p) => p.min)));
  return {
    min,
    max: Math.max(min + 1, Math.round(blend((p) => p.max))),
    sets: Math.max(2, Math.round(blend((p) => p.sets))),
    rest: Math.max(30, Math.round(blend((p) => p.rest) / 15) * 15),
  };
}

function dayExercises(name: string): string[] {
  const k = name.toLowerCase();
  if (k.includes('push'))  return ['bench-press', 'overhead-press', 'incline-db-press', 'lateral-raise', 'triceps-pushdown'];
  if (k.includes('pull'))  return ['deadlift', 'pull-up', 'barbell-row', 'face-pull', 'biceps-curl'];
  if (k.includes('leg') || k.includes('lower')) return ['squat', 'romanian-deadlift', 'leg-press', 'leg-curl', 'standing-calf'];
  if (k.includes('upper')) return ['bench-press', 'barbell-row', 'overhead-press', 'pull-up', 'lateral-raise', 'biceps-curl'];
  return ['squat', 'bench-press', 'barbell-row', 'overhead-press', 'romanian-deadlift', 'plank'];
}

async function geminiText(prompt: string): Promise<string> {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) throw new Error('no GEMINI_API_KEY');
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] }),
    },
  );
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

function cors() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'authorization, content-type',
  };
}
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...cors() },
  });
}
