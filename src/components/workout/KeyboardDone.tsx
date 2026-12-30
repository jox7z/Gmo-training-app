import { InputAccessoryView, Keyboard, Platform, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, spacing } from '@/theme/tokens';

export const KEYBOARD_DONE_ID = 'workout-keyboard-done';

/** iOS: "Listo" sobre el teclado numérico, que no trae tecla para cerrarlo. */
export function KeyboardDone() {
  if (Platform.OS !== 'ios') return null;
  return (
    <InputAccessoryView nativeID={KEYBOARD_DONE_ID}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'flex-end',
          backgroundColor: colors.bg.elevated,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar teclado"
          onPress={Keyboard.dismiss}
          hitSlop={8}
        >
          <Text variant="subheading" tone="brand">
            Listo
          </Text>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}
