import { deleteAccount } from '@/lib/repos/profile';

const mockCalls: string[] = [];
const mockFiles: Record<string, string[]> = {};
let mockCanRemove = true;

jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('expo-file-system/legacy', () => ({}));
jest.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    rpc: async (name: string) => {
      mockCalls.push(name);
      return { data: null, error: null };
    },
    storage: {
      from: (bucket: string) => ({
        list: async () => ({
          data: (mockFiles[bucket] ?? []).slice(0, 100).map((name) => ({ name })),
          error: null,
        }),
        remove: async (paths: string[]) => {
          mockCalls.push(`${bucket}:${paths.length}:${paths[0]}`);
          if (!mockCanRemove) return { data: [], error: null };
          mockFiles[bucket] = mockFiles[bucket].slice(paths.length);
          return { data: paths, error: null };
        },
      }),
    },
  },
}));

beforeEach(() => {
  mockCalls.length = 0;
  mockCanRemove = true;
  mockFiles['post-photos'] = Array.from({ length: 130 }, (_, i) => `${i}.jpg`);
  mockFiles.avatars = ['a.jpg'];
  mockFiles.covers = [];
});

describe('borrar cuenta', () => {
  it('borra todos los archivos propios antes de la cuenta', async () => {
    await deleteAccount('u1');
    expect(mockCalls).toEqual([
      'post-photos:100:u1/0.jpg',
      'post-photos:30:u1/100.jpg',
      'avatars:1:u1/a.jpg',
      'delete_user_account',
    ]);
  });

  it('no borra la cuenta si las fotos no se pudieron borrar', async () => {
    mockCanRemove = false;
    await expect(deleteAccount('u1')).rejects.toThrow('fotos');
    expect(mockCalls).not.toContain('delete_user_account');
  });
});
