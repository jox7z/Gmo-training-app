import { Linking, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { CREDITS } from '@/lib/credits';
import { spacing } from '@/theme/tokens';

export default function CreditsScreen() {
  const toast = useToast();
  const open = (url: string) => {
    Linking.openURL(url).catch(() => toast.show({ message: 'No pudimos abrir el enlace.', tone: 'danger' }));
  };

  return (
    <Screen>
      <ScreenHeader
        title="Créditos y licencias"
        subtitle="Trabajo de otras personas que usa la app"
        padded={false}
        style={{ marginBottom: spacing.md }}
      />
      <View style={styles.list}>
        {CREDITS.map((credit) => (
          <Card key={credit.title} variant="section" padding="lg" style={styles.card}>
            <Text variant="heading">{credit.title}</Text>
            <Text weight="semibold">{credit.author}</Text>
            <Text tone="secondary">{credit.use}</Text>
            {credit.notice ? (
              <Text variant="caption" tone="muted">
                {credit.notice}
              </Text>
            ) : null}
            <View style={styles.links}>
              <Button title="Ver proyecto" variant="secondary" size="sm" onPress={() => open(credit.url)} />
              <Button
                title={credit.license}
                variant="secondary"
                size="sm"
                onPress={() => open(credit.licenseUrl)}
              />
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.lg },
  card: { gap: spacing.sm },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
});
