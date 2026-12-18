import { View, ScrollView, ViewStyle, ScrollViewProps, RefreshControl } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors, spacing } from '@/theme/tokens';
import { useTabBarClearance } from '@/components/ui/useTabBarClearance';

interface Props {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
  refreshing?: boolean;
  onRefresh?: () => void;
  edges?: ScrollViewProps['style'];
  /** Pantalla dentro de una pestaña principal: reserva solo lo que tapa la barra nativa. */
  inTabs?: boolean;
}

export function Screen({
  children,
  scroll = true,
  padded = true,
  style,
  contentContainerStyle,
  refreshing,
  onRefresh,
  inTabs = false,
}: Props) {
  const insets = useSafeAreaInsets();
  const tabBarClearance = useTabBarClearance();
  const bottomPadding = inTabs ? tabBarClearance + spacing.xl : insets.bottom + 100;
  const containerPadding = padded ? { padding: spacing.lg } : undefined;

  const content = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[containerPadding, { paddingBottom: bottomPadding }, contentContainerStyle]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={!!refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary.DEFAULT}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, containerPadding, style]}>{children}</View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }} edges={['top']}>
      <StatusBar style="light" />
      {content}
    </SafeAreaView>
  );
}
