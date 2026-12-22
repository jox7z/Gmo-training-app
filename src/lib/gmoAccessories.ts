/**
 * gmoAccessories.ts — qué accesorios lleva GMO según el rango. Datos puros; el
 * dibujo vive en `GmoCharacter`.
 */
import { RANKS, type RankId } from '@/theme/tokens';

export type AccessoryId =
  | 'sweatband'
  | 'wristbands'
  | 'chain'
  | 'sunglasses'
  | 'antennaDiamond'
  | 'gloves'
  | 'belt'
  | 'cape';

/** Accesorio que desbloquea cada rango. `rookie` va sin nada. */
export const RANK_ACCESSORY: Record<Exclude<RankId, 'rookie'>, AccessoryId> = {
  bronze: 'sweatband',
  silver: 'wristbands',
  gold: 'chain',
  platinum: 'sunglasses',
  diamond: 'antennaDiamond',
  elite: 'gloves',
  titan: 'belt',
  olympus: 'cape',
};

export const MAX_ACCESSORIES = 3;

/**
 * Regla: GMO lleva solo los 3 accesorios desbloqueados más recientes, siempre
 * con el del rango actual, para no recargar el dibujo. De paso, nunca coinciden
 * dos que ocupan el mismo sitio (cinta y gafas, muñequeras y guantes).
 * Un id desconocido no lleva nada: el `legend` antiguo se convierte antes.
 */
export function accessoriesForRank(rankId: RankId): AccessoryId[] {
  const tier = RANKS.findIndex((rank) => rank.id === rankId);
  return RANKS.slice(0, tier + 1)
    .flatMap((rank) => (rank.id === 'rookie' ? [] : [RANK_ACCESSORY[rank.id]]))
    .slice(-MAX_ACCESSORIES);
}
