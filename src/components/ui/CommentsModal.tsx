import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, spacing } from '@/theme/tokens';
import { IconButton } from './IconButton';
import { Text } from './Text';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Lista de comentarios: cede altura cuando se abre el teclado. */
  list: ReactNode;
  /** Caja para escribir: siempre queda entera sobre el teclado. */
  composer: ReactNode;
  /** Hojas que se abren encima. iOS exige que vivan dentro del mismo Modal. */
  children?: ReactNode;
}

/**
 * Marco de las hojas de comentarios. Quien esquiva el teclado es el contenedor a
 * pantalla completa: si lo hiciera la hoja, su altura máxima recortaría el hueco
 * y el teclado taparía la caja de texto.
 */
export function CommentsModal({ visible, onClose, list, composer, children }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        // La hoja ya deja el margen inferior del iPhone: no se suma al teclado.
        keyboardVerticalOffset={-insets.bottom}
        style={styles.root}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar comentarios"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.panel,
            { maxHeight: height * 0.8, marginTop: insets.top, paddingBottom: insets.bottom },
          ]}
        >
          <View style={styles.grabber} />
          <View style={styles.header}>
            <Text variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
              Comentarios
            </Text>
            <IconButton
              name="close"
              size="sm"
              accessibilityLabel="Cerrar comentarios"
              onPress={onClose}
            />
          </View>
          <View style={styles.list}>{list}</View>
          {composer}
        </View>
      </KeyboardAvoidingView>
      {children}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: colors.bg.overlay },
  panel: {
    backgroundColor: colors.bg.base,
    borderColor: colors.border,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    flexShrink: 1,
  },
  grabber: {
    alignSelf: 'center',
    backgroundColor: colors.borderStrong,
    borderRadius: radius.sm,
    height: 4,
    marginVertical: spacing.sm,
    width: 40,
  },
  header: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  list: { flexShrink: 1, maxHeight: 420, minHeight: 120 },
});
