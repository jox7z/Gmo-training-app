import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, Share, View, useWindowDimensions } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Icon, type IconName } from '@/components/Icon';
import { RankEmblem } from '@/components/RankEmblem';
import { RankBar } from '@/components/profile/RankBar';
import { WeeklyActivityChart } from '@/components/profile/WeeklyActivityChart';
import { WorkoutResultsModal } from '@/components/WorkoutResultsModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { FlatRow } from '@/components/ui/FlatRow';
import { Loader } from '@/components/ui/Loader';
import { PosterTitle, SectionTitle } from '@/components/ui/PosterTitle';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useTabBarClearance } from '@/components/ui/useTabBarClearance';
import { evaluateAchievements } from '@/lib/achievements';
import { useProfileCounters } from '@/lib/queries/profile';
import { formatPoints, rankProgress } from '@/lib/rankProgress';
import { useToday } from '@/lib/useToday';
import { formatTrainingTime, sessionDayLabel, workoutSeconds } from '@/lib/weeklyActivity';
import { useAppStore, type UserProfile } from '@/store/app';
import { useMainTabsStore } from '@/store/mainTabs';
import { useWorkoutsStore, type Workout } from '@/store/workouts';
import { colors, radius, spacing } from '@/theme/tokens';

const COLUMN = { width: '100%', maxWidth: 600, alignSelf: 'center' } as const;

const PHOTO = 64;

const counter = (value: number | undefined) =>
  value === undefined ? '—' : value.toLocaleString('es-ES');

export default function Profile() {
  const router = useRouter();
  const tabBarClearance = useTabBarClearance();
  const toast = useToast();
  const today = useToday();
  const profile = useAppStore((state) => state.profile);
  const requestTab = useMainTabsStore((state) => state.requestTab);
  const history = useWorkoutsStore((state) => state.history);
  const countersQuery = useProfileCounters(profile?.id);

  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

  const weeklyGoalDays = profile?.weeklyGoalDays;
  const achievements = useMemo(() => {
    const progress = evaluateAchievements({ history, weeklyGoalDays });
    return {
      unlocked: progress.reduce((sum, item) => sum + item.level, 0),
      total: progress.reduce((sum, item) => sum + item.maxLevel, 0),
    };
  }, [history, weeklyGoalDays]);

  const handleShareProfile = useCallback(async () => {
    if (!profile) return;
    try {
      await Share.share({
        message: `Sígueme en Gmo Training: gmo://profile/${profile.username}`,
      });
    } catch (error) {
      toast.show({
        message: (error as Error)?.message ?? 'No se pudo compartir',
        tone: 'danger',
      });
    }
  }, [profile, toast]);

  if (!profile) return <Loader />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />

      <FlashList<Workout>
        data={history}
        extraData={today}
        keyExtractor={(workout) => workout.id}
        renderItem={({ item }) => (
          <WorkoutRow workout={item} today={today} onPress={setSelectedWorkout} />
        )}
        ListHeaderComponent={
          <View
            style={{ ...COLUMN, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.xl }}
          >
            <Identity
              profile={profile}
              followers={countersQuery.data?.followers}
              following={countersQuery.data?.following}
              onOpenMenu={() => setMenuVisible(true)}
              onOpenConnections={(type) =>
                router.push({ pathname: '/profile/connections', params: { type } })
              }
            />

            <WeeklyActivityChart history={history} />

            <View>
              <RankRow points={profile.rankPoints} onPress={() => router.push('/profile/my-rank')} />
              <FlatRow
                title="Logros"
                value={`${achievements.unlocked} de ${achievements.total}`}
                accessibilityHint="Abre tus medallas"
                onPress={() => router.push('/achievements')}
              />
              <FlatRow
                title="Publicaciones"
                accessibilityHint="Abre lo que has publicado"
                onPress={() => router.push('/profile/my-posts')}
              />
              <FlatRow
                title="Ajustes"
                accessibilityHint="Cuenta, unidades, privacidad y cierre de sesión"
                onPress={() => router.push('/profile/settings')}
              />
            </View>

            <SectionTitle style={{ borderBottomWidth: 0, paddingBottom: spacing.sm }}>
              Entrenos
            </SectionTitle>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="dumbbell"
            title="Aún no hay entrenos"
            description="Los que termines aparecerán aquí."
            action={{ label: 'Ir a rutinas', onPress: () => requestTab('routines') }}
          />
        }
        contentContainerStyle={{ paddingBottom: tabBarClearance + spacing.xl }}
        refreshControl={
          <RefreshControl
            refreshing={countersQuery.isRefetching}
            onRefresh={() => void countersQuery.refetch()}
            tintColor={colors.primary.DEFAULT}
          />
        }
        showsVerticalScrollIndicator={false}
      />

      <Sheet visible={menuVisible} onClose={() => setMenuVisible(false)} title={`@${profile.username}`}>
        <ProfileMenuAction
          icon="edit"
          title="Editar perfil"
          description="Foto, nombre y datos personales."
          onPress={() => {
            setMenuVisible(false);
            router.push('/profile/edit');
          }}
        />
        <ProfileMenuAction
          icon="share"
          title="Compartir perfil"
          description="Envía un enlace directo a tu perfil."
          onPress={() => {
            setMenuVisible(false);
            void handleShareProfile();
          }}
        />
      </Sheet>

      <WorkoutResultsModal
        visible={!!selectedWorkout}
        workout={selectedWorkout}
        onClose={() => setSelectedWorkout(null)}
      />
    </SafeAreaView>
  );
}

/** "Carlos Mora" → "Carlos" y "Mora"; con una sola palabra, toda va en color. */
function splitName(name: string): { lead: string; accent: string } {
  const words = name.trim().split(/\s+/);
  return { lead: words.slice(0, -1).join(' '), accent: words[words.length - 1] };
}

function Identity({
  profile,
  followers,
  following,
  onOpenMenu,
  onOpenConnections,
}: {
  profile: UserProfile;
  followers?: number;
  following?: number;
  onOpenMenu: () => void;
  onOpenConnections: (type: 'followers' | 'following') => void;
}) {
  const { width } = useWindowDimensions();
  const name = splitName(profile.displayName);
  // La palabra más larga manda: el nombre nunca se parte a la mitad.
  const longest = Math.max(...profile.displayName.trim().split(/\s+/).map((word) => word.length), 1);
  const room = Math.min(width, 600) - spacing.lg * 3 - PHOTO;
  const size = Math.max(16, Math.min(30, Math.floor(room / (longest * 0.86))));

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg }}>
        <View style={{ flex: 1 }}>
          <PosterTitle lead={name.lead} accent={name.accent} size={size} lines={2} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg }}>
            <Connections
              count={followers}
              one="seguidor"
              many="seguidores"
              onPress={() => onOpenConnections('followers')}
            />
            <Connections
              count={following}
              one="siguiendo"
              many="siguiendo"
              onPress={() => onOpenConnections('following')}
            />
          </View>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Tu foto"
          accessibilityHint="Editar o compartir el perfil"
          onPress={onOpenMenu}
          haptic={false}
          pressScale={0.95}
        >
          <Avatar
            uri={profile.avatarUrl}
            name={profile.displayName}
            size={PHOTO}
            borderColor={colors.bg.raised}
          />
        </PressableScale>
      </View>
      {profile.bio ? <Text tone="secondary">{profile.bio}</Text> : null}
    </View>
  );
}

function Connections({
  count,
  one,
  many,
  onPress,
}: {
  count?: number;
  one: string;
  many: string;
  onPress: () => void;
}) {
  const label = `${counter(count)} ${count === 1 ? one : many}`;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? many : label}
      accessibilityHint="Abre la lista"
      onPress={onPress}
      haptic={false}
      pressScale={0.97}
      style={{ minHeight: 44, justifyContent: 'center' }}
    >
      <Text tone="secondary" numeric>{label}</Text>
    </PressableScale>
  );
}

function RankRow({ points, onPress }: { points: number; onPress: () => void }) {
  const { rank, next, pointsToNext, fraction } = rankProgress(points);
  const remaining = next ? `${formatPoints(pointsToNext)} para ${next.label}` : 'Rango máximo';

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Rango ${rank.label}. ${remaining}`}
      accessibilityHint="Muestra tus puntos y todos los rangos"
      onPress={onPress}
      haptic={false}
      pressScale={0.98}
      style={{
        minHeight: 72,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.border,
      }}
    >
      <RankEmblem rankId={rank.id} size={44} halo={false} accessible={false} />
      <View style={{ flex: 1, gap: 6 }}>
        <Text weight="bold" style={{ color: rank.color }}>{rank.label}</Text>
        <RankBar fraction={fraction} height={4} />
      </View>
      <Text variant="caption" tone="secondary" numeric>{remaining}</Text>
      <Icon name="chevron-right" size={spacing.lg} color={colors.text.muted} />
    </PressableScale>
  );
}

function WorkoutRow({
  workout,
  today,
  onPress,
}: {
  workout: Workout;
  today: Date;
  onPress: (workout: Workout) => void;
}) {
  const sets = workout.exercises.reduce(
    (total, exercise) =>
      total + exercise.sets.filter((set) => set.isCompleted && !set.isWarmup).length,
    0,
  );
  const name = workout.routineName ?? 'Entrenamiento libre';
  const day = sessionDayLabel(workout.startedAt, today);
  const facts = `${formatTrainingTime(workoutSeconds(workout))} · ${sets} ${sets === 1 ? 'serie' : 'series'}`;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${day}, ${facts}`}
      accessibilityHint="Muestra el registro completo de la sesión"
      onPress={() => onPress(workout)}
      pressScale={0.99}
      haptic={false}
      style={{
        ...COLUMN,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        gap: 2,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.md }}>
        <Text weight="bold" numberOfLines={1} style={{ flex: 1 }}>
          {name}
        </Text>
        <Text variant="caption" tone="muted">
          {day}
        </Text>
      </View>
      <Text variant="caption" tone="secondary">
        {facts}
      </Text>
    </PressableScale>
  );
}

function ProfileMenuAction({
  icon,
  title,
  description,
  onPress,
}: {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      onPress={onPress}
      pressScale={0.98}
      haptic={false}
      style={{
        minHeight: 64,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: colors.bg.elevated,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radius.sm,
          backgroundColor: colors.surfaceVeil,
        }}
      >
        <Icon name={icon} size={20} color={colors.text.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text weight="bold">{title}</Text>
        <Text variant="caption" tone="muted">{description}</Text>
      </View>
      <Icon name="chevron-right" size={18} color={colors.text.muted} />
    </PressableScale>
  );
}
