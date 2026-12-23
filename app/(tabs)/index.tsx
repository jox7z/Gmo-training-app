import { useCallback, useMemo, useState } from 'react';
import { ScrollView, Text as NativeText, View, useWindowDimensions } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { GmoCharacter } from '@/components/GmoCharacter';
import { Icon, type IconName } from '@/components/Icon';
import { StreakProtectorNote } from '@/components/profile/StreakProtectorNote';
import { PosterButton } from '@/components/ui/PosterButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import { useTabBarClearance } from '@/components/ui/useTabBarClearance';
import { gmoGainsForStreak } from '@/lib/gmoScenes';
import { homeToday, homeWeek, streakLabel, type HomeDayStatus } from '@/lib/homeToday';
import { useFeed, type Post } from '@/lib/queries/feed';
import { useUnreadCount } from '@/lib/queries/notifications';
import { useToday } from '@/lib/useToday';
import { useAppStore } from '@/store/app';
import { useMainTabsStore } from '@/store/mainTabs';
import { useRoutinesStore } from '@/store/routines';
import { useWorkoutsStore } from '@/store/workouts';
import { colors, radius, spacing } from '@/theme/tokens';

const GMO_HEIGHT = 248;
const BUTTON_HEIGHT = 68;
const MAX_WIDTH = 600;
const FRIENDS_LIMIT = 3;

const DATE_FORMAT = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric' });

/** "martes, 22" → "Martes 22". */
function dateLabel(date: Date): string {
  const text = DATE_FORMAT.format(date).replace(',', '');
  return text[0].toUpperCase() + text.slice(1);
}

/** La palabra más larga manda: el titular nunca parte una palabra. */
function titleSize(title: string, width: number): number {
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
  return Math.max(26, Math.min(46, Math.floor(width / (longest * 0.82))));
}

/**
 * Inicio — un cartel con lo que toca hoy y GMO presumiendo. Debajo, la racha,
 * la semana y un vistazo a tu gente; las publicaciones viven en Comunidad.
 */
export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const still = useReducedMotion();
  const tabBarClearance = useTabBarClearance();
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth, MAX_WIDTH);

  const profileId = useAppStore((s) => s.profile?.id);
  const streakWeeks = useAppStore((s) => s.streakWeeks);
  const protectorsAvailable = useAppStore((s) => s.protectorsAvailable);
  const [streakOpen, setStreakOpen] = useState(false);
  const daysThisWeek = useAppStore((s) => s.daysThisWeek);
  const weeklyGoalDays = useAppStore((s) => s.profile?.weeklyGoalDays ?? 1);
  const history = useWorkoutsStore((s) => s.history);
  const active = useWorkoutsStore((s) => s.active);
  const routines = useRoutinesStore((s) => s.routines);
  const activeRoutineId = useRoutinesStore((s) => s.activeRoutineId);
  const requestTab = useMainTabsStore((s) => s.requestTab);
  const accessories = useGmoAccessories();
  const { data: unreadCount = 0 } = useUnreadCount();
  const { data: feed } = useFeed();

  const now = useToday();
  const today = useMemo(
    () => homeToday({ active, routines, activeRoutineId, history, now }),
    [active, activeRoutineId, history, now, routines],
  );
  const week = useMemo(
    () =>
      homeWeek(
        routines.find((routine) => routine.id === activeRoutineId) ?? routines[0] ?? null,
        history,
        now,
      ),
    [activeRoutineId, history, now, routines],
  );
  const friends = useMemo(
    () =>
      (feed?.pages[0]?.posts ?? [])
        .filter((post) => post.userId !== profileId)
        .slice(0, FRIENDS_LIMIT),
    [feed, profileId],
  );

  const start = useCallback(() => {
    if (today.kind === 'empty') {
      if (today.routineId) requestTab('routines');
      else router.push('/routine/templates');
      return;
    }
    router.push(
      today.routineId && today.dayId
        ? {
            pathname: '/workout/active',
            params: { routineId: today.routineId, dayId: today.dayId },
          }
        : '/workout/active',
    );
  }, [requestTab, router, today]);

  const fontSize = titleSize(today.title, width - spacing.lg * 2);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg.base }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: tabBarClearance + spacing.xl }}
      >
        <View style={{ backgroundColor: colors.bg.card, paddingTop: insets.top, overflow: 'visible' }}>
          {/* Al estirar hacia abajo, el cartel sigue del mismo color. */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -600,
              left: 0,
              right: 0,
              height: 600,
              backgroundColor: colors.bg.card,
            }}
          />
          <View style={{ width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 48,
                paddingLeft: spacing.lg,
                paddingRight: spacing.xs,
              }}
            >
              <Text weight="bold" style={{ flex: 1, color: colors.text.primary }}>
                {dateLabel(now)}
              </Text>
              <HeaderIcon
                icon="search"
                label="Buscar"
                hint="Abre el buscador de atletas y comunidades"
                onPress={() => router.push('/discover')}
              />
              <HeaderIcon
                icon="bell"
                label={
                  unreadCount > 0
                    ? `Notificaciones, ${unreadCount > 99 ? 'más de 99' : unreadCount} sin leer`
                    : 'Notificaciones'
                }
                hint="Abre tus notificaciones"
                dot={unreadCount > 0}
                onPress={() => router.push('/notifications')}
              />
            </View>

            <Text
              variant="display"
              accessibilityRole="header"
              maxFontSizeMultiplier={1.15}
              style={{
                marginTop: spacing.sm,
                marginHorizontal: spacing.lg,
                color: colors.text.primary,
                fontSize,
                lineHeight: Math.round(fontSize * 1.08),
              }}
            >
              {today.title.slice(0, -today.accent.length)}
              <NativeText style={{ color: colors.primary.DEFAULT }}>{today.accent}</NativeText>
            </Text>

            <View style={{ height: GMO_HEIGHT, overflow: 'hidden' }}>
              <View style={{ position: 'absolute', right: -26, top: spacing.sm }}>
                <GmoCharacter
                  scene={still ? 'gains' : 'homeLoop'}
                  play={focused}
                  gains={gmoGainsForStreak(streakWeeks)}
                  accessories={accessories}
                  size={GMO_HEIGHT}
                />
              </View>
              <Text
                weight="semibold"
                maxFontSizeMultiplier={1.2}
                style={{
                  width: Math.max(104, width - 284),
                  marginTop: spacing.md,
                  marginLeft: spacing.lg,
                  color: colors.text.primary,
                }}
              >
                {today.detail}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={{
            width: '100%',
            maxWidth: MAX_WIDTH,
            alignSelf: 'center',
            paddingHorizontal: spacing.lg,
          }}
        >
          <PosterButton
            title={today.action}
            onPress={start}
            style={{ minHeight: BUTTON_HEIGHT, marginTop: -BUTTON_HEIGHT / 2 }}
          />

          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`${streakLabel(streakWeeks)}. ${daysThisWeek} de ${weeklyGoalDays} días esta semana`}
            accessibilityHint="Explica la racha y su protector"
            onPress={() => setStreakOpen(true)}
            haptic={false}
            pressScale={0.98}
            hitSlop={spacing.sm}
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              columnGap: spacing.md,
              marginTop: spacing.xl,
            }}
          >
            <Text variant="headline" weight="bold" style={{ fontSize: 16, lineHeight: 24 }}>
              {streakLabel(streakWeeks)}
            </Text>
            <Text variant="caption" tone="secondary" numeric>
              {daysThisWeek} de {weeklyGoalDays} {weeklyGoalDays === 1 ? 'día' : 'días'}
            </Text>
          </PressableScale>
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md }}
          >
            {week.map((day) => (
              <DayDot key={day.label} {...day} />
            ))}
          </View>

          <View
            style={{
              marginTop: spacing.xl,
              paddingTop: spacing.sm,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}
          >
            {friends.length > 0 ? (
              friends.map((post) => (
                <FriendRow key={post.id} post={post} onPress={() => requestTab('gmup')} />
              ))
            ) : (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Buscar atletas"
                onPress={() => router.push('/discover')}
                haptic={false}
                pressScale={0.98}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  minHeight: 56,
                }}
              >
                <Icon name="users" size={22} color={colors.text.secondary} />
                <Text tone="secondary" style={{ flex: 1 }}>
                  Aquí saldrá lo que entrena tu gente. Busca a alguien.
                </Text>
                <Icon name="chevron-right" size={18} color={colors.text.muted} />
              </PressableScale>
            )}
          </View>
        </View>
      </ScrollView>

      <Sheet visible={streakOpen} onClose={() => setStreakOpen(false)} title={streakLabel(streakWeeks)}>
        <StreakProtectorNote protectorsAvailable={protectorsAvailable} />
      </Sheet>

      {/* Mantiene legible la hora y la batería al desplazarse. */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top,
          backgroundColor: colors.bg.card,
        }}
      />
    </View>
  );
}

function HeaderIcon({
  icon,
  label,
  hint,
  dot = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  hint: string;
  dot?: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      pressScale={0.92}
      haptic={false}
      style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name={icon} size={22} color={colors.text.primary} />
      {dot ? (
        <View
          style={{
            position: 'absolute',
            top: 10,
            right: 11,
            width: 11,
            height: 11,
            borderRadius: radius.full,
            borderWidth: 2,
            borderColor: colors.bg.card,
            backgroundColor: colors.primary.DEFAULT,
          }}
        />
      ) : null}
    </PressableScale>
  );
}

const DOT_STYLE: Record<HomeDayStatus, { fill: string; border: string; ink: string }> = {
  trained: { fill: colors.primary.DEFAULT, border: colors.primary.DEFAULT, ink: colors.ink },
  today: { fill: colors.text.primary, border: colors.text.primary, ink: colors.ink },
  planned: { fill: 'transparent', border: colors.primary.DEFAULT, ink: colors.text.primary },
  free: { fill: colors.bg.raised, border: colors.bg.raised, ink: colors.text.secondary },
};

function DayDot({ short, status, label }: { short: string; status: HomeDayStatus; label: string }) {
  const tone = DOT_STYLE[status];
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={{
        width: 42,
        height: 42,
        borderRadius: radius.full,
        borderWidth: 2,
        borderColor: tone.border,
        backgroundColor: tone.fill,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text weight="bold" maxFontSizeMultiplier={1.2} style={{ color: tone.ink }}>
        {short}
      </Text>
    </View>
  );
}

function FriendRow({ post, onPress }: { post: Post; onPress: () => void }) {
  const what = post.title ?? post.caption ?? 'Publicó algo nuevo';
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${post.user.displayName}: ${what}`}
      accessibilityHint="Abre las publicaciones en Comunidad"
      onPress={onPress}
      haptic={false}
      pressScale={0.98}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 60 }}
    >
      <Avatar uri={post.user.avatarUrl} name={post.user.displayName} size={40} />
      <View style={{ flex: 1 }}>
        <Text weight="bold" numberOfLines={1}>
          {post.user.displayName}
        </Text>
        <Text variant="caption" tone="secondary" numberOfLines={1}>
          {what}
        </Text>
      </View>
    </PressableScale>
  );
}
