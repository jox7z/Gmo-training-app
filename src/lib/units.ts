import type { Unit } from '@/store/app';
import { formatNumericInput, parseNumericInput } from '@/lib/numericInput';

export const KG_TO_LB = 2.20462;

export function toDisplay(weightKg: number, unit: Unit): number {
  return unit === 'kg' ? weightKg : weightKg * KG_TO_LB;
}

export function fromDisplay(value: number, unit: Unit): number {
  return unit === 'kg' ? value : value / KG_TO_LB;
}

const BODY_WEIGHT_INPUT = { min: 0, max: 999, decimals: 2 };

/** Peso corporal escrito en la unidad visible → kg (2 decimales), o null si no es válido. */
export function parseBodyWeightInput(input: string, unit: Unit): number | null {
  const value = parseNumericInput(input, BODY_WEIGHT_INPUT);
  return value ? Math.round(fromDisplay(value, unit) * 100) / 100 : null;
}

/** Reexpresa el texto del campo al cambiar de unidad; lo no numérico queda igual. */
export function convertBodyWeightInput(input: string, from: Unit, to: Unit): string {
  const kg = from === to ? null : parseBodyWeightInput(input, from);
  return kg === null ? input : formatNumericInput(toDisplay(kg, to), 1);
}

/**
 * Formatea el peso de una SERIE de ejercicio. Un peso <= 0 se interpreta como
 * ejercicio de peso corporal y devuelve "Peso corporal".
 * NO usar para mostrar medidas de peso corporal del usuario (progress tracking);
 * para eso existe `formatWeight` en `@/lib/progress`.
 */
export function formatWeight(weightKg: number, unit: Unit, decimals = 1): string {
  if (weightKg <= 0) return 'Peso corporal';
  const v = toDisplay(weightKg, unit);
  return `${v.toFixed(decimals).replace(/\.0$/, '')} ${unit}`;
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}
