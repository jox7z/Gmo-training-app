/**
 * Color de avatar/comunidad a partir del nombre. Compartido entre CommunityCard y
 * CommunityDetailScreen. Solo tonos de brasa y neutros: distinguen sin ensuciar la paleta.
 */
import { colors } from '@/theme/tokens';

export const GRADIENT_COLORS = [
  colors.ember[100],
  colors.ember[200],
  colors.ember[300],
  colors.primary.DEFAULT,
  colors.text.primary,
  colors.text.secondary,
] as const;

export function colorForName(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return GRADIENT_COLORS[Math.abs(h) % GRADIENT_COLORS.length];
}
