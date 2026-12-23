import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { GlobalRanking } from '@/components/gmup/GlobalRanking';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors } from '@/theme/tokens';

export default function RankingScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />
      <ScreenHeader title="Ranking general" border />
      <GlobalRanking />
    </SafeAreaView>
  );
}
