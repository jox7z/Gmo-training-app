import { normalizeOtpCode, sanitizeOtpInput, OTP_CODE_LENGTH } from '@/lib/auth/otpCode';
import { humanizeAuthError } from '@/lib/authErrors';

describe('normalizeOtpCode', () => {
  it('acepta exactamente 6 cifras', () => {
    expect(OTP_CODE_LENGTH).toBe(6);
    expect(normalizeOtpCode('123456')).toBe('123456');
    expect(normalizeOtpCode('000123')).toBe('000123');
  });

  it('quita espacios, incluido el pegado "123 456"', () => {
    expect(normalizeOtpCode('123 456')).toBe('123456');
    expect(normalizeOtpCode('  1 2 3 4 5 6  ')).toBe('123456');
    expect(normalizeOtpCode('123\u00a0456\n')).toBe('123456');
  });

  it('quita guiones', () => {
    expect(normalizeOtpCode('123-456')).toBe('123456');
    expect(normalizeOtpCode('12-34-56')).toBe('123456');
    expect(normalizeOtpCode('123–456')).toBe('123456');
  });

  it('rechaza letras u otros símbolos', () => {
    expect(normalizeOtpCode('12a456')).toBeNull();
    expect(normalizeOtpCode('abcdef')).toBeNull();
    expect(normalizeOtpCode('123.456')).toBeNull();
  });

  it('rechaza códigos cortos, largos o vacíos', () => {
    expect(normalizeOtpCode('')).toBeNull();
    expect(normalizeOtpCode('12345')).toBeNull();
    expect(normalizeOtpCode('1234567')).toBeNull();
    expect(normalizeOtpCode('12345678')).toBeNull();
    expect(normalizeOtpCode('   ')).toBeNull();
  });
});

describe('sanitizeOtpInput', () => {
  it('deja solo cifras y corta a 6', () => {
    expect(sanitizeOtpInput('123 456')).toBe('123456');
    expect(sanitizeOtpInput('12-3a4')).toBe('1234');
    expect(sanitizeOtpInput('12345678')).toBe('123456');
    expect(sanitizeOtpInput('')).toBe('');
  });
});

describe('humanizeAuthError con códigos de un solo uso', () => {
  const expected = 'El código no es válido o caducó. Pide uno nuevo.';

  it('traduce código caducado', () => {
    expect(humanizeAuthError({ code: 'otp_expired', message: 'Token has expired or is invalid' })).toBe(expected);
  });

  it('traduce código inválido sin código de error', () => {
    expect(humanizeAuthError({ message: 'Token has expired or is invalid' })).toBe(expected);
    expect(humanizeAuthError({ code: 'invalid_otp', message: 'Invalid OTP' })).toBe(expected);
  });
});
