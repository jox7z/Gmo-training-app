import { useCallback, useMemo, useState } from 'react';
import { View, useWindowDimensions, type HostInstance } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { SocialFeed } from '@/components/feed/SocialFeed';
import { GroupsView } from '@/components/gmup/GroupsView';
import { LeagueView } from '@/components/gmup/LeagueView';
import { Icon, type IconName } from '@/components/Icon';
import { FlatRow } from '@/components/ui/FlatRow';
import { IconButton } from '@/components/ui/IconButton';
import { PosterTitle } from '@/components/ui/PosterTitle';
import { Sheet } from '@/components/ui/Sheet';
import { TextTabs } from '@/components/ui/TextTabs';
import { useTabBarClearance } from '@/components/ui/useTabBarClearance';
import { peopleTodayText } from '@/lib/peopleToday';
import { useFeed } from '@/lib/queries/feed';
import { useToday } from '@/lib/useToday';
import { useAppStore } from '@/store/app';
import { colors, spacing } from '@/theme/tokens';

type GmupView = 'feed' | 'league' | 'groups';

const VIEWS: { value: GmupView; label: string }[] = [
  { value: 'feed', label: 'Publicaciones' },
  { value: 'league', label: 'Liga' },
  { value: 'groups', label: 'Grupos' },
];

const CREATE: { icon: IconName; title: string; subtitle: string; href: Href }[] = [
  {
    icon: 'edit',
    title: 'Publicar',
    subtitle: 'Una foto o lo que quieras contar',
    href: '/publish',
  },
  {
    icon: 'dumbbell',
    title: 'Publicar un entreno',
    subtitle: 'Uno que ya terminaste',
    href: { pathname: '/publish', params: { mode: 'workout' } },
  },
  {
    icon: 'trophy',
    title: 'Publicar un récord',
    subtitle: 'Tu mejor levantamiento',
    href: { pathname: '/publish', params: { mode: 'pr' } },
  },
  {
    icon: 'users',
    title: 'Crear grupo',
    subtitle: 'Un espacio para tu gente',
    href: '/communities/new',
  },
  {
    icon: 'calendar',
    title: 'Crear evento',
    subtitle: 'Un reto o una quedada',
    href: '/events/new',
  },
];

/** Comunidad: publicaciones, liga semanal y grupos. Las listas completas viven en su propia pantalla. */
export default function GmupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // La liga ya suma el área segura; aquí solo se añade lo que tapa la barra.
  const bottomInset = useTabBarClearance() - insets.bottom;
  const profileId = useAppStore((s) => s.profile?.id);
  const today = useToday();
  const { data: feed } = useFeed();
  const [view, setView] = useState<GmupView>('feed');
  const [createOpen, setCreateOpen] = useState(false);
  const [createTrigger, setCreateTrigger] = useState<HostInstance | number | null>(null);

  const detail = useMemo(
    () => peopleTodayText(feed?.pages.flatMap((page) => page.posts) ?? [], profileId, today),
    [feed, profileId, today],
  );

  const create = useCallback(
    (href: Href) => {
      setCreateOpen(false);
      router.push(href);
    },
    [router],
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />

      <View style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <View
          style={{
            width: '100%',
            maxWidth: 600,
            alignSelf: 'center',
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.lg,
            gap: spacing.xs,
          }}
        >
          <PosterTitle
            lead="Tu"
            accent="gente."
            detail={detail}
            size={width < 360 ? 25 : 30}
            actions={
              <View style={{ flexDirection: 'row' }}>
                <IconButton
                  name="search"
                  accessibilityLabel="Buscar"
                  accessibilityHint="Abre el buscador de personas y grupos"
                  onPress={() => router.push('/discover')}
                  size="lg"
                  iconColor={colors.text.primary}
                  haptic={false}
                  style={{ width: 44, height: 44 }}
                />
                <IconButton
                  name="plus"
                  accessibilityLabel="Crear"
                  accessibilityHint="Publicar, crear un grupo o crear un evento"
                  onPress={(event) => {
                    setCreateTrigger(event.currentTarget);
                    setCreateOpen(true);
                  }}
                  size="lg"
                  iconColor={colors.text.primary}
                  haptic={false}
                  style={{ width: 44, height: 44, marginRight: -spacing.sm }}
                />
              </View>
            }
          />
          <TextTabs
            options={VIEWS}
            value={view}
            onValueChange={setView}
            accessibilityLabel="Secciones de Comunidad"
          />
        </View>
      </View>

      {view === 'feed' && <SocialFeed />}
      {view === 'league' && <LeagueView bottomInset={bottomInset} />}
      {view === 'groups' && <GroupsView />}

      <Sheet
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Crear"
        scroll
        returnFocusTarget={createTrigger}
      >
        <View>
          {CREATE.map((option, index) => (
            <FlatRow
              key={option.title}
              divider={index > 0}
              title={option.title}
              subtitle={option.subtitle}
              leading={<Icon name={option.icon} size={24} color={colors.text.primary} />}
              onPress={() => create(option.href)}
            />
          ))}
        </View>
      </Sheet>
    </SafeAreaView>
  );
}
