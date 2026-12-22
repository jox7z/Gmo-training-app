import { useCallback, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  View,
  ActivityIndicator,
  Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { colors, radius, spacing } from '@/theme/tokens';
import { Text } from '@/components/ui/Text';
import { Card } from '@/components/ui/Card';
import { Avatar } from '@/components/Avatar';
import { Icon, IconName } from '@/components/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { FeedItem } from '@/components/feed/FeedItem';
import { FeedSkeleton } from '@/components/feed/FeedSkeleton';
import {
  SocialStreamColumn,
  type SocialLayout,
} from '@/components/social/SocialStreamColumn';
import { FeedEmptyState, FeedErrorState } from '@/components/feed/FeedEmptyState';
import { CommentSheet } from '@/components/feed/CommentSheet';
import { StaticPullToRefresh } from '@/components/feed/StaticPullToRefresh';
import { useToast } from '@/components/ui/Toast';
import { useAppStore } from '@/store/app';
import { useWorkoutsStore } from '@/store/workouts';
import {
  useFeed,
  useToggleReaction,
  useDeletePost,
  useIncrementShare,
  type Post,
  type ReactionKind,
} from '@/lib/queries/feed';
import { useFeedRealtime } from '@/lib/queries/useFeedRealtime';
import { formatPostShareMessage } from '@/lib/postSharing';
import { useTabBarClearance } from '@/components/ui/useTabBarClearance';

function ComposerAction({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      pressScale={0.94}
      haptic={false}
      style={[
        {
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          paddingVertical: spacing.sm,
          borderRadius: radius.sm,
          backgroundColor: 'transparent',
        },
        disabled && { opacity: 0.5 },
      ]}
    >
      <Icon name={icon} size={16} color={colors.text.primary} />
      <Text variant="caption" weight="semibold">
        {label}
      </Text>
    </PressableScale>
  );
}

function Composer({
  displayName,
  avatarUrl,
  onOpenManual,
  onShareWorkout,
  onShareWorkoutDisabled,
  onSharePR,
  layout = 'contained',
}: {
  displayName: string;
  avatarUrl?: string;
  onOpenManual: () => void;
  onShareWorkout: () => void;
  onShareWorkoutDisabled: boolean;
  onSharePR: () => void;
  layout?: SocialLayout;
}) {
  return (
    <SocialStreamColumn
      layout={layout}
      style={{ marginBottom: layout === 'stream' ? spacing.sm : spacing.md }}
    >
      <Card variant={layout === 'stream' ? 'stream' : 'raised'} padding="lg">
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Crear publicación"
        accessibilityHint="Abre el compositor para compartir una foto o actualización"
        onPress={onOpenManual}
        pressScale={0.98}
        haptic={false}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.lg,
        }}
      >
        <Avatar uri={avatarUrl} name={displayName} size={40} />
        <View
          style={{
            flex: 1,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.md,
            borderRadius: radius.sm,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.bg.elevated,
          }}
        >
          <Text tone="muted">¿Qué lograste hoy?</Text>
        </View>
      </PressableScale>

      <View
        style={{
          flexDirection: 'row',
          marginTop: spacing.md,
          paddingTop: spacing.md,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          gap: spacing.xs,
        }}
      >
        <ComposerAction icon="image" label="Foto" onPress={onOpenManual} />
        <ComposerAction
          icon="dumbbell"
          label="Workout"
          onPress={onShareWorkout}
          disabled={onShareWorkoutDisabled}
        />
        <ComposerAction icon="trophy" label="PR" onPress={onSharePR} />
      </View>
      </Card>
    </SocialStreamColumn>
  );
}

/** Publicaciones de la gente que sigues: primera sección de Comunidad. */
export function SocialFeed() {
  const router = useRouter();
  const tabBarClearance = useTabBarClearance();
  const toast = useToast();
  const profile = useAppStore((s) => s.profile);
  const history = useWorkoutsStore((s) => s.history);

  const feedQuery = useFeed();
  const toggleReaction = useToggleReaction();
  const deletePost = useDeletePost();
  const incrementShare = useIncrementShare();

  useFeedRealtime();

  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const manualRefreshLock = useRef(false);

  const posts: Post[] = useMemo(() => {
    const seen = new Set<string>();
    const out: Post[] = [];
    for (const p of feedQuery.data?.pages.flatMap((pg) => pg.posts) ?? []) {
      if (!seen.has(p.id)) { seen.add(p.id); out.push(p); }
    }
    return out;
  }, [feedQuery.data]);

  // Latest finished workout within 7 days (for composer "share workout" shortcut)
  const recentWorkout = useMemo(() => {
    const candidate = history.find((w) => {
      const end = w.endedAt ?? w.startedAt;
      const age = Date.now() - new Date(end).getTime();
      return !w.isPublished && age >= 0 && age < 7 * 24 * 3600 * 1000;
    });
    return candidate ?? null;
  }, [history]);

  const { refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = feedQuery;

  const onRefresh = useCallback(async () => {
    if (manualRefreshLock.current) return;
    manualRefreshLock.current = true;
    setManualRefreshing(true);
    AccessibilityInfo.announceForAccessibility('Actualizando feed');
    try {
      const result = await refetch();
      if (result.error) throw result.error;
      AccessibilityInfo.announceForAccessibility('Feed actualizado');
    } catch (error) {
      AccessibilityInfo.announceForAccessibility(
        'No se pudo actualizar el feed',
      );
      toast.show({
        message:
          (error as Error)?.message ?? 'No se pudo actualizar el feed',
        tone: 'danger',
      });
      throw error;
    } finally {
      manualRefreshLock.current = false;
      setManualRefreshing(false);
    }
  }, [refetch, toast]);

  const refreshFromButton = useCallback(() => {
    void onRefresh().catch(() => undefined);
  }, [onRefresh]);

  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleToggleReaction = useCallback(
    (postId: string, reaction: ReactionKind) => {
      toggleReaction.mutate(
        { postId, reaction },
        {
          onError: (err) =>
            toast.show({
              message: err?.message ?? 'No se pudo guardar tu reacción',
              tone: 'danger',
            }),
        },
      );
    },
    [toggleReaction, toast],
  );

  const handleDelete = useCallback(
    (post: Post) => {
      deletePost.mutate(post.id, {
        onSuccess: () => toast.show({ message: 'Post eliminado', tone: 'success' }),
        onError: (err) =>
          toast.show({ message: err?.message ?? 'No se pudo eliminar', tone: 'danger' }),
      });
    },
    [deletePost, toast],
  );

  const handleOpenComments = useCallback((post: Post) => {
    setCommentsPost(post);
  }, []);

  const handleShare = useCallback(
    async (post: Post) => {
      const title = post.title ?? 'Mira esto en GMO';
      const message = formatPostShareMessage(post, profile?.unit ?? 'kg');
      try {
        const result = await Share.share({ message, title });
        if (result.action !== Share.dismissedAction) {
          incrementShare.mutate(post.id, {
            onError: () => {
              // Optimistic increment ya se revierte solo en onError del hook.
            },
          });
        }
      } catch (err) {
        toast.show({
          message: (err as Error)?.message ?? 'No se pudo compartir',
          tone: 'danger',
        });
      }
    },
    [incrementShare, profile?.unit, toast],
  );

  const handleOpenProfile = useCallback(
    (post: Post) => {
      router.push({
        pathname: '/profile/[username]',
        params: { username: post.user.username },
      });
    },
    [router],
  );

  const goManualPublish = useCallback(() => router.push('/publish'), [router]);
  const goShareWorkout = useCallback(() => {
    if (!recentWorkout) return;
    router.push({
      pathname: '/publish',
      params: { mode: 'workout' },
    });
  }, [router, recentWorkout]);
  const goSharePR = useCallback(
    () => router.push({ pathname: '/publish', params: { mode: 'pr' } }),
    [router],
  );

  const goDiscover = useCallback(() => router.push('/discover'), [router]);

  const isInitialLoading = feedQuery.isLoading && posts.length === 0;
  const hasError = !!feedQuery.error && posts.length === 0;
  const isEmpty = !isInitialLoading && !hasError && posts.length === 0;

  return (
    <View style={{ flex: 1 }}>
      {isInitialLoading ? (
        <View
          style={{
            flex: 1,
            paddingTop: spacing.lg,
            paddingBottom: tabBarClearance + spacing.xl,
          }}
        >
          <Composer
            displayName={profile?.displayName ?? 'Atleta'}
            avatarUrl={profile?.avatarUrl}
            onOpenManual={goManualPublish}
            onShareWorkout={goShareWorkout}
            onShareWorkoutDisabled={!recentWorkout}
            onSharePR={goSharePR}
            layout="stream"
          />
          <FeedSkeleton count={3} layout="stream" />
        </View>
      ) : hasError ? (
        <View style={{ flex: 1, paddingTop: spacing.lg }}>
          <SocialStreamColumn style={{ paddingHorizontal: spacing.lg }}>
            <FeedErrorState
              message={feedQuery.error?.message}
              onRetry={refreshFromButton}
            />
          </SocialStreamColumn>
        </View>
      ) : (
        <StaticPullToRefresh
          refreshing={manualRefreshing}
          onRefresh={onRefresh}
        >
          {(pullProps) => (
            <FlashList<Post>
              data={posts}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <FeedItem
                  post={item}
                  layout="stream"
                  isMine={item.userId === profile?.id}
                  onToggleReaction={handleToggleReaction}
                  onDelete={handleDelete}
                  onOpenComments={handleOpenComments}
                  onShare={handleShare}
                  onOpenProfile={handleOpenProfile}
                />
              )}
              contentContainerStyle={{
                paddingTop: spacing.lg,
                paddingBottom: tabBarClearance + spacing.xl,
              }}
              ListHeaderComponent={
                <Composer
                  displayName={profile?.displayName ?? 'Atleta'}
                  avatarUrl={profile?.avatarUrl}
                  onOpenManual={goManualPublish}
                  onShareWorkout={goShareWorkout}
                  onShareWorkoutDisabled={!recentWorkout}
                  onSharePR={goSharePR}
                  layout="stream"
                />
              }
              ListEmptyComponent={
                isEmpty ? (
                  <SocialStreamColumn style={{ paddingHorizontal: spacing.lg }}>
                    <FeedEmptyState onDiscover={goDiscover} />
                  </SocialStreamColumn>
                ) : null
              }
              ListFooterComponent={
                isFetchingNextPage ? (
                  <SocialStreamColumn>
                    <View style={{ paddingVertical: spacing.lg, alignItems: 'center' }}>
                      <ActivityIndicator color={colors.primary.DEFAULT} />
                    </View>
                  </SocialStreamColumn>
                ) : null
              }
              {...pullProps}
              onEndReached={onEndReached}
              onEndReachedThreshold={0.5}
              showsVerticalScrollIndicator={false}
            />
          )}
        </StaticPullToRefresh>
      )}

      <CommentSheet
        visible={!!commentsPost}
        postId={commentsPost?.id ?? null}
        postOwnerId={commentsPost?.userId ?? null}
        currentUserId={profile?.id ?? null}
        onClose={() => setCommentsPost(null)}
      />
    </View>
  );
}
