import { useState, useRef } from 'react';
import { View, type TextInputInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { PosterButton } from '@/components/ui/PosterButton';
import { Text } from '@/components/ui/Text';
import { AuthLink, AuthNotice, AuthPoster, useGmoLooksAway } from '@/components/auth/AuthPoster';
import { gmoLine } from '@/lib/gmoScenes';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter';
import { PasswordChecklist } from '@/components/auth/PasswordChecklist';
import { spacing } from '@/theme/tokens';
import { updatePassword, AuthError } from '@/lib/auth';
import { isPasswordValid } from '@/lib/passwordPolicy';

export default function ResetPassword() {
  const router = useRouter();
  const gmo = useGmoLooksAway();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const confirmRef = useRef<TextInputInstance | null>(null);

  const valid = isPasswordValid(password) && password === confirm;
  const canSubmit = valid && !loading;

  const handleReset = async () => {
    setError(null);
    if (!canSubmit) return;
    setLoading(true);
    try {
      await updatePassword(password);
      setSuccess(true);
      setTimeout(() => router.replace('/(tabs)'), 2600);
    } catch (e: unknown) {
      setError(e instanceof AuthError ? e.message : 'Ha ocurrido un error inesperado.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthPoster title="Lista." accent="A entrenar." scene="gains" gains={2} line={gmoLine('passwordSaved', 0)}>
        <Text tone="secondary">Ya puedes entrar con tu contraseña nueva. Te llevo a la app…</Text>
      </AuthPoster>
    );
  }

  return (
    <AuthPoster
      title="Contraseña"
      accent="nueva."
      scene={gmo.scene}
      line={gmoLine(valid ? 'passwordReady' : gmo.away ? 'password' : 'newPassword', 0)}
    >
      <PasswordInput
        label="Nueva contraseña"
        placeholder="Crea una nueva contraseña"
        value={password}
        onChangeText={setPassword}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        {...gmo.password}
      />

      <PasswordStrengthMeter password={password} />
      {password.length > 0 && <PasswordChecklist password={password} />}

      <View style={{ height: spacing.md }} />

      <PasswordInput
        ref={confirmRef}
        label="Confirmar contraseña"
        placeholder="Repite la contraseña"
        value={confirm}
        onChangeText={setConfirm}
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={handleReset}
        {...gmo.password}
        error={
          confirm.length > 0 && confirm !== password
            ? 'Las contraseñas no coinciden'
            : undefined
        }
      />

      {error ? <AuthNotice tone="danger" message={error} /> : null}

      <PosterButton
        title="Guardar"
        onPress={handleReset}
        loading={loading}
        disabled={!canSubmit}
        style={{ marginTop: spacing.xl }}
      />

      <View style={{ marginTop: spacing.sm }}>
        <AuthLink label="Cancelar" onPress={() => router.replace('/auth/login')} />
      </View>
    </AuthPoster>
  );
}
