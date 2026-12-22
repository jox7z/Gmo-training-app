import {
  buildServerUserDataExport,
  collectUserDataExport,
  DEVICE_EXPORT_NOTICE,
  userDataExportFileName,
  type UserDataExportInput,
} from '@/lib/downloadUserData';
import { parseServerDataExport } from '@/lib/repos/dataExport';
import type { UserProfile } from '@/store/app';
import { makeWorkout } from './helpers/fixtures';

jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('@/lib/supabase', () => ({ isSupabaseConfigured: true, supabase: {} }));

const profile = {
  id: 'u1',
  username: 'Ana_Fit',
  displayName: 'Ana',
  sex: 'female',
  weightKg: 60,
  heightCm: 165,
  unit: 'kg',
  level: 'beginner',
  goals: ['strength'],
  currentRank: 'bronze',
  rankPoints: 0,
  weeklyGoalDays: 3,
} as unknown as UserProfile;

const input: UserDataExportInput = {
  profile,
  routines: [],
  history: [makeWorkout()],
  achievements: { 'volume-1': '2026-12-01T00:00:00.000Z' },
};

const server = { format_version: 1, user_id: 'u1', posts: [{ id: 'p1' }] };

describe('parseServerDataExport', () => {
  it('acepta un objeto con format_version entero positivo', () => {
    expect(parseServerDataExport(server)).toBe(server);
  });

  it.each([null, undefined, 'x', [], {}, { format_version: '1' }, { format_version: 0 }, { format_version: 1.5 }])(
    'rechaza %p',
    (value) => {
      expect(parseServerDataExport(value)).toBeNull();
    },
  );
});

describe('buildServerUserDataExport', () => {
  it('conserva los datos del servidor y añade los logros del dispositivo', () => {
    const out = buildServerUserDataExport(server, input.achievements);
    expect(out).toMatchObject({ source: 'server', format_version: 1, posts: [{ id: 'p1' }] });
    expect(out.device.achievements).toEqual(input.achievements);
    expect(out.device.achievements).not.toBe(input.achievements);
  });
});

describe('collectUserDataExport', () => {
  it('usa el servidor cuando hay sesión real', async () => {
    const fetchServer = jest.fn(async () => server);
    const out = await collectUserDataExport(input, { canUseServer: true, fetchServer });
    expect(fetchServer).toHaveBeenCalledTimes(1);
    expect(out.source).toBe('server');
  });

  it('offline usa la copia local sin llamar al servidor', async () => {
    const fetchServer = jest.fn(async () => server);
    const out = await collectUserDataExport(input, { canUseServer: false, fetchServer });
    expect(fetchServer).not.toHaveBeenCalled();
    expect(out).toMatchObject({ source: 'device', aviso: DEVICE_EXPORT_NOTICE });
  });

  it('si el servidor falla, avisa de que la copia local es parcial', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const out = await collectUserDataExport(input, {
      canUseServer: true,
      fetchServer: async () => {
        throw new Error('red');
      },
    });
    expect(out.source).toBe('device');
    expect(out).toHaveProperty('workouts.total', 1);
    warn.mockRestore();
  });
});

describe('userDataExportFileName', () => {
  const now = new Date('2026-12-21T10:00:00.000Z');

  it('usa el usuario en minúsculas y la fecha', () => {
    expect(userDataExportFileName('Ana_Fit', now)).toBe('gmo-training-ana_fit-2026-12-21.json');
  });

  it('limpia caracteres no válidos y nunca queda vacío', () => {
    expect(userDataExportFileName('../é?', now)).toBe('gmo-training-usuario-2026-12-21.json');
  });
});
