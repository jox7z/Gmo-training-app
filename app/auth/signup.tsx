import { useState, useRef, useEffect } from 'react';
import { View, KeyboardAvoidingView, Platform, ScrollView, Pressable, TextInput, type TextInputInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter';
import { colors, spacing, radius } from '@/theme/tokens';
import { isEmailValid, isPasswordValid } from '@/lib/passwordPolicy';
import { signUp, AuthError } from '@/lib/auth';
import { LegalSheet } from '@/components/LegalSheet';
import { LEGAL_DOCS, type LegalDocId } from '@/lib/legalDocs';

export default function Signup() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState({
    email: false,
    password: false,
    confirm: false,
  });

  const emailRef = useRef<TextInputInstance | null>(null);
  const passwordRef = useRef<TextInputInstance | null>(null);
  const confirmRef = useRef<TextInputInstance | null>(null);

  useEffect(() => {
    // Slight delay so the screen mounts before requesting focus on Android.
    const t = setTimeout(() => emailRef.current?.focus(), 250);
    return () => clearTimeout(t);
  }, []);

  const emailValid = isEmailValid(email);
  const passwordValid = isPasswordValid(password);
  const confirmValid = confirm.length > 0 && confirm === password;

  const canSubmit =
    emailValid &&
    passwordValid &&
    confirmValid &&
    acceptTerms &&
    !loading;

  const handleSignup = async () => {
    setTouched({ email: true, password: true, confirm: true });
    setError(null);
    if (!canSubmit) return;

    setLoading(true);
    try {
      const { needsEmailConfirmation } = await signUp({ email, password });

      if (needsEmailConfirmation) {
        router.replace({
          pathname: '/auth/check-email',
          params: { email: email.trim(), purpose: 'signup' },
        });
        setLoading(false);
        return;
      }
      // Auto-login: el _layout va a navegar a /onboarding en cuanto
      // procese SIGNED_IN. Dejamos loading=true para que el botón siga
      // deshabilitado y el usuario no pueda disparar un segundo signUp
      // durante la ventana de redirect (100-500 ms).
    } catch (e: unknown) {
      setError(e instanceof AuthError ? e.message : 'Ha ocurrido un error inesperado.');
      setLoading(false);
    }
  };

  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ paddingVertical: spacing.xl, paddingBottom: spacing['3xl'] }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable onPress={() => router.back()} hitSlop={10} style={{ marginBottom: spacing.lg }}>
            <Text variant="heading" tone="muted">← Volver</Text>
          </Pressable>

          <Text variant="display" tone="brand">GMO</Text>
          <Text variant="title" style={{ marginTop: 4 }}>Crea tu cuenta</Text>
          <Text variant="body" tone="secondary" style={{ marginTop: 4, marginBottom: spacing['2xl'] }}>
            Empieza a registrar tus entrenamientos en minutos.
          </Text>

          <Input
            ref={emailRef}
            label="Email"
            placeholder="tu@email.com"
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              if (error) setError(null);
            }}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            error={touched.email && email.length > 0 && !emailValid ? 'Email no válido' : undefined}
          />

          <View style={{ height: spacing.md }} />

          <PasswordInput
            ref={passwordRef}
            label="Contraseña"
            placeholder="Crea una contraseña segura"
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              if (error) setError(null);
            }}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
          />

          <PasswordStrengthMeter password={password} />

          <View style={{ height: spacing.md }} />

          <PasswordInput
            ref={confirmRef}
            label="Confirmar contraseña"
            placeholder="Repite la contraseña"
            value={confirm}
            onChangeText={(v) => {
              setConfirm(v);
              if (error) setError(null);
            }}
            onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
            autoComplete="new-password"
            returnKeyType="go"
            onSubmitEditing={handleSignup}
            error={
              touched.confirm && confirm.length > 0 && !confirmValid
                ? 'Las contraseñas no coinciden'
                : undefined
            }
          />

          <TermsCheckbox checked={acceptTerms} onToggle={() => setAcceptTerms((v) => !v)} onOpen={setLegalDoc} />

          {error && (
            <Card
              variant="outlined"
              padding="md"
              style={{ marginTop: spacing.md, borderColor: colors.danger }}
            >
              <Text variant="caption" style={{ color: colors.danger }}>
                {error}
              </Text>
            </Card>
          )}

          <Button
            title="Crear cuenta"
            onPress={handleSignup}
            loading={loading}
            disabled={!canSubmit}
            style={{ marginTop: spacing.xl }}
            fullWidth
          />

          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl, gap: 4 }}>
            <Text variant="caption" tone="secondary">¿Ya tienes cuenta?</Text>
            <Pressable onPress={() => router.replace('/auth/login')} hitSlop={6}>
              <Text variant="caption" tone="brand" weight="bold">Inicia sesión</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <LegalSheet doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </Screen>
  );
}

function TermsCheckbox({
  checked,
  onToggle,
  onOpen,
}: {
  checked: boolean;
  onToggle: () => void;
  onOpen: (doc: LegalDocId) => void;
}) {
  return (
    <View style={{ marginTop: spacing.lg, gap: spacing.xs }}>
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onToggle}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.md,
        minHeight: 44,
      }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: radius.sm,
          borderWidth: 1.5,
          borderColor: checked ? colors.action.DEFAULT : colors.border,
          backgroundColor: checked ? colors.action.DEFAULT : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 2,
        }}
      >
        {checked && (
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '900' }}>✓</Text>
        )}
      </View>
      <Text variant="caption" tone="secondary" style={{ flex: 1, lineHeight: 18 }}>
        Acepto los términos, las normas de la comunidad y la política de privacidad.
      </Text>
    </Pressable>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg, paddingLeft: 22 + spacing.md }}>
        {(['terms', 'guidelines', 'privacy'] as const).map((doc) => (
          <Pressable
            key={doc}
            accessibilityRole="link"
            onPress={() => onOpen(doc)}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Text variant="caption" tone="brand" weight="semibold">
              {LEGAL_DOCS[doc].shortTitle}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
