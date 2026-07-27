/**
 * DeleteAccountModal — confirmación de borrado de cuenta.
 *
 * Doble barrera intencional: el usuario debe leer el checklist de lo que se pierde
 * y escribir "BORRAR" antes de que el botón destructivo se habilite. La exportación
 * de datos es opcional y se ofrece justo antes, porque después ya no hay vuelta atrás.
 */

import { useEffect, useState } from 'react';
import { Modal, View, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Icon } from '@/components/Icon';
import { colors, radius, spacing } from '@/theme/tokens';

/** Palabra que el usuario debe escribir. Comparación case-insensitive + trim. */
const CONFIRM_WORD = 'BORRAR';

const LOSSES = [
  'Tu perfil y datos personales',
  'Todas tus rutinas y entrenamientos',
  'Tu actividad en el feed (posts, comentarios y reacciones)',
  'Tus relaciones de seguimiento y comunidades creadas',
];

interface Props {
  visible: boolean;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
  /** Exportación opcional de datos. Si no se pasa, el botón no se muestra. */
  onExport?: () => Promise<void>;
  loading?: boolean;
  /** Mensaje de error del intento anterior; el modal permanece abierto para reintentar. */
  error?: string | null;
}

export function DeleteAccountModal({
  visible,
  onConfirm,
  onCancel,
  onExport,
  loading = false,
  error = null,
}: Props) {
  const [word, setWord] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Reset al abrir: nunca reutilizar la confirmación de una sesión anterior.
  useEffect(() => {
    if (visible) {
      setWord('');
      setExportError(null);
    }
  }, [visible]);

  const confirmed = word.trim().toUpperCase() === CONFIRM_WORD;

  const handleExport = async () => {
    if (!onExport) return;
    setExportError(null);
    setExporting(true);
    try {
      await onExport();
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'No pudimos generar la exportación.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={loading ? undefined : onCancel}
    >
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg.base }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing['2xl'] }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Banner de advertencia */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                padding: spacing.lg,
                borderRadius: radius.xl,
                borderWidth: 1,
                borderColor: colors.danger,
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: radius.full,
                  backgroundColor: colors.danger,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="close" size={20} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="heading" weight="bold" tone="danger">
                  Borrar cuenta
                </Text>
                <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
                  Esta acción es permanente y no se puede deshacer.
                </Text>
              </View>
            </View>

            {/* Qué se pierde */}
            <Card padding="lg">
              <Text variant="label" tone="secondary" style={{ marginBottom: spacing.md }}>
                Se borrará para siempre
              </Text>
              <View style={{ gap: spacing.sm }}>
                {LOSSES.map((item) => (
                  <View
                    key={item}
                    style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}
                  >
                    <View style={{ marginTop: 3 }}>
                      <Icon name="dot" size={14} color={colors.danger} />
                    </View>
                    <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
                      {item}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>

            {/* Exportación opcional */}
            {onExport && (
              <Card padding="lg">
                <Text variant="label" tone="secondary" style={{ marginBottom: spacing.xs }}>
                  Antes de irte
                </Text>
                <Text variant="caption" tone="muted" style={{ marginBottom: spacing.md }}>
                  Descarga una copia de tus entrenamientos y estadísticas en formato JSON.
                </Text>
                <Button
                  title="Exportar mis datos"
                  variant="secondary"
                  size="sm"
                  onPress={handleExport}
                  loading={exporting}
                  disabled={loading}
                  leftIcon={<Icon name="share" size={15} color={colors.text.primary} />}
                  fullWidth
                />
                {exportError && (
                  <Text variant="caption" tone="danger" style={{ marginTop: spacing.sm }}>
                    {exportError}
                  </Text>
                )}
              </Card>
            )}

            {/* Confirmación escrita */}
            <Input
              label={`Escribe ${CONFIRM_WORD} para confirmar`}
              value={word}
              onChangeText={setWord}
              placeholder={CONFIRM_WORD}
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!loading}
              hint={confirmed ? undefined : `Debes escribir "${CONFIRM_WORD}" exactamente.`}
              rightAdornment={
                confirmed ? <Icon name="check" size={18} color={colors.success} /> : undefined
              }
            />

            {error && (
              <Text variant="caption" tone="danger" style={{ textAlign: 'center' }}>
                {error}
              </Text>
            )}

            <View style={{ gap: spacing.md }}>
              <Button
                title="Borrar mi cuenta"
                variant="danger"
                onPress={onConfirm}
                disabled={!confirmed}
                loading={loading}
                fullWidth
              />
              <Button
                title="Cancelar"
                variant="ghost"
                onPress={onCancel}
                disabled={loading}
                fullWidth
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
