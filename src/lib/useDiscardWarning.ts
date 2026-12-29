import { useState } from 'react';
import { Alert, Platform } from 'react-native';
import { usePreventRemove } from 'expo-router';

import { useAppStore } from '@/store/app';

/**
 * Pregunta antes de salir con cambios en una rutina: ✕, atrás de Android y deslizar en
 * iPhone. En web no hay `Alert`. Devuelve la función que deja salir después de guardar.
 */
export function useDiscardWarning(dirty: boolean): () => void {
  // Sin perfil la sesión se cerró: nada debe retener la pantalla ni guardar para otra cuenta.
  const signedIn = useAppStore((state) => state.profile !== null);
  const [leaving, setLeaving] = useState(false);
  const allowLeaving = usePreventRemove(
    dirty && !leaving && signedIn && Platform.OS !== 'web',
    ({ repeat }) => {
      Alert.alert('¿Descartar los cambios?', 'Lo que cambiaste en esta rutina no se ha guardado.', [
        { text: 'Seguir editando', style: 'cancel' },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => {
            setLeaving(true);
            repeat();
          },
        },
      ]);
    },
  );
  return () => {
    setLeaving(true);
    allowLeaving();
  };
}
