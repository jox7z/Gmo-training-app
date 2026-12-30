import { useMemo, useState, type ReactNode } from 'react';
import { View, FlatList, RefreshControl, Image, useWindowDimensions } from 'react-native';
import { openInstagram } from '@/lib/linking';
import { PressableScale } from '@/components/ui/PressableScale';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { FollowButton } from '@/components/FollowButton';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { RankEmblem } from '@/components/RankEmblem';
import { Loader } from '@/components/ui/Loader';
import { useWorkoutBarSpace } from '@/components/workout/useWorkoutBarSpace';
import { colors, radius, spacing, RANKS, RankId } from '@/theme/tokens';
import { resolveRankMilestone } from '@/lib/rankMilestone';
import {
  useIsFollowing,
  useFollowers,
  useFollowing,
  useUserPosts,
  type Post,
} from '@/lib/queries/feed';
import { useProfileBio } from '@/lib/queries/profile';
import { useSearchUsers } from '@/lib/queries/search';
import { useAppStore } from '@/store/app';
import { IconButton } from '@/components/ui/IconButton';
import { ModerationSheet } from '@/components/social/ModerationSheet';
import { CommentSheet } from '@/components/feed/CommentSheet';

function rankInfo(id: RankId) {
  return RANKS.find((r) => r.id === id) ?? RANKS[0];
}

export default function PublicProfile() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const workoutBar = useWorkoutBarSpace();
  const { width: viewportWidth } = useWindowDimensions();
  const params = useLocalSearchParams<{ username: string }>();
  const username = (params.username ?? '').toLowerCase();
  const me = useAppStore((s) => s.profile);

  // BUG-3: search_users excluye auth.uid(), así que el propio usuario
  // nunca aparece en resultados. Detectar isSelf antes de la query y
  // usar me.id directamente en ese caso.
  const isSelf = !!me && me.username.toLowerCase() === username;

  // Pasar query vacía cuando isSelf → enabled=false (length < 2), no RPC.
  const searchQuery = useSearchUsers(isSelf ? '' : username);
  const matched = useMemo(() => {
    return (searchQuery.data ?? []).find((u) => u.username.toLowerCase() === username) ?? null;
  }, [searchQuery.data, username]);

  const targetUserId = isSelf
    ? me!.id
    : (searchQuery.data ?? []).find((u) => u.username.toLowerCase() === username)?.id;

  // Una vez tenemos el userId, cargamos todo lo que pinta la pantalla.
  const userPostsQuery = useUserPosts(targetUserId);
  const followersQuery = useFollowers(targetUserId);
  const followingQuery = useFollowing(targetUserId);
  const bioQuery = useProfileBio(isSelf ? undefined : targetUserId);
  const bio = isSelf ? me?.bio : bioQuery.data;
  const isFollowingQuery = useIsFollowing(isSelf ? undefined : targetUserId);

  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [moderating, setModerating] = useState(false);

  const userPosts: Post[] = useMemo(
    () => userPostsQuery.data?.pages.flatMap((p) => p.posts) ?? [],
    [userPostsQuery.data],
  );

  const onRefresh = () => {
    if (!isSelf) searchQuery.refetch();
    if (targetUserId) {
      userPostsQuery.refetch();
      followersQuery.refetch();
      followingQuery.refetch();
      if (!isSelf) {
        isFollowingQuery.refetch();
        bioQuery.refetch();
      }
    }
  };

  const onEndReached = () => {
    if (userPostsQuery.hasNextPage && !userPostsQuery.isFetchingNextPage) {
      userPostsQuery.fetchNextPage();
    }
  };

  // Loading state: solo cuando resolvemos por búsqueda (no para propio perfil).
  if (!isSelf && searchQuery.isLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
        <StatusBar style="light" />
        <Header onBack={() => router.back()} title={`@${username}`} />
        <Loader />
      </SafeAreaView>
    );
  }

  // No encontrado (nunca ocurre cuando isSelf porque targetUserId = me.id).
  if (!targetUserId) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
        <StatusBar style="light" />
        <Header onBack={() => router.back()} title={`@${username}`} />
        <View style={{ flex: 1, padding: spacing.lg, justifyContent: 'center' }}>
          <Card padding="xl" style={{ alignItems: 'center' }}>
            <Icon name="users" size={32} color={colors.text.muted} />
            <Text variant="heading" style={{ marginTop: spacing.md }}>
              Perfil no encontrado
            </Text>
            <Text
              variant="caption"
              tone="secondary"
              style={{ marginTop: spacing.xs, textAlign: 'center' }}
            >
              No hay ningún atleta con el username @{username}.
            </Text>
            <Button
              title="Ir a Descubrir"
              variant="secondary"
              onPress={() => router.replace('/discover')}
              style={{ marginTop: spacing.lg }}
              fullWidth
            />
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  // Perfil a mostrar: puede venir de la búsqueda o del store propio.
  const displayProfile = matched ?? {
    id: me!.id,
    username: me!.username,
    displayName: me!.displayName,
    currentRank: me!.currentRank,
    rankPoints: me!.rankPoints,
    followersCount: 0,
    isFollowing: false,
    instagramUsername: me!.instagramUsername ?? null,
    instagramVerified: me!.instagramVerified ?? false,
  };

  const info = rankInfo(displayProfile.currentRank);
  const isFollowingValue = !!isFollowingQuery.data;
  const followersCount = followersQuery.data?.length ?? displayProfile.followersCount;
  const followingCount = followingQuery.data?.length ?? 0;
  const postsCount = userPosts.length;
  const streamWidth = Math.min(viewportWidth, 600);
  const cellSize = (streamWidth - 2) / 3;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />
      <Header
        onBack={() => router.back()}
        title={`@${displayProfile.username}`}
        right={
          isSelf ? undefined : (
            <IconButton
              name="more"
              accessibilityLabel="Opciones del perfil"
              accessibilityHint="Permite denunciar o bloquear"
              onPress={() => setModerating(true)}
            />
          )
        }
      />

      <FlatList<Post>
        style={{ width: '100%', maxWidth: 600, alignSelf: 'center' }}
        data={userPosts}
        keyExtractor={(item) => item.id}
        numColumns={3}
        columnWrapperStyle={{ gap: 1 }}
        contentContainerStyle={{
          paddingTop: spacing.lg,
          paddingBottom: workoutBar + insets.bottom + spacing.lg,
          gap: 1,
        }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: spacing.lg }}>
            <Card padding="lg">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
                <Avatar
                  name={displayProfile.displayName}
                  size={72}
                  borderColor={info.color}
                />
                <View style={{ flex: 1 }}>
                  <Text variant="title">{displayProfile.displayName}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 4 }}>
                    <Badge label={info.label} tone="muted" />
                    <Text variant="caption" tone="muted">
                      @{displayProfile.username}
                    </Text>
                  </View>
                  {!!displayProfile.instagramUsername && (
                    <PressableScale
                      onPress={() => openInstagram(displayProfile.instagramUsername!)}
                      hitSlop={6}
                      pressScale={0.93}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        marginTop: 6,
                        alignSelf: 'flex-start',
                        paddingHorizontal: spacing.sm,
                        paddingVertical: spacing.xs,
                        borderRadius: radius.sm,
                        backgroundColor: 'rgba(225,48,108,0.12)',
                        borderWidth: 1,
                        borderColor: 'rgba(225,48,108,0.4)',
                      }}
                    >
                      <Icon name="instagram" size={12} color={colors.text.secondary} />
                      <Text variant="caption" weight="semibold" style={{ color: colors.text.secondary, fontSize: 11 }}>
                        @{displayProfile.instagramUsername}
                      </Text>
                    </PressableScale>
                  )}
                </View>
              </View>

              {bio ? (
                <Text tone="secondary" style={{ marginTop: spacing.lg }}>{bio}</Text>
              ) : null}

              <View
                style={{
                  flexDirection: 'row',
                  marginTop: spacing.lg,
                  paddingTop: spacing.md,
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                }}
              >
                <PressableScale
                  hitSlop={6}
                  haptic={false}
                  pressScale={0.95}
                  onPress={() =>
                    router.push({
                      pathname: '/profile/connections',
                      params: { username: displayProfile.username, type: 'followers' },
                    })
                  }
                  style={{ flex: 1, alignItems: 'center' }}
                >
                  <Text variant="heading" weight="bold" numeric>{followersCount}</Text>
                  <Text variant="label" tone="muted" style={{ marginTop: 2 }}>SEGUIDORES</Text>
                </PressableScale>
                <PressableScale
                  hitSlop={6}
                  haptic={false}
                  pressScale={0.95}
                  onPress={() =>
                    router.push({
                      pathname: '/profile/connections',
                      params: { username: displayProfile.username, type: 'following' },
                    })
                  }
                  style={{ flex: 1, alignItems: 'center' }}
                >
                  <Text variant="heading" weight="bold" numeric>{followingCount}</Text>
                  <Text variant="label" tone="muted" style={{ marginTop: 2 }}>SIGUIENDO</Text>
                </PressableScale>
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text variant="heading" weight="bold" numeric>{postsCount}</Text>
                  <Text variant="label" tone="muted" style={{ marginTop: 2 }}>POSTS</Text>
                </View>
              </View>

              {!isSelf && (
                <View style={{ marginTop: spacing.lg }}>
                  <FollowButton
                    userId={targetUserId as string}
                    isFollowing={isFollowingValue}
                    size="md"
                  />
                </View>
              )}
            </Card>

            <Text variant="label" tone="secondary" style={{ marginTop: spacing.xl, marginBottom: spacing.md }}>
              Publicaciones
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <PostCell post={item} size={cellSize} onPress={() => setCommentsPost(item)} />
        )}
        ListEmptyComponent={
          userPostsQuery.isLoading ? (
            <View style={{ paddingHorizontal: spacing.lg }}>
              <Card padding="xl" style={{ alignItems: 'center', marginTop: spacing.md }}>
                <Text variant="caption" tone="muted">Cargando publicaciones…</Text>
              </Card>
            </View>
          ) : (
            <View style={{ paddingHorizontal: spacing.lg }}>
              <Card padding="xl" style={{ alignItems: 'center', marginTop: spacing.md }}>
                <Icon name="image" size={32} color={colors.text.muted} />
                <Text variant="caption" tone="muted" style={{ marginTop: spacing.sm, textAlign: 'center' }}>
                  Aún no hay publicaciones.
                </Text>
              </Card>
            </View>
          )
        }
        refreshControl={
          <RefreshControl
            refreshing={userPostsQuery.isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.primary.DEFAULT}
          />
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
      />

      <CommentSheet
        visible={!!commentsPost}
        postId={commentsPost?.id ?? null}
        postOwnerId={commentsPost?.userId ?? null}
        currentUserId={me?.id ?? null}
        onClose={() => setCommentsPost(null)}
      />
      <ModerationSheet
        target={
          moderating
            ? { type: 'user', id: displayProfile.id, userId: displayProfile.id, username: displayProfile.username }
            : null
        }
        onClose={() => setModerating(false)}
        onBlocked={() => router.back()}
      />
    </SafeAreaView>
  );
}

function Header({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <ScreenHeader
      title={title}
      subtitle="Perfil público"
      onBack={onBack}
      right={right}
      border
      style={{ width: '100%', maxWidth: 600, alignSelf: 'center' }}
    />
  );
}

function PostCell({ post, size, onPress }: { post: Post; size: number; onPress: () => void }) {
  const rankMilestone =
    post.type === 'rank_up' ? resolveRankMilestone(post.metadata) : null;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={
        rankMilestone
          ? `Publicación de nuevo rango ${rankMilestone.toRank.label}`
          : post.title ?? post.caption ?? 'Abrir publicación'
      }
      accessibilityHint="Abre la publicación y sus comentarios"
      onPress={onPress}
      pressScale={0.96}
      haptic={false}
      style={{
        width: size,
        height: size,
        overflow: 'hidden',
        backgroundColor: colors.bg.elevated,
      }}
    >
      {post.photoUrl ? (
        <Image source={{ uri: post.photoUrl }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      ) : (
        <View
          style={{
            flex: 1,
            padding: rankMilestone ? spacing.xs : spacing.md,
            justifyContent: rankMilestone ? 'center' : 'space-between',
          }}
        >
          {rankMilestone ? (
            <View style={{ alignItems: 'center', gap: spacing.xs }}>
              <RankEmblem
                rankId={rankMilestone.toRank.id}
                size={Math.min(54, size * 0.44)}
                halo={false}
                accessible={false}
              />
              <Text
                variant="label"
                weight="bold"
                numberOfLines={1}
                maxFontSizeMultiplier={1.25}
                style={{
                  color: rankMilestone.toRank.color,
                  textAlign: 'center',
                }}
              >
                {rankMilestone.toRank.label}
              </Text>
            </View>
          ) : (
            <Icon
              name={
                post.type === 'pr' ? 'trophy'
                : post.type === 'rank_up' ? 'medal'
                : post.type === 'streak' ? 'fire'
                : post.type === 'achievement' ? 'target'
                : 'dumbbell'
              }
              size={20}
              color={
                post.type === 'pr' ? colors.primary.DEFAULT
                : post.type === 'rank_up' ? colors.text.muted
                : post.type === 'streak' ? colors.primary.DEFAULT
                : post.type === 'achievement' ? colors.primary.DEFAULT
                : colors.primary.DEFAULT
              }
            />
          )}
          {!rankMilestone ? (
            <Text variant="caption" weight="semibold" numberOfLines={3}>
              {post.title ?? post.caption ?? ''}
            </Text>
          ) : null}
        </View>
      )}
    </PressableScale>
  );
}
