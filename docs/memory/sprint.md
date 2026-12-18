# Sprint — 2026-12-18 → 2027-01-01

Objetivo: dejar GMO lista para la primera versión de prueba en tiendas.

## Ahora
- [ ] Borradores de ficha de tienda y respuestas de privacidad / seguridad de datos — dueño: release-engineer

## Siguiente
2. Retirar `exp://*.exp.direct/--/**` de Redirect URLs al pasar a development build — dueño: supabase-fullstack-engineer
3. Prueba de regresión del enlace de recuperación (callback, caducado, PKCE) ya cubierta; añadir prueba del flujo en `_layout` si se extrae a un helper — dueño: test-engineer
5. Ilustrar los 40 ejercicios que muestran icono — dueño: gmo-visual-director → react-native-ui-engineer

6. Rescatar supersets y series de calentamiento de `archivo/sprint-7` (ver `docs/memory/rescate-ramas-2026-12.md`) — dueño: supabase-fullstack-engineer → react-native-ui-engineer
7. Rescatar pruebas antiguas útiles (units, passwordPolicy, achievements) — dueño: test-engineer

## Bloqueado por el usuario
- Barra nativa en Android: abrir la app en un Android con Expo Go y mandar captura.
- Recuperar contraseña: `npm run tunnel`, pedir correo nuevo y abrir el enlace en el iPhone.
- Correo de recuperación: confirmar cómo se ve en Gmail.
- Contacto legal: nombre y correo público para `LEGAL_CONTACT`.
- Web pública con privacidad y página de borrado de cuenta.
- Revisión legal de los textos; persona que atienda denuncias.
- Cuentas de desarrollador de Apple y Google; consolas y formularios de las tiendas.
- Cuenta Expo: `npx eas-cli login` y `npx eas-cli init` para vincular `projectId` (lo pide `eas.json`).

## Hecho (sprint)
- 2026-12-18 `eas.json` y `.easignore` rescatados de `sprint7` (sin `channel`; `expo config` sin errores)
- 2026-12-18 Ramas ordenadas: `main` como versión real, sprints archivados como etiquetas `archivo/*`, CI en pull requests
- 2026-12-18 Correo de recuperación con marca y GMO publicado (`email-assets` v1, plantilla aplicada)
- 2026-12-18 Barra nativa `NativeTabs` — iPhone confirmado por el usuario (Liquid Glass)
- 2026-12-18 Filtro de contenido activo en live (`0058` = `20261218035552`, `upload_photo` v1)
- 2026-12-18 Recuperar contraseña: la app lee el enlace; URLs de Auth corregidas (`6fd8478`, `24ce545`)
- 2026-12-18 Agente de Supabase con herramientas MCP y token de administración
