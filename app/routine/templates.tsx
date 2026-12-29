import { useEffect, useMemo, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TrainingModePicker } from '@/components/routines/TrainingModePicker';
import { FlatRow } from '@/components/ui/FlatRow';
import { PosterButton } from '@/components/ui/PosterButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { famousRoutineOptions } from '@/data/routineTemplates';
import { useStoreRoutine } from '@/lib/useStoreRoutine';
import { useAppStore } from '@/store/app';
import type { Routine } from '@/store/routines';
import { colors, spacing } from '@/theme/tokens';

/** Plantillas en dos pasos: cuál, y si va en orden o con días fijos. */
export default function TemplatesModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const storeRoutine = useStoreRoutine();
  const options = useMemo(() => famousRoutineOptions(), []);
  const perWeek = useAppStore((state) => state.profile?.weeklyGoalDays ?? 4);
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [ready, setReady] = useState(true);

  // En el segundo paso, el atrás de Android vuelve a la lista igual que la flecha.
  const choosingMode = routine !== null;
  useEffect(() => {
    if (!choosingMode) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setRoutine(null);
      return true;
    });
    return () => subscription.remove();
  }, [choosingMode]);

  const save = () => {
    // Con el límite, el hook avisa con un toast y nos quedamos en la pantalla.
    if (routine && storeRoutine(routine).ok) router.back();
  };

  return (
    <Screen scroll={false} padded={false}>
      <ScreenHeader
        title={routine ? routine.name : 'Plantillas'}
        subtitle={routine ? routine.days.map((day) => day.name).join(' · ') : 'Elige una; luego la editas a tu gusto'}
        onBack={routine ? () => setRoutine(null) : undefined}
        backAccessibilityLabel={routine ? 'Volver a las plantillas' : undefined}
        border
      />
      <ScrollView
        key={choosingMode ? 'mode' : 'list'}
        contentContainerStyle={{
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing['3xl'],
        }}
      >
        {routine ? (
          <View style={{ paddingTop: spacing.lg }}>
            <TrainingModePicker
              days={routine.days}
              perWeek={perWeek}
              onChange={(days, isReady) => {
                setRoutine({ ...routine, days });
                setReady(isReady);
              }}
            />
          </View>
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
              accessibilityHint="Muestra cómo repartirla antes de guardar"
              onPress={() => {
                setRoutine(option.routine);
                setReady(true);
              }}
            />
          ))
        )}
      </ScrollView>
      {routine ? (
        <View
          style={{
            padding: spacing.lg,
            paddingBottom: insets.bottom + spacing.lg,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <PosterButton title="Guardar rutina" onPress={save} disabled={!ready} />
        </View>
      ) : null}
    </Screen>
  );
}
