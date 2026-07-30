import { deletePost } from '@/lib/repos/posts';
import { uploadAvatar } from '@/lib/storage/photos';

const mockRemoved: string[][] = [];
let mockRow: { photo_url: string | null } | null = null;
let mockRemoveError: Error | null = null;
let mockInvoke: () => unknown = () => ({ data: { url: 'https://x/a.jpg' }, error: null });

jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('expo-file-system/legacy', () => ({
  EncodingType: { Base64: 'base64' },
  readAsStringAsync: async () => '/9j/',
}));
jest.mock('@/lib/supabase', () => {
  const query = {
    delete: () => query,
    eq: () => query,
    select: () => query,
    maybeSingle: async () => ({ data: mockRow, error: null }),
  };
  return {
    supabase: {
      from: () => query,
      functions: { invoke: async () => mockInvoke() },
      storage: {
        from: () => ({
          remove: async (paths: string[]) => {
            mockRemoved.push(paths);
            return { error: mockRemoveError };
          },
        }),
      },
    },
  };
});

beforeEach(() => {
  mockRemoved.length = 0;
  mockRemoveError = null;
});

describe('deletePost', () => {
  it('borra también el archivo de la foto', async () => {
    mockRow = { photo_url: 'https://h/storage/v1/object/public/post-photos/u1/a.jpg?v=1' };
    await deletePost('p1');
    expect(mockRemoved).toEqual([['u1/a.jpg']]);
  });

  it('no falla si la publicación ya se borró pero el archivo no', async () => {
    mockRemoveError = new Error('sin red');
    await expect(deletePost('p1')).resolves.toBeUndefined();
  });

  it('no toca archivos si no había foto', async () => {
    mockRow = { photo_url: null };
    await deletePost('p1');
    expect(mockRemoved).toEqual([]);
  });
});

describe('subida revisada', () => {
  const rejected = (error: string) => () => ({
    data: null,
    error: { context: { json: async () => ({ error }) } },
  });

  it('devuelve la URL de una foto aprobada', async () => {
    await expect(uploadAvatar('file://a')).resolves.toBe('https://x/a.jpg');
  });

  it('explica el rechazo y distingue la caída del servicio', async () => {
    mockInvoke = rejected('blocked');
    await expect(uploadAvatar('file://a')).rejects.toThrow('Normas de la comunidad');
    mockInvoke = rejected('unavailable');
    await expect(uploadAvatar('file://a')).rejects.toThrow('No pudimos revisar la foto');
    mockInvoke = () => ({ data: null, error: new Error('sin red') });
    await expect(uploadAvatar('file://a')).rejects.toThrow('No pudimos revisar la foto');
  });
});
