import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from '@/lib/supabase';

const POST_BUCKET = 'post-photos';
const AVATAR_BUCKET = 'avatars';
const COVER_BUCKET = 'covers';

async function readFileAsArrayBuffer(fileUri: string): Promise<ArrayBuffer> {
  const b64 = await FileSystem.readAsStringAsync(fileUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return decode(b64);
}

function withTimeout<T>(promise: Promise<T>, ms: number, msg: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(msg)), ms),
    ),
  ]);
}

const UPLOAD_ERRORS: Record<string, string> = {
  blocked: 'Esa foto no cumple las Normas de la comunidad. Elige otra.',
  too_large: 'La foto pesa demasiado. Elige otra más ligera.',
  invalid: 'No pudimos leer esa foto. Usa una imagen JPG, PNG o WebP.',
};

/**
 * Sube una foto local y devuelve su URL pública. El servidor (`upload_photo`) la
 * revisa antes de guardarla: los buckets no aceptan subidas directas del cliente.
 *
 * Lee con expo-file-system + base64-arraybuffer porque `fetch(fileUri).arrayBuffer()`
 * devuelve datos vacíos o corruptos con URIs file:// en Android/iOS.
 */
async function uploadReviewedPhoto(bucket: string, fileUri: string): Promise<string> {
  const { data, error } = await withTimeout(
    supabase.functions.invoke<{ url: string }>('upload_photo', {
      body: await readFileAsArrayBuffer(fileUri),
      headers: { 'x-photo-bucket': bucket },
    }),
    45_000,
    'La subida de la foto tardó demasiado, intenta de nuevo.',
  );
  if (error) {
    const response = (error as { context?: { json?: () => Promise<{ error?: string }> } }).context;
    const reason = await response?.json?.().catch(() => null);
    throw new Error(
      UPLOAD_ERRORS[reason?.error ?? ''] ?? 'No pudimos revisar la foto. Inténtalo de nuevo en un momento.',
    );
  }
  if (!data?.url) throw new Error('No pudimos subir la foto. Inténtalo de nuevo.');
  return data.url;
}

export const uploadPostPhoto = (fileUri: string) => uploadReviewedPhoto(POST_BUCKET, fileUri);
export const uploadAvatar = (fileUri: string) => uploadReviewedPhoto(AVATAR_BUCKET, fileUri);
export const uploadCover = (fileUri: string) => uploadReviewedPhoto(COVER_BUCKET, fileUri);

/** Borra el archivo de una publicación. SQL no puede hacerlo: solo la API de Storage. */
export async function deletePostPhoto(photoUrl: string): Promise<void> {
  const path = photoUrl.split(`/object/public/${POST_BUCKET}/`)[1]?.split('?')[0];
  if (!path) return;
  const { error } = await supabase.storage.from(POST_BUCKET).remove([path]);
  if (error) throw error;
}

/** Borra todos los archivos propios de los tres buckets. Reintentable. */
export async function deleteUserFiles(userId: string): Promise<void> {
  for (const bucket of [POST_BUCKET, AVATAR_BUCKET, COVER_BUCKET]) {
    const storage = supabase.storage.from(bucket);
    for (;;) {
      const { data, error } = await storage.list(userId, { limit: 100 });
      if (error) throw error;
      if (!data?.length) break;
      const { data: removed, error: removeError } = await storage.remove(
        data.map((file) => `${userId}/${file.name}`),
      );
      if (removeError) throw removeError;
      // Sin avance (permiso denegado devuelve lista vacía): no repetir sin fin.
      if (!removed?.length) throw new Error('No pudimos borrar tus fotos. Intenta de nuevo.');
    }
  }
}
