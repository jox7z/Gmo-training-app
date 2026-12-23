import { useState } from 'react';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PosterButton } from '@/components/ui/PosterButton';
import { Text } from '@/components/ui/Text';
import { Input } from '@/components/ui/Input';
import { spacing } from '@/theme/tokens';
import { AuthNotice, AuthPoster } from '@/components/auth/AuthPoster';
import { gmoLine } from '@/lib/gmoScenes';
import { resetPasswordForEmail, AuthError } from '@/lib/auth';
import { isEmailValid } from '@/lib/passwordPolicy';

export default function ForgotPassword() {
  const router = useRouter();
  // Un enlace caducado o inválido vuelve aquí con el motivo.
  const { error: linkError } = useLocalSearchParams<{ error?: string }>();
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(linkError ?? null);

  const emailValid = isEmailValid(email);
  const canSubmit = emailValid && !loading;

  const handleSend = async () => {
    setTouched(true);
    setError(null);
    if (!canSubmit) return;
    setLoading(true);
    try {
      const redirectTo = Linking.createURL('/auth/reset-password');
      await resetPasswordForEmail(email, redirectTo);
      router.replace({
        pathname: '/auth/check-email',
        params: { email: email.trim(), purpose: 'reset' },
      });
    } catch (e: unknown) {
      setError(e instanceof AuthError ? e.message : 'Ha ocurrido un error inesperado.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPoster
      title="¿La olvidaste?"
      accent="Pff."
      scene="egoLoop"
      line={gmoLine('forgot', 0)}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/auth/login'))}
    >
      <Text tone="secondary" style={{ marginBottom: spacing.lg }}>
        Dime tu correo y te mando un código de 6 cifras para crear otra.
      </Text>

      <Input
        label="Email"
        placeholder="tu@email.com"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          if (error) setError(null);
        }}
        onBlur={() => setTouched(true)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={handleSend}
        error={touched && email.length > 0 && !emailValid ? 'Email no válido' : undefined}
      />

      {error ? <AuthNotice tone="danger" message={error} /> : null}

      <PosterButton
        title="Enviar código"
        onPress={handleSend}
        loading={loading}
        disabled={!canSubmit}
        style={{ marginTop: spacing.xl }}
      />
    </AuthPoster>
  );
}
