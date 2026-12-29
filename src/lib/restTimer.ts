/** Descanso estándar inicial; cada persona lo cambia o lo apaga. */
export const DEFAULT_REST = 90;

/** Descansos que se ofrecen, en segundos. */
export const REST_OPTIONS = [30, 45, 60, 90, 120, 150, 180, 240, 300] as const;

export const REST_STEP = 15;
const MIN_REST = 5;
const MAX_REST = 3600;

/** Descanso guardado y utilizable; 0 es "sin tiempo". Lo demás se ignora. */
export function validRestTimer(value: unknown): number | undefined {
  const seconds = value as number;
  return Number.isInteger(value) && (seconds === 0 || (seconds >= MIN_REST && seconds <= MAX_REST))
    ? seconds
    : undefined;
}

/** Lo que cuenta de verdad: el del ejercicio o el estándar. `undefined` = sin cuenta atrás. */
export function resolveRest(own: number | undefined, standard: number): number | undefined {
  return (own ?? standard) || undefined;
}

export function restLabel(seconds: number | undefined): string {
  return seconds ? formatRest(seconds) : 'sin tiempo';
}

/** 90 → "1:30". */
export function formatRest(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Lo que marca el reloj del descanso, igual en el anillo y en "Ruta". */
export function restClock(elapsed: number, countdown?: number): { label: string; value: string } {
  if (countdown === undefined) return { label: 'Descanso', value: formatRest(elapsed) };
  return elapsed >= countdown
    ? { label: 'Descanso listo', value: `+${formatRest(elapsed - countdown)}` }
    : { label: 'Descanso', value: formatRest(countdown - elapsed) };
}

/** Para el lector de pantalla: 90 → "1 minuto y 30 segundos". */
export function spokenRest(seconds: number): string {
  if (seconds === 0) return 'sin tiempo';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return [
    minutes > 0 && `${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`,
    rest > 0 && `${rest} segundos`,
  ]
    .filter(Boolean)
    .join(' y ');
}

/**
 * Ajuste de ±15 s sobre un descanso en marcha. Restar no baja de lo ya descansado; si ya
 * terminó, sumar da tiempo desde ahora y restar no hace nada.
 */
export function adjustRest(target: number, delta: number, elapsed: number): number {
  if (elapsed >= target) return delta > 0 ? Math.min(MAX_REST, elapsed + delta) : target;
  return Math.min(MAX_REST, Math.max(target + delta, elapsed, MIN_REST));
}
