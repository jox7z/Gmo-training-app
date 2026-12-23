import { useCallback, useState } from 'react';
import { RefreshControl, Share, View, useWindowDimensions } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Icon, type IconName } from '@/components/Icon';
import { StreakProtectorNote } from '@/components/profile/StreakProtectorNote';
import { WeeklyActivityChart } from '@/components/profile/WeeklyActivityChart';
import { WorkoutResultsModal } from '@/components/WorkoutResultsModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Loader } from '@/components/ui/Loader';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import { Stat } from '@/components/ui/Stat';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useTabBarClearance } from '@/components/ui/useTabBarClearance';
import { useProfileCounters } from '@/lib/queries/profile';
import { useToday } from '@/lib/useToday';
import { formatTrainingTime, sessionDayLabel, workoutSeconds } from '@/lib/weeklyActivity';
import { useAppStore, type UserProfile } from '@/store/app';
import { useMainTabsStore } from '@/store/mainTabs';
import { useWorkoutsStore, type Workout } from '@/store/workouts';
import { colors, radius, rankFromPoints, spacing } from '@/theme/tokens';

const COLUMN = { width: '100%', maxWidth: 600, alignSelf: 'center' } as const;

const weeksLabel = (weeks: number) =>
  `${weeks} ${weeks === 1 ? 'semana seguida' : 'semanas seguidas'}`;

const counter = (value: number | undefined) =>
  value === undefined ? '—' : value.toLocaleString('es-ES');

export default function Profile() {
  const router = useRouter();
  const tabBarClearance = useTabBarClearance();
  const toast = useToast();
  const today = useToday();
  const profile = useAppStore((state) => state.profile);
  const streakWeeks = useAppStore((state) => state.streakWeeks);
  const protectorsAvailable = useAppStore((state) => state.protectorsAvailable);
  const requestTab = useMainTabsStore((state) => state.requestTab);
  const history = useWorkoutsStore((state) => state.history);
  const countersQuery = useProfileCounters(profile?.id);

  const [menuVisible, setMenuVisible] = useState(false);
  const [streakVisible, setStreakVisible] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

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

  const openConnections = (type: 'followers' | 'following') =>
    router.push({ pathname: '/profile/connections', params: { type } });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />

      <View
        style={{
          ...COLUMN,
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 52,
          paddingLeft: spacing.lg,
          paddingRight: spacing.sm,
        }}
      >
        <Text tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
          @{profile.username}
        </Text>
        <IconButton
          name="more"
          accessibilityLabel="Más opciones"
          accessibilityHint="Editar o compartir el perfil e ir a ajustes"
          onPress={() => setMenuVisible(true)}
          variant="ghost"
          size="md"
        />
      </View>

      <FlashList<Workout>
        data={history}
        extraData={today}
        keyExtractor={(workout) => workout.id}
        renderItem={({ item }) => (
          <WorkoutRow workout={item} today={today} onPress={setSelectedWorkout} />
        )}
        ListHeaderComponent={
          <View style={{ ...COLUMN, paddingHorizontal: spacing.lg, gap: spacing.xl }}>
            <Identity
              profile={profile}
              streakWeeks={streakWeeks}
              workouts={history.length}
              followers={countersQuery.data?.followers}
              following={countersQuery.data?.following}
              onOpenStreak={() => setStreakVisible(true)}
              onOpenFollowers={() => openConnections('followers')}
              onOpenFollowing={() => openConnections('following')}
            />

            <WeeklyActivityChart history={history} />

            <View style={{ gap: spacing.sm }}>
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Shortcut icon="chart" label="Progreso" onPress={() => requestTab('progress')} />
                <Shortcut icon="trophy" label="Logros" onPress={() => router.push('/achievements')} />
              </View>
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Shortcut
                  icon="calendar"
                  label="Calendario"
                  onPress={() => router.push('/profile/training-calendar')}
                />
                <Shortcut
                  icon="image"
                  label="Publicaciones"
                  onPress={() => router.push('/profile/my-posts')}
                />
              </View>
            </View>

            <Text variant="heading" accessibilityRole="header" style={{ marginBottom: spacing.sm }}>
              Entrenos
            </Text>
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

      <Sheet visible={menuVisible} onClose={() => setMenuVisible(false)} title="Opciones del perfil">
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
        <ProfileMenuAction
          icon="settings"
          title="Ajustes"
          description="Privacidad, unidades y cierre de sesión."
          onPress={() => {
            setMenuVisible(false);
            router.push('/profile/settings');
          }}
        />
      </Sheet>

      <Sheet
        visible={streakVisible}
        onClose={() => setStreakVisible(false)}
        title={streakWeeks > 0 ? weeksLabel(streakWeeks) : 'Tu racha'}
      >
        <StreakProtectorNote protectorsAvailable={protectorsAvailable} />
      </Sheet>

      <WorkoutResultsModal
        visible={!!selectedWorkout}
        workout={selectedWorkout}
        onClose={() => setSelectedWorkout(null)}
      />
    </SafeAreaView>
  );
}

function Identity({
  profile,
  streakWeeks,
  workouts,
  followers,
  following,
  onOpenStreak,
  onOpenFollowers,
  onOpenFollowing,
}: {
  profile: UserProfile;
  streakWeeks: number;
  workouts: number;
  followers?: number;
  following?: number;
  onOpenStreak: () => void;
  onOpenFollowers: () => void;
  onOpenFollowing: () => void;
}) {
  const rank = rankFromPoints(profile.rankPoints);
  const compact = useWindowDimensions().width < 360;

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <Avatar uri={profile.avatarUrl} name={profile.displayName} size={compact ? 64 : 76} borderColor={colors.bg.raised} />
        <View style={{ flex: 1, gap: spacing.sm }}>
          <View>
            <Text variant="headline" weight="black" numberOfLines={2} accessibilityRole="header">
              {profile.displayName}
            </Text>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={`Rango ${rank.label}${streakWeeks > 0 ? `, ${weeksLabel(streakWeeks)}` : ''}`}
              accessibilityHint="Explica la racha y su protector"
              onPress={onOpenStreak}
              hitSlop={spacing.md}
              pressScale={0.98}
              haptic={false}
              style={{ alignSelf: 'flex-start' }}
            >
              <Text variant="caption" tone="secondary">
                <Text variant="caption" weight="bold" style={{ color: rank.color }}>
                  {rank.label}
                </Text>
                {streakWeeks > 0 ? ` · ${weeksLabel(streakWeeks)}` : ''}
              </Text>
            </PressableScale>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: compact ? spacing.sm : spacing.lg, rowGap: spacing.sm }}>
            <Stat label="Entrenos" value={counter(workouts)} size="sm" />
            <Stat label="Seguidores" value={counter(followers)} size="sm" onPress={onOpenFollowers} />
            <Stat label="Siguiendo" value={counter(following)} size="sm" onPress={onOpenFollowing} />
          </View>
        </View>
      </View>
      {profile.bio ? <Text tone="secondary">{profile.bio}</Text> : null}
    </View>
  );
}

function Shortcut({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const compact = useWindowDimensions().width < 360;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      pressScale={0.97}
      haptic={false}
      style={{
        flex: 1,
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: compact ? spacing.sm : spacing.md,
        borderRadius: radius['3xl'],
        backgroundColor: colors.bg.card,
      }}
    >
      <Icon name={icon} size={20} color={colors.text.primary} />
      <Text
        variant={compact ? 'caption' : 'body'}
        weight="semibold"
        numberOfLines={1}
        style={{ flex: 1 }}
      >
        {label}
      </Text>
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
