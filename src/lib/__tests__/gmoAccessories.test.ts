import { RANKS, type RankId } from '@/theme/tokens';

import { MAX_ACCESSORIES, RANK_ACCESSORY, accessoriesForRank } from '../gmoAccessories';

describe('accesorios de GMO por rango', () => {
  it('rookie y un id desconocido no llevan nada', () => {
    expect(accessoriesForRank('rookie')).toEqual([]);
    expect(accessoriesForRank('legend' as RankId)).toEqual([]);
  });

  it('lleva los 3 más recientes y siempre el del rango actual', () => {
    expect(accessoriesForRank('bronze')).toEqual(['sweatband']);
    expect(accessoriesForRank('gold')).toEqual(['sweatband', 'wristbands', 'chain']);
    expect(accessoriesForRank('olympus')).toEqual(['gloves', 'belt', 'cape']);
    for (const { id } of RANKS) {
      if (id === 'rookie') continue;
      const worn = accessoriesForRank(id);
      expect(worn.length).toBeLessThanOrEqual(MAX_ACCESSORIES);
      expect(worn[worn.length - 1]).toBe(RANK_ACCESSORY[id]);
    }
  });

  it('nunca junta dos accesorios del mismo sitio', () => {
    for (const { id } of RANKS) {
      const worn = accessoriesForRank(id);
      expect(worn.includes('sweatband') && worn.includes('sunglasses')).toBe(false);
      expect(worn.includes('wristbands') && worn.includes('gloves')).toBe(false);
    }
  });
});
