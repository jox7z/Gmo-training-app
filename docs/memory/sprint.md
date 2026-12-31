# Sprint — 2026-12-18 → 2027-01-01

Objetivo: dejar GMO lista para la primera versión de prueba en tiendas
(hito `v0.1.0 – prueba en tiendas` en GitHub).

Fuente de verdad: GitHub Issues. Este tablero es la vista corta del sprint.

## Ahora
- [ ] Elegir con `/siguiente`

## Siguiente
1. #13 Retirar `exp://*.exp.direct/--/**` de las Redirect URLs (tras el development build) — database-engineer
3. #19 Rescatar pruebas antiguas útiles — test-engineer
4. #16 Rescatar supersets y series de calentamiento — database-engineer → workout-save-engineer → workout-session-engineer
5. #15 Ilustrar los 40 ejercicios que muestran icono — gmo-visual-director → exercise-catalog-engineer

## Bloqueado por el usuario
Orden = lo que más desbloquea el lanzamiento:
1. #27 cuenta Expo + `eas init` (abre development build, #13 y compilaciones firmadas)
2. #28 cuentas Apple/Google (Google: prueba cerrada 12 personas × 14 días si es personal)
3. #24 contacto legal (`LEGAL_CONTACT`) → alimenta #25 y #12
4. #25 web pública: privacidad + borrado de cuenta
5. #26 revisión legal y quién atiende denuncias
6. Pruebas en móvil: #21 contraseña, #22 borrado con fotos, #23 filtro de fotos, #20 Android
7. Sin issue: borrar 8 ramas viejas (`feat/roadmap-sprint1`…`7`, `chore/expo-sdk-58-oedysx`); #29 cerrado sin borrarlas

## Hecho (sprint)
- 2026-12-31 A prueba en la rama: limpieza de Ejercicio, descanso, récord y ficha del ejercicio; consejo aprobado, falta el iPhone
- 2026-12-30 A prueba en la rama: partes 1 a 3 de los pedidos del usuario (récords, Ruta, calentamiento, modo lista, minimizar), camisa de GMO y mapa muscular a línea; consejo aprobado, falta el iPhone (checklist)
- 2026-12-29 A prueba en la rama: saltar un ejercicio o hacerlo después; consejos hechos, falta el teléfono
- 2026-12-29 A prueba en la rama: descanso opcional por ejercicio y aviso al terminar; consejos hechos, faltan `0065` y el teléfono
- 2026-12-27 A prueba en la rama: entrenar en orden por defecto y días fijos opcionales; consejos hechos, falta la opinión del usuario
- 2026-12-26 Editar rutina a un toque y con el dibujo de cada ejercicio; falta probarlo en el móvil
- 2026-12-26 Perfil con 3 entrenos y el resto por día en el calendario; falta probarlo en el móvil
- 2026-12-26 Rutinas: una sesión en varios días, plantillas sin A/B y buscador; `0064` en producción (`20261226030814`); falta probarlo en el móvil
- 2026-12-26 Ejercicio: siluetas con principal y ayudantes, un solo bíceps en la app; falta probar en el móvil
- 2026-12-24 #14 Proyecto de pruebas de Supabase con estructura idéntica, datos inventados y `npm run start:pruebas`
- 2026-12-23 Perfil con "Tu rango", Comunidad (Publicaciones, Liga, Grupos) y Ejercicio en el mismo estilo; falta probar en el móvil
- 2026-12-23 Progreso rediseñado: mapa de días estilo GitHub, músculos, fuerza y peso sin cajas (los colores del mapa muscular se quedan); falta probar en el móvil
- 2026-12-23 Perfil minimalista (gráfica semanal, accesos y lista de entrenos), GMO pasa a Logros y correo de recuperación simple en live; falta probar en el móvil
- 2026-12-23 Pantallas de acceso y recuperación con GMO (`AuthPoster`); #21 probado en iPhone, el correo llega a spam; falta ver las pantallas nuevas en el móvil
- 2026-12-22 Paleta "Crema manda" en toda la app; falta probar en el móvil
- 2026-12-22 Identidad, diseño "Cartel": letra Unbounded, Inicio nuevo con GMO (doble bíceps y scoop), publicaciones en Comunidad y serie en curso con el ejercicio en grande; falta probar en el móvil
- 2026-12-22 Publicar entrenos corregido en el servidor: live `20261222155008_0062_fix_publish_workout_ambiguous_id` (prueba revertida en live correcta, permisos sin cambios); falta publicar uno real desde el móvil — supabase-fullstack-engineer
- 2026-12-22 Pantalla "Guardar entreno" tras terminar (nombre, foto, descripción, visibilidad) y GMO que no se congela en el descanso; falta probar en el móvil
- 2026-12-22 #39 Pantalla de liga, resumen semanal y salida voluntaria; texto de ranking y privacidad (ver checklist; falta probar en el móvil) — react-native-ui-engineer
- 2026-12-22 #38 Ligas semanales en el servidor: live `20261222003100_0060_weekly_leagues` + `20261222003450_0061_export_leagues` (prueba revertida en live, cierre idempotente, cron `15 12 * * 1`); repo/hooks `leagues.ts`, 301 tests. Siguiente: fase 3 UI y texto legal — react-native-ui-engineer
- 2026-12-22 #52 "Ruta", rompecabezas del descanso (botón en la fase de descanso, 3 min, sin puntos); 305 tests, typecheck y lint sin errores; falta probar en el móvil — react-native-ui-engineer
- 2026-12-22 #33 Exportación completa: `0059_complete_data_export` live (`20261221234254`, format_version 2, verificado con transacción revertida; advisors sin hallazgos nuevos); "Tus derechos" ampliado; falta probar en el móvil — supabase-fullstack-engineer
- 2026-12-21 #34 Política y consentimiento nombran zona horaria, % grasa/músculo/agua, notas y demás datos guardados; consentimiento `2026-12-21` (servidor acepta la versión sin cambios). #33 parcial: la exportación usa `export_my_data()` live + logros del dispositivo, copia local offline; 286 tests — supabase-fullstack-engineer
- 2026-12-21 #40 Protector de racha, derivación local sin DB (1 cada 4 semanas, máx. 2; logros v3 resiembra en silencio; nota en el perfil; 271 tests; falta revisión visual y probar en el móvil) — supabase-fullstack-engineer
- 2026-12-21 Protagonismo de GMO fase 1: 7 momentos (ver checklist; falta probar en el móvil) — react-native-ui-engineer
- 2026-12-21 #45 Varias rutinas: capa de datos (store con máximo 10, sync por rutina y borrados remotos, restauración de todas; 246 tests; DB live sin bloqueo). Siguiente: UI — react-native-ui-engineer
- 2026-12-21 #42 Recuperar contraseña con código de 6 cifras (live: `mailer_otp_length` 6 y plantilla con `{{ .Token }}`, PATCH/GET 200; 229 tests; falta probar en el móvil) — supabase-fullstack-engineer
- 2026-12-18 #36 tarjeta de puntos y ceremonia de rango, #37 botón de información del ranking (falta probar en el móvil)
- 2026-12-18 #12 Borradores de ficha de tienda y privacidad en `docs/store-listing.md` (Google sin verificar: `support.google.com` bloqueado en la nube); abiertos #33 y #34
- 2026-12-18 Barra nativa `NativeTabs` — iPhone confirmado por el usuario
- 2026-12-18 Filtro de contenido activo en live (`0058`, `upload_photo` v1)
- 2026-12-18 Recuperar contraseña: la app lee el enlace; URLs de Auth corregidas
- 2026-12-18 Correo de recuperación con marca y GMO publicado
- 2026-12-18 Equipo de agentes, `AGENTS.md` común y reglas en `docs/rules/`
- 2026-12-18 `main` es la versión real (#9–#11); PR viejos #1–#8 cerrados; `eas.json` rescatado
- 2026-12-18 #29 `main` protegida (ruleset `proteger-main`, solo squash, borrado automático de ramas); `feat/initial-app-foundation` borrada
- 2026-12-18 GitHub profesional: etiquetas, hito v0.1.0, issues #12–#29, plantillas y Dependabot
