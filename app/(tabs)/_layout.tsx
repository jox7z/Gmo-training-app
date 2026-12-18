import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused, useRouter, type Href } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { colors, spacing } from '@/theme/tokens';
import { IdleGmo } from '@/components/IdleGmo';
import { useMainTabsStore, type MainTabName } from '@/store/mainTabs';

/**
 * Navegación principal con la barra de pestañas nativa del sistema.
 *
 * iOS 26+: la barra Liquid Glass de UIKit (flota, se encoge al bajar).
 * iOS anterior: la barra estándar de UIKit. Android: la barra de Material.
 * Cambiar de pestaña es tocar la barra; ya no se desliza entre páginas.
 */

const TAB_ROUTES: Record<MainTabName, Href> = {
  feed: '/(tabs)',
  gmup: '/(tabs)/gmup',
  routines: '/(tabs)/routines',
  progress: '/(tabs)/progress',
  profile: '/(tabs)/profile',
};

/** Alto aproximado de la barra nativa: el asomo de GMO sale por encima. */
const NATIVE_TAB_BAR_HEIGHT = spacing['4xl'];

export default function TabsLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Las pestañas siguen montadas debajo de un entrenamiento o un detalle.
  const focused = useIsFocused();
  const requestedTab = useMainTabsStore((state) => state.requestedTab);
  const consumeTabRequest = useMainTabsStore((state) => state.consumeRequest);

  // CTAs fuera de las pestañas (rutina, ejercicio, perfil) piden una pestaña concreta.
  useEffect(() => {
    if (!requestedTab) return;
    router.navigate(TAB_ROUTES[requestedTab]);
    consumeTabRequest();
  }, [consumeTabRequest, requestedTab, router]);

  return (
    <View style={styles.root}>
      <IdleGmo enabled={focused} bottom={insets.bottom + NATIVE_TAB_BAR_HEIGHT}>
        <NativeTabs
          minimizeBehavior="onScrollDown"
          tintColor={colors.primary.DEFAULT}
          iconColor={{ default: colors.text.muted, selected: colors.primary.DEFAULT }}
          labelStyle={{
            default: { color: colors.text.muted },
            selected: { color: colors.primary.DEFAULT },
          }}
          backgroundColor={colors.bg.elevated}
          indicatorColor={colors.primary.muted}
          rippleColor={colors.primary.muted}
          labelVisibilityMode="labeled"
          backBehavior="initialRoute"
        >
          <NativeTabs.Trigger name="index">
            <NativeTabs.Trigger.Label>Social</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf="globe" md="public" />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="gmup">
            <NativeTabs.Trigger.Label>Comunidad</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon
              sf={{ default: 'person.2', selected: 'person.2.fill' }}
              md="group"
            />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="routines">
            <NativeTabs.Trigger.Label>Ejercicio</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf="dumbbell" md="fitness_center" />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="progress">
            <NativeTabs.Trigger.Label>Progreso</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon
              sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }}
              md="bar_chart"
            />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="profile">
            <NativeTabs.Trigger.Label>Perfil</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon
              sf={{ default: 'person', selected: 'person.fill' }}
              md="person"
            />
          </NativeTabs.Trigger>
        </NativeTabs>
      </IdleGmo>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.base,
  },
});
