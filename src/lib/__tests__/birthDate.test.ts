import { formatBirthDateInput, parseBirthDate } from '@/lib/birthDate';
import { HEALTH_DATA_CONSENT_VERSION } from '@/lib/legal';

const today = new Date(2026, 11, 17, 23, 30);

describe('fecha de nacimiento', () => {
  it('inserta barras y permite borrar', () => {
    expect(formatBirthDateInput('0102')).toBe('01/02');
    expect(formatBirthDateInput('01021990')).toBe('01/02/1990');
    expect(formatBirthDateInput('01/0')).toBe('01/0');
    expect(formatBirthDateInput('01/')).toBe('01');
    expect(formatBirthDateInput('01/02/19901')).toBe('01/02/1990');
  });

  it('acepta justo 18 años y rechaza un día menos', () => {
    expect(parseBirthDate('17/12/2008', today)).toEqual({ state: 'valid', iso: '2008-12-17' });
    expect(parseBirthDate('18/12/2008', today).state).toBe('underage');
  });

  it.each(['31/02/1990', '29/02/1900', '00/01/1990', '01/13/1990', '01/01/1899', '01/01/2030', '01/01/0050'])(
    'rechaza %s',
    (value) => expect(parseBirthDate(value, today).state).toBe('invalid'),
  );

  it('trata el 29 de febrero como el servidor', () => {
    expect(parseBirthDate('29/02/2008', new Date(2026, 1, 28)).state).toBe('underage');
    expect(parseBirthDate('29/02/2008', new Date(2026, 2, 1)).state).toBe('valid');
  });

  it('no muestra error mientras se escribe', () => {
    expect(parseBirthDate('01/02', today)).toEqual({ state: 'incomplete' });
  });
});

it('la versión de consentimiento cumple el formato del servidor', () => {
  expect(HEALTH_DATA_CONSENT_VERSION).toMatch(/^[A-Za-z0-9 ()._+-]{1,60}$/);
});
