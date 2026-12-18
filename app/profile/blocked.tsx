import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useBlockedUsers, useUnblockUser } from '@/lib/queries/moderation';
import { spacing } from '@/theme/tokens';

export default function BlockedUsersScreen() {
  const toast = useToast();
  const blocked = useBlockedUsers();
  const unblock = useUnblockUser();

  return (
    <Screen>
      <ScreenHeader title="Usuarios bloqueados" padded={false} style={{ marginBottom: spacing.md }} />
      {blocked.isLoading ? (
        <Loader />
      ) : blocked.isError ? (
        <View style={{ gap: spacing.md }}>
          <Text tone="secondary">No pudimos cargar la lista.</Text>
          <Button title="Reintentar" variant="secondary" onPress={() => void blocked.refetch()} />
        </View>
      ) : !blocked.data?.length ? (
        <EmptyState
          icon="users"
          title="No has bloqueado a nadie"
          description="Puedes hacerlo desde los tres puntos de un perfil o publicación."
        />
      ) : (
        blocked.data.map((user) => (
          <View
            key={user.id}
            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 64 }}
          >
            <Avatar uri={user.avatarUrl} name={user.displayName} size={44} />
            <View style={{ flex: 1 }}>
              <Text weight="bold" numberOfLines={1}>{user.displayName}</Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>@{user.username}</Text>
            </View>
            <Button
              title="Desbloquear"
              accessibilityLabel={`Desbloquear a ${user.username}`}
              variant="secondary"
              size="sm"
              loading={unblock.isPending && unblock.variables === user.id}
              onPress={() =>
                unblock.mutate(user.id, {
                  onError: () =>
                    toast.show({ message: 'No se pudo desbloquear. Inténtalo de nuevo.', tone: 'danger' }),
                })
              }
            />
          </View>
        ))
      )}
    </Screen>
  );
}
