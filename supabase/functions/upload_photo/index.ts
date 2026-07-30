// supabase/functions/upload_photo/index.ts
// Único camino para subir fotos: revisa con OpenAI y guarda con service_role.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { PHOTO_LIMITS, reviewAndStore } from './core.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-photo-bucket',
};
const MAX_BYTES = Math.max(...Object.values(PHOTO_LIMITS));

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'invalid' }, 405);

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  );
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return json({ error: 'unauthorized' }, 401);
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES) return json({ error: 'too_large' }, 413);

  const result = await reviewAndStore(
    {
      userId: user.id,
      bucket: req.headers.get('x-photo-bucket'),
      bytes: new Uint8Array(await req.arrayBuffer()),
    },
    {
      apiKey: async () => {
        const { data, error } = await admin.rpc('moderation_api_key');
        if (error) throw error;
        return data as string | null;
      },
      fetch,
      store: async (bucket, path, bytes, mime) => {
        const storage = admin.storage.from(bucket);
        const { error } = await storage.upload(path, bytes, { contentType: mime, upsert: false });
        if (error) throw error;
        return storage.getPublicUrl(path).data.publicUrl;
      },
      newId: () => crypto.randomUUID(),
    },
  );
  return json(result.body, result.status);
});
