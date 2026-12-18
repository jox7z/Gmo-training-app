/**
 * Fecha de nacimiento del registro. El servidor es la autoridad
 * (`min_signup_age()` + `complete_signup`); esto solo evita enviar datos inválidos.
 */
export const MIN_SIGNUP_AGE = 18;
const MIN_BIRTH_DATE = '1900-01-01';

const pad = (value: number, size = 2) => String(value).padStart(size, '0');

/** Inserta las barras mientras se escribe: `01021990` → `01/02/1990`. */
export function formatBirthDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join('/');
}

export type BirthDateResult =
  | { state: 'incomplete' }
  | { state: 'invalid' | 'underage'; message: string }
  | { state: 'valid'; iso: string };

/** Valida `DD/MM/AAAA` con el calendario local y devuelve `AAAA-MM-DD`. */
export function parseBirthDate(input: string, today: Date = new Date()): BirthDateResult {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input.trim());
  if (!match) return { state: 'incomplete' };

  const [day, month, year] = match.slice(1).map(Number);
  const iso = `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const todayIso = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  if (
    month < 1 || month > 12 || day < 1 || day > daysInMonth ||
    iso < MIN_BIRTH_DATE || iso > todayIso
  ) {
    return { state: 'invalid', message: 'Esa fecha no es válida.' };
  }

  // Comparar texto ISO evita desfases de zona horaria y cubre el 29 de febrero.
  const cutoff = `${today.getFullYear() - MIN_SIGNUP_AGE}${todayIso.slice(4)}`;
  if (iso > cutoff) {
    return {
      state: 'underage',
      message: `Debes tener al menos ${MIN_SIGNUP_AGE} años para usar GMO.`,
    };
  }
  return { state: 'valid', iso };
}
