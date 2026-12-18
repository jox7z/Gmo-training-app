import { parseAuthCallbackUrl, humanizeCallbackError } from '@/lib/auth/callbackUrl';

describe('parseAuthCallbackUrl', () => {
  it('lee tokens del fragmento de recuperación', () => {
    expect(
      parseAuthCallbackUrl('gmo://auth/reset-password#access_token=a&refresh_token=r&type=recovery&expires_in=3600'),
    ).toEqual({ kind: 'tokens', accessToken: 'a', refreshToken: 'r', type: 'recovery' });
  });

  it('funciona con la URL de Expo Go', () => {
    expect(
      parseAuthCallbackUrl('exp://192.168.1.5:8081/--/auth/reset-password#access_token=a&refresh_token=r&type=recovery'),
    ).toMatchObject({ kind: 'tokens', type: 'recovery' });
  });

  it('lee el código PKCE de la query', () => {
    expect(parseAuthCallbackUrl('gmo://auth/reset-password?code=xyz')).toEqual({ kind: 'code', code: 'xyz', type: null });
  });

  it('prioriza el error, venga en query o fragmento', () => {
    expect(
      parseAuthCallbackUrl('gmo://auth/reset-password#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'),
    ).toEqual({ kind: 'error', code: 'otp_expired', description: 'Email link is invalid or has expired' });
  });

  it('ignora enlaces normales', () => {
    expect(parseAuthCallbackUrl('gmo://exercise/bench-press')).toBeNull();
    expect(parseAuthCallbackUrl('gmo://auth/reset-password#access_token=a')).toBeNull();
  });

  it('explica el enlace caducado', () => {
    expect(humanizeCallbackError('otp_expired')).toMatch(/caducó/);
    expect(humanizeCallbackError(null)).toMatch(/no es válido/);
  });
});
