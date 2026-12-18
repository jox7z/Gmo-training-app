/**
 * Lee el enlace con el que Supabase vuelve a la app (recuperar contraseña,
 * confirmar email). Puro: se prueba sin red.
 *
 * Supabase devuelve los datos en el fragmento (`#access_token=…`, flujo
 * implícito) o en la query (`?code=…`, PKCE; `?error=…`).
 */
export type AuthCallback =
  | { kind: 'tokens'; accessToken: string; refreshToken: string; type: string | null }
  | { kind: 'code'; code: string; type: string | null }
  | { kind: 'error'; code: string | null; description: string }
  | null;

export function parseAuthCallbackUrl(url: string): AuthCallback {
  const params = new URLSearchParams();
  const hashIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');
  if (queryIndex >= 0) {
    const end = hashIndex > queryIndex ? hashIndex : url.length;
    new URLSearchParams(url.slice(queryIndex + 1, end)).forEach((v, k) => params.set(k, v));
  }
  if (hashIndex >= 0) {
    new URLSearchParams(url.slice(hashIndex + 1)).forEach((v, k) => params.set(k, v));
  }

  const type = params.get('type');
  const error = params.get('error_description') ?? params.get('error');
  if (error) {
    return { kind: 'error', code: params.get('error_code'), description: error };
  }
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (accessToken && refreshToken) {
    return { kind: 'tokens', accessToken, refreshToken, type };
  }
  const code = params.get('code');
  if (code) return { kind: 'code', code, type };
  return null;
}

/** Mensaje en español para los errores que trae el enlace. */
export function humanizeCallbackError(code: string | null): string {
  if (code === 'otp_expired') {
    return 'El enlace caducó o ya se usó. Pide uno nuevo.';
  }
  return 'El enlace no es válido. Pide uno nuevo.';
}
