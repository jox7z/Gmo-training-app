/**
 * useReduceTransparency — preferencia de "reducir transparencia" del sistema.
 *
 * Devuelve `true` hasta conocer el valor real: el primer fotograma es opaco y
 * nunca muestra cristal a quien lo tiene desactivado. Donde la plataforma no
 * expone la preferencia (web) resuelve a `false`.
 */
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

const SUPPORTED = typeof AccessibilityInfo.isReduceTransparencyEnabled === 'function';

export function useReduceTransparency(): boolean {
  const [reduceTransparency, setReduceTransparency] = useState(SUPPORTED);

  useEffect(() => {
    if (!SUPPORTED) return;
    let mounted = true;

    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((enabled) => {
        if (mounted) setReduceTransparency(enabled);
      })
      .catch(() => {
        if (mounted) setReduceTransparency(false);
      });

    const subscription = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      setReduceTransparency,
    );

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduceTransparency;
}
