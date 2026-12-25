import { completeSignup } from '@/lib/auth';
import { getProfile, updateProfile } from '@/lib/repos/profile';

const mockRpc = jest.fn();
const mockUpdate = jest.fn();
let mockUpdated: { data: unknown; error: unknown };

jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    // Solo `update`: select('*') y upsert están prohibidos por los grants de live.
    from: () => ({
      update: (fields: unknown) => {
        mockUpdate(fields);
        return { eq: () => ({ select: () => ({ maybeSingle: async () => mockUpdated }) }) };
      },
    }),
  },
}));

const row = {
  id: 'u1', username: 'ana', display_name: 'Ana', avatar_url: 'https://x/a.jpg',
  weight_kg: 60, height_cm: 165, unit_preference: 'kg', experience_level: 'beginner',
  goals: ['strength'], current_rank: 'bronze', rank_points: 0, weekly_goal_days: 5, sex: null,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockUpdated = { data: { id: 'u1' }, error: null };
});

describe('perfil propio', () => {
  it('se lee con get_my_profile y conserva la foto', async () => {
    mockRpc.mockResolvedValue({ data: row, error: null });
    expect(await getProfile('u1')).toMatchObject({
      id: 'u1', weightKg: 60, weeklyGoalDays: 5, avatarUrl: 'https://x/a.jpg',
    });
    expect(mockRpc).toHaveBeenCalledWith('get_my_profile');
  });

  it('distingue perfil inexistente de un fallo o de otra sesión', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await getProfile('u1')).toBeNull();
    mockRpc.mockResolvedValueOnce({ data: null, error: { code: '42501' } });
    await expect(getProfile('u1')).rejects.toEqual({ code: '42501' });
    mockRpc.mockResolvedValueOnce({ data: row, error: null });
    await expect(getProfile('otro')).rejects.toThrow();
  });

  it('guarda con update sin borrar una foto remota', async () => {
    mockRpc.mockResolvedValue({ data: row, error: null });
    const profile = (await getProfile('u1'))!;
    await updateProfile(profile);
    expect(mockUpdate.mock.calls[0][0]).toMatchObject({ avatar_url: 'https://x/a.jpg' });
    expect(mockUpdate.mock.calls[0][0]).not.toHaveProperty('id');
    expect(mockUpdate.mock.calls[0][0]).not.toHaveProperty('rank_points');
    expect(mockUpdate.mock.calls[0][0]).not.toHaveProperty('current_rank');
    await updateProfile({ ...profile, avatarUrl: undefined });
    expect(mockUpdate.mock.calls[1][0]).not.toHaveProperty('avatar_url');
  });

  it('guarda y recupera la biografía', async () => {
    mockRpc.mockResolvedValue({ data: { ...row, bio: 'Pierna los lunes' }, error: null });
    const profile = (await getProfile('u1'))!;
    expect(profile.bio).toBe('Pierna los lunes');
    await updateProfile(profile);
    expect(mockUpdate.mock.calls[0][0]).toMatchObject({ bio: 'Pierna los lunes' });
    await updateProfile({ ...profile, bio: '  ' });
    expect(mockUpdate.mock.calls[1][0]).toMatchObject({ bio: null });
  });

  it('avisa si no se actualizó ninguna fila', async () => {
    mockRpc.mockResolvedValue({ data: row, error: null });
    const profile = (await getProfile('u1'))!;
    mockUpdated = { data: null, error: null };
    await expect(updateProfile(profile)).rejects.toThrow('No se encontró');
  });
});

describe('registro', () => {
  const params = {
    displayName: 'Ana', username: 'Ana', birthDate: '1990-02-01',
    healthDataConsentVersion: '2026-12-17',
  };

  it('envía fecha de nacimiento y consentimiento', async () => {
    mockRpc.mockResolvedValue({ error: null });
    await completeSignup(params);
    expect(mockRpc).toHaveBeenCalledWith('complete_signup', expect.objectContaining({
      birth_date: '1990-02-01', health_data_consent_version: '2026-12-17',
    }));
  });

  it('traduce el rechazo por edad', async () => {
    mockRpc.mockResolvedValue({ error: { code: '22023', message: 'below minimum signup age' } });
    await expect(completeSignup(params)).rejects.toThrow('18 años');
  });
});
