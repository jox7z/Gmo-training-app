/**
 * Exportación de datos del usuario (previa al borrado de cuenta).
 *
 * Todo se construye desde los stores locales — no hay llamada a Supabase — así que
 * funciona también sin red y en modo offline (LOCAL_USER_ID). El resultado se
 * comparte con `Share.share`, que en iOS/Android permite guardarlo en Archivos,
 * enviarlo por correo, etc.
 */

import { Share } from 'react-native';
import type { UserProfile } from '@/store/app';
import type { Routine } from '@/store/routines';
import type { Workout } from '@/store/workouts';

export interface UserDataExport {
  exportedAt: string;
  profile: {
    username: string;
    displayName: string;
    email?: string;
    sex: string;
    weightKg: number;
    heightCm: number;
    unit: string;
    level: string;
    goals: string[];
    currentRank: string;
    rankPoints: number;
    weeklyGoalDays: number;
    instagramUsername?: string;
  };
  routines: { name: string; days: number; createdAt: string; isAiGenerated: boolean }[];
  workouts: {
    total: number;
    published: number;
    totalDurationSeconds: number;
    totalReps: number;
    totalVolumeKg: number;
    firstWorkoutAt?: string;
    lastWorkoutAt?: string;
    list: {
      startedAt: string;
      routineName?: string;
      durationSeconds?: number;
      totalReps: number;
      exercises: { exerciseId: string; sets: { reps: number; weightKg: number }[] }[];
    }[];
  };
}

/** Volumen total en kg: solo series completadas y no de calentamiento. */
function volumeKg(workouts: Workout[]): number {
  return workouts.reduce(
    (acc, w) =>
      acc +
      w.exercises.reduce(
        (a, ex) =>
          a +
          ex.sets
            .filter((s) => s.isCompleted && !s.isWarmup)
            .reduce((x, s) => x + s.reps * Math.max(s.weightKg, 0), 0),
        0,
      ),
    0,
  );
}

export function buildUserDataExport(
  profile: UserProfile,
  routines: Routine[],
  history: Workout[],
): UserDataExport {
  // El historial se guarda con el más reciente primero (ver mergeHistory).
  const sorted = [...history].sort(
    (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime(),
  );

  return {
    exportedAt: new Date().toISOString(),
    profile: {
      username: profile.username,
      displayName: profile.displayName,
      email: profile.email,
      sex: profile.sex,
      weightKg: profile.weightKg,
      heightCm: profile.heightCm,
      unit: profile.unit,
      level: profile.level,
      goals: profile.goals,
      currentRank: profile.currentRank,
      rankPoints: profile.rankPoints,
      weeklyGoalDays: profile.weeklyGoalDays,
      instagramUsername: profile.instagramUsername,
    },
    routines: routines.map((r) => ({
      name: r.name,
      days: r.days.length,
      createdAt: r.createdAt,
      isAiGenerated: r.isAiGenerated ?? false,
    })),
    workouts: {
      total: history.length,
      published: history.filter((w) => w.isPublished).length,
      totalDurationSeconds: history.reduce((a, w) => a + (w.durationSeconds ?? 0), 0),
      totalReps: history.reduce((a, w) => a + w.totalReps, 0),
      totalVolumeKg: Math.round(volumeKg(history)),
      firstWorkoutAt: sorted[0]?.startedAt,
      lastWorkoutAt: sorted[sorted.length - 1]?.startedAt,
      list: sorted.map((w) => ({
        startedAt: w.startedAt,
        routineName: w.routineName,
        durationSeconds: w.durationSeconds,
        totalReps: w.totalReps,
        exercises: w.exercises.map((ex) => ({
          exerciseId: ex.exerciseId,
          sets: ex.sets.map((s) => ({ reps: s.reps, weightKg: s.weightKg })),
        })),
      })),
    },
  };
}

/**
 * Genera el JSON y abre la hoja de compartir del sistema.
 * Devuelve false si el usuario cancela.
 */
export async function shareUserDataExport(
  profile: UserProfile,
  routines: Routine[],
  history: Workout[],
): Promise<boolean> {
  const json = JSON.stringify(buildUserDataExport(profile, routines, history), null, 2);
  const result = await Share.share({
    title: `gmo-training-${profile.username}.json`,
    message: json,
  });
  return result.action !== Share.dismissedAction;
}
