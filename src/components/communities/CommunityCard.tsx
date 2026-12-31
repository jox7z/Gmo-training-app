import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Icon } from '@/components/Icon';
import { colors, radius, spacing } from '@/theme/tokens';
import type { Community, CommunityRole } from '@/lib/repos/communities';
import { colorForName } from '@/lib/avatarColor';

const ROLE_LABEL: Record<CommunityRole, string> = {
  owner:     'Creador',
  moderator: 'Mod',
  member:    'Miembro',
};

interface Props {
  community: Community;
  onPress: () => void;
  layout?: 'contained' | 'stream';
}

export function CommunityCard({ community, onPress, layout = 'contained' }: Props) {
  const accentColor = colorForName(community.name);
  const initial = community.name.trim()[0]?.toUpperCase() ?? '?';
  const isStream = layout === 'stream';

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
      <Card variant={isStream ? 'stream' : 'raised'} padding={0} style={{ overflow: 'hidden' }}>
        {/* Cover */}
        <View style={{ width: '100%', aspectRatio: 16 / 7 }}>
          {community.coverUrl ? (
            <Image
              source={{ uri: community.coverUrl }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
            />
          ) : (
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: accentColor + '22',
              }}
            >
              <Text
                weight="black"
                style={{
                  fontSize: 64,
                  color: accentColor,
                  opacity: 0.9,
                  lineHeight: 72,
                }}
              >
                {initial}
              </Text>
            </View>
          )}
        </View>

        {/* Info */}
        <View style={{ padding: isStream ? spacing.lg : spacing.md, gap: spacing.xs }}>
          <Text weight="bold" numberOfLines={1} style={{ fontSize: 16 }}>
            {community.name}
          </Text>
          {community.description ? (
            <Text variant="caption" tone="secondary" numberOfLines={2}>
              {community.description}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: 2 }}>
            <Icon name="users" size={13} color={colors.text.muted} />
            <Text variant="label" tone="muted">
              {[
                `${community.memberCount.toLocaleString()} ${community.memberCount === 1 ? 'miembro' : 'miembros'}`,
                community.isPrivate && 'Privado',
                community.myRole && ROLE_LABEL[community.myRole],
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
