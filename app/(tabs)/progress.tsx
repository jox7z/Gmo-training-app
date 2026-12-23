import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { WeightDetailModal } from '@/components/WeightDetailModal';
import { BodyWeightSection } from '@/components/progress/BodyWeightSection';
import { MuscleMilestoneMap } from '@/components/progress/MuscleMilestoneMap';
import { StrengthSection } from '@/components/progress/StrengthSection';
import { TrainingHeatmap } from '@/components/progress/TrainingHeatmap';
import { PosterTitle } from '@/components/ui/PosterTitle';
import { useTabBarClearance } from '@/components/ui/useTabBarClearance';
import { useBodyMeasurements, useBodyTimeline, type BodyPeriod } from '@/lib/queries/body';
import { HEATMAP_WEEKS, buildTrainingHeatmap } from '@/lib/trainingHeatmap';
import { useToday } from '@/lib/useToday';
import { useAppStore } from '@/store/app';
import { useWorkoutsStore } from '@/store/workouts';
import { colors, spacing } from '@/theme/tokens';

/** Responde a "¿estoy mejorando?": días, músculos, fuerza y peso, sin cajas. */
export default function ProgressScreen() {
  const tabBarClearance = useTabBarClearance();
  const router = useRouter();
  const today = useToday();
  const unit = useAppStore((s) => s.profile?.unit ?? 'kg');
  const gender = useAppStore((s) => s.profile?.sex ?? 'male');
  const history = useWorkoutsStore((s) => s.history);

  const [bodyPeriod, setBodyPeriod] = useState<BodyPeriod>('90d');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const measurementsQuery = useBodyMeasurements();
  const timelineQuery = useBodyTimeline(bodyPeriod);

  const heatmap = useMemo(() => buildTrainingHeatmap(history, today), [history, today]);
  const openCalendar = useCallback(() => router.push('/profile/training-calendar'), [router]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: tabBarClearance + spacing.xl,
          gap: spacing['2xl'],
        }}
        refreshControl={
          <RefreshControl
            refreshing={measurementsQuery.isRefetching || timelineQuery.isRefetching}
            onRefresh={() => {
              void measurementsQuery.refetch();
              void timelineQuery.refetch();
            }}
            tintColor={colors.primary.DEFAULT}
          />
        }
      >
        <PosterTitle
          lead="Tu"
          accent="progreso."
          detail={
            heatmap.workouts === 0
              ? 'Tu próximo entreno pinta el primer cuadro.'
              : `${heatmap.workouts} ${heatmap.workouts === 1 ? 'entreno' : 'entrenos'} en ${HEATMAP_WEEKS} semanas`
          }
        />

        <TrainingHeatmap data={heatmap} onPress={openCalendar} />

        <MuscleMilestoneMap history={history} gender={gender} unit={unit} />

        <StrengthSection history={history} unit={unit} />

        <BodyWeightSection
          measurements={measurementsQuery.data ?? []}
          timeline={timelineQuery.data ?? []}
          measurementsLoading={measurementsQuery.isLoading && measurementsQuery.data === undefined}
          timelineLoading={timelineQuery.isLoading && timelineQuery.data === undefined}
          unit={unit}
          period={bodyPeriod}
          onPeriodChange={setBodyPeriod}
          onAdd={() => router.push('/body/new')}
          onOpenDetail={() => setShowDetailModal(true)}
        />
      </ScrollView>

      <WeightDetailModal
        visible={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        unit={unit}
        initialPeriod={bodyPeriod}
      />
    </SafeAreaView>
  );
}
