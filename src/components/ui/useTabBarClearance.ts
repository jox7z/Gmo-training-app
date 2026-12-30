/**
 * Espacio que ocupa la barra de pestañas nativa sobre el contenido de una pestaña.
 *
 * iOS: el contenido pasa por debajo del cristal; hay que reservar la barra más
 * el área de inicio (home indicator).
 * Android: Expo Router ya recorta el contenido por encima de la barra y de la
 * barra de navegación del sistema; no hace falta reservar nada.
 */
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useWorkoutBarSpace } from '@/components/workout/useWorkoutBarSpace';

/** Alto de la barra sin el área segura (UITabBar ≈ 49 pt; Material 3 = 80 dp). */
export const NATIVE_TAB_BAR_HEIGHT = Platform.OS === 'ios' ? 50 : 80;

/** Relleno inferior que necesita el contenido de una pestaña para no quedar tapado. */
export function useTabBarClearance(): number {
  const insets = useSafeAreaInsets();
  // Con un entreno minimizado, su barra tapa un poco más.
  const workoutBar = useWorkoutBarSpace();
  return workoutBar + (Platform.OS === 'ios' ? insets.bottom + NATIVE_TAB_BAR_HEIGHT : 0);
}

/** Borde superior de la barra medido desde el fondo de la pantalla (para capas a pantalla completa). */
export function useTabBarTop(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom + NATIVE_TAB_BAR_HEIGHT + useWorkoutBarSpace();
}
