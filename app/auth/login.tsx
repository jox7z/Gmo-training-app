import { useState, useRef } from 'react';
import { View, type TextInputInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { PosterButton } from '@/components/ui/PosterButton';
import { Input } from '@/components/ui/Input';
import { AuthLink, AuthNotice, AuthPoster, useGmoLooksAway } from '@/components/auth/AuthPoster';
import { gmoLine } from '@/lib/gmoScenes';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { spacing } from '@/theme/tokens';
import { useAppStore } from '@/store/app';
import { getProfile } from '@/lib/repos/profile';
import { isEmailValid } from '@/lib/passwordPolicy';
import { signIn, AuthError } from '@/lib/auth';

export default function Login() {
  const router = useRouter();
  const gmo = useGmoLooksAway();
  const setProfile = useAppStore((s) => s.setProfile);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState({ email: false, password: false });

  const passwordRef = useRef<TextInputInstance | null>(null);
  const emailRef = useRef<TextInputInstance | null>(null);

  const emailValid = isEmailValid(email);
  const canSubmit = emailValid && password.length >= 6 && !loading;

  const handleLogin = async () => {
    setTouched({ email: true, password: true });
    setError(null);
    if (!canSubmit) return;
    setLoading(true);
    try {
      const { userId } = await signIn(email, password);

      const remoteProfile = await getProfile(userId);
      if (remoteProfile) {
        await setProfile(remoteProfile);
        router.replace('/(tabs)');
      } else {
        router.replace('/onboarding');
      }
    } catch (e: unknown) {
      setError(e instanceof AuthError ? e.message : 'Ha ocurrido un error inesperado.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPoster
      title="Hoy también"
      accent="se entrena."
      scene={gmo.scene}
      line={gmoLine(gmo.away ? 'password' : 'login', 0)}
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
        placeholder="Tu contraseña"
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
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={handleLogin}
      />

      <AuthLink label="¿Olvidaste tu contraseña?" align="flex-end" onPress={() => router.push('/auth/forgot-password')} />

      {error ? <AuthNotice tone="danger" message={error} /> : null}

      <PosterButton
        title="Entrar"
        onPress={handleLogin}
        loading={loading}
        disabled={!canSubmit}
        style={{ marginTop: spacing.md }}
      />

      <View style={{ marginTop: spacing.md }}>
        <AuthLink lead="¿Primera vez aquí?" label="Crea tu cuenta" onPress={() => router.push('/auth/signup')} />
      </View>
    </AuthPoster>
  );
}
