import { useState } from 'react';
import { View, Pressable, Linking as RNLinking, Platform, KeyboardAvoidingView } from 'react-native';
import * as Linking from 'expo-linking';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { colors, radius, spacing, fontSize } from '@/theme/tokens';
import { resendConfirmationEmail, resetPasswordForEmail, verifyRecoveryCode, AuthError } from '@/lib/auth';
import { normalizeOtpCode, sanitizeOtpInput, OTP_CODE_LENGTH } from '@/lib/auth/otpCode';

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

  const title = purpose === 'signup' ? '¡Casi listo!' : 'Revisa tu email';
  const description =
    purpose === 'signup'
      ? `Te enviamos un email de confirmación a ${email}. Haz click en el enlace para activar tu cuenta.`
      : `Te enviamos un código de ${OTP_CODE_LENGTH} cifras a ${email}. Escríbelo aquí.`;

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'center' }}
      >
        <View style={{ alignItems: 'center', marginBottom: spacing['2xl'] }}>
          <View
            style={{
              width: 88,
              height: 88,
              borderRadius: radius.sm,
              backgroundColor: colors.primary.muted,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: spacing.lg,
            }}
          >
            <Text style={{ fontSize: 44 }}>📩</Text>
          </View>
          <Text variant="title" style={{ textAlign: 'center' }}>{title}</Text>
          <Text variant="body" tone="secondary" style={{ marginTop: spacing.sm, textAlign: 'center' }}>
            {description}
          </Text>
        </View>

        {message && (
          <Card variant="outlined" padding="md" style={{ marginBottom: spacing.md, borderColor: colors.success }}>
            <Text variant="caption" style={{ color: colors.success }}>{message}</Text>
          </Card>
        )}
        {error && (
          <Card variant="outlined" padding="md" style={{ marginBottom: spacing.md, borderColor: colors.danger }}>
            <Text variant="caption" style={{ color: colors.danger }}>{error}</Text>
          </Card>
        )}

        {isReset ? (
          <>
            <Input
              label="Código"
              accessibilityLabel={`Código de ${OTP_CODE_LENGTH} cifras`}
              placeholder="000000"
              value={code}
              onChangeText={(v) => {
                setCode(sanitizeOtpInput(v));
                if (error) setError(null);
              }}
              keyboardType="number-pad"
              inputMode="numeric"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={handleVerify}
              editable={!verifying}
              style={{
                fontSize: fontSize['2xl'],
                letterSpacing: 8,
                textAlign: 'center',
                fontVariant: ['tabular-nums'],
              }}
            />
            <Button
              title="Continuar"
              onPress={handleVerify}
              loading={verifying}
              disabled={!canVerify}
              style={{ marginTop: spacing.md }}
              fullWidth
            />
            <Button
              title="Abrir app de email"
              variant="ghost"
              onPress={openMailApp}
              style={{ marginTop: spacing.sm }}
              fullWidth
            />
          </>
        ) : (
          <Button title="Abrir app de email" onPress={openMailApp} fullWidth />
        )}

        <Button
          title={resending ? 'Reenviando…' : isReset ? 'Reenviar código' : 'Reenviar enlace'}
          variant="ghost"
          onPress={handleResend}
          loading={resending}
          style={{ marginTop: spacing.sm }}
          fullWidth
        />

        <Pressable
          onPress={() => router.replace('/auth/login')}
          hitSlop={10}
          style={{ marginTop: spacing.xl, alignSelf: 'center' }}
        >
          <Text variant="caption" tone="brand" weight="semibold">Volver a iniciar sesión</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </Screen>
  );
}
