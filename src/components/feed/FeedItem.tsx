import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, View, Pressable, Image, Modal } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '@/components/ui/Card';
import { useReduceMotion } from '@/components/ui/useReduceMotion';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { ModerationSheet } from '@/components/social/ModerationSheet';
import { BicepIcon } from '@/components/BicepIcon';
import { RankEmblem } from '@/components/RankEmblem';
import { WorkoutShareCard } from '@/components/social/WorkoutShareCard';
import type { SocialLayout } from '@/components/social/SocialStreamColumn';
import { colors, radius, spacing, RANKS, RankId } from '@/theme/tokens';
import type { Post, ReactionKind } from '@/lib/repos/posts';
import { resolveRankMilestone } from '@/lib/rankMilestone';
import {
  parseWorkoutPostMetadata,
} from '@/lib/workoutPostMetadata';
import { formatWeight } from '@/lib/units';
import { useAppStore } from '@/store/app';
import {
  totalReactions,
} from './reactions';

interface Props {
  post: Post;
  layout?: SocialLayout;
  isMine: boolean;
  onToggleReaction: (postId: string, reaction: ReactionKind) => void;
  onDelete: (post: Post) => void;
  onOpenComments: (post: Post) => void;
  onShare: (post: Post) => void;
  onOpenProfile: (post: Post) => void;
}

function rankInfo(id: RankId) {
  return RANKS.find((r) => r.id === id) ?? RANKS[0];
}

function formatRelative(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (diffSec < 60) return 'ahora';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `hace ${diffMin}min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `hace ${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 7) return `hace ${diffD}d`;
  const diffW = Math.floor(diffD / 7);
  if (diffW < 4) return `hace ${diffW}sem`;
  return new Date(iso).toLocaleDateString();
}

/** Acción del post: solo icono y, si hay, su número. El nombre va para lector de pantalla. */
function ActionButton({
  children,
  count,
  color = colors.text.secondary,
  accessibilityLabel,
  selected,
  onPress,
}: {
  children: React.ReactNode;
  count: number;
  color?: string;
  accessibilityLabel: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      pressScale={0.85}
      haptic={false}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        minWidth: 44,
        minHeight: 44,
      }}
    >
      {children}
      {count > 0 ? (
        <Text variant="caption" weight="semibold" style={{ color }} numeric>
          {count}
        </Text>
      ) : null}
    </PressableScale>
  );
}

function ManualBody({ post, layout }: { post: Post; layout: SocialLayout }) {
  if (!post.photoUrl) return null;
  return (
    <View
      style={{
        marginTop: layout === 'stream' ? 0 : spacing.md,
        borderRadius: layout === 'stream' ? 0 : radius.lg,
        overflow: 'hidden',
        backgroundColor: colors.bg.elevated,
      }}
    >
      <Image
        source={{ uri: post.photoUrl }}
        style={{ width: '100%', aspectRatio: 4 / 5 }}
        resizeMode="cover"
      />
    </View>
  );
}

function WorkoutBody({ post, layout }: { post: Post; layout: SocialLayout }) {
  const metadata = useMemo(
    () => parseWorkoutPostMetadata(post.metadata),
    [post.metadata],
  );

  return (
    <View>
      <WorkoutShareCard
        title={post.title ?? 'Entrenamiento'}
        subtitle={post.subtitle}
        metadata={metadata}
        layout={layout}
      />
      {post.photoUrl ? (
        <View
          style={{
            marginTop: spacing.md,
            borderRadius: layout === 'stream' ? 0 : radius.lg,
            overflow: 'hidden',
          }}
        >
          <Image source={{ uri: post.photoUrl }} style={{ width: '100%', aspectRatio: 4 / 5 }} resizeMode="cover" />
        </View>
      ) : null}
    </View>
  );
}

const GOLD = colors.metal.gold.DEFAULT;

export function PrGoldenWrapper({
  children,
  layout = 'contained',
}: {
  children: React.ReactNode;
  layout?: SocialLayout;
}) {
  const glow = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (reduceMotion) {
      glow.setValue(0);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1600, useNativeDriver: false }),
        Animated.timing(glow, { toValue: 0, duration: 1600, useNativeDriver: false }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [glow, reduceMotion]);

  const borderColor = glow.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(255,215,0,0.35)', 'rgba(255,215,0,0.95)'],
  });
  const shadowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.65] });

  return (
    <Animated.View
      style={{
        borderRadius: layout === 'stream' ? 0 : radius.xl,
        borderWidth: layout === 'stream' ? 0 : 1.5,
        borderTopWidth: 1.5,
        borderBottomWidth: 1.5,
        borderColor,
        shadowColor: GOLD,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: layout === 'stream' ? 0 : shadowOpacity,
        shadowRadius: layout === 'stream' ? 0 : 14,
        elevation: layout === 'stream' ? 0 : 10,
      }}
    >
      {children}
    </Animated.View>
  );
}

function PrBody({ post, layout }: { post: Post; layout: SocialLayout }) {
  const unit = useAppStore((state) => state.profile?.unit ?? 'kg');
  const rawWeight = post.metadata?.weightKg ?? post.metadata?.weight_kg;
  const weight =
    typeof rawWeight === 'number' && Number.isFinite(rawWeight) && rawWeight >= 0
      ? rawWeight
      : undefined;
  const reps =
    typeof post.metadata?.reps === 'number' && Number.isFinite(post.metadata.reps)
      ? post.metadata.reps
      : undefined;
  return (
    <View>
      <View style={layout === 'stream' ? { paddingHorizontal: spacing.lg } : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: radius.sm,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255,215,0,0.15)',
            borderWidth: 1,
            borderColor: 'rgba(255,215,0,0.5)',
          }}
        >
          <Icon name="trophy" size={18} color={GOLD} />
        </View>
        <Text variant="label" style={{ color: GOLD }}>Nuevo PR</Text>
      </View>
      <Text variant="title" numberOfLines={2} style={{ marginTop: spacing.sm, flexShrink: 1 }}>{post.title}</Text>
      {(weight !== undefined || reps) && (
        <Text variant="metric" style={{ color: GOLD, marginTop: spacing.xs }}>
          {weight !== undefined
            ? reps ? `${formatWeight(weight, unit)} × ${reps} reps` : formatWeight(weight, unit)
            : reps ? `${reps} reps` : ''}
        </Text>
      )}
      {post.subtitle ? (
        <Text variant="caption" tone="secondary" style={{ marginTop: spacing.xs }}>{post.subtitle}</Text>
      ) : null}
      </View>
      {post.photoUrl ? (
        <View
          style={{
            marginTop: spacing.md,
            borderRadius: layout === 'stream' ? 0 : radius.lg,
            overflow: 'hidden',
          }}
        >
          <Image source={{ uri: post.photoUrl }} style={{ width: '100%', aspectRatio: 4 / 5 }} resizeMode="cover" />
        </View>
      ) : null}
    </View>
  );
}

function RankUpBody({
  post,
  layout,
}: {
  post: Post;
  layout: SocialLayout;
}) {
  const milestone = resolveRankMilestone(post.metadata);
  if (!milestone) {
    return <NeutralRankBody post={post} layout={layout} />;
  }

  const { fromRank, toRank } = milestone;
  const isStream = layout === 'stream';

  return (
    <View
      style={{
        backgroundColor: colors.bg.base,
        borderBottomColor: toRank.color,
        borderBottomWidth: 1,
        borderLeftColor: toRank.color,
        borderLeftWidth: isStream ? 0 : 1,
        borderRadius: isStream ? 0 : radius.lg,
        borderRightColor: toRank.color,
        borderRightWidth: isStream ? 0 : 1,
        borderTopColor: toRank.color,
        borderTopWidth: 1,
        overflow: 'hidden',
      }}
    >
      <LinearGradient
        colors={[colors.bg.elevated, colors.bg.base, colors.bg.elevated]}
        start={{ x: 0, y: 0.2 }}
        end={{ x: 1, y: 0.8 }}
        style={{
          alignItems: 'center',
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.xl,
        }}
      >
        <LinearGradient
          pointerEvents="none"
          colors={toRank.gradient as unknown as [string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: radius.full,
            height: 180,
            opacity: 0.09,
            position: 'absolute',
            top: 32,
            width: 180,
          }}
        />

        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            gap: spacing.sm,
            width: '100%',
          }}
        >
          <View
            pointerEvents="none"
            style={{
              backgroundColor: toRank.color,
              flex: 1,
              height: 1,
              opacity: 0.45,
            }}
          />
          <Text variant="label" weight="bold" style={{ color: toRank.color }}>
            NUEVO RANGO
          </Text>
          <View
            pointerEvents="none"
            style={{
              backgroundColor: toRank.color,
              flex: 1,
              height: 1,
              opacity: 0.45,
            }}
          />
        </View>

        <View
          style={{
            alignItems: 'center',
            height: 136,
            justifyContent: 'center',
            marginTop: spacing.sm,
            width: '100%',
          }}
        >
          <View
            pointerEvents="none"
            style={{
              backgroundColor: toRank.color,
              height: 1,
              left: 0,
              opacity: 0.2,
              position: 'absolute',
              right: 0,
              top: 67,
            }}
          />
          <View
            pointerEvents="none"
            style={{
              borderColor: toRank.color,
              borderRadius: radius.full,
              borderWidth: 1,
              height: 132,
              opacity: 0.18,
              position: 'absolute',
              width: 132,
            }}
          />
          <RankEmblem
            rankId={toRank.id}
            size={112}
            accessibilityLabel={`Promoción de ${fromRank.label} a ${toRank.label}`}
          />
        </View>

        <Text
          variant="eyebrow"
          weight="black"
          style={{ color: toRank.color, textAlign: 'center' }}
        >
          {toRank.label}
        </Text>
        <Text
          variant="heading"
          weight="bold"
          style={{ marginTop: spacing.sm, textAlign: 'center' }}
        >
          {post.title ?? `Nuevo rango ${toRank.label}`}
        </Text>
        <Text
          variant="caption"
          tone="secondary"
          style={{ marginTop: spacing.xs, textAlign: 'center' }}
        >
          {fromRank.label} → {toRank.label}
        </Text>
        {post.subtitle ? (
          <Text
            variant="caption"
            tone="muted"
            style={{ marginTop: spacing.sm, textAlign: 'center' }}
          >
            {post.subtitle}
          </Text>
        ) : null}
      </LinearGradient>
    </View>
  );
}

function NeutralRankBody({
  post,
  layout,
}: {
  post: Post;
  layout: SocialLayout;
}) {
  const isStream = layout === 'stream';

  return (
    <View
      accessible
      accessibilityLabel={`Actualización de rango. ${post.title ?? 'Cambio de rango'}`}
      style={{
        alignItems: 'center',
        backgroundColor: colors.bg.elevated,
        borderBottomColor: colors.border,
        borderBottomWidth: 1,
        borderLeftColor: colors.border,
        borderLeftWidth: isStream ? 0 : 1,
        borderRadius: isStream ? 0 : radius.lg,
        borderRightColor: colors.border,
        borderRightWidth: isStream ? 0 : 1,
        borderTopColor: colors.border,
        borderTopWidth: 1,
        flexDirection: 'row',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xl,
      }}
    >
      <View
        importantForAccessibility="no"
        style={{
          alignItems: 'center',
          backgroundColor: colors.surfaceVeil,
          borderColor: colors.borderStrong,
          borderRadius: radius.sm,
          borderWidth: 1,
          height: 44,
          justifyContent: 'center',
          width: 44,
        }}
      >
        <Icon name="medal" size={22} color={colors.text.muted} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="label" tone="muted">
          ACTUALIZACIÓN DE RANGO
        </Text>
        <Text variant="heading" style={{ marginTop: spacing.xs }}>
          {post.title ?? 'Cambio de rango'}
        </Text>
        {post.subtitle ? (
          <Text
            variant="caption"
            tone="muted"
            style={{ marginTop: spacing.xs }}
          >
            {post.subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function StreakBody({ post }: { post: Post }) {
  const weeks = post.metadata?.weeks ?? post.metadata?.streakWeeks;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: radius.sm,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.primary.muted,
        }}
      >
        <Icon name="fire" size={22} color={colors.primary.DEFAULT} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="heading" tone="accent" numberOfLines={2} style={{ flexShrink: 1 }}>
          {weeks ? `${weeks} semanas seguidas` : post.title}
        </Text>
        {post.subtitle ? (
          <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>{post.subtitle}</Text>
        ) : null}
      </View>
    </View>
  );
}

function AchievementBody({ post }: { post: Post }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: radius.sm,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.primary.muted,
          borderWidth: 1,
          borderColor: colors.primary.DEFAULT,
        }}
      >
        <Icon name="target" size={22} color={colors.primary.DEFAULT} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="label" tone="accent">Logro desbloqueado</Text>
        <Text variant="heading" style={{ marginTop: 2 }}>{post.title}</Text>
        {post.subtitle ? (
          <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>{post.subtitle}</Text>
        ) : null}
      </View>
    </View>
  );
}

function Body({ post, layout }: { post: Post; layout: SocialLayout }) {
  switch (post.type) {
    case 'pr':
      return <PrBody post={post} layout={layout} />;
    case 'rank_up':
      return <RankUpBody post={post} layout={layout} />;
    case 'streak':
      return (
        <View style={layout === 'stream' ? { paddingHorizontal: spacing.lg } : undefined}>
          <StreakBody post={post} />
        </View>
      );
    case 'achievement':
      return (
        <View style={layout === 'stream' ? { paddingHorizontal: spacing.lg } : undefined}>
          <AchievementBody post={post} />
        </View>
      );
    case 'manual':
      return <ManualBody post={post} layout={layout} />;
    case 'workout':
    default:
      return <WorkoutBody post={post} layout={layout} />;
  }
}

function withCount(label: string, count: number): string {
  return count > 0 ? `${label}, ${count}` : label;
}

export function FeedItem({
  post,
  layout = 'contained',
  isMine,
  onToggleReaction,
  onDelete,
  onOpenComments,
  onShare,
  onOpenProfile,
}: Props) {
  const reduceMotion = useReduceMotion();
  const info = useMemo(() => rankInfo(post.user.currentRank), [post.user.currentRank]);
  const relative = useMemo(() => formatRelative(post.createdAt), [post.createdAt]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // ── Reactions ──────────────────────────────────────────────
  // Única reacción: muscle (bíceps). Activa si post.myReactions.muscle === true.
  const isActive = post.myReactions?.muscle === true;

  const handleReactTap = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onToggleReaction(post.id, 'muscle');
  }, [post.id, onToggleReaction]);

  const askDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setMenuOpen(false);
    setConfirmOpen(true);
  };

  const confirmDelete = () => {
    setConfirmOpen(false);
    onDelete(post);
  };

  const reactColor = isActive ? colors.primary.DEFAULT : colors.text.secondary;
  const reactionCount = totalReactions(post.reactions);

  const cardInner = (
    <>
      {/* Header */}
      <View
        style={[
          { flexDirection: 'row', alignItems: 'center' },
          layout === 'stream' && {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.lg,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Abrir perfil de ${post.user.displayName}`}
          onPress={() => onOpenProfile(post)}
          hitSlop={6}
          style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
        >
          <Avatar
            uri={post.user.avatarUrl}
            name={post.user.displayName}
            size={44}
            borderColor={info.color}
          />
          <View style={{ marginLeft: spacing.md, flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Text weight="bold" numberOfLines={1} style={{ flexShrink: 1 }}>
                {post.user.displayName}
              </Text>
            </View>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              @{post.user.username} · {info.label} · {relative}
            </Text>
          </View>
        </Pressable>

        <IconButton
          name="more"
          accessibilityLabel="Más opciones de la publicación"
          accessibilityHint={isMine ? 'Permite eliminarla' : 'Permite denunciar o bloquear'}
          onPress={() => setMenuOpen(true)}
          iconColor={colors.text.muted}
          haptic={false}
        />
      </View>

      {/* Body */}
      <View style={{ marginTop: spacing.lg }}>
        <Body post={post} layout={layout} />
      </View>

      {/* Caption */}
      {post.caption ? (
        <View style={layout === 'stream' ? { paddingHorizontal: spacing.lg } : undefined}>
          <Text variant="body" style={{ marginTop: spacing.md }}>
            {post.caption}
          </Text>
        </View>
      ) : null}

      {/* Acciones: solo iconos */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.lg,
          marginTop: spacing.sm,
          paddingBottom: layout === 'stream' ? spacing.xs : 0,
          paddingHorizontal: layout === 'stream' ? spacing.lg : 0,
        }}
      >
        <ActionButton
          count={reactionCount}
          color={reactColor}
          selected={isActive}
          accessibilityLabel={withCount(
            isActive ? 'Quitar me gusta' : 'Me gusta',
            reactionCount,
          )}
          onPress={handleReactTap}
        >
          <BicepIcon size={24} color={reactColor} filled={isActive} />
        </ActionButton>
        <ActionButton
          count={post.commentCount}
          accessibilityLabel={withCount('Comentar', post.commentCount)}
          onPress={() => onOpenComments(post)}
        >
          <Icon name="chat" size={22} color={colors.text.secondary} />
        </ActionButton>
        <ActionButton
          count={post.shareCount}
          accessibilityLabel={withCount('Compartir', post.shareCount)}
          onPress={() => onShare(post)}
        >
          <Icon name="share" size={22} color={colors.text.secondary} />
        </ActionButton>
      </View>
    </>
  );

  return (
    <Pressable
      accessible={false}
      onLongPress={() => {
        if (!isMine) return;
        askDelete();
      }}
      delayLongPress={350}
      style={[
        {
          marginBottom: layout === 'stream' ? spacing.sm : spacing.md,
        },
        layout === 'stream' && {
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
        },
      ]}
    >
      {post.type === 'pr' ? (
        <PrGoldenWrapper layout={layout}>
          <Card
            variant={layout === 'stream' ? 'stream' : 'default'}
            padding={layout === 'stream' ? 0 : 'lg'}
            style={layout === 'stream' ? { borderTopWidth: 0, borderBottomWidth: 0 } : undefined}
          >
            {cardInner}
          </Card>
        </PrGoldenWrapper>
      ) : (
        <Card
          variant={layout === 'stream' ? 'stream' : 'raised'}
          padding={layout === 'stream' ? 0 : 'lg'}
        >
          {cardInner}
        </Card>
      )}

      {/* Owner menu */}
      <Modal
        transparent
        visible={isMine && menuOpen}
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable
          accessible={false}
          onPress={() => setMenuOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
        >
          <View
            accessibilityViewIsModal
            style={{
              backgroundColor: colors.bg.elevated,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              padding: spacing.lg,
              gap: spacing.sm,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Eliminar publicación"
              onPress={askDelete}
              style={{ minHeight: 44, justifyContent: 'center' }}
            >
              <Text weight="bold" tone="danger">Eliminar publicación</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancelar"
              onPress={() => setMenuOpen(false)}
              style={{ minHeight: 44, justifyContent: 'center' }}
            >
              <Text tone="secondary">Cancelar</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {!isMine ? (
        <ModerationSheet
          target={
            menuOpen
              ? { type: 'post', id: post.id, userId: post.userId, username: post.user.username }
              : null
          }
          onClose={() => setMenuOpen(false)}
        />
      ) : null}

      {/* Confirm delete */}
      <Modal
        transparent
        visible={confirmOpen}
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={() => setConfirmOpen(false)}
      >
        <View
          accessibilityViewIsModal
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.6)',
            justifyContent: 'center',
            padding: spacing.xl,
          }}
        >
          <Card padding="lg">
            <Text variant="heading">¿Eliminar publicación?</Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: spacing.sm }}>
              Esta acción no se puede deshacer.
            </Text>
            <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg }}>
              <Button
                title="Cancelar"
                variant="ghost"
                onPress={() => setConfirmOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Eliminar"
                variant="danger"
                flat
                onPress={confirmDelete}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </Pressable>
  );
}
