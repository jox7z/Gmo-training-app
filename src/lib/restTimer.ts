/** Descansos que se ofrecen, en segundos. Sin valor, el reloj solo cuenta hacia arriba. */
export const REST_OPTIONS = [30, 45, 60, 90, 120, 150, 180, 240, 300] as const;

export const REST_STEP = 15;
const MIN_REST = 5;
const MAX_REST = 3600;

/** Descanso elegido y utilizable; cualquier otra cosa es "sin tiempo". */
export function validRestTimer(value: unknown): number | undefined {
  return Number.isInteger(value) && (value as number) >= MIN_REST && (value as number) <= MAX_REST
    ? (value as number)
    : undefined;
}

/** 90 → "1:30". */
export function formatRest(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Para el lector de pantalla: 90 → "1 minuto y 30 segundos". */
export function spokenRest(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return [
    minutes > 0 && `${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`,
    rest > 0 && `${rest} segundos`,
  ]
    .filter(Boolean)
    .join(' y ');
}

/** Ajuste de ±15 s sobre un descanso en marcha: nunca termina antes de lo ya descansado. */
export function adjustRest(target: number, delta: number, elapsed: number): number {
  return Math.min(MAX_REST, Math.max(target + delta, elapsed, MIN_REST));
}
