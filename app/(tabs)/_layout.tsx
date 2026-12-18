import { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import PagerView, { type PagerViewOnPageSelectedEvent } from 'react-native-pager-view';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from 'expo-router';
import { colors } from '@/theme/tokens';
import { IdleGmo } from '@/components/IdleGmo';
import { GLASS_TAB_BAR_HEIGHT, GlassTabBar, glassTabBarBottom } from '@/components/GlassTabBar';
import { useMainTabsStore, type MainTabName } from '@/store/mainTabs';

// Screens renderizadas directamente para habilitar PagerView swipe.
// El deep-linking individual a /(tabs)/X se sustituye por el índice del PagerView.
import FeedScreen from './index';
import GmupScreen from './gmup';
import RoutinesScreen from './routines';
import ProgressScreen from './progress';
import ProfileScreen from './profile';

// El orden define el índice del PagerView. Comunidad es la segunda página:
// el hub queda a un swipe de Social.
const TABS: { key: MainTabName; label: string }[] = [
  { key: 'feed',     label: 'Social'    },
  { key: 'gmup',     label: 'Comunidad' },
  { key: 'routines', label: 'Ejercicio' },
  { key: 'progress', label: 'Progreso' },
  { key: 'profile',  label: 'Perfil'   },
];

export default function TabsLayout() {
  const pagerRef = useRef<PagerView>(null);
  const activeIndexRef = useRef(0);
  const tabPressTargetRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const insets = useSafeAreaInsets();
  // Las pestañas siguen montadas debajo de un entrenamiento o un detalle.
  const focused = useIsFocused();
  const requestedTab = useMainTabsStore((state) => state.requestedTab);
  const consumeTabRequest = useMainTabsStore((state) => state.consumeRequest);

  const handlePageSelected = useCallback((e: PagerViewOnPageSelectedEvent) => {
    const i = e.nativeEvent.position;
    const selectedFromTabBar = tabPressTargetRef.current === i;
    const changed = activeIndexRef.current !== i;

    tabPressTargetRef.current = null;
    activeIndexRef.current = i;
    setActiveIndex(i);

    if (changed && !selectedFromTabBar) {
      Haptics.selectionAsync().catch(() => {});
    }
  }, []);

  const handleTabPress = useCallback((i: number) => {
    if (i === activeIndexRef.current) return;
    tabPressTargetRef.current = i;
    activeIndexRef.current = i;
    pagerRef.current?.setPage(i);
    setActiveIndex(i);
  }, []);

  useEffect(() => {
    if (!requestedTab) return;
    const requestedIndex = TABS.findIndex((tab) => tab.key === requestedTab);
    if (requestedIndex >= 0) {
      handleTabPress(requestedIndex);
    }
    consumeTabRequest();
  }, [consumeTabRequest, handleTabPress, requestedTab]);

  return (
    <View style={styles.root}>
      <IdleGmo
        enabled={focused}
        bottom={glassTabBarBottom(insets.bottom) + GLASS_TAB_BAR_HEIGHT}
      >
        <PagerView
          ref={pagerRef}
          style={styles.pager}
          initialPage={0}
          onPageSelected={handlePageSelected}
        >
          <View key="0" style={styles.page}><FeedScreen /></View>
          <View key="1" style={styles.page}><GmupScreen /></View>
          <View key="2" style={styles.page}><RoutinesScreen /></View>
          <View key="3" style={styles.page}><ProgressScreen /></View>
          <View key="4" style={styles.page}><ProfileScreen /></View>
        </PagerView>

        <GlassTabBar
          tabs={TABS}
          activeIndex={activeIndex}
          onTabPress={handleTabPress}
          insetBottom={insets.bottom}
        />
      </IdleGmo>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.base,
  },
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
});
