import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Switch, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { GmoCharacter } from '@/components/GmoCharacter';
import { Icon } from '@/components/Icon';
import { MascotState } from '@/components/MascotState';
import { RankEmblem } from '@/components/RankEmblem';
import { SocialErrorState } from '@/components/social/SocialErrorState';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/PressableScale';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { gmoGainsForStreak } from '@/lib/gmoScenes';
import { loadSeenRecap, saveSeenRecap, shouldShowRecap } from '@/lib/leagueRecap';
import {
  closesAtText,
  leagueGmoLine,
  pointsText,
  recapTitle,
  weekRangeText,
} from '@/lib/leagueText';
import { useMyLastLeagueResult, useMyLeague, useSetLeagueOptOut } from '@/lib/queries/leagues';
import type { League, LeagueMember, LeagueResult } from '@/lib/repos/leagues';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAppStore } from '@/store/app';
import { colors, fontSize, RANKS, spacing } from '@/theme/tokens';

const VISIBILITY_NOTE = 'Tu grupo ve tu nombre, usuario, foto y puntos de la semana.';

function medalColor(position: number) {
  if (position === 1) return colors.metal.gold.DEFAULT;
  if (position === 2) return colors.metal.silver.DEFAULT;
  if (position === 3) return colors.metal.bronze.DEFAULT;
  return undefined;
}

interface Props {
  /** Espacio extra al final: la barra de pestañas tapa el último ítem. */
  bottomInset?: number;
}

/** Vista "Liga" del hub Comunidad: grupo semanal, resumen del lunes y salida voluntaria. */
export function LeagueView({ bottomInset = 0 }: Props) {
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
        padding: spacing.lg,
        paddingBottom: insets.bottom + spacing.lg + bottomInset,
        gap: spacing.md,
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
        <SocialErrorState
          compact
          title="No pudimos actualizar tu liga"
          subtitle="Los puestos mostrados son los últimos que recibimos."
          onRetry={() => void leagueQuery.refetch()}
          isRetrying={leagueQuery.isFetching}
        />
      ) : null}

      {!data ? (
        leagueQuery.isError ? (
          <SocialErrorState
            title="No pudimos cargar tu liga"
            subtitle="Parece que hay un problema de conexión. Inténtalo de nuevo."
            onRetry={() => void leagueQuery.refetch()}
            isRetrying={leagueQuery.isFetching}
          />
        ) : (
          <SkeletonRows rows={6} accessibilityLabel="Cargando tu liga" />
        )
      ) : data.optOut ? (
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
      ) : (
        <>
          {rejoining ? (
            <SkeletonRows rows={6} accessibilityLabel="Cargando tu liga" />
          ) : data.league ? (
            <LeagueTable league={data.league} showGmo={!leagueQuery.isError} />
          ) : leagueQuery.isError ? null : (
            <MascotState
              title="Entrena esta semana para entrar en tu liga"
              description="Entras con tu primer día de entreno de la semana, en un grupo de tu mismo rango."
              style={{ paddingVertical: spacing.xl }}
            />
          )}

          <Card
            variant="raised"
            padding="md"
            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 }}
          >
            <View style={{ flex: 1 }}>
              <Text weight="bold">Participar en las ligas</Text>
              <Text variant="caption" tone="muted">{VISIBILITY_NOTE}</Text>
            </View>
            <Switch
              accessibilityLabel="Participar en las ligas"
              value
              disabled={optOutMutation.isPending}
              onValueChange={(value) => void changeParticipation(value)}
              trackColor={{ false: colors.border, true: colors.primary.DEFAULT }}
              thumbColor={colors.text.primary}
            />
          </Card>
        </>
      )}
    </ScrollView>
  );
}

function RecapCard({ result, onDismiss }: { result: LeagueResult; onDismiss: () => void }) {
  const title = recapTitle(result);
  return (
    <Card
      variant="raised"
      padding="md"
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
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
    </Card>
  );
}

function LeagueTable({ league, showGmo }: { league: League; showGmo: boolean }) {
  const router = useRouter();
  const gains = gmoGainsForStreak(useAppStore((s) => s.streakWeeks));
  const rank = RANKS.find((r) => r.id === league.rank) ?? RANKS[0];
  const line = showGmo ? leagueGmoLine(league.members) : null;

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <RankEmblem rankId={rank.id} size={56} />
        <View style={{ flex: 1 }}>
          <Text variant="heading" weight="bold" accessibilityRole="header">
            Liga {rank.label} · {weekRangeText(league.weekStart, league.weekEnd)}
          </Text>
          <Text variant="caption" tone="muted">{closesAtText(league.closesAt)}</Text>
        </View>
      </View>

      {line ? (
        <View
          accessible
          accessibilityRole="text"
          accessibilityLabel={`GMO dice: ${line}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
        >
          <GmoCharacter gains={gains} size={64} play={false} />
          <Text weight="semibold" tone="secondary" style={{ flex: 1 }}>{line}</Text>
        </View>
      ) : null}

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
    >
      <Card
        padding="md"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          backgroundColor: member.isMe ? colors.primary.muted : undefined,
        }}
      >
        <Text
          weight="black"
          numeric
          style={{
            minWidth: fontSize['2xl'],
            textAlign: 'center',
            color: medal ?? colors.text.muted,
          }}
        >
          {member.position}
        </Text>
        <Avatar
          uri={member.avatarUrl}
          name={member.displayName}
          size={42}
          borderColor={medal ?? colors.borderStrong}
        />
        <View style={{ flex: 1 }}>
          <Text weight="bold" numberOfLines={1}>
            {member.displayName}{member.isMe ? ' (tú)' : ''}
          </Text>
          {member.username ? (
            <Text variant="caption" tone="muted" numberOfLines={1}>@{member.username}</Text>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text weight="bold" numeric>{member.weekPoints.toLocaleString()}</Text>
          <Text variant="label" tone="muted" style={{ fontSize: fontSize.xs }}>pts</Text>
        </View>
      </Card>
    </PressableScale>
  );
}
