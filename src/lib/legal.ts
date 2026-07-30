/**
 * Versión del consentimiento de datos de salud que sella `complete_signup`.
 * Cambiar `HEALTH_DATA_CONSENT_TEXT` obliga a subir esta versión: es la prueba
 * de qué texto aceptó cada usuario. Formato del servidor: [A-Za-z0-9 ()._+-]{1,60}.
 *
 * PENDIENTE: revisión legal del texto y publicación de la política de privacidad.
 */
export const HEALTH_DATA_CONSENT_VERSION = '2026-12-17';

export const HEALTH_DATA_CONSENT_TEXT =
  'Acepto que GMO guarde en mi cuenta mi peso, altura, sexo y medidas corporales para mostrar mi progreso. Puedo borrarlos eliminando mi cuenta en Ajustes.';
