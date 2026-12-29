# Publicar en App Store y Google Play

Estado al 2026-12-17. Fuentes: [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
y [política de contenido de usuarios de Google Play](https://support.google.com/googleplay/android-developer/answer/9876937).
No sustituye una revisión legal.

## Hecho en la app

- Denunciar contenido y personas; bloquear y desbloquear.
- Aceptar términos y normas antes de crear la cuenta.
- Textos legales accesibles desde registro y Configuración.
- Edad mínima de 18 años y consentimiento explícito de datos de salud.
- Permisos: fotos y, al primer descanso con tiempo, avisos locales (fin del descanso). Android declara además
  `SCHEDULE_EXACT_ALARM`. Sin cámara, micrófono, anuncios ni rastreo. Revisar con ello la ficha y la política de privacidad.
- Sin controles que no funcionan.

## Bloquea la publicación

- [ ] **Borrado de cuenta:** corregido en live con `0057` (`20261217211130`) y probado en la base con una cuenta
      ficticia. Falta probarlo desde el móvil con una cuenta de prueba que tenga fotos.
- [ ] **Filtro de fotos y textos:** activo en live desde 2026-12-18 (`0058` = `20261218035552`, `upload_photo` v1).
      Probado en la base: texto normal pasa y texto ofensivo se bloquea (GMO01). Falta probar fotos desde el móvil.
      Las fotos anteriores al filtro no están revisadas.
- [ ] **Recuperar contraseña:** URLs de Auth configuradas (Site URL `gmo://`, Redirect URLs
      `gmo://**,exp://*.exp.direct/--/**`). Supabase rechaza `exp://` con IP local: en Expo Go solo funciona
      arrancando con `npm run tunnel`. Quitar `exp://*.exp.direct/--/**` antes de publicar.
- [ ] **Contacto:** completar `LEGAL_CONTACT` en `src/lib/legalDocs.ts`.
- [ ] **Web pública:** política de privacidad y página para pedir el borrado de cuenta (Google Play exige ambas).
- [ ] **Revisión legal** de los tres textos y del consentimiento de salud.
- [ ] **Atender denuncias:** una persona debe revisarlas con frecuencia.

## Activar el filtro

1. Hecho: `0057` aplicada (`20261217211130`).
2. Hecho: clave `openai_api_key` en Vault (2026-12-18), probada con respuesta 200.
3. Hecho: `upload_photo` desplegada con verificación de JWT (v1).
4. Hecho: `0058` aplicada como `20261218035552`; 10 triggers y la clave solo accesible para service_role.
5. Pendiente: probar desde el móvil una foto normal, una foto prohibida, un comentario normal y un registro nuevo.

## Formularios de las tiendas

Borrador de fichas, privacidad (Apple), seguridad de los datos (Google) y clasificación: `docs/store-listing.md`
(2026-12-18, issue #12). Faltan contacto (#24), URLs públicas (#25) y revisión legal (#26); la parte de Google no se
pudo contrastar con la página oficial.

- [ ] Apple: privacidad de la app (borrador listo en `docs/store-listing.md`), clasificación por edad, capturas (incluye iPad: `supportsTablet` está activo)
      y cuenta de prueba para el revisor.
- [ ] Google: seguridad de los datos (borrador sin verificar en `docs/store-listing.md`), declaración de apps de salud, clasificación de contenido, público de 18+ y
      cuenta de prueba.
- [ ] Compilación firmada de producción y prueba en dispositivos reales. `eas.json` listo (development, preview, production); falta `eas init` con la cuenta Expo.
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
