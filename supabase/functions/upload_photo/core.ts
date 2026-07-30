// Revisa una foto y solo la guarda si pasa. Sin dependencias de Deno: se prueba con Jest.

export const PHOTO_LIMITS = {
  'post-photos': 8_388_608,
  avatars: 5_242_880,
  covers: 5_242_880,
} as const;
export type PhotoBucket = keyof typeof PHOTO_LIMITS;

/** Categorías que OpenAI evalúa en imágenes, sin `violence` (fotos de boxeo). */
const BLOCKED = ['sexual', 'violence/graphic', 'self-harm', 'self-harm/intent', 'self-harm/instructions'];

type PhotoType = { mime: string; ext: string };
export type UploadResult =
  | { status: 200; body: { url: string } }
  | { status: 400 | 413 | 422 | 503; body: { error: 'invalid' | 'too_large' | 'blocked' | 'unavailable' } };

export interface UploadDeps {
  apiKey: () => Promise<string | null>;
  fetch: (url: string, init: { method: string; headers: Record<string, string>; body: string; signal: AbortSignal }) =>
    Promise<{ ok: boolean; json: () => Promise<unknown> }>;
  store: (bucket: PhotoBucket, path: string, bytes: Uint8Array, mime: string) => Promise<string>;
  newId: () => string;
}

/** Mira los primeros bytes: el tipo que declara el cliente no es fiable. */
export function detectPhotoType(b: Uint8Array): PhotoType | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { mime: 'image/png', ext: 'png' };
  const ascii = (from: number) => String.fromCharCode(...b.subarray(from, from + 4));
  if (b.length > 12 && ascii(0) === 'RIFF' && ascii(8) === 'WEBP') return { mime: 'image/webp', ext: 'webp' };
  return null;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/** `null` = no se pudo revisar. */
async function isBlocked(bytes: Uint8Array, mime: string, deps: UploadDeps): Promise<boolean | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const key = await deps.apiKey();
    if (!key) return null;
    const response = await deps.fetch('https://api.openai.com/v1/moderations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'omni-moderation-latest',
        input: [{ type: 'image_url', image_url: { url: `data:${mime};base64,${toBase64(bytes)}` } }],
      }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { results?: { categories?: Record<string, unknown> }[] };
    const categories = data?.results?.[0]?.categories;
    if (typeof categories?.sexual !== 'boolean') return null;
    return BLOCKED.some((name) => categories[name] === true);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function reviewAndStore(
  input: { userId: string; bucket: string | null; bytes: Uint8Array },
  deps: UploadDeps,
): Promise<UploadResult> {
  const { userId, bucket, bytes } = input;
  if (!bucket || !Object.hasOwn(PHOTO_LIMITS, bucket)) return { status: 400, body: { error: 'invalid' } };
  const target = bucket as PhotoBucket;
  if (bytes.length > PHOTO_LIMITS[target]) return { status: 413, body: { error: 'too_large' } };
  const type = detectPhotoType(bytes);
  if (!type) return { status: 400, body: { error: 'invalid' } };

  const blocked = await isBlocked(bytes, type.mime, deps);
  if (blocked === null) return { status: 503, body: { error: 'unavailable' } };
  if (blocked) return { status: 422, body: { error: 'blocked' } };

  try {
    return { status: 200, body: { url: await deps.store(target, `${userId}/${deps.newId()}.${type.ext}`, bytes, type.mime) } };
  } catch {
    return { status: 503, body: { error: 'unavailable' } };
  }
}
