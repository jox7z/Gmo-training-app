import { useRef, useState } from 'react';
import { View, FlatList, type HostInstance } from 'react-native';
import { GmoCharacter } from '@/components/GmoCharacter';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import { Icon } from '@/components/Icon';
import { RankEmblem } from '@/components/RankEmblem';
import { Sheet } from '@/components/ui/Sheet';
import {
  RANKING_INFO_FASTER,
  RANKING_INFO_NEVER_DROP,
  RANKING_INFO_RANKS_TITLE,
  RANKING_INFO_SECTIONS,
  RANKING_INFO_TITLE,
  rankingInfoRanks,
  type RankingInfoSection,
} from '@/lib/rankingInfo';
import { gmoGainsForStreak, gmoLine } from '@/lib/gmoScenes';
import { useAppStore } from '@/store/app';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { PressableScale } from '@/components/ui/PressableScale';
import { Avatar } from '@/components/Avatar';
import { SocialErrorState } from '@/components/social/SocialErrorState';
import { colors, fontSize, spacing, RANKS, type RankId } from '@/theme/tokens';
import { useGlobalLeaderboard, type GlobalRankEntry } from '@/lib/queries/social';

interface Props {
  /** Espacio extra al final: la barra de pestañas de GMUP tapa el último ítem. */
  bottomInset?: number;
}

function rankInfo(id: RankId) {
  return RANKS.find((r) => r.id === id) ?? RANKS[0];
}

/**
 * Ranking global por puntos.
 *
 * Vivía dentro de `app/discover.tsx`; ahora es la vista "Ranking" del hub
 * GMUP y ya no forma parte del buscador.
 */
export function GlobalRanking({ bottomInset = 0 }: Props) {
  const router = useRouter();
  const [infoOpen, setInfoOpen] = useState(false);
  const infoReturnFocusTarget = useRef<HostInstance | number | null>(null);
  const insets = useSafeAreaInsets();
  const leaderboardQuery = useGlobalLeaderboard(50);
  const entries = leaderboardQuery.data ?? [];
  const hasEntries = entries.length > 0;
  const showBlockingError = leaderboardQuery.isError && !hasEntries;
  const showStaleError = leaderboardQuery.isError && hasEntries;

  return (
    <>
    <FlatList<GlobalRankEntry>
      data={entries}
      keyExtractor={(e) => e.id}
      renderItem={({ item, index }) => (
        <RankingRow
          entry={item}
          position={index + 1}
          onOpen={() =>
            router.push({ pathname: '/profile/[username]', params: { username: item.username } })
          }
        />
      )}
      ListHeaderComponent={
        (
          <View style={{ gap: spacing.sm, marginBottom: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              {hasEntries ? (
                <Text variant="label" tone="secondary" style={{ flex: 1 }}>
                  TOP ATLETAS · POR PUNTOS
                </Text>
              ) : (
                <View style={{ flex: 1 }} />
              )}
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Cómo funciona el ranking"
                accessibilityState={{ expanded: infoOpen }}
                onPress={(event) => {
                  infoReturnFocusTarget.current = event.currentTarget;
                  setInfoOpen(true);
                }}
                haptic={false}
                pressScale={0.92}
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name="info" size={22} color={colors.text.secondary} />
              </PressableScale>
            </View>
            {showStaleError && (
              <SocialErrorState
                compact
                title="No pudimos actualizar el ranking"
                subtitle="Las posiciones mostradas son las últimas que guardamos."
                onRetry={() => void leaderboardQuery.refetch()}
                isRetrying={leaderboardQuery.isFetching}
              />
            )}
          </View>
        )
      }
      contentContainerStyle={{
        padding: spacing.lg,
        paddingBottom: insets.bottom + spacing.lg + bottomInset,
        gap: spacing.sm,
        flexGrow: 1,
        // Columna social: ancho completo en móvil, 600 px centrados en tablet.
        width: '100%',
        maxWidth: 600,
        alignSelf: 'center',
      }}
      ListEmptyComponent={
        leaderboardQuery.isLoading ? (
          <SkeletonRows rows={6} accessibilityLabel="Cargando ranking" />
        ) : showBlockingError ? (
          <SocialErrorState
            title="No pudimos cargar el ranking"
            subtitle="Parece que hay un problema de conexión. Inténtalo de nuevo para ver las posiciones."
            onRetry={() => void leaderboardQuery.refetch()}
            isRetrying={leaderboardQuery.isFetching}
          />
        ) : (
          <EmptyState
            icon="trophy"
            title="Sin ranking todavía"
            description="Cuando los atletas acumulen puntos aparecerán aquí en el top global."
          />
        )
      }
      showsVerticalScrollIndicator={false}
    />
    <RankingInfoSheet
      visible={infoOpen}
      onClose={() => setInfoOpen(false)}
      returnFocusTarget={infoReturnFocusTarget.current}
    />
    </>
  );
}

function RankingInfoSheet({
  visible,
  onClose,
  returnFocusTarget,
}: {
  visible: boolean;
  onClose: () => void;
  returnFocusTarget: HostInstance | number | null;
}) {
  const sections = [...RANKING_INFO_SECTIONS];
  const gains = gmoGainsForStreak(useAppStore((s) => s.streakWeeks));
  const accessories = useGmoAccessories();
  const line = gmoLine('rankingInfo', 0);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={RANKING_INFO_TITLE}
      scroll
      returnFocusTarget={returnFocusTarget}
    >
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={`GMO dice: ${line}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
      >
        {/* Pantalla de lectura: GMO quieto. */}
        <GmoCharacter gains={gains} size={80} play={false} accessories={accessories} />
        <Text weight="semibold" tone="secondary" style={{ flex: 1 }}>{line}</Text>
      </View>

      {sections.map((section) => (
        <InfoBlock key={section.title} section={section} />
      ))}

      <View style={{ gap: spacing.sm }}>
        <Text weight="bold">{RANKING_INFO_RANKS_TITLE}</Text>
        {rankingInfoRanks().map((rank) => (
          <View
            key={rank.id}
            accessible
            accessibilityLabel={`${rank.label}, desde ${rank.min.toLocaleString()} puntos`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 }}
          >
            <RankEmblem rankId={rank.id} size={32} halo={false} accessible={false} />
            <Text weight="semibold" style={{ flex: 1 }}>{rank.label}</Text>
            <Text tone="muted" numeric>{rank.min.toLocaleString()} pts</Text>
          </View>
        ))}
        <Text tone="secondary">{RANKING_INFO_NEVER_DROP}</Text>
      </View>

      <InfoBlock section={RANKING_INFO_FASTER} />
    </Sheet>
  );
}

function InfoBlock({ section }: { section: RankingInfoSection }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Text weight="bold">{section.title}</Text>
      {section.lines.map((line) => (
        <Text key={line} tone="secondary">{line}</Text>
      ))}
    </View>
  );
}

function RankingRow({
  entry,
  position,
  onOpen,
}: {
  entry: GlobalRankEntry;
  position: number;
  onOpen: () => void;
}) {
  const info = rankInfo(entry.currentRank);
  const posColor =
    position === 1 ? colors.metal.gold.DEFAULT
    : position === 2 ? colors.metal.silver.DEFAULT
    : position === 3 ? colors.metal.bronze.DEFAULT
    : colors.text.muted;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Posición ${position}: ${entry.displayName}`}
      accessibilityHint={`${entry.rankPoints.toLocaleString()} puntos. Abre su perfil`}
      accessibilityState={{ selected: entry.isMe }}
      onPress={onOpen}
      pressScale={0.98}
      haptic={false}
    >
      <Card
        padding="md"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          backgroundColor: entry.isMe ? colors.primary.muted : undefined,
        }}
      >
        <Text
          weight="black"
          numeric
          style={{ width: fontSize['2xl'], textAlign: 'center', color: posColor }}
        >
          {position}
        </Text>
        <Avatar uri={entry.avatarUrl} name={entry.displayName} size={42} borderColor={info.color} />
        <View style={{ flex: 1 }}>
          <Text weight="bold" numberOfLines={1}>
            {entry.displayName}{entry.isMe ? ' (tú)' : ''}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>@{entry.username}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text weight="bold" numeric style={{ color: info.color }}>
            {entry.rankPoints.toLocaleString()}
          </Text>
          <Text variant="label" tone="muted" style={{ fontSize: fontSize.xs }}>
            {info.label}
          </Text>
        </View>
      </Card>
    </PressableScale>
  );
}
