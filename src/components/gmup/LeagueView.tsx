import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Switch, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { GmoCharacter } from '@/components/GmoCharacter';
import { Icon } from '@/components/Icon';
import { MascotState } from '@/components/MascotState';
import { SocialErrorState } from '@/components/social/SocialErrorState';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FlatRow } from '@/components/ui/FlatRow';
import { PressableScale } from '@/components/ui/PressableScale';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import { gmoGainsForStreak } from '@/lib/gmoScenes';
import { loadSeenRecap, saveSeenRecap, shouldShowRecap } from '@/lib/leagueRecap';
import {
  daysLeftText,
  leagueStanding,
  pointsText,
  recapTitle,
} from '@/lib/leagueText';
import { useMyLastLeagueResult, useMyLeague, useSetLeagueOptOut } from '@/lib/queries/leagues';
import type { League, LeagueMember, LeagueResult } from '@/lib/repos/leagues';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAppStore } from '@/store/app';
import { colors, RANKS, spacing } from '@/theme/tokens';

const VISIBILITY_NOTE = 'Tu grupo ve tu nombre, usuario, foto y puntos de la semana.';

function medalColor(position: number) {
  if (position === 1) return colors.metal.gold.DEFAULT;
  if (position === 2) return colors.metal.silver.DEFAULT;
  if (position === 3) return colors.metal.bronze.DEFAULT;
  return undefined;
}

const PADDED = { padding: spacing.lg } as const;

interface Props {
  /** Espacio extra al final: la barra de pestañas tapa el último ítem. */
  bottomInset?: number;
}

/** Vista "Liga" del hub Comunidad: grupo semanal, resumen del lunes y salida voluntaria. */
export function LeagueView({ bottomInset = 0 }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const confirm = useConfirm();
  const toast = useToast();
  const leagueQuery = useMyLeague();
  const resultQuery = useMyLastLeagueResult();
  const optOutMutation = useSetLeagueOptOut();
  const [refreshing, setRefreshing] = useState(false);
  const [seenRecap, setSeenRecap] = useState<string | null | undefined>(undefined);

  const refetchLeague = leagueQuery.refetch;
  const refetchResult = resultQuery.refetch;
  const refetchAll = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    await Promise.all([
      refetchLeague({ cancelRefetch: false }),
      refetchResult({ cancelRefetch: false }),
    ]);
  }, [refetchLeague, refetchResult]);

  // Al volver de un entreno la inscripción y los puntos ya pueden haber cambiado.
  useFocusEffect(
    useCallback(() => {
      void refetchAll();
    }, [refetchAll]),
  );

  useEffect(() => {
    let mounted = true;
    void loadSeenRecap().then((leagueId) => {
      if (mounted) setSeenRecap(leagueId);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refetchAll();
    } finally {
      setRefreshing(false);
    }
  };

  const changeParticipation = async (participate: boolean) => {
    const accepted = await confirm(
      participate
        ? {
            title: 'Participar en las ligas',
            message: `Con tu primer día de entreno de la semana entrarás en un grupo de hasta 20 personas de tu mismo rango. ${VISIBILITY_NOTE}`,
            confirmLabel: 'Participar',
          }
        : {
            title: 'Salir de las ligas',
            message: `Saldrás de tu grupo actual y no entrarás en nuevos. Al participar, tu grupo ve tu nombre, usuario, foto y puntos de la semana. Tus puntos de rango no cambian.`,
            confirmLabel: 'Salir',
          },
    );
    if (!accepted) return;
    try {
      // `mutateAsync`: el aviso de error llega aunque el usuario cambie de vista.
      await optOutMutation.mutateAsync(!participate);
      await leagueQuery.refetch();
    } catch {
      toast.show({ message: 'No pudimos guardar el cambio. Inténtalo de nuevo.', tone: 'danger' });
    } finally {
      // Sin esto, "reincorporándote" quedaría activo en cada refresco posterior.
      optOutMutation.reset();
    }
  };

  if (!isSupabaseConfigured) {
    return (
      <EmptyState
        icon="trophy"
        title="Las ligas necesitan una cuenta"
        description="Sin conexión con el servidor no hay grupos semanales."
      />
    );
  }

  const data = leagueQuery.data;
  const result = resultQuery.data;
  // Recién reinscrito: el grupo llega con el siguiente refresco.
  const rejoining =
    !!data &&
    !data.optOut &&
    !data.league &&
    optOutMutation.variables === false &&
    (optOutMutation.isPending || leagueQuery.isFetching);

  const rankingRow = (
    <FlatRow
      title="Ranking general"
      accessibilityHint="Abre la clasificación de toda la app y cómo se ganan puntos"
      onPress={() => router.push('/ranking')}
      style={{ marginHorizontal: spacing.lg, marginTop: spacing.md }}
    />
  );

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          tintColor={colors.primary.DEFAULT}
          colors={[colors.primary.DEFAULT]}
        />
      }
      contentContainerStyle={{
        paddingBottom: insets.bottom + spacing.lg + bottomInset,
        flexGrow: 1,
        width: '100%',
        maxWidth: 600,
        alignSelf: 'center',
      }}
    >
      {shouldShowRecap(result, seenRecap) && (
        <RecapCard
          result={result}
          onDismiss={() => {
            setSeenRecap(result.leagueId);
            void saveSeenRecap(result.leagueId);
          }}
        />
      )}

      {leagueQuery.isError && data ? (
        <View style={PADDED}>
          <SocialErrorState
            compact
            title="No pudimos actualizar tu liga"
            subtitle="Los puestos mostrados son los últimos que recibimos."
            onRetry={() => void leagueQuery.refetch()}
            isRetrying={leagueQuery.isFetching}
          />
        </View>
      ) : null}

      {!data ? (
        leagueQuery.isError ? (
          <View style={PADDED}>
            <SocialErrorState
              title="No pudimos cargar tu liga"
              subtitle="Parece que hay un problema de conexión. Inténtalo de nuevo."
              onRetry={() => void leagueQuery.refetch()}
              isRetrying={leagueQuery.isFetching}
            />
          </View>
        ) : (
          <View style={PADDED}>
            <SkeletonRows rows={6} accessibilityLabel="Cargando tu liga" />
          </View>
        )
      ) : data.optOut ? (
        <>
        <EmptyState
          icon="trophy"
          title="Estás fuera de las ligas"
          description="No apareces en ningún grupo abierto. Tus puntos de rango siguen sumando."
        >
          <Button
            title="Volver a las ligas"
            loading={optOutMutation.isPending}
            onPress={() => void changeParticipation(true)}
            fullWidth
            style={{ marginTop: spacing.sm, alignSelf: 'stretch' }}
          />
        </EmptyState>
        {rankingRow}
        </>
      ) : (
        <>
          {rejoining ? (
            <View style={PADDED}>
              <SkeletonRows rows={6} accessibilityLabel="Cargando tu liga" />
            </View>
          ) : data.league ? (
            <LeagueTable league={data.league} showGmo={!leagueQuery.isError} />
          ) : leagueQuery.isError ? null : (
            <MascotState
              title="Entrena esta semana para entrar en tu liga"
              description="Entras con tu primer día de entreno de la semana, en un grupo de tu mismo rango."
              style={{ padding: spacing.lg, paddingVertical: spacing.xl }}
            />
          )}

          {rankingRow}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              marginHorizontal: spacing.lg,
              paddingVertical: spacing.lg,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text weight="semibold">Participar en las ligas</Text>
              <Text variant="caption" tone="secondary">{VISIBILITY_NOTE}</Text>
            </View>
            <Switch
              accessibilityLabel="Participar en las ligas"
              value
              disabled={optOutMutation.isPending}
              onValueChange={(value) => void changeParticipation(value)}
              trackColor={{ false: colors.border, true: colors.primary.DEFAULT }}
              thumbColor={colors.text.primary}
            />
          </View>
        </>
      )}
    </ScrollView>
  );
}

function RecapCard({ result, onDismiss }: { result: LeagueResult; onDismiss: () => void }) {
  const title = recapTitle(result);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text weight="bold">{title}</Text>
        {result.bonusPoints > 0 ? (
          <Text
            weight="bold"
            style={{ color: medalColor(result.position) ?? colors.metal.gold.DEFAULT }}
          >
            +{result.bonusPoints} puntos de podio
          </Text>
        ) : null}
      </View>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Cerrar el resumen de la liga"
        onPress={onDismiss}
        haptic={false}
        pressScale={0.92}
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="close" size={20} color={colors.text.secondary} />
      </PressableScale>
    </View>
  );
}

function LeagueTable({ league, showGmo }: { league: League; showGmo: boolean }) {
  const router = useRouter();
  const gains = gmoGainsForStreak(useAppStore((s) => s.streakWeeks));
  const accessories = useGmoAccessories();
  const rank = RANKS.find((r) => r.id === league.rank) ?? RANKS[0];
  const me = league.members.find((member) => member.isMe);
  const standing = leagueStanding(league.members);
  const when = `Liga ${rank.label} · ${daysLeftText(league.weekEnd)}`;

  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.lg,
        }}
      >
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={[me ? `Vas en el puesto ${me.position}` : null, standing, when]
            .filter(Boolean)
            .join('. ')}
          style={{ flex: 1 }}
        >
          {me ? (
            <Text variant="display" maxFontSizeMultiplier={1.15} style={{ fontSize: 46, lineHeight: 58 }}>
              {me.position}.º
            </Text>
          ) : null}
          {standing ? <Text weight="semibold">{standing}</Text> : null}
          <Text variant="caption" tone="secondary">{when}</Text>
        </View>
        {showGmo ? (
          <GmoCharacter gains={gains} size={96} play={false} accessories={accessories} />
        ) : null}
      </View>

      {league.members.map((member) => (
        <MemberRow
          key={member.userId}
          member={member}
          onOpen={
            member.username
              ? () =>
                  router.push({
                    pathname: '/profile/[username]',
                    params: { username: member.username },
                  })
              : undefined
          }
        />
      ))}
      <Text
        variant="caption"
        tone="muted"
        style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}
      >
        El lunes, los tres primeros suman +50, +30 y +20.
      </Text>
    </View>
  );
}

function MemberRow({ member, onOpen }: { member: LeagueMember; onOpen?: () => void }) {
  const medal = medalColor(member.position);
  const label = [
    `Posición ${member.position}${medal ? ', podio' : ''}`,
    `${member.displayName}${member.isMe ? ' (tú)' : ''}`,
    pointsText(member.weekPoints),
  ].join(': ');

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={onOpen ? 'Abre su perfil' : undefined}
      accessibilityState={{ selected: member.isMe, disabled: !onOpen }}
      disabled={!onOpen}
      onPress={onOpen}
      pressScale={0.98}
      haptic={false}
      style={{
        minHeight: 60,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        backgroundColor: member.isMe ? colors.bg.card : undefined,
      }}
    >
      <Text weight="bold" numeric style={{ minWidth: 24, color: medal ?? colors.text.muted }}>
        {member.position}
      </Text>
      <Avatar
        uri={member.avatarUrl}
        name={member.displayName}
        size={40}
        borderColor={colors.bg.raised}
      />
      <Text weight="semibold" numberOfLines={1} style={{ flex: 1 }}>
        {member.isMe ? 'Tú' : member.displayName}
      </Text>
      <Text weight="semibold" numeric>{member.weekPoints.toLocaleString()}</Text>
    </PressableScale>
  );
}
