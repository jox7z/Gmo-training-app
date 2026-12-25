// Abre la app contra el proyecto de pruebas de Supabase (docs/rules/supabase.md).
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, renameSync } from 'node:fs';
import { parseEnv } from 'node:util';

// Sin punto inicial: Metro intenta compilar cualquier `.env.*` que no reconoce.
const FILE = 'pruebas.env';
// Nombres anteriores; algunos navegadores quitan el punto al descargar.
const OLD_FILES = ['.env.pruebas.local', 'env.pruebas.local'];
const PRODUCTION_REF = 'fonaipdjgiahypcittxo';

const old = OLD_FILES.find((name) => existsSync(name));
if (old && !existsSync(FILE)) renameSync(old, FILE);
if (!existsSync(FILE)) {
  console.error(`Falta ${FILE} en la carpeta del proyecto, con la dirección y la clave pública de pruebas.`);
  process.exit(1);
}
const env = parseEnv(readFileSync(FILE, 'utf8'));
const url = env.EXPO_PUBLIC_SUPABASE_URL;
if (!url || !env.EXPO_PUBLIC_SUPABASE_ANON_KEY || url.includes(PRODUCTION_REF)) {
  console.error(`${FILE} está incompleto o apunta al proyecto real.`);
  process.exit(1);
}

console.log(`\nAMBIENTE DE PRUEBAS: ${url}\n`);
// Las variables ya definidas ganan a las de .env, donde vive el proyecto real.
spawn(['npx expo start --go --clear', ...process.argv.slice(2)].join(' '), {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, ...env },
}).on('exit', (code) => process.exit(code ?? 0));
