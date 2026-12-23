import { useState, useRef } from 'react';
import { View, Pressable, type TextInputInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { PosterButton } from '@/components/ui/PosterButton';
import { Text } from '@/components/ui/Text';
import { Input } from '@/components/ui/Input';
import { AuthLink, AuthNotice, AuthPoster, useGmoLooksAway } from '@/components/auth/AuthPoster';
import { gmoLine } from '@/lib/gmoScenes';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter';
import { colors, spacing, radius } from '@/theme/tokens';
import { isEmailValid, isPasswordValid } from '@/lib/passwordPolicy';
import { signUp, AuthError } from '@/lib/auth';
import { LegalSheet } from '@/components/LegalSheet';
import { LEGAL_DOCS, type LegalDocId } from '@/lib/legalDocs';

export default function Signup() {
  const router = useRouter();
  const gmo = useGmoLooksAway();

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
    <>
      <AuthPoster
        title="Empieza"
        accent="fuerte."
        scene={gmo.scene}
        line={gmoLine(gmo.away ? 'password' : 'signup', 0)}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/auth/login'))}
      >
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
          onFocus={gmo.password.onFocus}
          onBlur={() => {
            setTouched((t) => ({ ...t, password: true }));
            gmo.password.onBlur();
          }}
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
          onFocus={gmo.password.onFocus}
          onBlur={() => {
            setTouched((t) => ({ ...t, confirm: true }));
            gmo.password.onBlur();
          }}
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

        {error ? <AuthNotice tone="danger" message={error} /> : null}

        <PosterButton
          title="Crear cuenta"
          onPress={handleSignup}
          loading={loading}
          disabled={!canSubmit}
          style={{ marginTop: spacing.xl }}
        />

        <View style={{ marginTop: spacing.md }}>
          <AuthLink lead="¿Ya tienes cuenta?" label="Entra" onPress={() => router.replace('/auth/login')} />
        </View>
      </AuthPoster>
      <LegalSheet doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </>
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
