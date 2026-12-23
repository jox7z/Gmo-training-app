import { ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MonthlyTrainingCalendar } from '@/components/progress/MonthlyTrainingCalendar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAppStore } from '@/store/app';
import { useWorkoutsStore } from '@/store/workouts';
import { colors, spacing } from '@/theme/tokens';

/** Mes en grande: se abre desde el mapa de días de Progreso y desde el perfil. */
export default function TrainingCalendarScreen() {
  const history = useWorkoutsStore((state) => state.history);
  const streakWeeks = useAppStore((state) => state.streakWeeks);
  const daysThisWeek = useAppStore((state) => state.daysThisWeek);
  const weeklyGoalDays = useAppStore((state) => state.profile?.weeklyGoalDays ?? 4);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />
      <ScreenHeader title="Días de entreno" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing['4xl'] }}>
        <MonthlyTrainingCalendar
          history={history}
          streakWeeks={streakWeeks}
          daysThisWeek={daysThisWeek}
          weeklyGoalDays={weeklyGoalDays}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
