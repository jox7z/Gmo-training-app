// supabase/functions/email-assets/index.ts
// Imágenes públicas para los correos de Auth (sin JWT: los clientes de correo no lo envían).
// Solo sirve archivos conocidos y de solo lectura; nada de datos de usuarios.

import { GMO_PNG_BASE64 } from './gmo.ts';

const GMO_PNG = Uint8Array.from(atob(GMO_PNG_BASE64), (c) => c.charCodeAt(0));

Deno.serve((req: Request) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  if (!new URL(req.url).pathname.endsWith('/gmo.png')) {
    return new Response('Not found', { status: 404 });
  }
  return new Response(req.method === 'HEAD' ? null : GMO_PNG, {
    headers: {
      'Content-Type': 'image/png',
      'Content-Length': String(GMO_PNG.byteLength),
      'Cache-Control': 'public, max-age=86400',
    },
  });
});
