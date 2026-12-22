/// <reference types="node" />
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

import { isAlreadyPublished, publishErrorMessage } from '@/lib/publishError';

const pg = (code: string, message: string) => Object.assign(new Error(message), { code });

describe('publishErrorMessage', () => {
  it('nunca enseña el error técnico del servidor', () => {
    expect(publishErrorMessage(pg('42702', 'column reference "workout_id" is ambiguous'))).toBe(
      'No pudimos publicar. Inténtalo de nuevo en un momento.',
    );
    expect(publishErrorMessage(undefined)).toMatch(/No pudimos publicar/);
  });

  it('conserva el aviso del filtro y los errores propios', () => {
    expect(publishErrorMessage(pg('GMO01', 'Ese texto no cumple las Normas.'))).toBe(
      'Ese texto no cumple las Normas.',
    );
    expect(publishErrorMessage(new Error('La foto pesa demasiado.'))).toBe('La foto pesa demasiado.');
  });

  it('reconoce la falta de conexión', () => {
    expect(publishErrorMessage({ code: '', message: 'TypeError: Network request failed' })).toMatch(
      /Sin conexión/,
    );
  });

  it('distingue un reintento de otro duplicado', () => {
    expect(isAlreadyPublished(pg('23505', 'workout already published'))).toBe(true);
    expect(isAlreadyPublished(pg('23505', 'duplicate key'))).toBe(false);
  });
});

it('la última publish_workout califica siempre su parámetro workout_id', () => {
  // `workout_exercises.workout_id` hace ambiguo el nombre suelto y Postgres rechaza la publicación.
  const dir = join(process.cwd(), 'supabase/migrations');
  const sql = readdirSync(dir)
    .filter((file) => file.endsWith('.sql'))
    // Los archivos con fecha van después de los numéricos.
    .sort((a, b) => a.split('_')[0].length - b.split('_')[0].length || a.localeCompare(b))
    .map((file) => readFileSync(join(dir, file), 'utf8'))
    .filter((text) => text.includes('create or replace function public.publish_workout('))
    .pop()!;
  const body = sql
    .slice(sql.indexOf('begin'), sql.indexOf('$$;'))
    .replace(/--.*$/gm, '')
    .replace(/'[^']*'/g, "''");
  expect(body.match(/(?<![\w.])workout_id\b/g)).toBeNull();
});
