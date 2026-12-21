/**
 * Código de un solo uso que Supabase envía por email (recuperar contraseña).
 * La longitud debe coincidir con `mailer_otp_length` del proyecto (6).
 */
export const OTP_CODE_LENGTH = 6;

// Espacios (incluido el no separable) y guiones/rayas que trae un código pegado.
const SEPARATORS = /[\s\u00a0\-\u2010-\u2015]/g;
const VALID_CODE = new RegExp(`^\\d{${OTP_CODE_LENGTH}}$`);

/** Devuelve el código limpio solo si son exactamente 6 cifras; si no, `null`. */
export function normalizeOtpCode(input: string): string | null {
  const code = input.replace(SEPARATORS, '');
  return VALID_CODE.test(code) ? code : null;
}

/** Limpia lo que se escribe o pega en el campo: solo cifras, máximo 6. */
export function sanitizeOtpInput(input: string): string {
  return input.replace(/\D/g, '').slice(0, OTP_CODE_LENGTH);
}
