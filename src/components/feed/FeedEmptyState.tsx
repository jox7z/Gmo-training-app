import { View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/Icon';
import { MascotState } from '@/components/MascotState';
import { colors, radius, spacing } from '@/theme/tokens';

interface Props {
  onDiscover: () => void;
}

export function FeedEmptyState({ onDiscover }: Props) {
  return (
    <Card padding="xl" style={{ alignItems: 'center', marginTop: spacing.lg }}>
      <MascotState
        mascotSize={144}
        title="Aún no hay nada por aquí"
        description="Sigue a alguien y aquí verás sus entrenos y récords."
        style={{ alignSelf: 'stretch' }}
      >
        <Button title="Buscar gente" onPress={onDiscover} fullWidth />
      </MascotState>
    </Card>
  );
}

export function FeedErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <Card padding="xl" style={{ alignItems: 'center', marginTop: spacing.lg }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: radius.sm,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.dangerSoft,
          borderWidth: 1,
          borderColor: colors.danger,
          marginBottom: spacing.md,
        }}
      >
        <Icon name="close" size={28} color={colors.danger} />
      </View>
      <Text variant="heading" style={{ textAlign: 'center' }}>
        No se pudieron cargar las publicaciones
      </Text>
      <Text
        variant="caption"
        tone="secondary"
        style={{ textAlign: 'center', marginTop: spacing.xs, marginBottom: spacing.lg }}
      >
        Revisa tu conexión e inténtalo de nuevo.
      </Text>
      <Button title="Reintentar" variant="secondary" onPress={onRetry} fullWidth />
    </Card>
  );
}
