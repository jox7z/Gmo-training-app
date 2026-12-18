import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { uuidv4 } from '@/lib/ids';

export interface RoutineDayExercise {
  id: string;
  exerciseId: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetRir?: number;
  restSeconds: number;
}

/** 0 = lunes … 6 = domingo. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface RoutineDay {
  id: string;
  name: string;
  notes?: string;
  /** Sin valor: el día no está fijado a la semana. */
  weekday?: Weekday;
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
}

interface State {
  routines: Routine[];
  activeRoutineId: string | null;
  /** Hay cambios locales que aún no llegaron a Supabase. */
  syncPending: boolean;
  hydrate: () => Promise<void>;
  /** Borra las rutinas del dispositivo (usado al eliminar la cuenta). */
  clearAll: () => Promise<void>;
  upsertRoutine: (r: Routine) => void;
  /** Carga la copia remota en un dispositivo sin rutina local. */
  restoreRoutine: (r: Routine) => void;
  /** Ignora la confirmación si la rutina cambió durante la subida. */
  markRoutineSynced: (r: Routine) => void;
  deleteRoutine: (id: string) => void;
  duplicateRoutine: (id: string) => Routine | undefined;
  setActiveRoutine: (id: string) => void;
}

const KEY = 'gmo:routines:v1';
let persistQueue: Promise<void> = Promise.resolve();
let storageGeneration = 0;

function persistSnapshot(
  routines: Routine[],
  activeRoutineId: string | null,
  syncPending: boolean,
) {
  const snapshot = JSON.stringify({ routines, activeRoutineId, syncPending });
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

export const useRoutinesStore = create<State>((set, get) => ({
  routines: [],
  activeRoutineId: null,
  syncPending: false,

  hydrate: async () => {
    const generation = storageGeneration;
    const raw = await AsyncStorage.getItem(KEY);
    if (generation !== storageGeneration) return;
    let routines: Routine[] = [];
    let activeRoutineId: string | null = null;
    let syncPending = false;

    if (raw) {
      const data = JSON.parse(raw);
      routines = (data.routines ?? [])
        .filter((r: Routine) => r.id !== 'seed-ppl')
        .map(withoutLegacyReasoning);
      activeRoutineId = data.activeRoutineId ?? null;
      // Snapshots antiguos no llevan marca: se suben una vez y así se limpian
      // los días y ejercicios eliminados que quedaron en el servidor.
      syncPending = routines.length > 0 && data.syncPending !== false;
    }

    // Migration: if activeRoutineId was seed-ppl or no longer exists, pick first or null
    if (activeRoutineId === 'seed-ppl' || !routines.find((r) => r.id === activeRoutineId)) {
      activeRoutineId = routines.length > 0 ? routines[0].id : null;
    }

    set({ routines, activeRoutineId, syncPending });
    // Re-persist migrated result so seed never reappears
    persistSnapshot(routines, activeRoutineId, syncPending);
  },

  clearAll: async () => {
    storageGeneration += 1;
    set({ routines: [], activeRoutineId: null, syncPending: false });
    persistQueue = persistQueue
      .then(() => AsyncStorage.removeItem(KEY))
      .catch((error) => {
        console.warn('[Routines] No se pudo limpiar la rutina local.', error);
      });
    await persistQueue;
  },

  upsertRoutine: (r) => {
    const existing = get().routines.some((x) => x.id === r.id);
    // Una sola rutina por usuario: una rutina nueva reemplaza a la anterior;
    // editar la existente (mismo id) la actualiza en sitio.
    const routines = existing
      ? get().routines.map((x) => (x.id === r.id ? r : x))
      : [r];
    set({ routines, activeRoutineId: r.id, syncPending: true });
    persistSnapshot(routines, r.id, true);
  },

  restoreRoutine: (r) => {
    set({ routines: [r], activeRoutineId: r.id, syncPending: false });
    persistSnapshot([r], r.id, false);
  },

  markRoutineSynced: (r) => {
    const { routines, activeRoutineId } = get();
    if (!routines.includes(r)) return;
    set({ syncPending: false });
    persistSnapshot(routines, activeRoutineId, false);
  },

  deleteRoutine: (id) => {
    const routines = get().routines.filter((r) => r.id !== id);
    set({ routines });
    persistSnapshot(routines, get().activeRoutineId, get().syncPending);
  },

  duplicateRoutine: (id) => {
    const r = get().routines.find((x) => x.id === id);
    if (!r) return undefined;
    const copy: Routine = { ...r, id: nid(), name: `${r.name} (copia)`, createdAt: new Date().toISOString() };
    set({ routines: [copy, ...get().routines] });
    return copy;
  },

  setActiveRoutine: (id) => {
    set({ activeRoutineId: id });
    persistSnapshot(get().routines, id, get().syncPending);
  },
}));
