/**
 * EventCommentSheet
 *
 * UI controlada por props para comentarios de eventos.
 * Misma estructura visual que CommentSheet (posts), pero:
 *  - usa useEventComments / useAddEventComment / useDeleteEventComment
 *  - canDelete = autor ó creador del evento (eventOwnerId)
 * Marco compartido: CommentsModal.
 */
import { useState } from 'react';
import {
  View,
  Pressable,
  TextInput,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Text } from '@/components/ui/Text';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Icon } from '@/components/Icon';
import { colors, radius, spacing, RANKS, type RankId } from '@/theme/tokens';
import {
  useEventComments,
  useAddEventComment,
  useDeleteEventComment,
  type EventComment,
} from '@/lib/queries/events';
import { useToast } from '@/components/ui/Toast';
import { CommentsModal } from '@/components/ui/CommentsModal';
import { IconButton } from '@/components/ui/IconButton';
import { ModerationSheet } from '@/components/social/ModerationSheet';
import { useBlockedUsers } from '@/lib/queries/moderation';
import type { ModerationTarget } from '@/lib/repos/moderation';

interface Props {
  visible: boolean;
  eventId: string | null;
  eventOwnerId: string | null;
  currentUserId: string | null;
  onClose: () => void;
}

const MAX_BODY = 500;

function rankInfo(id: RankId) {
  return RANKS.find((r) => r.id === id) ?? RANKS[0];
}

function formatRelative(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (diffSec < 60) return 'ahora';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h`;
  return `${Math.floor(diffH / 24)}d`;
}

function EventCommentRow({
  comment,
  canDelete,
  onDelete,
  onReport,
}: {
  comment: EventComment;
  canDelete: boolean;
  onDelete: () => void;
  onReport?: () => void;
}) {
  const info = rankInfo(comment.user.currentRank);
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: spacing.md,
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      <Avatar name={comment.user.displayName} size={32} borderColor={info.color} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Text weight="bold" numberOfLines={1} style={{ flexShrink: 1 }}>
            {comment.user.displayName || `@${comment.user.username}`}
          </Text>
          <Badge label={info.label} tone="muted" />
          <Text variant="caption" tone="muted">
            · {formatRelative(comment.createdAt)}
          </Text>
        </View>
        <Text variant="body" style={{ marginTop: 2 }}>
          {comment.body}
        </Text>
      </View>
      {canDelete && (
        <IconButton name="close" size="sm" accessibilityLabel="Borrar comentario" onPress={onDelete} iconColor={colors.text.muted} />
      )}
      {onReport ? (
        <IconButton name="more" size="sm" accessibilityLabel={`Denunciar comentario de ${comment.user.username}`} onPress={onReport} iconColor={colors.text.muted} />
      ) : null}
    </View>
  );
}

export function EventCommentSheet({
  visible,
  eventId,
  eventOwnerId,
  currentUserId,
  onClose,
}: Props) {
  const toast = useToast();
  const [body, setBody] = useState('');
  const [moderated, setModerated] = useState<ModerationTarget | null>(null);

  const commentsQuery = useEventComments(visible ? eventId ?? undefined : undefined);
  const addComment = useAddEventComment();
  const deleteComment = useDeleteEventComment();

  const handleSend = () => {
    const trimmed = body.trim();
    if (!trimmed || !eventId) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const sent = body;
    setBody('');
    addComment.mutate(
      { eventId, body: trimmed },
      {
        onError: (err) => {
          setBody(sent);
          toast.show({
            message: err?.message ?? 'No se pudo enviar el comentario',
            tone: 'danger',
          });
        },
      },
    );
  };

  const handleDelete = (comment: EventComment) => {
    if (!eventId) return;
    deleteComment.mutate(
      { commentId: comment.id, eventId },
      {
        onError: (err) =>
          toast.show({
            message: err?.message ?? 'No se pudo borrar el comentario',
            tone: 'danger',
          }),
      },
    );
  };

  // La RPC de eventos no filtra bloqueos: se ocultan aquí.
  const { data: blocked } = useBlockedUsers();
  const comments = (commentsQuery.data ?? []).filter(
    (comment) => !blocked?.some((user) => user.id === comment.userId),
  );
  const isLoading = commentsQuery.isLoading;
  const remaining = MAX_BODY - body.length;
  const overLimit = remaining < 0;

  return (
    <CommentsModal
      visible={visible}
      onClose={onClose}
      list={
        isLoading ? (
          <View style={{ padding: spacing.xl, alignItems: 'center' }}>
            <ActivityIndicator color={colors.primary.DEFAULT} />
          </View>
        ) : comments.length === 0 ? (
          <View style={{ padding: spacing.xl, alignItems: 'center' }}>
            <Icon name="chat" size={32} color={colors.text.muted} />
            <Text variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
              Sé el primero en comentar
            </Text>
          </View>
        ) : (
          <FlatList<EventComment>
            data={comments}
            keyExtractor={(c) => c.id}
            contentContainerStyle={{ paddingHorizontal: spacing.lg }}
            renderItem={({ item }) => (
              <EventCommentRow
                comment={item}
                canDelete={
                  !!currentUserId &&
                  (item.userId === currentUserId || eventOwnerId === currentUserId)
                }
                onDelete={() => handleDelete(item)}
                onReport={
                  item.userId === currentUserId
                    ? undefined
                    : () =>
                        setModerated({ type: 'user', id: item.userId, userId: item.userId, username: item.user.username, details: `Comentario de evento ${item.id}` })
                }
              />
            )}
            keyboardShouldPersistTaps="handled"
          />
        )
      }
      composer={
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: spacing.sm,
            padding: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <View
            style={{
              flex: 1,
              borderWidth: 1,
              borderColor: overLimit ? colors.danger : colors.border,
              backgroundColor: colors.bg.elevated,
              borderRadius: radius.lg,
              paddingHorizontal: spacing.md,
              paddingVertical: 8,
            }}
          >
            <TextInput
              value={body}
              onChangeText={setBody}
              placeholder="Escribe un comentario…"
              placeholderTextColor={colors.text.muted}
              multiline
              style={{ color: colors.text.primary, fontSize: 15, maxHeight: 100 }}
            />
            {body.length > 0 && (
              <Text
                variant="caption"
                tone={overLimit ? 'danger' : 'muted'}
                numeric
                style={{ alignSelf: 'flex-end' }}
              >
                {remaining}
              </Text>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar comentario"
            onPress={handleSend}
            disabled={!body.trim() || overLimit || addComment.isPending}
            hitSlop={6}
            style={({ pressed }) => [
              {
                width: 44,
                height: 44,
                borderRadius: radius.full,
                backgroundColor:
                  !body.trim() || overLimit ? colors.bg.elevated : colors.action.DEFAULT,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor:
                  !body.trim() || overLimit ? colors.border : colors.action.DEFAULT,
              },
              pressed && { opacity: 0.7 },
            ]}
          >
            {addComment.isPending ? (
              <ActivityIndicator size="small" color={colors.ink} />
            ) : (
              <Icon
                name="send"
                size={16}
                color={!body.trim() || overLimit ? colors.text.muted : colors.ink}
              />
            )}
          </Pressable>
        </View>
      }
    >
      {/* Dentro del Modal: iOS no abre una hoja hermana mientras otra está visible. */}
      <ModerationSheet target={moderated} onClose={() => setModerated(null)} />
    </CommentsModal>
  );
}
