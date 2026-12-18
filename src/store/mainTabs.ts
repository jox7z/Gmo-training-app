import { create } from 'zustand';

export type MainTabName = 'feed' | 'gmup' | 'routines' | 'progress' | 'profile';

interface MainTabsState {
  requestedTab: MainTabName | null;
  requestTab: (tab: MainTabName) => void;
  consumeRequest: () => void;
}

/**
 * Puente efímero para CTAs que viven fuera de las pestañas principales.
 *
 * Quien está fuera pide una pestaña; el layout de `(tabs)` navega a su ruta
 * y consume la petición.
 */
export const useMainTabsStore = create<MainTabsState>((set) => ({
  requestedTab: null,
  requestTab: (requestedTab) => set({ requestedTab }),
  consumeRequest: () => set({ requestedTab: null }),
}));
