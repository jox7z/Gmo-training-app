import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { uuidv4 } from '@/lib/ids';
import { isWeekday } from '@/lib/weeklyPlan';

export interface RoutineDayExercise {
  id: string;
  exerciseId: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetRir?: number;
  /** Valor por defecto interno; nadie lo elige ni se muestra. */
  restSeconds: number;
  /** Descanso propio, en segundos. Sin valor: el estándar; 0: sin tiempo. */
  restTimerSeconds?: number;
}

/** 0 = lunes … 6 = domingo. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface RoutineDay {
  id: string;
  name: string;
  notes?: string;
  /**
   * Días de la semana en que toca, de menor a mayor. Una sesión puede repetirse.
   * Sin valor (nunca vacío): no está fijada a la semana.
   */
  weekdays?: Weekday[];
  exercises: RoutineDayExercise[];
}

export interface Routine {
  id: string;
  name: string;
  description?: string;
  splitType: string;
  days: RoutineDay[];
  isAiGenerated?: boolean;
  createdAt: string;
  /**
   * Último cambio de días. Los de antes no se deben: pasar a días fijos un jueves no
   * deja pendiente el lunes. Solo vive en el teléfono.
   */
  daysChangedAt?: string;
  /** Días que tenía cada sesión antes de pasar a "En orden", para recuperarlos. Solo en el teléfono. */
  lastWeekdays?: Record<string, Weekday[]>;
}

/** Máximo de rutinas por usuario (la UI bloquea la siguiente). */
/** Límite actual. Puede subir con una suscripción (pendiente de decidir). */
export const MAX_ROUTINES = 2;

export type UpsertRoutineResult =
  | { ok: true; created: boolean }
  | { ok: false; reason: 'limit' };

interface State {
  routines: Routine[];
  /** Rutina que manda en el plan semanal, la sugerencia y la puntuación. */
  activeRoutineId: string | null;
  /** Rutinas con cambios locales que aún no llegaron a Supabase. */
  pendingIds: string[];
  /** Rutinas borradas en el dispositivo que faltan por borrar en Supabase. */
  pendingDeleteIds: string[];
  hydrate: () => Promise<void>;
  /** Borra las rutinas del dispositivo (usado al eliminar la cuenta). */
  clearAll: () => Promise<void>;
  /** `false` si ya hay MAX_ROUTINES rutinas. */
  canAddRoutine: () => boolean;
  /** Edita en sitio si el id existe; si no, la añade. Siempre queda activa. */
  upsertRoutine: (r: Routine) => UpsertRoutineResult;
  /** Carga las copias remotas en un dispositivo sin rutinas locales. */
  restoreRoutines: (list: Routine[], activeId?: string | null) => void;
  /** Ignora la confirmación si la rutina cambió durante la subida. */
  markRoutineSynced: (r: Routine) => void;
  /** El borrado remoto de `id` terminó. */
  markRoutineDeleted: (id: string) => void;
  removeRoutine: (id: string) => void;
  /** Copia con ids nuevos; no cambia la activa. `undefined` si no existe o hay límite. */
  duplicateRoutine: (id: string) => Routine | undefined;
  setActiveRoutine: (id: string) => void;
}

export const selectCanAddRoutine = (s: Pick<State, 'routines'>) =>
  s.routines.length < MAX_ROUTINES;

const KEY = 'gmo:routines:v1';
let persistQueue: Promise<void> = Promise.resolve();
let storageGeneration = 0;

interface Snapshot {
  routines: Routine[];
  activeRoutineId: string | null;
  pendingIds: string[];
  pendingDeleteIds: string[];
}

function persistSnapshot({ routines, activeRoutineId, pendingIds, pendingDeleteIds }: Snapshot) {
  const snapshot = JSON.stringify({ routines, activeRoutineId, pendingIds, pendingDeleteIds });
  persistQueue = persistQueue
    .then(() => AsyncStorage.setItem(KEY, snapshot))
    .catch((error) => {
      console.warn('[Routines] No se pudo persistir la rutina.', error);
    });
}

export function nid() {
  return uuidv4();
}

function withoutLegacyReasoning(
  routine: Routine & { aiReasoning?: unknown },
): Routine {
  const migrated = { ...routine };
  delete migrated.aiReasoning;
  return migrated;
}

/**
 * Hasta diciembre de 2026 cada sesión guardaba un solo `weekday`. De paso descarta
 * lo ilegible para que un dato roto no impida cargar las rutinas.
 */
function withWeekdayList(routine: Routine): Routine {
  return {
    ...routine,
    days: routine.days
      .filter((day) => !!day && typeof day === 'object')
      .map((day) => {
        const { weekday, weekdays, ...rest } = day as RoutineDay & { weekday?: unknown };
        const list = (Array.isArray(weekdays) ? weekdays : [weekday]).filter(isWeekday);
        return list.length > 0
          ? { ...rest, weekdays: [...new Set(list)].sort((a, b) => a - b) }
          : rest;
      }),
  };
}

function isRoutineShape(value: unknown): value is Routine {
  const r = value as Routine | null;
  return (
    !!r &&
    typeof r === 'object' &&
    typeof r.id === 'string' &&
    typeof r.name === 'string' &&
    Array.isArray(r.days)
  );
}

function stringIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === 'string'))];
}

function withId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids : [...ids, id];
}

/** Qué sesión toca cada día; nombres y ejercicios no cuentan. */
function weekdaysKey({ days }: Routine): string {
  return JSON.stringify(
    days.filter((day) => day.weekdays?.length).map((day) => [day.id, day.weekdays]),
  );
}

/** La más reciente por `createdAt`; si no hay fechas válidas, la primera. */
function mostRecentId(routines: Routine[]): string | null {
  let best: Routine | null = null;
  for (const r of routines) {
    if (!best || Date.parse(r.createdAt) > Date.parse(best.createdAt)) best = r;
  }
  return best?.id ?? null;
}

export const useRoutinesStore = create<State>((set, get) => {
  const commit = (patch: Partial<Snapshot>) => {
    set(patch);
    const { routines, activeRoutineId, pendingIds, pendingDeleteIds } = get();
    persistSnapshot({ routines, activeRoutineId, pendingIds, pendingDeleteIds });
  };

  return {
  routines: [],
  activeRoutineId: null,
  pendingIds: [],
  pendingDeleteIds: [],

  hydrate: async () => {
    const generation = storageGeneration;
    const raw = await AsyncStorage.getItem(KEY);
    if (generation !== storageGeneration) return;
    let data: Record<string, unknown> | null = null;
    if (raw) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') data = parsed as Record<string, unknown>;
      } catch (error) {
        console.warn('[Routines] Snapshot local ilegible; se ignora.', error);
      }
    }

    const routines: Routine[] = (Array.isArray(data?.routines) ? data.routines : [])
      .filter(isRoutineShape)
      .filter((r: Routine) => r.id !== 'seed-ppl')
      .map(withoutLegacyReasoning)
      .map(withWeekdayList);
    const ids = new Set(routines.map((r) => r.id));
    let activeRoutineId =
      typeof data?.activeRoutineId === 'string' ? data.activeRoutineId : null;
    // Si la activa ya no existe (o era la semilla), se usa la primera o null.
    if (!activeRoutineId || !ids.has(activeRoutineId)) {
      activeRoutineId = routines[0]?.id ?? null;
    }

    let pendingIds: string[];
    if (Array.isArray(data?.pendingIds)) {
      pendingIds = stringIds(data.pendingIds).filter((id) => ids.has(id));
    } else {
      // Formato anterior con `syncPending` booleano. Snapshots aún más viejos
      // no llevan marca: se suben una vez para limpiar lo borrado en el servidor.
      pendingIds = data?.syncPending === false ? [] : [...ids];
    }
    const pendingDeleteIds = stringIds(data?.pendingDeleteIds).filter((id) => !ids.has(id));

    set({ routines, activeRoutineId, pendingIds, pendingDeleteIds });
    // Re-persiste el resultado migrado (sin semilla ni formato antiguo).
    if (data) persistSnapshot({ routines, activeRoutineId, pendingIds, pendingDeleteIds });
  },

  clearAll: async () => {
    storageGeneration += 1;
    set({ routines: [], activeRoutineId: null, pendingIds: [], pendingDeleteIds: [] });
    persistQueue = persistQueue
      .then(() => AsyncStorage.removeItem(KEY))
      .catch((error) => {
        console.warn('[Routines] No se pudo limpiar la rutina local.', error);
      });
    await persistQueue;
  },

  canAddRoutine: () => selectCanAddRoutine(get()),

  upsertRoutine: (r) => {
    const { routines, pendingIds, pendingDeleteIds } = get();
    const previous = routines.find((x) => x.id === r.id);
    const existing = previous !== undefined;
    if (previous && weekdaysKey(previous) !== weekdaysKey(r)) {
      r = { ...r, daysChangedAt: new Date().toISOString() };
      if (!r.days.some((day) => day.weekdays?.length)) {
        r.lastWeekdays = Object.fromEntries(
          previous.days.flatMap((day) => (day.weekdays ? [[day.id, day.weekdays]] : [])),
        );
      }
    }
    if (!existing && routines.length >= MAX_ROUTINES) return { ok: false, reason: 'limit' };
    commit({
      routines: existing ? routines.map((x) => (x.id === r.id ? r : x)) : [...routines, r],
      activeRoutineId: r.id,
      pendingIds: withId(pendingIds, r.id),
      pendingDeleteIds: pendingDeleteIds.filter((id) => id !== r.id),
    });
    return { ok: true, created: !existing };
  },

  restoreRoutines: (list, activeId) => {
    const routines = list.slice(0, MAX_ROUTINES);
    const activeRoutineId =
      activeId && routines.some((r) => r.id === activeId)
        ? activeId
        : (routines[0]?.id ?? null);
    commit({ routines, activeRoutineId, pendingIds: [] });
  },

  markRoutineSynced: (r) => {
    const { routines, pendingIds } = get();
    // Si la rutina cambió (o se borró) durante la subida, sigue pendiente.
    if (!routines.includes(r) || !pendingIds.includes(r.id)) return;
    commit({ pendingIds: pendingIds.filter((id) => id !== r.id) });
  },

  markRoutineDeleted: (id) => {
    const { pendingDeleteIds } = get();
    if (!pendingDeleteIds.includes(id)) return;
    commit({ pendingDeleteIds: pendingDeleteIds.filter((x) => x !== id) });
  },

  removeRoutine: (id) => {
    const { routines, activeRoutineId, pendingIds, pendingDeleteIds } = get();
    if (!routines.some((r) => r.id === id)) return;
    const rest = routines.filter((r) => r.id !== id);
    commit({
      routines: rest,
      activeRoutineId: activeRoutineId === id ? mostRecentId(rest) : activeRoutineId,
      pendingIds: pendingIds.filter((x) => x !== id),
      pendingDeleteIds: withId(pendingDeleteIds, id),
    });
  },

  duplicateRoutine: (id) => {
    const { routines, pendingIds } = get();
    const r = routines.find((x) => x.id === id);
    if (!r || routines.length >= MAX_ROUTINES) return undefined;
    // Ids nuevos también en días y ejercicios: en Supabase son claves primarias.
    const copy: Routine = {
      ...r,
      id: nid(),
      name: `${r.name} (copia)`,
      createdAt: new Date().toISOString(),
      daysChangedAt: undefined,
      lastWeekdays: undefined,
      days: r.days.map((day) => ({
        ...day,
        id: nid(),
        exercises: day.exercises.map((ex) => ({ ...ex, id: nid() })),
      })),
    };
    commit({ routines: [...routines, copy], pendingIds: withId(pendingIds, copy.id) });
    return copy;
  },

  setActiveRoutine: (id) => {
    if (!get().routines.some((r) => r.id === id)) return;
    commit({ activeRoutineId: id });
  },
  };
});
