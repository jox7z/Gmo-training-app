import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useIsFocused, useRouter, useSegments, type Href } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { colors } from '@/theme/tokens';
import { IdleGmo } from '@/components/IdleGmo';
import { useTabBarTop } from '@/components/ui/useTabBarClearance';
import { useWorkoutTab } from '@/components/workout/useWorkoutTab';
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

/**
 * Android: Material 3 como WhatsApp. Pastilla de color tras el icono activo,
 * etiqueta activa clara y en negrita. En iOS el sistema pinta el cristal y la
 * vibración de los iconos; solo se fija el color de acento.
 */
const ANDROID_APPEARANCE = {
  backgroundColor: colors.bg.elevated,
  indicatorColor: colors.primary.muted,
  rippleColor: colors.primary.muted,
  iconColor: { default: colors.text.muted, selected: colors.primary.DEFAULT },
  labelStyle: {
    default: { color: colors.text.muted, fontSize: 12, fontWeight: '500' as const },
    selected: { color: colors.text.primary, fontSize: 12, fontWeight: '700' as const },
  },
  labelVisibilityMode: 'labeled' as const,
  backBehavior: 'initialRoute' as const,
};

export default function TabsLayout() {
  const router = useRouter();
  // El asomo de GMO sale por encima de la barra nativa.
  const tabBarTop = useTabBarTop();
  // Las pestañas siguen montadas debajo de un entrenamiento o un detalle.
  const focused = useIsFocused();
  const workoutTab = useWorkoutTab();
  // Inicio ya tiene a GMO grande: no se asoma otro.
  const onHome = (useSegments() as string[]).length < 2;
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
      <IdleGmo enabled={focused && !onHome} bottom={tabBarTop}>
        <NativeTabs
          minimizeBehavior="onScrollDown"
          tintColor={colors.primary.DEFAULT}
          badgeBackgroundColor={colors.primary.DEFAULT}
          {...(Platform.OS === 'android' ? ANDROID_APPEARANCE : null)}
        >
          <NativeTabs.Trigger name="index">
            <NativeTabs.Trigger.Label>Inicio</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon
              sf={{ default: 'house', selected: 'house.fill' }}
              md="home"
            />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="gmup">
            <NativeTabs.Trigger.Label>Comunidad</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon
              sf={{ default: 'person.2', selected: 'person.2.fill' }}
              md="group"
            />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger
            name="routines"
            // Sin la cuenta: el lector leería solo una hora que cambia.
            accessibilityLabel={workoutTab ? 'Ejercicio, entreno en curso' : undefined}
          >
            {/* Con un entreno minimizado, la propia pestaña lleva la cuenta: nada flota encima. */}
            <NativeTabs.Trigger.Label>{workoutTab ?? 'Ejercicio'}</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon
              sf={workoutTab ? 'timer' : 'dumbbell'}
              md={workoutTab ? 'timer' : 'fitness_center'}
            />
            {/* Vacío es un punto: el sistema no deja teñir una pestaña sin elegir. */}
            <NativeTabs.Trigger.Badge hidden={!workoutTab} />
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
