// Genera supabase/functions/email-assets/gmo.ts a partir de assets/brand/gmo-email.png.
// La imagen va embebida en la función: los correos no pueden usar imágenes en línea
// (Gmail bloquea data:) y así no depende de ninguna clave de Storage.
// Uso: node scripts/generate-email-assets.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const png = readFileSync(new URL('../assets/brand/gmo-email.png', import.meta.url));
const out = new URL('../supabase/functions/email-assets/gmo.ts', import.meta.url);
writeFileSync(
  out,
  `// Generado por scripts/generate-email-assets.mjs. No editar a mano.\n` +
    `export const GMO_PNG_BASE64 =\n  '${png.toString('base64')}';\n`,
);
console.log(`gmo.ts: ${png.length} bytes de PNG`);
