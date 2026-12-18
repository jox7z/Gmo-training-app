/**
 * usePagerScrollHandler — `onPageScroll` de PagerView como worklet.
 *
 * Corre en el hilo de UI: lo que siga al deslizamiento (la burbuja de la
 * barra de pestañas) no espera al hilo de JS. Patrón documentado por
 * react-native-pager-view para Reanimated.
 */
import { useEvent, useHandler } from 'react-native-reanimated';
import type { PagerViewOnPageScrollEventData, PagerViewProps } from 'react-native-pager-view';

type PageScrollHandlers = {
  onPageScroll: (event: PagerViewOnPageScrollEventData) => void;
};

export function usePagerScrollHandler(
  handlers: PageScrollHandlers,
  dependencies?: unknown[],
): PagerViewProps['onPageScroll'] {
  const { doDependenciesDiffer } = useHandler(handlers, dependencies);

  const handler = useEvent<PagerViewOnPageScrollEventData & { eventName: string }>(
    (event) => {
      'worklet';
      if (event.eventName.endsWith('onPageScroll')) {
        handlers.onPageScroll(event);
      }
    },
    ['onPageScroll'],
    doDependenciesDiffer,
  );
  // Reanimated lo enlaza al componente animado; el tipo de PagerView espera un callback de JS.
  return handler as unknown as PagerViewProps['onPageScroll'];
}
