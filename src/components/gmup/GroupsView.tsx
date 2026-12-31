import { useMemo, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';

import { Avatar } from '@/components/Avatar';
import { formatEventWhen, isEventFinished } from '@/components/EventCard';
import { FollowButton } from '@/components/FollowButton';
import { FlatRow } from '@/components/ui/FlatRow';
import { SectionTitle } from '@/components/ui/PosterTitle';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { useTabBarClearance } from '@/components/ui/useTabBarClearance';
import { colorForName } from '@/lib/avatarColor';
import { useCommunities } from '@/lib/queries/communities';
import { useEvents } from '@/lib/queries/events';
import { useDiscover } from '@/lib/queries/feed';
import type { Community } from '@/lib/repos/communities';
import { colors, radius, spacing } from '@/theme/tokens';

const LIMIT = 4;
const LEADING = 44;

const count = (value: number, one: string, many: string) =>
  `${value.toLocaleString()} ${value === 1 ? one : many}`;

/** Vista "Grupos" de Comunidad: tus grupos, lo que viene y gente para seguir. */
export function GroupsView() {
  const router = useRouter();
  const tabBarClearance = useTabBarClearance();
  const groupsQuery = useCommunities('joined');
  const eventsQuery = useEvents('all');
  const peopleQuery = useDiscover(LIMIT);

  const groups = (groupsQuery.data ?? []).slice(0, LIMIT);
  const people = (peopleQuery.data ?? []).slice(0, LIMIT);
  const events = useMemo(
    () =>
      (eventsQuery.data ?? [])
        .filter((event) => !isEventFinished(event.startsAt, event.endsAt))
        .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
        .slice(0, LIMIT),
    [eventsQuery.data],
  );

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        width: '100%',
        maxWidth: 600,
        alignSelf: 'center',
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.xl,
        paddingBottom: tabBarClearance + spacing.xl,
        gap: spacing['2xl'],
      }}
    >
      <Section
        title="Tus grupos"
        action={{ label: 'Ver todos', hint: 'Abre todos los grupos', onPress: () => router.push('/communities') }}
        query={groupsQuery}
        empty={{
          text: 'Aún no estás en ninguno',
          action: 'Buscar',
          onPress: () => router.push('/communities'),
        }}
      >
        {groups.map((group, index) => (
          <FlatRow
            key={group.id}
            divider={index > 0}
            title={group.name}
            subtitle={`${count(group.memberCount, 'persona', 'personas')}${group.isPrivate ? ' · privado' : ''}`}
            leading={<GroupCover group={group} />}
            accessibilityHint="Abre el grupo"
            onPress={() => router.push({ pathname: '/communities/[id]', params: { id: group.id } })}
          />
        ))}
      </Section>

      <Section
        title="Próximos eventos"
        action={{ label: 'Ver todos', hint: 'Abre todos los eventos', onPress: () => router.push('/events') }}
        query={eventsQuery}
        empty={{
          text: 'Nada en el calendario',
          action: 'Crear uno',
          onPress: () => router.push('/events/new'),
        }}
      >
        {events.map((event, index) => (
          <FlatRow
            key={event.id}
            divider={index > 0}
            title={event.title}
            subtitle={[
              event.communityName ?? (event.kind === 'challenge' ? 'Reto' : 'Quedada'),
              event.participantCount > 0
                ? count(event.participantCount, 'va', 'van')
                : 'sé la primera persona',
            ].join(' · ')}
            leading={<DateBlock startsAt={event.startsAt} />}
            accessibilityLabel={`${event.title}, ${formatEventWhen(event.startsAt, event.endsAt)}, ${count(event.participantCount, 'participante', 'participantes')}`}
            accessibilityHint="Abre el evento"
            onPress={() => router.push({ pathname: '/events/[id]', params: { id: event.id } })}
          />
        ))}
      </Section>

      <Section
        title="Gente para seguir"
        action={{ label: 'Buscar', hint: 'Abre el buscador', onPress: () => router.push('/discover') }}
        query={peopleQuery}
        empty={{
          text: 'Ya sigues a quien podíamos sugerirte',
          action: 'Buscar',
          onPress: () => router.push('/discover'),
        }}
      >
        {people.map((person, index) => (
          <FlatRow
            key={person.id}
            divider={index > 0}
            title={person.displayName}
            subtitle={`@${person.username}`}
            leading={<Avatar name={person.displayName} size={LEADING} borderColor={colors.bg.raised} />}
            trailing={<FollowButton userId={person.id} isFollowing={person.isFollowing} size="sm" />}
            accessibilityHint="Abre su perfil"
            onPress={() =>
              router.push({ pathname: '/profile/[username]', params: { username: person.username } })
            }
          />
        ))}
      </Section>
    </ScrollView>
  );
}

/** Cargando, sin conexión y vacío ocupan una sola línea: la sección nunca se come la pantalla. */
function Section({
  title,
  action,
  query,
  empty,
  children,
}: {
  title: string;
  action: { label: string; hint: string; onPress: () => void };
  query: {
    data?: readonly unknown[];
    isLoading: boolean;
    isError: boolean;
    isFetching: boolean;
    refetch: () => unknown;
  };
  empty: { text: string; action: string; onPress: () => void };
  children: ReactNode[];
}) {
  return (
    <View>
      <SectionTitle action={action}>{title}</SectionTitle>
      {children.length > 0 ? (
        children
      ) : query.isLoading ? (
        <View style={{ paddingTop: spacing.sm }}>
          <SkeletonRows rows={2} accessibilityLabel={`Cargando: ${title}`} />
        </View>
      ) : query.isError ? (
        <FlatRow
          divider={false}
          title="No se pudo cargar"
          value={query.isFetching ? 'Cargando…' : 'Reintentar'}
          onPress={() => void query.refetch()}
        />
      ) : (
        <FlatRow divider={false} title={empty.text} value={empty.action} onPress={empty.onPress} />
      )}
    </View>
  );
}

function GroupCover({ group }: { group: Community }) {
  const color = colorForName(group.name);
  return (
    <View
      style={{
        width: LEADING,
        height: LEADING,
        borderRadius: radius.full,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: `${color}33`,
      }}
    >
      {group.coverUrl ? (
        <Image
          source={{ uri: group.coverUrl }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          accessible={false}
        />
      ) : (
        <Text weight="bold" style={{ color }}>{group.name.trim()[0]?.toUpperCase() ?? '?'}</Text>
      )}
    </View>
  );
}

function DateBlock({ startsAt }: { startsAt: string }) {
  const date = new Date(startsAt);
  const valid = !Number.isNaN(date.getTime());
  return (
    <View style={{ width: LEADING, alignItems: 'center' }}>
      <Text variant="headline" weight="black" maxFontSizeMultiplier={1.2}>
        {valid ? date.getDate() : '–'}
      </Text>
      {valid ? (
        <Text variant="caption" weight="semibold" tone="brand" maxFontSizeMultiplier={1.2}>
          {date.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '')}
        </Text>
      ) : null}
    </View>
  );
}
