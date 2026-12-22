/**
 * Traduce un fallo al publicar a algo que la persona pueda entender y resolver.
 * Los errores de Postgres llegan en inglés técnico y nunca se enseñan tal cual.
 */
export function publishErrorMessage(error: unknown): string {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
  const text = typeof message === 'string' ? message : '';

  // El filtro de contenido ya responde en español.
  if (code === 'GMO01' || code === 'GMO02') return text;
  if (/network|failed to fetch|fetch failed|timed? ?out/i.test(text)) {
    return 'Sin conexión. Comprueba tu internet e inténtalo de nuevo.';
  }
  // Los errores propios de la app (fotos, sincronización) no llevan código.
  if (code === undefined && error instanceof Error && text) return text;
  return 'No pudimos publicar. Inténtalo de nuevo en un momento.';
}

/** El intento anterior sí llegó al servidor aunque la respuesta se perdiera. */
export function isAlreadyPublished(error: unknown): boolean {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
  return code === '23505' && message === 'workout already published';
}
