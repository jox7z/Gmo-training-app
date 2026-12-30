import { useState } from 'react';
import { ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WorkoutResultsModal } from '@/components/WorkoutResultsModal';
import { MonthlyTrainingCalendar } from '@/components/progress/MonthlyTrainingCalendar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useToday } from '@/lib/useToday';
import { useAppStore } from '@/store/app';
import type { Workout } from '@/store/workouts';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWorkoutBarSpace } from '@/components/workout/useWorkoutBarSpace';
import { colors, spacing } from '@/theme/tokens';

/** Todos los entrenos por día: se abre desde el perfil y desde el mapa de Progreso. */
export default function TrainingCalendarScreen() {
  const bottomSpace = useSafeAreaInsets().bottom + useWorkoutBarSpace();
  const today = useToday();
  const unit = useAppStore((state) => state.profile?.unit ?? 'kg');
  const [workout, setWorkout] = useState<Workout | null>(null);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />
      <ScreenHeader title="Tus entrenos" />
      <ScrollView
        contentContainerStyle={{
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
          padding: spacing.lg,
          paddingBottom: bottomSpace + spacing['4xl'],
        }}
      >
        <MonthlyTrainingCalendar today={today} unit={unit} onOpenWorkout={setWorkout} />
      </ScrollView>
      <WorkoutResultsModal visible={workout !== null} workout={workout} onClose={() => setWorkout(null)} />
    </SafeAreaView>
  );
}
