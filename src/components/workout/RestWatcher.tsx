import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';
import * as Haptics from 'expo-haptics';

import { useOpenRest } from '@/components/workout/useOpenRest';
import { runHapticSafely } from '@/lib/haptics';
import { cancelRestEnd, scheduleRestEnd } from '@/lib/restNotification';

/** Si el teléfono estuvo suspendido y despierta más tarde, ya no se celebra. */
const LATE_MS = 3000;

/**
 * Único dueño del final del descanso, en toda la app: el aviso con el teléfono bloqueado y
 * la vibración con la app abierta. Vive fuera de la pantalla de entrenar para que
 * minimizarla no lo apague.
 */
export function RestWatcher() {
  const rest = useOpenRest();
  // Tras la última serie no hay nada a lo que volver.
  const endAt =
    rest?.next && rest.countdown !== undefined ? rest.startedAt + rest.countdown * 1000 : null;
  const exerciseName = rest?.exerciseName;

  useEffect(() => {
    if (endAt === null || endAt <= Date.now()) {
      // Puede quedar uno programado de antes de cerrar la app a la fuerza.
      void cancelRestEnd();
      return;
    }
    void scheduleRestEnd(endAt, `Acabó tu descanso de ${exerciseName}.`);
    const timer = setTimeout(() => {
      if (Date.now() - endAt > LATE_MS) return;
      void runHapticSafely(() =>
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
      );
      AccessibilityInfo.announceForAccessibility('Descanso listo');
    }, endAt - Date.now());
    return () => {
      clearTimeout(timer);
      void cancelRestEnd();
    };
  }, [endAt, exerciseName]);

  return null;
}
