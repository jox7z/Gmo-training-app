import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { EventsExplorer } from '@/components/gmup/EventsExplorer';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors } from '@/theme/tokens';

export default function EventsScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />
      <ScreenHeader title="Eventos" border />
      <EventsExplorer />
    </SafeAreaView>
  );
}
