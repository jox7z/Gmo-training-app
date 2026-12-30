import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, Share, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CommentSheet } from '@/components/feed/CommentSheet';
import { FeedItem } from '@/components/feed/FeedItem';
import { FeedSkeleton } from '@/components/feed/FeedSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useToast } from '@/components/ui/Toast';
import { formatPostShareMessage } from '@/lib/postSharing';
import {
  useDeletePost,
  useIncrementShare,
  useToggleReaction,
  type Post,
  type ReactionKind,
} from '@/lib/queries/feed';
import { useUserPosts } from '@/lib/queries/social';
import { useAppStore } from '@/store/app';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWorkoutBarSpace } from '@/components/workout/useWorkoutBarSpace';
import { colors, spacing } from '@/theme/tokens';

/**
 * Publicaciones propias. La ruta lleva guion a propósito: los nombres de
 * usuario no lo admiten, así que nunca choca con `/profile/[username]`.
 */
export default function MyPostsScreen() {
  const bottomSpace = useSafeAreaInsets().bottom + useWorkoutBarSpace();
  const router = useRouter();
  const toast = useToast();
  const profile = useAppStore((state) => state.profile);
  const userPostsQuery = useUserPosts(profile?.id);
  const toggleReaction = useToggleReaction();
  const deletePost = useDeletePost();
  const incrementShare = useIncrementShare();
  const [commentsPost, setCommentsPost] = useState<Post | null>(null);

  const userPosts = useMemo(() => {
    const seen = new Set<string>();
    return (userPostsQuery.data?.pages.flatMap((page) => page.posts) ?? []).filter((post) => {
      if (seen.has(post.id)) return false;
      seen.add(post.id);
      return true;
    });
  }, [userPostsQuery.data]);

  const handleToggleReaction = useCallback(
    (postId: string, reaction: ReactionKind) => {
      toggleReaction.mutate(
        { postId, reaction },
        {
          onError: (error) =>
            toast.show({
              message: error.message || 'No se pudo guardar tu reacción',
              tone: 'danger',
            }),
        },
      );
    },
    [toast, toggleReaction],
  );

  const handleDelete = useCallback(
    (post: Post) => {
      deletePost.mutate(post.id, {
        onSuccess: () => {
          if (commentsPost?.id === post.id) setCommentsPost(null);
          toast.show({ message: 'Publicación eliminada', tone: 'success' });
        },
        onError: (error) =>
          toast.show({
            message: error.message || 'No se pudo eliminar la publicación',
            tone: 'danger',
          }),
      });
    },
    [commentsPost?.id, deletePost, toast],
  );

  const handleSharePost = useCallback(
    async (post: Post) => {
      try {
        const result = await Share.share({
          title: post.title ?? 'Mira esto en GMO',
          message: formatPostShareMessage(post, profile?.unit ?? 'kg'),
        });
        if (result.action !== Share.dismissedAction) {
          incrementShare.mutate(post.id);
        }
      } catch (error) {
        toast.show({
          message: (error as Error)?.message ?? 'No se pudo compartir',
          tone: 'danger',
        });
      }
    },
    [incrementShare, profile?.unit, toast],
  );

  if (!profile) return <Loader />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />
      <ScreenHeader title="Publicaciones" />

      <FlashList<Post>
        data={userPosts}
        keyExtractor={(post) => post.id}
        renderItem={({ item }) => (
          <FeedItem
            post={item}
            layout="stream"
            isMine
            onToggleReaction={handleToggleReaction}
            onDelete={handleDelete}
            onOpenComments={setCommentsPost}
            onShare={handleSharePost}
            onOpenProfile={(post) =>
              router.push({
                pathname: '/profile/[username]',
                params: { username: post.user.username },
              })
            }
          />
        )}
        ListEmptyComponent={
          userPostsQuery.isLoading ? (
            <FeedSkeleton count={2} layout="stream" />
          ) : userPostsQuery.isError ? (
            <EmptyState
              icon="close"
              tone="danger"
              title="No se pudieron cargar tus publicaciones"
              description="Revisa tu conexión e inténtalo de nuevo."
              action={{ label: 'Reintentar', onPress: () => void userPostsQuery.refetch() }}
            />
          ) : (
            <EmptyState
              icon="image"
              title="Aún no hay publicaciones"
              description="Comparte un entrenamiento, un logro o una actualización."
              action={{ label: 'Crear publicación', onPress: () => router.push('/publish') }}
            />
          )
        }
        ListFooterComponent={
          userPostsQuery.isFetchingNextPage ? (
            <View style={{ paddingVertical: spacing.lg, alignItems: 'center' }}>
              <ActivityIndicator color={colors.primary.DEFAULT} />
            </View>
          ) : null
        }
        contentContainerStyle={{ paddingBottom: bottomSpace + spacing['3xl'] }}
        refreshControl={
          <RefreshControl
            refreshing={userPostsQuery.isRefetching && !userPostsQuery.isFetchingNextPage}
            onRefresh={() => void userPostsQuery.refetch()}
            tintColor={colors.primary.DEFAULT}
          />
        }
        onEndReached={() => {
          if (userPostsQuery.hasNextPage && !userPostsQuery.isFetchingNextPage) {
            void userPostsQuery.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
      />

      <CommentSheet
        visible={!!commentsPost}
        postId={commentsPost?.id ?? null}
        postOwnerId={commentsPost?.userId ?? null}
        currentUserId={profile.id}
        onClose={() => setCommentsPost(null)}
      />
    </SafeAreaView>
  );
}
