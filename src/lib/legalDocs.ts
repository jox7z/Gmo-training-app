/**
 * Textos legales que se leen dentro de la app.
 *
 * BORRADOR: describe lo que la app hace hoy, pero necesita revisión legal.
 * Si cambia un dato recogido, un proveedor o el borrado, cambia también aquí.
 */
export type LegalDocId = 'terms' | 'guidelines' | 'privacy';

interface LegalDoc {
  title: string;
  shortTitle: string;
  sections: readonly { title: string; body: string }[];
}

/** Obligatorio antes de publicar: responsable y correo públicos de soporte. */
export const LEGAL_CONTACT: { owner: string; email: string } = { owner: '', email: '' };

export const LEGAL_UPDATED = '22 de diciembre de 2026';

const CONTACT_SECTIONS = LEGAL_CONTACT.email
  ? [{ title: 'Contacto', body: `${LEGAL_CONTACT.owner}: ${LEGAL_CONTACT.email}` }]
  : [];

export const LEGAL_DOCS: Record<LegalDocId, LegalDoc> = {
  terms: {
    title: 'Términos y condiciones',
    shortTitle: 'Términos',
    sections: [
      {
        title: 'Quién puede usar GMO',
        body: 'Debes tener 18 años o más, dar datos reales y cuidar el acceso a tu cuenta.',
      },
      {
        title: 'Tu salud',
        body: 'GMO registra entrenamientos y muestra información general. No es un servicio médico ni sustituye a un profesional. Consulta a tu médico antes de empezar si tienes una lesión, una enfermedad o dudas, y para si sientes dolor o mareo.',
      },
      {
        title: 'Lo que publicas',
        body: 'Tu contenido sigue siendo tuyo. Nos permites guardarlo y mostrarlo dentro de GMO según la privacidad que elijas. Publica solo lo que tengas derecho a compartir.',
      },
      {
        title: 'Contenido prohibido',
        body: 'No se tolera el contenido sexual, el acoso, el odio, la violencia, la suplantación, el spam ni nada ilegal. Podemos retirar contenido y suspender o cerrar cuentas que incumplan las Normas de la comunidad.',
      },
      {
        title: 'Cerrar tu cuenta',
        body: 'Puedes borrarla cuando quieras en Configuración, Borrar cuenta. Es definitivo.',
      },
      ...CONTACT_SECTIONS,
    ],
  },
  guidelines: {
    title: 'Normas de la comunidad',
    shortTitle: 'Normas',
    sections: [
      {
        title: 'Respeta',
        body: 'Anima, no humilles. No se permite el acoso, las amenazas, el odio ni burlarse del cuerpo de nadie.',
      },
      {
        title: 'Sin desnudos ni contenido sexual',
        body: 'Las fotos de progreso en ropa deportiva están bien. No se permite mostrar genitales, pornografía ni contenido sexual. Cualquier contenido sexual con menores se retira y se denuncia a las autoridades.',
      },
      {
        title: 'Cuida a los demás',
        body: 'No promociones sustancias ilegales, trastornos alimentarios, autolesiones ni retos peligrosos.',
      },
      {
        title: 'Sé tú',
        body: 'No suplantes a nadie, no publiques datos privados ajenos y no envíes spam.',
      },
      {
        title: 'Si algo va mal',
        body: 'Toca los tres puntos de una publicación, comentario, perfil, evento o comunidad para denunciar o bloquear. Podemos retirar contenido y cerrar cuentas.',
      },
    ],
  },
  privacy: {
    title: 'Política de privacidad',
    shortTitle: 'Privacidad',
    sections: [
      {
        title: 'Qué guardamos',
        body: 'Cuenta: correo, nombre, usuario, foto de perfil, biografía y fecha de nacimiento. Salud: peso, altura y sexo, y las mediciones que registres (peso, % de grasa, % de músculo, % de agua y notas). Entrenamiento: nivel, objetivos, días por semana, rutinas y sus notas, entrenamientos (series, repeticiones, peso, descansos y duración), puntos, rango y rachas. Ajustes: unidad de peso, privacidad por defecto, zona horaria (para contar tus semanas y rachas) y la versión y fecha del consentimiento de salud. Social: publicaciones, fotos, comentarios, reacciones, seguidores, bloqueos, denuncias que haces, eventos y comunidades con sus portadas, y avisos dentro de la app. Tu usuario de Instagram, si lo añades.',
      },
      {
        title: 'Para qué',
        body: 'Para que la app funcione: guardar tu progreso, sincronizar tus dispositivos y mostrar la parte social. No vendemos tus datos, no mostramos anuncios y no te rastreamos en otras apps.',
      },
      {
        title: 'Datos de salud',
        body: 'Tu peso, altura, sexo y mediciones corporales (% de grasa, % de músculo, % de agua) solo se guardan con tu consentimiento. No aparecen en tu perfil público.',
      },
      {
        title: 'Quién ve lo que haces',
        body: 'Tu perfil es visible para otras personas de GMO. Cada entrenamiento puede ser público, solo para seguidores o privado. Las fotos que publicas pueden abrirse con su enlace directo, así que no subas nada que deba ser privado.',
      },
      {
        title: 'Ligas semanales',
        body: 'Si participas, las personas de tu grupo (hasta 20 de tu mismo rango) ven tu nombre, usuario, foto y puntos de la semana. Puedes salir cuando quieras en Comunidad, Liga.',
      },
      {
        title: 'Revisión automática',
        body: 'Antes de publicarse, tus fotos y los textos que ven otras personas (nombre, usuario, biografía, publicaciones, comentarios, eventos y comunidades) se envían a OpenAI para detectar contenido prohibido. No enviamos tu correo, tus medidas ni tus entrenamientos privados. Si no pasan la revisión, no se publican.',
      },
      {
        title: 'Dónde se guardan',
        body: 'En Supabase, el proveedor que aloja la base de datos, las cuentas y las fotos. Una copia de tus entrenamientos se guarda también en tu teléfono.',
      },
      {
        title: 'Tus derechos',
        body: 'Puedes corregir tu perfil y borrar tu cuenta desde Configuración. Antes de borrarla puedes descargar una copia en JSON de todos tus datos: cuenta, perfil, medidas, entrenamientos con sus series y fotos, rutinas, ejercicios propios, puntos, rango, rachas y logros, publicaciones, comentarios, reacciones, seguidores, bloqueos, denuncias que hiciste, comunidades, eventos y avisos. Sin conexión, la copia solo incluye lo guardado en el teléfono. Al borrarla se eliminan tu perfil, entrenamientos, medidas, publicaciones y fotos. Una denuncia sobre tu contenido puede conservarse sin tu identificador.',
      },
      ...CONTACT_SECTIONS,
    ],
  },
};
