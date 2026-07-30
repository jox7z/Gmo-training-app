import { supabase } from '@/lib/supabase';
import { isWeekday } from '@/lib/weeklyPlan';
import { Routine } from '@/store/routines';

export async function saveRoutine(userId: string, r: Routine): Promise<void> {
  const { error: rErr } = await supabase.from('routines').upsert(
    {
      id: r.id,
      user_id: userId,
      name: r.name,
      description: r.description ?? null,
      split_type: r.splitType,
      is_ai_generated: r.isAiGenerated ?? false,
    },
    { onConflict: 'id' },
  );

  if (rErr) throw rErr;

  const dayRows = r.days.map((day, index) => ({
    id: day.id,
    routine_id: r.id,
    day_index: index,
    name: day.name,
    notes: day.notes ?? null,
  }));
  if (dayRows.length > 0) {
    const { error } = await supabase.from('routine_days').upsert(
      dayRows.map((row, index) => ({ ...row, weekday: r.days[index].weekday ?? null })),
      { onConflict: 'id' },
    );
    if (error && !isMissingWeekdayColumn(error)) throw error;
    if (error) {
      // Live aún sin la migración 0054: se guarda todo menos el día de la
      // semana, que permanece en el dispositivo.
      const { error: legacyError } = await supabase
        .from('routine_days')
        .upsert(dayRows, { onConflict: 'id' });
      if (legacyError) throw legacyError;
    }
  }

  const exerciseRows = r.days.flatMap((day) =>
    day.exercises.map((ex, index) => ({
      id: ex.id,
      routine_day_id: day.id,
      exercise_id: ex.exerciseId,
      position: index,
      target_sets: ex.targetSets,
      target_reps_min: ex.targetRepsMin,
      target_reps_max: ex.targetRepsMax,
      target_rir: ex.targetRir ?? null,
      rest_seconds: ex.restSeconds,
    })),
  );
  if (exerciseRows.length > 0) {
    const { error } = await supabase
      .from('routine_day_exercises')
      .upsert(exerciseRows, { onConflict: 'id' });
    if (error) throw error;
  }

  // Lo eliminado en el editor se borra al final: si algo falla antes, el
  // servidor conserva de más y el reintento lo limpia.
  if (dayRows.length > 0) {
    let staleExercises = supabase
      .from('routine_day_exercises')
      .delete()
      .in('routine_day_id', dayRows.map((row) => row.id));
    if (exerciseRows.length > 0) {
      staleExercises = staleExercises.not('id', 'in', idList(exerciseRows));
    }
    const { error: exercisesError } = await staleExercises;
    if (exercisesError) throw exercisesError;

    const { error: daysError } = await supabase
      .from('routine_days')
      .delete()
      .eq('routine_id', r.id)
      .not('id', 'in', idList(dayRows));
    if (daysError) throw daysError;
  }
}

function idList(rows: { id: string }[]): string {
  return `(${rows.map((row) => row.id).join(',')})`;
}

function isMissingWeekdayColumn(error: { code?: string; message?: string }): boolean {
  return (
    (error.code === 'PGRST204' || error.code === '42703') &&
    !!error.message?.includes('weekday')
  );
}

export async function getRoutines(userId: string): Promise<Routine[]> {
  const { data, error } = await supabase
    .from('routines')
    .select(`*, routine_days ( *, routine_day_exercises (*) )`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row: any) => ({
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    splitType: row.split_type,
    isAiGenerated: row.is_ai_generated,
    createdAt: row.created_at,
    days: (row.routine_days as any[])
      .sort((a: any, b: any) => a.day_index - b.day_index)
      .map((day: any) => ({
        id: day.id,
        name: day.name,
        notes: day.notes ?? undefined,
        weekday: isWeekday(day.weekday) ? day.weekday : undefined,
        exercises: (day.routine_day_exercises as any[])
          .sort((a: any, b: any) => a.position - b.position)
          .map((ex: any) => ({
            id: ex.id,
            exerciseId: ex.exercise_id,
            targetSets: ex.target_sets,
            targetRepsMin: ex.target_reps_min,
            targetRepsMax: ex.target_reps_max,
            targetRir: ex.target_rir ?? undefined,
            restSeconds: ex.rest_seconds,
          })),
      })),
  }));
}

export async function deleteRoutineRemote(routineId: string): Promise<void> {
  const { error } = await supabase.from('routines').delete().eq('id', routineId);
  if (error) throw error;
}
