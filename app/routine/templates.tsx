import { useEffect, useMemo, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SessionWeekPlanner } from '@/components/routines/SessionWeekPlanner';
import { FlatRow } from '@/components/ui/FlatRow';
import { PosterButton } from '@/components/ui/PosterButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Text } from '@/components/ui/Text';
import { famousRoutineOptions } from '@/data/routineTemplates';
import { useStoreRoutine } from '@/lib/useStoreRoutine';
import type { Routine } from '@/store/routines';
import { colors, spacing } from '@/theme/tokens';

/** Plantillas en dos pasos: cuál, y qué días toca cada sesión. */
export default function TemplatesModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const storeRoutine = useStoreRoutine();
  const options = useMemo(() => famousRoutineOptions(), []);
  const [routine, setRoutine] = useState<Routine | null>(null);

  // En el segundo paso, el atrás de Android vuelve a la lista igual que la flecha.
  const choosingDays = routine !== null;
  useEffect(() => {
    if (!choosingDays) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setRoutine(null);
      return true;
    });
    return () => subscription.remove();
  }, [choosingDays]);

  const planned = routine?.days.reduce((total, day) => total + (day.weekdays?.length ?? 0), 0) ?? 0;

  const save = () => {
    // Con el límite, el hook avisa con un toast y nos quedamos en la pantalla.
    if (routine && storeRoutine(routine).ok) router.back();
  };

  return (
    <Screen scroll={false} padded={false}>
      <ScreenHeader
        title={routine ? routine.name : 'Plantillas'}
        subtitle={routine ? 'Marca uno o varios días por sesión' : 'Elige una; luego marcas tus días'}
        onBack={routine ? () => setRoutine(null) : undefined}
        backAccessibilityLabel={routine ? 'Volver a las plantillas' : undefined}
        border
      />
      <ScrollView
        key={choosingDays ? 'days' : 'list'}
        contentContainerStyle={{
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing['3xl'],
        }}
      >
        {routine ? (
          <>
            <SessionWeekPlanner
              days={routine.days}
              onChange={(days) => setRoutine({ ...routine, days })}
            />
            <Text variant="caption" tone="secondary" style={{ marginTop: spacing.sm }}>
              ¿Quieres algo distinto un día? Guarda y agrégale otro día en Mis rutinas, Editar.
            </Text>
          </>
        ) : (
          options.map((option, index) => (
            <FlatRow
              key={option.routine.id}
              divider={index > 0}
              title={option.label}
              subtitle={
                option.routine.days.length > 1
                  ? option.routine.days.map((day) => day.name).join(' · ')
                  : option.summary
              }
              accessibilityHint="Sigue con los días de la semana"
              onPress={() => setRoutine(option.routine)}
            />
          ))
        )}
      </ScrollView>
      {routine ? (
        <View
          style={{
            gap: spacing.md,
            padding: spacing.lg,
            paddingBottom: insets.bottom + spacing.lg,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <Text tone="secondary" style={{ textAlign: 'center' }}>
            {planned === 0
              ? 'Sin días marcados se alternan en orden'
              : `${planned} ${planned === 1 ? 'día' : 'días'} a la semana`}
          </Text>
          <PosterButton title="Guardar rutina" onPress={save} />
        </View>
      ) : null}
    </Screen>
  );
}
