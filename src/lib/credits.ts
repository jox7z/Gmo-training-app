export interface Credit {
  title: string;
  author: string;
  use: string;
  license: string;
  licenseUrl: string;
  url: string;
  notice?: string;
}

const CC_BY_SA = {
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  notice:
    'Cambios: recorte, trazo más grueso, color crema y conversión a WebP. Las ilustraciones adaptadas mantienen la licencia CC BY-SA 4.0.',
} as const;

/** Atribuciones obligatorias. Mantener en sintonía con THIRD_PARTY_NOTICES.md. */
export const CREDITS: readonly Credit[] = [
  {
    title: 'Workout Guide',
    author: 'Bryl Lim, con poses originales de Everkinetic',
    use: 'Ilustraciones de ejercicios.',
    url: 'https://github.com/bryllim/workout-guide',
    ...CC_BY_SA,
  },
  {
    title: 'Everkinetic',
    author: 'Greg Priday',
    use: 'Ilustraciones de ejercicios.',
    url: 'https://github.com/everkinetic/data',
    ...CC_BY_SA,
  },
  {
    title: 'exercises-dataset',
    author: '© 2026 Hasan Emir Yıldırım',
    use: 'Parte de las instrucciones de los ejercicios. No usamos sus imágenes ni vídeos.',
    url: 'https://github.com/hasaneyldrm/exercises-dataset',
    license: 'Licencia MIT',
    licenseUrl: 'https://opensource.org/license/mit',
  },
  {
    title: 'react-native-body-highlighter',
    author: '© 2022 ELABBASSI Hicham',
    use: 'Siluetas de los mapas musculares.',
    url: 'https://www.npmjs.com/package/react-native-body-highlighter',
    license: 'Licencia MIT',
    licenseUrl: 'https://opensource.org/license/mit',
  },
  {
    title: 'Solar',
    author: '480 Design',
    use: 'Icono del bíceps.',
    url: 'https://www.figma.com/community/file/1166831539721848736',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    notice: 'Sin cambios en el dibujo; solo se cambia el color.',
  },
  {
    title: 'Unbounded',
    author: 'The Unbounded Project Authors',
    use: 'Letra de los titulares y los números.',
    url: 'https://github.com/w3f/unbounded',
    license: 'SIL Open Font License 1.1',
    licenseUrl: 'https://openfontlicense.org',
  },
];
