# Fichas de tienda y privacidad (borrador)

Issue #12. Borrador del 2026-12-18; no sustituye una revisión legal (#26). Todo dato afirmado cita el archivo
que lo demuestra. Lo no comprobado en una fuente oficial lleva la marca **sin verificar**.

## Fuentes oficiales leídas (2026-12-18)

| Tema | URL | Estado |
|---|---|---|
| Tipos de datos, "vinculado al usuario", "rastreo", finalidades, URL de privacidad (Apple) | https://developer.apple.com/app-store/app-privacy-details/ | leída |
| Guías 1.2 (contenido de usuarios), 5.1.1(v) (borrado en la app), 5.1.3 (salud), 1.4.1 (médicas) | https://developer.apple.com/app-store/review/guidelines/ | leída (primeros 100 000 caracteres) |
| Límites de campos de App Store Connect | https://developer.apple.com/help/app-store-connect/reference/app-information/store-listing-limits | **404**; límites 30/30/100/4000 sin verificar |
| Google Play: Data safety | https://support.google.com/googleplay/android-developer/answer/10787469 | **sin verificar**: `support.google.com` no resuelve en esta sesión |
| Google Play: declaración de apps de salud | https://support.google.com/googleplay/android-developer/answer/14738291 | **sin verificar** (mismo motivo) |
| Google Play: límites de ficha (título 30, corta 80, larga 4000) | https://support.google.com/googleplay/android-developer/answer/9859152 | **sin verificar** (mismo motivo) |

Todo lo que dice "Google" abajo sobre formularios proviene de conocimiento previo, no de la página oficial: hay que
contrastarlo en Play Console antes de enviar. Para leerlas hay que permitir `support.google.com` en la red de la sesión.

## 1. Ficha

- **Nombre:** `GMO Training` (30 máx.; en `app.config.js` el nombre es `Gmo Training`).
- **Subtítulo Apple (≤30):** `Entrena, sube de rango` (22).
- **Descripción corta Google (≤80):** `Registra entrenos, cuida tu racha y sube de rango con tu comunidad.` (67)
- **Palabras clave Apple (≤100):** `gimnasio,rutinas,entrenamiento,pesas,racha,fitness,musculacion,progreso,ranking,social,series` (93)
- **Categoría sugerida:** Apple Salud y forma física (secundaria: Redes sociales). Google: Salud y bienestar
  (alternativa: Deportes). Sin verificar la lista actual de categorías.
- **Edad:** 18+ (`src/lib/legalDocs.ts` términos, "Quién puede usar GMO"; `src/lib/birthDate.ts`).
- **Descripción larga (≤4000, 1609 caracteres):**

```text
GMO Training es la app para registrar tu entrenamiento de gimnasio, mantener la constancia y compartir tu progreso con otras personas que entrenan.

REGISTRA CADA SERIE
Crea tus rutinas por días, elige ejercicios de un catálogo con ilustraciones y anota repeticiones, peso, descansos y superseries mientras entrenas. Cambia entre kilos y libras cuando quieras.

MIDE TU PROGRESO
Consulta tu historial, el calendario de entrenos, gráficas de evolución, récords personales y logros. Si lo deseas, guarda tu peso, altura y medidas corporales para ver cómo cambian con el tiempo.

RACHAS Y RANGOS
Define cuántos días por semana quieres entrenar y mantén tu racha semanal. Cada entrenamiento suma puntos y subes de rango; los puntos los calcula el servidor, así que el ranking es justo.

COMUNIDAD
Publica tus entrenos y fotos de progreso, sigue a otras personas, reacciona y comenta. Únete a comunidades y eventos. Tú eliges la privacidad de cada entrenamiento: público, solo seguidores o privado.

SEGURIDAD Y CONVIVENCIA
GMO es solo para mayores de 18 años. Las fotos y los textos públicos se revisan automáticamente antes de publicarse. Puedes denunciar cualquier contenido o persona y bloquear a quien quieras desde los tres puntos de cada publicación.

TUS DATOS, TU DECISIÓN
Sin anuncios y sin rastreo entre apps. Puedes descargar una copia completa de tus datos y borrar tu cuenta y tus fotos desde Configuración.

AVISO
GMO registra entrenamientos y muestra información general; no es un servicio médico ni sustituye a un profesional de la salud. Consulta a tu médico antes de empezar si tienes una lesión o dudas.
```

## 2. Apple App Privacy (etiquetas de nutrición)

Definiciones usadas (página de Apple leída): "vinculado" = ligado a la cuenta salvo que se desidentifique antes de
recoger; "rastreo" = cruzar con datos de terceros para publicidad o venderlos a corredores de datos.

**Rastreo: no.** No hay SDK de analítica, publicidad, fallos ni de terceros en `package.json` (búsqueda de
sentry/firebase/analytics/amplitude/mixpanel/posthog/crashlytics/notifications/location sin resultados en `package.json`,
`src/`, `app/`, `app.config.js`). No hay `NSUserTrackingUsageDescription` ni plugin de seguimiento en `app.config.js`.
Por tanto no hace falta ATT.

Todos los datos son **vinculados al usuario** (cuenta Supabase). Finalidad: **Funcionalidad de la app** salvo nota.

| Categoría Apple | Dato | Vinculado | Rastreo | Finalidad | Prueba en el código |
|---|---|---|---|---|---|
| Info de contacto: Correo | Email de registro | Sí | No | Funcionalidad (cuenta, recuperar contraseña) | `supabase/templates/recovery.html`, `docs/rules/account.md`, `src/lib/repos/profile.ts` |
| Info de contacto: Nombre | Nombre visible y usuario | Sí | No | Funcionalidad (perfil público) | `src/lib/repos/profile.ts` |
| Salud y forma física: Salud | Peso, altura, sexo, % grasa/músculo/agua, notas de medidas | Sí | No | Funcionalidad | `src/lib/legal.ts` (consentimiento), `supabase/migrations/0010_body_search_and_photos_public.sql` (`body_measurements`), `0029_profile_sex.sql` |
| Salud y forma física: Fitness | Entrenamientos, series, repeticiones, pesos, duración, rutinas, rachas, puntos y rango | Sí | No | Funcionalidad | `supabase/migrations/0001_init.sql`, `src/lib/downloadUserData.ts`, `20261217152312_0055_server_rank_points.sql` |
| Contenido del usuario: Fotos | Foto de perfil, portada, fotos de publicaciones | Sí | No | Funcionalidad | `app.config.js` (`photosPermission`), `supabase/functions/upload_photo/` |
| Contenido del usuario: Otro | Publicaciones, comentarios, reacciones, eventos, comunidades, denuncias (motivo y detalle) | Sí | No | Funcionalidad | `0004_social_feed.sql`, `0007_social_feed_v2.sql`, `0014_events_and_global_ranking.sql`, `0036_communities.sql`, `20260806212532_reports_and_blocks.sql` |
| Identificadores: ID de usuario | UUID de la cuenta, seguidores y bloqueos | Sí | No | Funcionalidad | `0004_social_feed.sql`, `20260806212532_reports_and_blocks.sql` |
| Otros datos | Fecha de nacimiento (control de 18+), zona horaria, usuario de Instagram (opcional, manual), consentimiento de salud con versión y fecha | Sí | No | Funcionalidad | `20260806212243_birth_date_age_gate.sql`, `20261217152312_0055_server_rank_points.sql` (`time_zone`), `0033_profile_instagram.sql`, `20260806212317_health_data_consent.sql` |

No se recogen: ubicación, contactos, compras, historial de búsqueda, identificadores de publicidad ni de dispositivo,
diagnósticos, audio, vídeo ni datos de HealthKit (sin dependencia ni permiso en `package.json`/`app.config.js`).
Solo hay notificaciones **dentro de la app** (`0017_notifications.sql`: "NO push notifications"), sin permiso de avisos.

Tratamiento por terceros que se declara como datos recogidos por la app: **Supabase** (encargado, aloja datos,
cuentas y fotos) y **OpenAI** (revisión de fotos y textos públicos; `supabase/functions/upload_photo/core.ts` y
`supabase/migrations/20261218035552_0058_content_moderation.sql`). Envía al moderador solo texto público o la imagen, no
correo, medidas ni entrenos privados (`src/lib/legalDocs.ts`, "Revisión automática"). Apple pide declarar los datos que
reciben los socios; las fotos y textos públicos llegan a OpenAI. **Sin verificar** si OpenAI conserva o entrena con la
entrada de la API de moderación: comprobar sus condiciones y reflejarlo en la política.

Política de privacidad: URL pública obligatoria (página de Apple leída). Pendiente (#25). Guía 5.1.1(v): hay borrado
en la app (`app/profile/settings.tsx` > `DeleteAccountModal`, `deleteAccount()` en `src/lib/repos/profile.ts`).
Guía 1.2: filtro (OpenAI), denuncias y bloqueo (`ModerationSheet`), contacto publicado (pendiente #24).

## 3. Google Play: seguridad de los datos (borrador, sin verificar contra la página oficial)

Prácticas de la app: datos cifrados en tránsito (HTTPS a Supabase y a OpenAI; `app.config.js` indica
`usesNonExemptEncryption: false`, "solo HTTPS estándar"). Se puede pedir el borrado: en la app (Configuración) y, para
Google, hace falta además una URL web (#25).

| Tipo (Google) | Dato | Recogido | Compartido | Opcional / obligatorio | Finalidad |
|---|---|---|---|---|---|
| Info personal: correo, nombre, ID de usuario, fecha de nacimiento* | Registro y perfil | Sí | No** | Obligatorio | Funcionalidad, gestión de cuenta |
| Salud y forma física: info de salud y de forma física | Peso, altura, sexo, medidas, entrenos | Sí | No | Peso/altura/sexo del registro con consentimiento explícito; medidas opcionales | Funcionalidad |
| Fotos y vídeos: fotos | Perfil, portada, publicaciones | Sí | **Sí, con OpenAI** (revisión) y proveedor de alojamiento*** | Opcional | Funcionalidad, seguridad |
| Mensajes / contenido de la app | Publicaciones, comentarios | Sí | **Sí, texto a OpenAI** (revisión) | Opcional | Funcionalidad, seguridad |
| Actividad en la app | Reacciones, seguidores, bloqueos, denuncias | Sí | No | Opcional | Funcionalidad |
| Otro | Zona horaria, usuario de Instagram | Sí | No | Zona horaria automática; Instagram opcional | Funcionalidad |

\* Google no tiene "fecha de nacimiento" propia; elegir la categoría más cercana ("Información personal: otra") (sin verificar).
\** Google no cuenta como "compartir" el envío a un encargado que actúa por cuenta del desarrollador (sin verificar);
Supabase entra en ese caso. OpenAI se declara como compartición por precaución hasta la revisión legal.
\*** Misma norma. Decisión final: #26.

Datos no recogidos: ubicación, contactos, mensajes privados, audio, pagos, ID de publicidad, diagnósticos de fallos.
Los datos de usuario cifrados en tránsito: sí. Revisión de seguridad independiente: no.

## 4. Declaraciones y clasificación

**Declaración de apps de salud (Google, sin verificar):** marcar "registro de actividad física y entrenamiento".
No se marca: medición clínica, diagnóstico, HealthKit/Health Connect, estudios de salud ni datos médicos. Descargo
visible: `src/lib/legalDocs.ts`, "Tu salud" (no es servicio médico). Apple 1.4.1 (leída): la app no mide con sensores ni
diagnostica, y recuerda consultar al médico.

**Cuestionario de clasificación (borrador, ambas tiendas):**

| Pregunta | Respuesta | Prueba |
|---|---|---|
| Contenido de usuarios | Sí; fotos y texto públicos | `0004_social_feed.sql` |
| Moderación previa | Sí, automática (OpenAI, falla cerrado) | `docs/rules/social.md` "Content filter" |
| Denunciar contenido y personas | Sí | `ModerationSheet`, `reports` |
| Bloquear usuarios | Sí | `blocks`, `app/profile/blocked.tsx` |
| Contacto publicado | **No todavía** (#24) | `LEGAL_CONTACT` vacío en `src/lib/legalDocs.ts` |
| Violencia, sexo, drogas, apuestas, compras | No (solo se permite foto de progreso en ropa deportiva) | `guidelines` en `legalDocs.ts` |
| Ubicación compartida / chat entre usuarios | No / solo comentarios públicos | Sin `expo-location` |
| Medicina, tratamientos | No | `legalDocs.ts` "Tu salud" |
| Público objetivo | 18+ (no niños) | Control de edad `src/lib/birthDate.ts`, términos |

Apple: edad 18+ y descriptores nuevos, obligatorios el 12-01-2027 (de `docs/store-release.md`; página oficial de edades
no leída en esta pasada, sin verificar). Contenido generado por usuarios: marcar "sí".

## 5. Hallazgos: texto legal frente a código

1. **Exportación (#33, corregido 2026-12-22).** `downloadUserData.ts` llama al RPC live `export_my_data()` mediante
   `src/lib/repos/dataExport.ts` y añade los logros del dispositivo; sin Supabase o si el RPC falla usa la copia local
   con `source: 'device'` y un `aviso`. Live es format_version 2 (`20261221234254_0059_complete_data_export.sql`):
   cuenta, perfil completo (cuerpo, ajustes, zona horaria, consentimiento), entrenamientos con series y fotos, medidas,
   rutinas con días y ejercicios, ejercicios propios, publicaciones (con `photo_url`), comentarios, reacciones,
   estadísticas semanales, racha, historial de rango, puntos concedidos, seguidores, bloqueos, denuncias hechas,
   comunidades creadas y membresías, eventos creados, participaciones, comentarios de eventos y notificaciones.
   "Tus derechos" enumera esa lista completa.
2. **Zona horaria (#34, corregido 2026-12-21).** La política la nombra en "Qué guardamos" (Ajustes).
3. **Medidas (#34, corregido 2026-12-21).** Política y consentimiento nombran % de grasa, % de músculo, % de agua y notas;
   consentimiento versión `2026-12-21`. También se declaran nivel, objetivos, días por semana, notas de rutina,
   preferencias, consentimiento, bloqueos, denuncias, portadas y avisos dentro de la app.
4. **Fotos de acceso directo.** La política lo avisa; `post-photos` es público por enlace (`docs/rules/social.md`). Declarar
   como contenido del usuario visible por otros.
5. **Fotos antiguas sin revisar** por el filtro (`docs/store-release.md`).
6. **Contacto vacío:** `LEGAL_CONTACT` sin rellenar, exigido por Apple 1.2.

## 6. Pendientes

- [ ] #24 Contacto: rellenar `LEGAL_CONTACT` en `src/lib/legalDocs.ts` (correo y responsable).
- [ ] #25 URLs públicas: política de privacidad y página de solicitud de borrado; URL de privacidad en ambas tiendas.
- [ ] #26 Revisión legal de los tres textos, del consentimiento de salud y de este borrador (incluida la conservación de datos por OpenAI).
- [ ] Contrastar las secciones "Google" con Play Console (la página oficial no se pudo leer).
- [ ] Contrastar los límites de campos de App Store Connect (la página dio 404).
- [x] `0059` (exportación completa) aplicada en live como `20261221234254` y "Tus derechos" ampliado (hallazgo 1).
- [ ] Decidir (#26) si los usuarios que aceptaron el consentimiento `2026-12-17` deben volver a aceptarlo.
- [ ] Capturas, cuenta de prueba para revisores y respuestas finales en los formularios (usuario).
