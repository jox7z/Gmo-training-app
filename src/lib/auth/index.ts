import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { humanizeAuthError } from '@/lib/authErrors';
import { humanizeCallbackError, parseAuthCallbackUrl } from '@/lib/auth/callbackUrl';
import { normalizeOtpCode, OTP_CODE_LENGTH } from '@/lib/auth/otpCode';

export enum AuthErrorCode {
  USERNAME_TAKEN = 'USERNAME_TAKEN',
}

export class AuthError extends Error {
  constructor(
    public code: AuthErrorCode | string,
    message: string,
    public originalError?: unknown,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export interface SignUpParams {
  email: string;
  password: string;
}

export interface SignUpResponse {
  userId: string;
  needsEmailConfirmation: boolean;
}

export async function signUp({ email, password }: SignUpParams): Promise<SignUpResponse> {
  if (!isSupabaseConfigured) {
    throw new AuthError('UNKNOWN', 'Supabase no configurado');
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new AuthError('UNKNOWN', humanizeAuthError(error), error);
  }

  if (!data.user) {
    throw new AuthError('UNKNOWN', 'No se pudo crear el usuario.');
  }

  return {
    userId: data.user.id,
    needsEmailConfirmation: !data.session,
  };
}

export async function signIn(email: string, password: string): Promise<{ userId: string }> {
  if (!isSupabaseConfigured) {
    throw new AuthError('UNKNOWN', 'Supabase no configurado');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new AuthError('UNKNOWN', humanizeAuthError(error), error);
  }

  if (!data.user) {
    throw new AuthError('UNKNOWN', 'No se pudo obtener el usuario.');
  }

  return { userId: data.user.id };
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw new AuthError('UNKNOWN', humanizeAuthError(error), error);
}

export async function currentSession() {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new AuthError('UNKNOWN', humanizeAuthError(error), error);
  return data.session;
}

/**
 * Returns the authenticated user's id, or null if there's no session (or
 * Supabase isn't configured). Lets app/* code stay out of the supabase client.
 */
export async function getCurrentUserId(): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function getCurrentUser(): Promise<{ id: string; email: string } | null> {
  if (!isSupabaseConfigured) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return { id: data.user.id, email: data.user.email ?? '' };
}

export async function isProfileComplete(userId: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  const { data, error } = await supabase.rpc('is_profile_complete', { uid: userId });
  if (error) throw new AuthError('UNKNOWN', humanizeAuthError(error), error);
  return !!data;
}

export async function checkUsernameAvailable(username: string): Promise<boolean> {
  if (!isSupabaseConfigured) return true;
  const { data, error } = await supabase.rpc('check_username_available', {
    uname: username.toLowerCase().trim(),
  });
  if (error) {
    throw new AuthError('UNKNOWN', humanizeAuthError(error), error);
  }
  return !!data;
}

export interface CompleteSignupParams {
  displayName: string;
  username: string;
  weightKg?: number;
  heightCm?: number;
  unit?: 'kg' | 'lb';
  level?: string;
  goal?: string;
  goals?: string[];
  weeklyGoalDays?: number;
  /** AAAA-MM-DD. El servidor exige la edad mínima. */
  birthDate: string;
  /** Versión del texto de consentimiento que el usuario marcó. */
  healthDataConsentVersion: string;
}

export async function completeSignup(params: CompleteSignupParams): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new AuthError('UNKNOWN', 'Supabase no configurado');
  }

  const { error } = await supabase.rpc('complete_signup', {
    uname: params.username.toLowerCase().trim(),
    display_name: params.displayName.trim(),
    weight_kg: params.weightKg ?? null,
    height_cm: params.heightCm ?? null,
    level: params.level ?? null,
    // `goal` es legacy: el RPC lo deriva de goals[0] (migración 0041).
    goal: null,
    goals: params.goals?.length ? params.goals : null,
    weekly_goal_days: params.weeklyGoalDays ?? null,
    birth_date: params.birthDate,
    health_data_consent_version: params.healthDataConsentVersion,
  });

  if (error) {
    if ((error as { code?: string }).code === '23505') {
      throw new AuthError(AuthErrorCode.USERNAME_TAKEN, humanizeAuthError(error), error);
    }
    throw new AuthError('UNKNOWN', humanizeAuthError(error), error);
  }
}

export async function resendConfirmationEmail(email: string): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new AuthError('UNKNOWN', 'Supabase no configurado');
  }
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
  });
  if (error) throw new AuthError('UNKNOWN', humanizeAuthError(error), error);
}

export async function resetPasswordForEmail(email: string, redirectTo?: string): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new AuthError('UNKNOWN', 'Supabase no configurado');
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
  if (error) throw new AuthError('UNKNOWN', humanizeAuthError(error), error);
}

/**
 * Verifica el código de 6 cifras del email de recuperación. Si es válido,
 * Supabase crea la sesión temporal (evento PASSWORD_RECOVERY) con la que
 * `updatePassword` cambia la contraseña. No depende de abrir el enlace.
 */
export async function verifyRecoveryCode(email: string, code: string): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new AuthError('UNKNOWN', 'Supabase no configurado');
  }
  const token = normalizeOtpCode(code);
  if (!token) {
    throw new AuthError('INVALID_OTP', `El código debe tener ${OTP_CODE_LENGTH} cifras.`);
  }
  const { data, error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token,
    type: 'recovery',
  });
  if (error) throw new AuthError('UNKNOWN', humanizeAuthError(error), error);
  if (!data.session) {
    throw new AuthError('UNKNOWN', 'El código no es válido o caducó. Pide uno nuevo.');
  }
}

/**
 * Aplica el enlace con el que Supabase vuelve a la app: guarda la sesión
 * temporal (recuperación) o la definitiva (confirmación de email).
 * Devuelve `null` si la URL no es un retorno de auth.
 */
export async function applyAuthCallbackUrl(
  url: string,
): Promise<{ type: string | null; error?: string } | null> {
  if (!isSupabaseConfigured) return null;
  const callback = parseAuthCallbackUrl(url);
  if (!callback) return null;
  if (callback.kind === 'error') {
    return { type: null, error: humanizeCallbackError(callback.code) };
  }
  const { error } =
    callback.kind === 'tokens'
      ? await supabase.auth.setSession({
          access_token: callback.accessToken,
          refresh_token: callback.refreshToken,
        })
      : await supabase.auth.exchangeCodeForSession(callback.code);
  if (error) return { type: callback.type, error: humanizeCallbackError(null) };
  return { type: callback.type };
}

export async function updatePassword(password: string): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new AuthError('UNKNOWN', 'Supabase no configurado');
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new AuthError('UNKNOWN', humanizeAuthError(error), error);
}
