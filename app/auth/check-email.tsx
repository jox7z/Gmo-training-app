import { useState } from 'react';
import { View, Linking as RNLinking, Platform } from 'react-native';
import * as Linking from 'expo-linking';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { AuthLink, AuthNotice, AuthPoster } from '@/components/auth/AuthPoster';
import { CodeInput } from '@/components/auth/CodeInput';
import { PosterButton } from '@/components/ui/PosterButton';
import { gmoLine } from '@/lib/gmoScenes';
import { spacing } from '@/theme/tokens';
import { resendConfirmationEmail, resetPasswordForEmail, verifyRecoveryCode, AuthError } from '@/lib/auth';
import { normalizeOtpCode } from '@/lib/auth/otpCode';

export default function CheckEmail() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; purpose?: 'signup' | 'reset' }>();
  const email = params.email ?? '';
  const purpose = (params.purpose as 'signup' | 'reset') ?? 'signup';

  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);

  const isReset = purpose === 'reset';
  const validCode = normalizeOtpCode(code);
  const canVerify = !!validCode && !!email && !verifying;

  // El código crea la sesión temporal de recuperación; _layout deja al usuario
  // en auth/* (inPasswordRecovery) y aquí pasamos a crear la contraseña.
  const handleVerify = async () => {
    if (!validCode || !email || verifying) return;
    setError(null);
    setMessage(null);
    setVerifying(true);
    try {
      await verifyRecoveryCode(email, validCode);
      router.replace('/auth/reset-password');
    } catch (e: unknown) {
      setError(e instanceof AuthError ? e.message : 'Ha ocurrido un error inesperado.');
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setMessage(null);
    setResending(true);
    try {
      if (purpose === 'signup') {
        await resendConfirmationEmail(email);
      } else {
        const redirectTo = Linking.createURL('/auth/reset-password');
        await resetPasswordForEmail(email, redirectTo);
      }
      setMessage(
        purpose === 'signup'
          ? 'Te enviamos un nuevo enlace. Revisa tu bandeja de entrada.'
          : 'Te enviamos un código nuevo. Usa el del último email.',
      );
      if (purpose === 'reset') setCode('');
    } catch (e: unknown) {
      setError(e instanceof AuthError ? e.message : 'Ha ocurrido un error inesperado.');
    } finally {
      setResending(false);
    }
  };

  const openMailApp = () => {
    const url = Platform.OS === 'ios' ? 'message://' : 'mailto:';
    RNLinking.openURL(url).catch(() => {});
  };

  return (
    <AuthPoster
      title={isReset ? 'Mira tu' : 'Falta'}
      accent={isReset ? 'correo.' : 'un clic.'}
      scene="hello"
      line={gmoLine(isReset ? 'resetCode' : 'confirmEmail', 0)}
      onBack={() => router.replace(isReset ? '/auth/forgot-password' : '/auth/login')}
    >
      <Text tone="secondary" style={{ marginBottom: spacing.lg }}>
        {isReset ? 'Código enviado a ' : 'Enlace enviado a '}
        <Text weight="semibold">{email}</Text>
      </Text>

      {isReset ? (
        <CodeInput
          value={code}
          disabled={verifying}
          onSubmit={handleVerify}
          onChange={(next) => {
            setCode(next);
            if (error) setError(null);
          }}
        />
      ) : null}

      {message ? <AuthNotice tone="success" message={message} /> : null}
      {error ? <AuthNotice tone="danger" message={error} /> : null}

      {isReset ? (
        <PosterButton
          title="Continuar"
          onPress={handleVerify}
          loading={verifying}
          disabled={!canVerify}
          style={{ marginTop: spacing.lg }}
        />
      ) : (
        <PosterButton title="Abrir el correo" onPress={openMailApp} />
      )}

      <View style={{ marginTop: spacing.md }}>
        {isReset ? <Button title="Abrir el correo" variant="ghost" onPress={openMailApp} fullWidth /> : null}
        <Button
          title={isReset ? 'Enviar otro código' : 'Enviar otro enlace'}
          variant="ghost"
          onPress={handleResend}
          loading={resending}
          fullWidth
        />
        <AuthLink label="Volver a entrar" onPress={() => router.replace('/auth/login')} />
      </View>
    </AuthPoster>
  );
}
