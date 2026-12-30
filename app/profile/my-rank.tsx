/**
 * Tu rango — emblema, avance, cómo se suman puntos y la escalera completa.
 * Los puntos los da el servidor; aquí solo se muestran.
 */
import { ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { RankEmblem } from '@/components/RankEmblem';
import { RankBar } from '@/components/profile/RankBar';
import { Loader } from '@/components/ui/Loader';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Stat } from '@/components/ui/Stat';
import { Text } from '@/components/ui/Text';
import { RANKING_INFO_NEVER_DROP, RANK_POINT_FACTS } from '@/lib/rankingInfo';
import { formatPoints, rankProgress } from '@/lib/rankProgress';
import { useAppStore } from '@/store/app';
import { useWorkoutBarSpace } from '@/components/workout/useWorkoutBarSpace';
import { RANKS, colors, spacing } from '@/theme/tokens';

export default function MyRankScreen() {
  const insets = useSafeAreaInsets();
  const workoutBar = useWorkoutBarSpace();
  const points = useAppStore((state) => state.profile?.rankPoints);

  if (points === undefined) return <Loader />;

  const { rank, next, pointsToNext, fraction } = rankProgress(points);
  const remaining = next ? `${formatPoints(pointsToNext)} para ${next.label}` : 'Rango máximo';
  const total = `${formatPoints(points)} ${points === 1 ? 'punto' : 'puntos'}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />
      <ScreenHeader title="Tu rango" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
          paddingBottom: workoutBar + insets.bottom + spacing['3xl'],
        }}
      >
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          <View
            accessible
            accessibilityLabel={`${rank.label}. ${total}. ${remaining}`}
            style={{ gap: spacing.md }}
          >
            <RankEmblem rankId={rank.id} size={148} halo={false} accessible={false} style={{ alignSelf: 'center' }} />
            <Text
              variant="display"
              maxFontSizeMultiplier={1.15}
              style={{ color: rank.color, textAlign: 'center' }}
            >
              {rank.label}
            </Text>
            <RankBar fraction={fraction} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: spacing.md }}>
              <Text weight="semibold" numeric>{total}</Text>
              <Text tone="secondary" numeric>{remaining}</Text>
            </View>
          </View>

          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg, marginTop: spacing.xl }}
          >
            {RANK_POINT_FACTS.map((fact) => (
              <Stat key={fact.label} label={fact.label} value={`+${fact.points}`} size="md" />
            ))}
          </View>
        </View>

        <View
          style={{
            marginTop: spacing.xl,
            paddingTop: spacing.sm,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          {RANKS.map((item) => {
            const current = item.id === rank.id;
            const reached = points >= item.min;
            const status = current ? 'Estás aquí' : reached ? 'Conseguido' : formatPoints(item.min);
            return (
              <View
                key={item.id}
                accessible
                accessibilityLabel={`${item.label}, ${reached ? status : `desde ${status} puntos`}`}
                style={{
                  minHeight: 60,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  paddingHorizontal: spacing.lg,
                  backgroundColor: current ? colors.bg.card : undefined,
                }}
              >
                <RankEmblem
                  rankId={item.id}
                  size={40}
                  halo={false}
                  accessible={false}
                  style={reached ? undefined : { opacity: 0.45 }}
                />
                <Text weight="semibold" tone={reached ? 'primary' : 'muted'} style={{ flex: 1 }}>
                  {item.label}
                </Text>
                <Text tone={reached ? 'secondary' : 'muted'} numeric>{status}</Text>
              </View>
            );
          })}
        </View>

        <Text
          variant="caption"
          tone="secondary"
          style={{ paddingHorizontal: spacing.lg, marginTop: spacing.lg }}
        >
          {RANKING_INFO_NEVER_DROP}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
