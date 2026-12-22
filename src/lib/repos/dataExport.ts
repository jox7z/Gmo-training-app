/**
 * Exportación de datos del servidor (RGPD art. 15/20).
 *
 * El RPC `export_my_data()` (SECURITY DEFINER, solo `authenticated`) devuelve en
 * un JSON todos los datos de la cuenta autenticada. La forma depende de
 * `format_version`; aquí solo se comprueba que sea un objeto válido.
 */

import { supabase } from '@/lib/supabase';

export interface ServerDataExport {
  format_version: number;
  exported_at?: string;
  [key: string]: unknown;
}

/** Valida la respuesta del RPC sin presuponer qué claves trae cada versión. */
export function parseServerDataExport(data: unknown): ServerDataExport | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const version = (data as { format_version?: unknown }).format_version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) return null;
  return data as ServerDataExport;
}

export async function fetchServerDataExport(): Promise<ServerDataExport> {
  const { data, error } = await supabase.rpc('export_my_data');
  if (error) throw error;
  const parsed = parseServerDataExport(data);
  if (!parsed) throw new Error('Respuesta de exportación no válida.');
  return parsed;
}
