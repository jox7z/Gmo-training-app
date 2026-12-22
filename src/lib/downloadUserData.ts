/**
 * Exportación de datos del usuario (Configuración > Borrar cuenta).
 *
 * Con Supabase configurado y sesión real, la copia sale del RPC `export_my_data()`
 * (todo lo que hay en el servidor) y se le añaden los logros, que solo viven en
 * el dispositivo. Sin Supabase (LOCAL_USER_ID) o si el servidor falla, se usa la
 * copia local de los stores y el JSON lo indica en `source` y `aviso`.
 * El resultado se comparte con `Share.share` (guardar en Archivos, correo, etc.).
 */

import { Share } from 'react-native';
import type { ServerDataExport } from '@/lib/repos/dataExport';
import type { UserProfile } from '@/store/app';
import type { Routine } from '@/store/routines';
import type { Workout } from '@/store/workouts';

export interface UserDataExport {
  source: 'device';
  aviso: string;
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
    source: 'device',
    aviso: DEVICE_EXPORT_NOTICE,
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

/** Logros desbloqueados: id de nivel → fecha ISO. Solo existen en el dispositivo. */
export type AchievementUnlocks = Record<string, string>;

export const DEVICE_EXPORT_NOTICE =
  'Copia guardada en este dispositivo: perfil, rutinas y entrenamientos. No incluye medidas, publicaciones, comentarios, reacciones, seguidores ni denuncias. Conéctate y vuelve a exportar para obtener la copia completa del servidor.';

export interface ServerUserDataExport extends ServerDataExport {
  source: 'server';
  device: { achievements: AchievementUnlocks };
}

export function buildServerUserDataExport(
  server: ServerDataExport,
  achievements: AchievementUnlocks,
): ServerUserDataExport {
  return { ...server, source: 'server', device: { achievements: { ...achievements } } };
}

export interface UserDataExportInput {
  profile: UserProfile;
  routines: Routine[];
  history: Workout[];
  achievements: AchievementUnlocks;
}

export interface UserDataExportDeps {
  /** false sin Supabase configurado o con el usuario local offline. */
  canUseServer: boolean;
  fetchServer: () => Promise<ServerDataExport>;
}

/** Prefiere la copia completa del servidor; si no hay o falla, usa la local. */
export async function collectUserDataExport(
  input: UserDataExportInput,
  deps: UserDataExportDeps,
): Promise<ServerUserDataExport | UserDataExport> {
  if (deps.canUseServer) {
    try {
      return buildServerUserDataExport(await deps.fetchServer(), input.achievements);
    } catch (e) {
      console.warn('[export] export_my_data falló; se usa la copia local', e);
    }
  }
  return buildUserDataExport(input.profile, input.routines, input.history);
}

/** `gmo-training-<usuario>-AAAA-MM-DD.json`, con el usuario limpio para un nombre de archivo. */
export function userDataExportFileName(username: string, now: Date = new Date()): string {
  const safe = username.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30) || 'usuario';
  return `gmo-training-${safe}-${now.toISOString().slice(0, 10)}.json`;
}

/**
 * Genera el JSON y abre la hoja de compartir del sistema.
 * Devuelve false si el usuario cancela.
 */
export async function shareUserDataExport(
  input: UserDataExportInput,
  deps: UserDataExportDeps,
): Promise<boolean> {
  const data = await collectUserDataExport(input, deps);
  const result = await Share.share({
    title: userDataExportFileName(input.profile.username),
    message: JSON.stringify(data, null, 2),
  });
  return result.action !== Share.dismissedAction;
}
