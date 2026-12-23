/**
 * Texto estático de la hoja "Cómo funciona el ranking".
 *
 * Solo explica lo que existe hoy (nunca "próximamente").
 */
import { RANKS } from '@/theme/tokens';

export const RANKING_INFO_TITLE = 'Cómo funciona el ranking';

export interface RankingInfoSection {
  title: string;
  lines: readonly string[];
}

export const RANKING_INFO_SECTIONS: readonly RankingInfoSection[] = [
  {
    title: 'Cómo se ganan puntos',
    lines: [
      '+10 puntos por cada día que entrenas (cuenta uno por día).',
      '+30 puntos al cumplir tu meta semanal.',
    ],
  },
  {
    title: 'Ligas semanales',
    lines: [
      'Cada semana empieza el lunes: grupos de hasta 20 personas de tu mismo rango.',
      'Entras con tu primer día de entreno de la semana.',
      'Al cerrar la semana, el podio suma puntos extra: +50, +30 y +20.',
      'Nadie baja de rango ni pierde puntos.',
      'Puedes salir de las ligas en Comunidad, Liga.',
    ],
  },
];

/** Lo que da el servidor por cada cosa, en corto para "Tu rango". */
export const RANK_POINT_FACTS = [
  { label: 'Día de entreno', points: 10 },
  { label: 'Meta semanal', points: 30 },
  { label: 'Ganar la liga', points: 50 },
] as const;

export const RANKING_INFO_RANKS_TITLE = 'Los rangos';

export const RANKING_INFO_NEVER_DROP = 'Tus puntos nunca bajan: no se pierde un rango.';

export const RANKING_INFO_FASTER: RankingInfoSection = {
  title: 'Cómo subir más rápido',
  lines: [
    'Cumple tu meta semanal cada semana: suma +30 además de tus días.',
    'Entrena en días distintos: cada día cuenta una vez.',
  ],
};

/** Rangos con su umbral, derivados de `RANKS` (fuente única). */
export function rankingInfoRanks() {
  return RANKS.map((rank) => ({ id: rank.id, label: rank.label, min: rank.min }));
}
