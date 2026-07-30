# Publicar en App Store y Google Play

Estado al 2026-12-17. Fuentes: [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
y [política de contenido de usuarios de Google Play](https://support.google.com/googleplay/android-developer/answer/9876937).
No sustituye una revisión legal.

## Hecho en la app

- Denunciar contenido y personas; bloquear y desbloquear.
- Aceptar términos y normas antes de crear la cuenta.
- Textos legales accesibles desde registro y Configuración.
- Edad mínima de 18 años y consentimiento explícito de datos de salud.
- Solo permiso de fotos; sin cámara, micrófono, anuncios ni rastreo.
- Sin controles que no funcionan.

## Bloquea la publicación

- [ ] **Borrado de cuenta:** corregido en live con `0057` (`20261217211130`) y probado en la base con una cuenta
      ficticia. Falta probarlo desde el móvil con una cuenta de prueba que tenga fotos.
- [ ] **Filtro de fotos y textos:** hecho en el código con OpenAI y declarado en la privacidad; falta activarlo
      (ver abajo). Las fotos anteriores al filtro no están revisadas.
- [ ] **Contacto:** completar `LEGAL_CONTACT` en `src/lib/legalDocs.ts`.
- [ ] **Web pública:** política de privacidad y página para pedir el borrado de cuenta (Google Play exige ambas).
- [ ] **Revisión legal** de los tres textos y del consentimiento de salud.
- [ ] **Atender denuncias:** una persona debe revisarlas con frecuencia.

## Activar el filtro

En este orden. Hasta el paso 3 la app nueva no puede subir fotos.

1. Hecho: `0057` aplicada (`20261217211130`).
2. Crear una clave en OpenAI y guardarla en Supabase, Vault, con el nombre `openai_api_key`.
3. Desplegar la función `upload_photo` (con verificación de JWT).
4. Aplicar `0058_content_moderation.sql`. Se niega a instalarse si falta la clave.
5. Probar con una cuenta: foto normal, foto y texto prohibidos, comentario normal y registro nuevo.

## Formularios de las tiendas

- [ ] Apple: privacidad de la app, clasificación por edad, capturas (incluye iPad: `supportsTablet` está activo)
      y cuenta de prueba para el revisor.
- [ ] Google: seguridad de los datos, declaración de apps de salud, clasificación de contenido, público de 18+ y
      cuenta de prueba.
- [ ] Compilación firmada de producción y prueba en dispositivos reales. No hay `eas.json` todavía.
- [ ] Apple: compilar con Xcode 26 o posterior y responder los descriptores de edad nuevos
      (obligatorios el 12 de enero de 2027).
- [ ] Google: si la cuenta es personal y posterior al 13-11-2023, prueba cerrada con 12 personas
      durante 14 días seguidos antes de pedir producción.
- [x] Android apunta a API 36, lo exigido desde el 31 de agosto de 2026.

## Revisar denuncias

No hay panel ni aviso automático. En el editor SQL de Supabase:

```sql
select id, created_at, reason, target_type, target_id, target_user_id, details
from public.reports where status = 'pending' order by created_at;
```

Tras decidir, marcar `status = 'reviewed'` o `'dismissed'` y `reviewed_at = now()`.
