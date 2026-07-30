/**
 * El filtro de fotos es requisito de App Store: una foto sin revisar, o que no
 * se pudo revisar, nunca debe guardarse.
 */
import { reviewAndStore, type UploadDeps } from '../../../supabase/functions/upload_photo/core';

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const clean = { sexual: false, violence: false, 'violence/graphic': false };

function setup(reply: { ok?: boolean; body?: unknown; fails?: boolean; key?: string | null } = {}) {
  const store = jest.fn(async (bucket: string, path: string) => `https://x/${bucket}/${path}`);
  const fetch = jest.fn(async () => {
    if (reply.fails) throw new Error('sin red');
    return {
      ok: reply.ok ?? true,
      json: async () => reply.body ?? { results: [{ categories: clean }] },
    };
  });
  const deps: UploadDeps = {
    apiKey: async () => (reply.key === undefined ? 'clave' : reply.key),
    fetch,
    store,
    newId: () => 'id',
  };
  const run = (bucket: string | null = 'avatars', bytes = JPEG) =>
    reviewAndStore({ userId: 'u1', bucket, bytes }, deps);
  return { run, store, fetch };
}

describe('reviewAndStore', () => {
  it('guarda una foto limpia en la carpeta de quien la sube', async () => {
    const { run, store } = setup();
    await expect(run()).resolves.toEqual({ status: 200, body: { url: 'https://x/avatars/u1/id.jpg' } });
    expect(store).toHaveBeenCalledWith('avatars', 'u1/id.jpg', JPEG, 'image/jpeg');
  });

  it.each(['sexual', 'violence/graphic', 'self-harm'])('rechaza %s', async (category) => {
    const { run, store } = setup({ body: { results: [{ categories: { ...clean, [category]: true } }] } });
    await expect(run()).resolves.toEqual({ status: 422, body: { error: 'blocked' } });
    expect(store).not.toHaveBeenCalled();
  });

  it.each([
    ['sin clave', { key: null }],
    ['sin red', { fails: true }],
    ['con error del servicio', { ok: false }],
    ['con respuesta vacía', { body: {} }],
    ['sin la categoría sexual', { body: { results: [{ categories: {} }] } }],
  ])('no guarda nada %s', async (_name, reply) => {
    const { run, store } = setup(reply);
    await expect(run()).resolves.toEqual({ status: 503, body: { error: 'unavailable' } });
    expect(store).not.toHaveBeenCalled();
  });

  it('rechaza destinos, formatos y tamaños inválidos sin gastar una revisión', async () => {
    const { run, fetch } = setup();
    expect((await run('otro')).status).toBe(400);
    expect((await run('toString')).status).toBe(400);
    expect((await run(null)).status).toBe(400);
    expect((await run('avatars', new Uint8Array([0x3c, 0x73, 0x76, 0x67]))).status).toBe(400);
    const big = new Uint8Array(5_242_881);
    big.set(JPEG);
    expect((await run('avatars', big)).status).toBe(413);
    expect(fetch).not.toHaveBeenCalled();
  });
});
