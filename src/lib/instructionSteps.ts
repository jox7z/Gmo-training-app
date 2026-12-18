/** Divide unas instrucciones corridas en pasos, uno por frase. */
export function instructionSteps(text: string): string[] {
  const steps = text
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¡¿])/)
    .map((step) => step.trim())
    .filter(Boolean);
  return steps;
}
