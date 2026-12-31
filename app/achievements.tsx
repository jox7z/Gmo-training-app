/**
 * Pantalla de logros — vista completa estilo Duolingo.
 *
 * Agrupa los tracks por categoría y muestra, para cada uno, la medalla con su
 * nivel, una barra de progreso hacia el siguiente hito y la tira de niveles
 * (conseguidos vs. bloqueados). Todo se deriva del historial local.
 */
import { useMemo } from 'react';
import { View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { SectionTitle } from '@/components/ui/PosterTitle';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Icon } from '@/components/Icon';
import { GmoGainsPanel } from '@/components/profile/GmoGainsPanel';
import { AchievementMedal } from '@/components/achievements/AchievementMedal';
import { resolveUserRank } from '@/lib/rankMilestone';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '@/theme/tokens';
import { useWorkoutsStore } from '@/store/workouts';
import { useAppStore } from '@/store/app';
import {
  evaluateAchievements,
  groupByCategory,
  type AchievementProgress,
} from '@/lib/achievements';

export default function AchievementsScreen() {
  const bottomSpace = useSafeAreaInsets().bottom;
  const history = useWorkoutsStore((s) => s.history);
  const weeklyGoalDays = useAppStore((s) => s.profile?.weeklyGoalDays);

  const profile = useAppStore((s) => s.profile);
  const streakWeeks = useAppStore((s) => s.streakWeeks);

  const { groups, totalLevels, unlockedLevels } = useMemo(() => {
    const progress = evaluateAchievements({ history, weeklyGoalDays });
    const groups = groupByCategory(progress);
    const totalLevels = progress.reduce((a, p) => a + p.maxLevel, 0);
    const unlockedLevels = progress.reduce((a, p) => a + p.level, 0);
    return { groups, totalLevels, unlockedLevels };
  }, [history, weeklyGoalDays]);

  const pct = totalLevels > 0 ? Math.round((unlockedLevels / totalLevels) * 100) : 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />

      <ScreenHeader
        title="Logros"
        subtitle="Medallas desbloqueadas con tu historial de entrenos"
        border
        right={
          <Text
            variant="caption"
            tone="secondary"
            weight="bold"
            numeric
            accessibilityLabel={`${unlockedLevels} de ${totalLevels} niveles desbloqueados`}
          >
            {unlockedLevels}/{totalLevels}
          </Text>
        }
      />

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: bottomSpace + spacing['4xl'] }}>
        {/* Resumen global */}
        <Card variant="section" padding="lg">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <Icon name="trophy" size={34} color={colors.primary.DEFAULT} />
            <View style={{ flex: 1 }}>
              <Text weight="bold" style={{ fontSize: 16 }}>
                {pct}% completado
              </Text>
              <Text variant="caption" tone="muted">
                {unlockedLevels} de {totalLevels} niveles conseguidos
              </Text>
            </View>
          </View>
          <ProgressBar value={pct / 100} color={colors.primary.DEFAULT} style={{ marginTop: spacing.md }} />
        </Card>

        {profile ? (
          <GmoGainsPanel
            streakWeeks={streakWeeks}
            rank={resolveUserRank(profile.currentRank, profile.rankPoints)}
          />
        ) : null}

        {groups.map((group) => (
          <View key={group.category} style={{ gap: spacing.md }}>
            <SectionTitle>{group.label}</SectionTitle>
            {group.items.map((item) => (
              <TrackCard key={item.def.id} progress={item} />
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function TrackCard({ progress }: { progress: AchievementProgress }) {
  const { def, value, currentTier, nextTier, progressToNext, level, maxLevel } = progress;
  const color = def.color;
  const unit = def.unit ? ` ${def.unit}` : '';
  const completed = !nextTier;

  return (
    <Card variant="section" padding="lg">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <AchievementMedal icon={def.icon} color={color} level={level} maxLevel={maxLevel} size={60} hideLevel />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Text weight="bold" style={{ flex: 1 }} numberOfLines={1}>
              {def.title}
            </Text>
          </View>
          <Text variant="caption" tone="muted" numberOfLines={1} style={{ marginTop: 2 }}>
            {def.description}
          </Text>

          {/* Valor actual + objetivo */}
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: spacing.sm }}>
            <Text weight="black" numeric style={{ fontSize: 18, color }}>
              {formatValue(value)}{unit}
            </Text>
            {nextTier && (
              <Text variant="caption" tone="muted" numeric>
                de {nextTier.label}
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Un tramo por nivel; el que está en marcha se llena según el avance. */}
      <View
        accessible
        accessibilityLabel={
          nextTier ? `Nivel ${level} de ${maxLevel}. Siguiente: ${nextTier.label}` : 'Todos los niveles conseguidos'
        }
        style={{ gap: spacing.sm, marginTop: spacing.lg }}
      >
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          {def.tiers.map((tier) => (
            <ProgressBar
              key={tier.id}
              value={value >= tier.threshold ? 1 : tier.id === nextTier?.id ? progressToNext : 0}
              color={color}
              style={{ flex: 1 }}
            />
          ))}
        </View>
        <Text variant="caption" tone="muted" numeric>
          {nextTier ? `Nivel ${level} de ${maxLevel}` : 'Completo'}
        </Text>
      </View>
    </Card>
  );
}

function ProgressBar({ value, color, style }: { value: number; color: string; style?: object }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View
      style={[
        { height: 6, borderRadius: radius.pill, backgroundColor: colors.bg.track, overflow: 'hidden' },
        style,
      ]}
    >
      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: color, borderRadius: radius.pill }} />
    </View>
  );
}

function formatValue(n: number): string {
  return n >= 1000 ? n.toLocaleString('es-ES') : String(n);
}
