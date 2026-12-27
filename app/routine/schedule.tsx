import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TrainingModePicker } from '@/components/routines/TrainingModePicker';
import { PosterButton } from '@/components/ui/PosterButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useStoreRoutine } from '@/lib/useStoreRoutine';
import { useAppStore } from '@/store/app';
import { useRoutinesStore } from '@/store/routines';
import { colors, spacing } from '@/theme/tokens';

/** Cómo entrenas: las sesiones en orden o en días fijos. */
export default function ScheduleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const storeRoutine = useStoreRoutine();
  const routine = useRoutinesStore((state) => state.routines.find((item) => item.id === id));
  const perWeek = useAppStore((state) => state.profile?.weeklyGoalDays ?? 4);
  const [days, setDays] = useState(routine?.days ?? []);

  const save = () => {
    if (!routine || storeRoutine({ ...routine, days }).ok) router.back();
  };

  return (
    <Screen scroll={false} padded={false}>
      <ScreenHeader title="Cómo entrenas" subtitle={routine?.name} border />
      <ScrollView
        contentContainerStyle={{
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
          padding: spacing.lg,
          paddingBottom: spacing['3xl'],
        }}
      >
        <TrainingModePicker days={days} perWeek={perWeek} onChange={setDays} />
      </ScrollView>
      <View
        style={{
          padding: spacing.lg,
          paddingBottom: insets.bottom + spacing.lg,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        }}
      >
        <PosterButton title="Guardar" onPress={save} />
      </View>
    </Screen>
  );
}
