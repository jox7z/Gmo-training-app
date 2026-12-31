# Checklist de avance

> Fuente viva del estado del proyecto. Última actualización: 2026-12-17.
> No marcar un bloque como completado sin `npm test`, `npm run typecheck`,
> `npm run lint` y revisión de calidad. El smoke visual en Expo sigue siendo manual.

## Resumen ejecutivo

| Capa | Estado | Evidencia actual |
|---|---|---|
| Auth y onboarding | ✅ | Gating central en `app/_layout.tsx` con RPC `is_profile_complete` y timeouts |
| Supabase | 🟡 Ledger bloqueado | Live llega a `20261217182258`. Supersets y privacidad ya figuran en live (`20260806*`), con espejos exactos; `0051`/`0052` numéricas quedan reemplazadas. Cliente alineado con el perfil y registro live |
| Workout core | 🟡 pre-release | Flujo competitivo y sync remoto listos; falta smoke físico end-to-end |
| Rutinas | ✅ factual | CRUD, templates, mapa por series equivalentes y GMO Rating descriptivo; sin consejo automático |
| Social | ✅ factual | Stream edge-to-edge, comentarios, follow y tarjeta workout con metadata real + share externo |
| Progreso | ✅ honesto | Tendencia real, calendario mensual, hitos por cargas reales, peso separado y punto→sesión |
| Gamificación | ✅ | Racha derivada por meta, 9 rangos, logros, eventos y comunidades |
| Diseño visual | ✅ C0/C1/C2 social | Sistema dark casi rectangular, identidad GMO y stream público full-width |
| Calidad técnica | 🟡 | 147 tests en 23 suites, typecheck limpio, lint 0 errores / 134 warnings previos; falta smoke físico |

## Entrenos antiguos que no se subían — 2026-12-24

- [x] Los entrenos locales anteriores al 2026-05-30 tenían un id corto que el servidor rechaza; al abrir la app pasan a un UUID fijo y se suben
- [x] Se suben como no publicados; el servidor solo premia entrenos de los últimos 14 días, así que no cambian los puntos
- [x] 377 pruebas, typecheck limpio, lint 0 errores
- [ ] Sin comprobar en el móvil que los cuatro entrenos pendientes llegan al servidor

## Limpieza visual tras la segunda prueba en iPhone — 2026-12-31

- [x] Referencias vistas: capturas oficiales de MacroFactor Workouts y Hevy en la App Store y su centro de ayuda
- [x] Cómo se hace: pasos propios de una línea para los 212 ejercicios y ficha como hoja, sin cajas
- [x] Récord: línea que se va sola; fuera la pantalla naranja y el recuadro. Descanso sin GMO
- [x] Ejercicio: semana en una línea, sesión con sus ejercicios y ajustes en «···»
- [x] Entreno minimizado en la pestaña Ejercicio; fuera la barra flotante
- [x] Pruebas, typecheck y lint; recorrido en Chrome a 390 y 320 px con días fijos y en orden
- [x] Fuera los cuadritos en toda la app: números, iconos en caja y etiquetas; regla en `docs/rules/ui.md`
- [x] Consejo, primera ronda: 16 revisores, 8 pidieron cambios. Corregido: Ejercicio abría en un día pasado con la semana completa, tres textos de técnica y tres dibujos que no correspondían, cuadritos que quedaban, pestaña sin nombre para el lector, récord repetido al volver y toques sobre lo tapado
- [x] Consejo final: 16 revisores en tres rondas, aprobado para probar en iPhone. También corregido: cierre con sesiones antiguas sin nombre y peso en lb rotulado como kg
- [ ] En el iPhone: cuenta en la pestaña nativa, hoja de la ficha al deslizar y menú que abre otra pantalla
- [x] GMO al estilo Duolingo (aprobado): ánimo en Inicio, entre ejercicios, resumen grande e hito de racha; se apaga en el entreno desde Configuración. Recorrido en Chrome a 390 y 320 px

## Pedidos del usuario tras probar en iPhone — 2026-12-30

- [x] Consejo, primera ronda: 24 revisores (entreno, rutinas, progreso, cuenta, diseño y requisitos); 13 pidieron cambios. Corregido y recorrido en Chrome: cerrar sesión borraba el entreno abierto sin avisar, descanso colgado al cambiar de ejercicio, número a medias al saltar, pesos a mano olvidados al minimizar, barra sobre rutina sin guardar y tapando siete pantallas, entreno escondido al ir a elegir rutina, hombro del mapa por la cara equivocada y tiempo activo parcial. 439 pruebas
- [x] Consejo, segunda ronda: 7 de 7 aprueban, sin fallos nuevos graves. Sus retoques aplicados: la lista sigue a la serie que toca, trofeo con la misma regla que la celebración, hombro también en el mapa de Progreso, detalle bajo la barra tocada y peso heredado comparando con la última sesión
- [x] Consejo final: APROBADO para probar en iPhone. Pidió un cambio, ya corregido con prueba: los pesos escritos a mano se perdían si iOS cerraba la app (`edited` se guarda en la serie). 440 pruebas, typecheck, lint y export web
- [ ] Usuario en iPhone: teclado en la lista, barra sobre las pestañas, aviso con la app minimizada y bloqueada, alertas de Terminar/Descartar y de cerrar sesión, toques en el muñeco. Después: permiso para 0065 en la base real y para `main`
- [ ] Propuesto al usuario: agregar un ejercicio a mitad del entreno desde la lista, como Hevy

- [x] Parte 1: sin elegir otra vez el día al calentar; Ruta se cierra al acabar el descanso y pasa de nivel sola; récord de peso o de repeticiones a pantalla completa. 430 pruebas, typecheck, lint 0 errores y recorrido en Chrome a 390 y 320
- [ ] Parte 1: probar en iPhone; consejo de entreno pendiente
- [x] Parte 2 (boceto aprobado por el usuario): directo a kilos y repeticiones, y modo lista con todos los ejercicios. 429 pruebas, typecheck, lint 0 errores y recorrido en Chrome a 390 y 320
- [ ] Parte 2: probar en iPhone (teclado en la lista, "Listo", menú de tres puntos); consejo de entreno y diseño con la parte 1
- [x] Parte 3: minimizar el entreno en una barra; el descanso, sus ±15 s y el aviso siguen. Descartar solo desde Terminar, con dos preguntas. 431 pruebas, typecheck, lint 0 errores y recorrido en Chrome a 390 y 320
- [ ] Parte 3: probar en iPhone (barra sobre las pestañas nativas, aviso con la app minimizada, alertas); consejo con las partes 1 y 2
- [x] Parte 4, camisa de tirantes de GMO (negra y dorada, elegida por el usuario): una de cada cinco series en el descanso y al tocarlo en Logros. 436 pruebas, typecheck, lint 0 errores y visto en Chrome a 390, 320 y con Reducir movimiento
- [x] Parte 4, mapa muscular: muñeco a línea crema elegido por el usuario, con una barra por músculo en la rutina; el mismo muñeco en Progreso y en la ficha del ejercicio. 436 pruebas, typecheck, lint 0 errores y visto en Chrome a 390 y 320, hombre y mujer
- [ ] Parte 4: ver la camisa y el mapa en iPhone; consejo con las partes 1 a 3

## Consejo de las cuatro novedades — 2026-12-29

- [x] Primera ronda: 23 revisores de entreno, rutinas, cuenta, datos y diseño; 8 pidieron cambios
- [x] Corregido y comprobado: saltar otro ejercicio reiniciaba el cronómetro de la serie; ±15 s tras terminar el descanso; cambiar los días daba por hechas sesiones futuras; con más sesiones que días el volumen se inflaba; pasar a "En orden" olvidaba los días; permiso de alarma exacta en Android
- [x] 429 pruebas, typecheck y lint 0 errores; recorridos de descanso, saltar y días en Chrome a 390 y 320
- [x] Segunda ronda: 12 de 12 aprueban (los que pidieron cambios y quienes presiden). Consejo final (calidad, cinco áreas y requisitos): lista para probar en iPhone, sin bloqueos
- [ ] Antes de `main`: prueba del usuario en iPhone (aviso bloqueado, permiso, saltar lo último, descartar) y `0065` en la base real con su permiso, antes que el cliente
- [ ] Para otra tarea: meta semanal editable en Configuración (decide volumen y calidad en orden), frase sobre avisos en la política de privacidad (revisión del usuario), fila común de `RotationList` y `WeekPlanList`

## Saltar un ejercicio o hacerlo después — 2026-12-29 (en la rama, a prueba)

- [x] Lista "Ejercicios de hoy" desde el texto de arriba y "Saltar" en la serie; lo que se deja para después vuelve al final
- [x] Lo saltado no llega al historial ni a la nube, y la rutina no cambia; sin cambios en la base de datos
- [x] 421 pruebas, typecheck y lint 0 errores; recorrido en Chrome a 390 y 320, también al reabrir a mitad
- [ ] Alertas al saltar lo último, sin probar en un teléfono (la web no las muestra)
- [x] Consejos hechos el 2026-12-29

## Descanso elegido por ejercicio y aviso al terminar — 2026-12-29 (en la rama, a prueba)

- [x] Tiempo opcional por ejercicio en el editor y en el constructor; cuenta atrás con ±15 s en el descanso, "Descanso listo" al terminar
- [x] Aviso local al acabar (`expo-notifications`); se retira al empezar la serie, cambiar el tiempo o salir
- [x] 414 pruebas, typecheck y lint 0 errores; recorrido en Chrome a 390 y 320 con reloj simulado (la web no envía avisos)
- [x] `0065` aplicada en el proyecto de pruebas (`20261229002302`); 13 filas antes y después
- [x] Descanso estándar de 1:30, editable o apagable en Ajustes y desde cualquier ejercicio; 422 pruebas. Vive en el teléfono, no en la cuenta
- [ ] `0065` en producción, con permiso del usuario y antes de `main`
- [ ] El aviso y su permiso, sin probar en un teléfono; en Android puede llegar algo tarde sin alarmas exactas
- [ ] Contador en vivo en la pantalla de bloqueo: necesita `expo-widgets` y una compilación propia
- [x] Consejos hechos el 2026-12-29

## Entrenar en orden, con días fijos opcionales — 2026-12-27 (en la rama, a prueba)

- [x] Sin días asignados, Ejercicio dice qué sesión toca según la última hecha; "Cómo entrenas" cambia entre en orden y días fijos sin perder lo marcado
- [x] Registro, plantillas y constructor sin pedir días; las rutinas que ya tenían días no cambian
- [x] Volumen y calidad en orden usan la meta semanal (misma nota que con días fijos en Upper / Lower)
- [x] 406 pruebas, typecheck y lint 0 errores; visto en Chrome a 390 y 320
- [x] 2026-12-28: nombre y días de cada sesión justo bajo las pestañas; desde cero empieza en "L · Día 1" y ya no hay "Crear 5 días"
- [x] Al pasar a días fijos o cambiarlos a mitad de semana, los días ya pasados no salen como pendientes (`daysChangedAt`, solo en el teléfono)
- [x] Consejos hechos el 2026-12-29; no pasar a `main` hasta que el usuario lo pruebe
- [ ] Sin probar en dispositivo

## Editar la rutina con menos pasos — 2026-12-26

- [x] "Editar rutina" a un toque desde Ejercicio, abre en la sesión que toca; dibujo a la izquierda y series al lado; Upper y Lower cambian sin animación (medido: las filas no se mueven)
- [x] 404 pruebas, typecheck y lint 0 errores; visto en Chrome a 390 y 320
- [x] Consejos de rutinas y diseño: 12 miembros, 3 pidieron cambios. Corregidos: la ficha del ejercicio podía sacar del editor y perder los cambios, y con letra muy grande el botón de sumar series quedaba fuera
- [x] Segunda ronda y consejo final: aprobado. Pestañas de sesión fijas arriba y aviso antes de descartar cambios (✕, atrás y deslizar)
- [ ] Sin probar en dispositivo

## Historial de entrenos desde el perfil — 2026-12-26

- [x] Perfil con los 3 últimos entrenos y "Ver los N entrenos"; en el calendario se toca un día y salen sus entrenos con la mejor serie de cada ejercicio
- [x] Los meses anteriores a los últimos 100 entrenos se leen de la nube al llegar a ellos; consulta y total comprobados en el proyecto de pruebas (22 en total, 12 en diciembre)
- [x] 404 pruebas, typecheck y lint 0 errores; visto en Chrome a 390 y 320 con 180 entrenos de ejemplo
- [x] Consejos de progreso, cuenta y diseño: 17 miembros, 9 pidieron cambios. Corregidos: el error de red tapaba el día elegido, y los huecos de quien entrena con dos teléfonos no se pedían a la nube. Ambos reproducidos y vistos en Chrome con la nube simulada
- [x] Segunda ronda (los 9 que pidieron cambios) y consejo final (calidad, progreso, cuenta, diseño y requisitos): todos aprueban
- [x] Los botones desactivados se veían activos en toda la app (`PressableScale` pisaba su opacidad); corregido en la raíz
- [ ] Para otra tarea: índices de `workout_exercises.workout_id` y `workout_sets.workout_exercise_id` (no existen en `baseline/schema.sql`; medir antes), Ajustes, Fuerza y Músculos, que leen solo los entrenos del teléfono; bajar los entrenos hechos en otro teléfono al volver a la app, y límite de tiempo si la carga de un mes se cuelga
- [ ] Sin probar en dispositivo ni con una cuenta real de más de 100 entrenos

## Una sesión en varios días, plantillas sin copias y buscador — 2026-12-26

- [x] Plantillas con cada sesión una sola vez; la persona marca sus días en Ejercicio y en el paso "¿Qué días?" del registro
- [x] Buscador en el selector de ejercicios (nombre, músculo, equipo, plurales y nombre en inglés)
- [x] `0064` aplicada y verificada en pruebas (`20261226011423`); tres días por sesión guardados y recuperados desde la nube en un navegador limpio
- [x] 400 pruebas, typecheck y lint 0 errores; visto en Chrome a 390 y 320
- [x] Consejos de rutinas, datos y diseño: 16 miembros en la primera ronda (5 pidieron cambios, 2 fallos corregidos) y 9 en la segunda, no los 16: todos aprueban con la condición de `0064` antes de `main`
- [x] Consejo final (calidad de código, rutinas y requisitos): aprobado con la misma condición
- [ ] Mejoras menores del consejo final: sinónimos del buscador a medio escribir, desplazar las pestañas del editor tras "+ Día", y contar días y no sesiones en la copia de datos del teléfono (`downloadUserData.ts`)
- [x] `0064` aplicada en producción el 2026-12-26 (`20261226030814`), con permiso del usuario: columna, límite, permisos y políticas comprobados solo con lecturas; 18 días de rutina antes y después, 10 con `weekday`, ninguno con `weekdays`
- [ ] Permisos de rutinas públicas (`routine_days` y `routine_day_exercises`, política `ALL` con `is_public`): anterior a este cambio y sin uso en la app; cerrar antes de publicar rutinas
- [ ] Para otra tarea: buscador en "Cambiar ejercicio" durante el entreno; aviso al cerrar el editor con cambios; casillas de día de 38 pt a 320
- [ ] Sin probar en dispositivo (teclado sobre el selector, atrás de Android, lector de pantalla)

## Músculos del ejercicio y bíceps nuevo — 2026-12-25

- [x] Ejercicio, Información: silueta de frente y de espalda, principal en naranja y ayudantes en durazno (elección provisional del usuario); sin chips ni cuadros con icono
- [x] Un solo bíceps (Solar, CC BY 4.0) en registro, logro y reacción, con su crédito
- [x] Consejo de entreno y diseño, con feed, logros y registro como invitados: 14 miembros, 12 aprobaron y 2 pidieron cambios. Corregido: 66 de 212 ejercicios pintaban el hombro en la cara equivocada, y con letra grande el papel aplastaba los nombres. Segunda ronda con 5 miembros (no con los 14): aprobado
- [x] `workout-rest-engineer` no participó: su archivo tenía comillas mal cerradas y no arrancaba; corregido. Su pantalla usa la miniatura de "Siguiente", que solo cambia de color
- [x] 380 pruebas, typecheck y lint 0 errores; visto en Chrome a 390, 320 y 820, perfil femenino y filas apiladas (forzadas)
- [ ] Para otra tarea: pestaña "Información" cortada a 390 en web; títulos de Historial y Récords; 💪 de notificaciones; modal de logro sin Reduce Motion; `ReactionPicker.tsx` sin uso
- [ ] Sin probar en dispositivo

## Editar y compartir perfil a la vista — 2026-12-25

- [x] `npm run start:pruebas` no compilaba para iPhone: Metro intentaba leer `.env.pruebas.local`; ahora usa `pruebas.env` y renombra el anterior
- [x] La biografía se perdía al recargar: no había columna. `0063` en pruebas; guardar, recargar, perfil ajeno, límite de 160 y edición ajena comprobados
- [x] `0063` aplicada en producción el 2026-12-25 (`20261225033532`): columna, límite, permisos y filtro comprobados; guardar una biografía propia funcionó en una prueba revertida; 5 perfiles antes y después, sin biografías
- [x] Dos botones en Perfil en lugar del menú inferior; la foto abre la edición; Editar perfil entra sin animación
- [ ] Sin probar en dispositivo

## Especialistas por parte y consejos por área — 2026-12-24

- [x] El usuario pidió dividir "backend" e "interfaz" en especialistas y un consejo por área que revise todo
- [x] 40 agentes en nueve áreas; se retiran `supabase-fullstack-engineer` y `react-native-ui-engineer`
- [x] Skill `gmo-council`, comando `/consejo` y verificador de los puntos pedidos por el usuario
- [x] Seis skills publicadas en GitHub, leídas enteras y con versión fijada en `ORIGIN.md`: `council`, dos de Supabase, Callstack, Software Mansion y Expo
- [x] Séptima skill, `improve-prompt`, y comando `/mejorar`: convierte un mensaje rápido en puntos claros y espera el visto bueno
- [x] `gmo-council` conserva quién se sienta y qué bloquea; las tres rondas son las de `council`. Si chocan, mandan las reglas de GMO
- [ ] Sin probar en una tarea real; `.codex/agents/` conserva el reparto anterior

## Ambiente de pruebas de Supabase — 2026-12-24 (#14)

- [x] Proyecto `mbrnyjovkandnhqbkzpo` creado; producción solo se leyó
- [x] Columnas, índices, funciones, permisos, políticas y disparadores con la misma huella que producción (una restricción de `profiles` difiere solo en paréntesis)
- [x] Ocho personas inventadas; inicio de sesión, feed, liga, grupos, eventos, progreso y perfil vistos en Chrome con el servidor de pruebas
- [ ] Sin probar en dispositivo; fotos, correo y registro nuevo no están configurados en pruebas

## Mismo estilo en Perfil, Comunidad y Ejercicio — 2026-12-23

- [x] Aplicado el diseño aprobado, un commit por parte para poder deshacer cada una; versión previa: `14f96c6`
- [x] Perfil plano y pantalla nueva `Tu rango` (`/profile/my-rank`); la explicación del protector de racha pasa a Inicio
- [x] Comunidad con tres secciones; listas completas en `/communities`, `/events` y `/ranking`; "comunidad" pasa a llamarse "grupo"
- [x] Ejercicio con un botón, siete días en filas y el análisis de la rutina plegado
- [x] 371 pruebas, typecheck limpio, lint 0 errores; revisado en Chrome a 390 y 320 con datos simulados, vacío y sin conexión
- [ ] Sin probar en dispositivo ni con datos reales del servidor (liga, grupos, eventos, contadores)

## Progreso con mapa de días — 2026-12-23

- [x] El usuario pidió armonía entre pestañas y eligió el calendario estilo GitHub con los colores de GMO; Progreso es la primera parte
- [x] `trainingHeatmap.ts` con pruebas (semanas locales, tono por series, subida de récord en 90 días); secciones sin cajas
- [x] 367 pruebas, typecheck limpio, lint 0 errores; revisado en Chrome a 390 y 320 de ancho, con y sin entrenos
- [x] Colores del mapa muscular: el usuario decidió no tocarlos
- [ ] Sin probar en dispositivo ni con peso corporal real

## Perfil minimalista — 2026-12-23

- [x] El usuario descartó tres diseños con más contenido y eligió una estructura sencilla adaptada al estilo de GMO
- [x] `weeklyActivity.ts` con pruebas (semanas locales, meses, duración, días); publicaciones y calendario en pantallas propias; brazos de GMO en Logros
- [x] 361 pruebas, typecheck limpio, lint 0 errores; revisado en Chrome a 390×844 y 320×640, con y sin entrenos
- [ ] Sin probar en dispositivo: perfil, contadores reales y publicaciones con datos del servidor

## Identidad "Cartel": letra, Inicio y serie en curso — 2026-12-22

- [x] El usuario eligió el diseño C entre tres, con GMO en doble bíceps o comiendo scoop y el ejercicio visible al entrenar
- [x] Letra Unbounded (OFL) en titulares y números; carga con límite de 3 s y créditos en la app
- [x] Inicio: `homeToday.ts` con pruebas (hoy, pendiente, próximo, ya entrenado, sin rutina, entreno abierto); `homeLoop` se repite sin saltos
- [x] El feed pasa entero a Comunidad → Publicaciones; los avisos de publicaciones abren esa pestaña
- [x] `dayFocus`: el cartel nombra los músculos reales del día aunque se llame "Día 1"
- [x] 349 pruebas, typecheck limpio, lint 0 errores; recorrido en Chrome a 390×844 y 360×640 (inicio, calentamiento, serie, anotar, descanso)
- [x] El teclado tapaba la caja y el botón de enviar en comentarios (captura del usuario en iPhone): `CommentsModal` compartido por publicaciones y eventos; medidas comprobadas en una maqueta, falta confirmarlo en el iPhone
- [x] Fondo carbón liso y titular en dos colores, tras ver el usuario el naranja en su iPhone (GMO se perdía) y descartar degradados
- [ ] Sin probar en dispositivo: fluidez de GMO, teclado al escribir el peso, feed con publicaciones reales y texto grande del sistema

## Acceso y recuperación con GMO — 2026-12-23

- [x] Correo propio en live: SMTP de Gmail configurado por el usuario; límite 30/h (`rate_limit_email_sent`)
- [x] Recuperación de contraseña probada por el usuario en su iPhone de principio a fin; el correo cayó en spam
- [x] Entrar, crear cuenta, olvidé, código y contraseña nueva rehechas con `AuthPoster`; recorrido completo en Chrome con servidor simulado
- [x] GMO egocéntrico en "¿La olvidaste?": brazos en jarra y la cara creída de siempre mirando a un lado (`egoLoop`); el usuario descartó el espejo y otra cara
- [x] Letra separada en "Nueva contraseña": iOS heredaba el `letterSpacing` del campo del código
- [x] Live 2026-12-23: correo de recuperación mínimo (sin GMO, imágenes ni enlace), asunto `Tu código de GMO`; lectura idéntica al repo y resto de Auth sin cambios
- [ ] Sin probar en dispositivo: pantallas nuevas, teclado y llegada del correo nuevo

## Paleta "Crema manda" — 2026-12-22

- [x] El usuario eligió la C entre tres: botones y selección en crema, naranja como único acento, tres carbones de fondo, rojo solo en GMO
- [x] Fuera azul, lima, ámbar, segundo naranja y rosa de Instagram; mapas y calendario en tonos de brasa (`colors.heat`)
- [x] `palette.test.ts`: contraste AA y ningún hex suelto en pantallas; 352 pruebas, typecheck limpio, lint 0 errores; recorrido en Chrome por 14 pantallas
- [ ] Sin probar en dispositivo; el correo de recuperación (live) conserva el rojo anterior

## Publicar entrenos y GMO en el descanso — 2026-12-22

- [x] Causa del fallo: `publish_workout` en live lanza `column reference "workout_id" is ambiguous` (5 de 5 intentos en los registros del 2026-12-22). Reproducido y corregido en un Postgres 16 local con tablas mínimas: antes falla, después publica y respeta `followers`
- [x] 2026-12-22 `0062_fix_publish_workout_ambiguous_id` aplicada en live con permiso del usuario (versión `20261222155008`, cuerpo idéntico al del repo por md5). Evidencia: en una transacción revertida, `publish_workout_with_visibility(..., 'private')` como `authenticated` falla antes del cambio con el error ambiguo y después publica (7 ejercicios, 23 series, `visibility` private); sin restos (6 publicaciones y 1 entreno publicado, igual que antes); `authenticated` con EXECUTE, `anon` sin EXECUTE; `get_advisors security` sin hallazgos nuevos
- [x] Fase `save` con `SaveWorkoutForm`, compartida con `/publish?mode=workout`; Seguidores y Privado activados; errores en español (`publishError.ts`)
- [x] `restLoop`/`recordLoop`: GMO posa, respira y parpadea sin parar; revisado en Chrome durante más de una ronda
- [ ] Sin probar en dispositivo: teclado sobre el formulario, foto, publicación real, fluidez de GMO en el descanso

## GMO: accesorios por rango y reacciones al toque (#53) — 2026-12-22

- [x] `src/lib/gmoAccessories.ts` + prop `accessories` en `GmoCharacter`; escenas `tap*` y `pickTapReaction` en `gmoScenes.ts`; reglas en `docs/rules/ui.md`
- [x] Las piezas sin movimiento en una escena vuelven a la pose base al cambiar de escena
- [x] Conectado (UI, 2026-12-22): panel de Perfil (toque, 5 toques en 2 s, frase con Reducir movimiento, texto "Lleva: …"), héroe del resumen, descanso, estados vacíos y peek vía `useGmoAccessories`
- [ ] Falta la hoja "Cómo funciona el ranking" (`src/components/gmup/GlobalRanking.tsx`), sin tocar por trabajo en paralelo en ligas
- [ ] Sin probar en dispositivo: encaje de cada accesorio, giro de antena por delante de la frente, escenas en Android e iOS y Reducir movimiento
- Siguiente paso: revisión visual en Expo Go (toques en Perfil, subida de rango, descanso, peek)
- Evidencia: Jest 315/315 (44 suites), typecheck limpio, lint de los archivos tocados sin errores (2 avisos previos `react-hooks/immutability` en `GmoCharacter`); render estático del SVG en Chrome para revisar encaje de accesorios y poses (no sustituye al móvil)

## "Ruta", rompecabezas del descanso (#52) — 2026-12-22

- [x] Botón discreto (44 px, "Jugar a Ruta") solo en la fase de descanso; `src/components/workout/RestPuzzle.tsx` en la `Sheet` compartida: reloj de descanso, límite de 3 min, tableros propios 5×5/6×6, arrastre y toque, Deshacer/Reiniciar/Nuevo; se cierra al salir del descanso o de la pantalla; sin puntos
- [x] Mejor tiempo local por tamaño (`gmo:ruta:v1`, `src/lib/pathPuzzleStats.ts` + test)
- [x] `npm test` 305/305 (43 suites), `npm run typecheck` limpio, `npm run lint` 0 errores; los archivos nuevos sin warnings y `active.tsx` sin warnings nuevos
- [ ] Sin probar en dispositivo: arrastre dentro del Modal (Android e iOS), texto grande/pantalla pequeña, lector de pantalla, retorno de foco
- Riesgo: el mejor tiempo no se borra al cerrar sesión ni entra en la exportación (es local al teléfono)
- Siguiente paso: smoke en Expo Go durante un descanso real

## Exportación de datos (#33) y textos de privacidad (#34) — 2026-12-21

- [x] Lectura live (solo lectura): `export_my_data()` es format_version 1; `complete_signup`/`record_health_data_consent` validan la versión con `private.consent_version` (regex, sin lista): la nueva versión no requiere cambio de servidor
- [x] `src/lib/repos/dataExport.ts` (`fetchServerDataExport`, `parseServerDataExport`); `downloadUserData.ts` usa el servidor + logros del dispositivo y cae a la copia local marcada (`source`, `aviso`); `userDataExportFileName`
- [x] `src/lib/__tests__/dataExport.test.ts` (15 casos)
- [x] `legalDocs.ts`: "Qué guardamos" detallado (zona horaria, % grasa/músculo/agua, notas, nivel, objetivos, preferencias, consentimiento, bloqueos, denuncias, avisos); "Tus derechos" enumera lo que descarga la v1; `LEGAL_UPDATED` 21-12-2026
- [x] `legal.ts`: consentimiento con mediciones concretas; `HEALTH_DATA_CONSENT_VERSION` `2026-12-21`
- [x] `npm test` 286/286 (40 suites), `npm run typecheck` limpio, `npm run lint` 0 errores / 118 warnings previos (ninguno en archivos tocados)
- [x] 2026-12-22 `0059_complete_data_export` aplicada en live con `apply_migration` (versión `20261221234254`, espejo exacto en `supabase/migrations/`). Evidencia: `list_migrations` la muestra; llamada con `auth.uid()` simulado en transacción revertida devuelve `format_version` 2 y las 25 claves (incluye `reactions`, `custom_exercises`, `rank_point_awards`, `communities_created`, `community_memberships`, `events_created`, `event_participations`, `event_comments`, `notifications`, `routines[].days`, `workouts[].photos`); `anon` sin EXECUTE, `authenticated` con EXECUTE; `get_advisors security` sin hallazgos nuevos (solo el aviso genérico de SECURITY DEFINER para `authenticated`, igual que la v1)
- [x] "Tus derechos" y la descripción larga enumeran la exportación completa
- [ ] Probar en el móvil la exportación (Configuración > Borrar cuenta > Exportar mis datos)
- Riesgo: `Share.share` envía el JSON como texto; con historiales muy grandes Android puede rechazar el intent (límite de ~1 MB). Usuarios existentes conservan el consentimiento `2026-12-17` (sin flujo de re-consentimiento; decisión #26). Siguiente: probar la exportación en el móvil

## Protector de racha (#40) — 2026-12-21

- [x] Pruebas primero: 12 casos nuevos en `src/lib/__tests__/weeklyStreak.test.ts` fallaron antes de implementar
- [x] `weeklyTrainingProgress` (derivación pura, sin DB): 1 protector cada 4 semanas cumplidas seguidas, banco máx. 2; semana cerrada fallada consume uno y la racha sigue (no suma); sin protector se reinicia; semana actual con gracia. Nuevos campos `protectorsAvailable` y `protectedWeeks`
- [x] `useAppStore.protectorsAvailable` derivado (no persistido); logro de racha, brazos de GMO y demás consumidores usan la racha protegida
- [x] Logros: `ACHIEVEMENTS_STORAGE_VERSION` 3 resiembra en silencio los `streak-*` (sin celebraciones falsas)
- [x] UI mínima: `StreakProtectorNote` en la cabecera del perfil ("Protector de racha: N" + cómo se gana)
- [x] `npm test` 271/271 (39 suites), `npm run typecheck` limpio, `npm run lint` 0 errores / 118 warnings (sin warnings nuevos en archivos tocados)
- [ ] Probar en el móvil: nota en el perfil con texto grande y lector de pantalla
- Riesgo: los tiers de racha pierden su fecha original al resembrarse (igual que en la versión 2). Siguiente: revisión visual de `StreakProtectorNote` (react-native-ui-engineer / mobile-visual-qa)

## Protagonismo de GMO, fase 1 — 2026-12-21

- [x] Resumen: hero `rankup` (subida de rango confirmada) > `gains` (brazos suben a las 4/8/12 semanas) > `end`; línea de meta semanal en `end` (`summaryHero`, probado)
- [x] Perfil: `GmoGainsPanel` (quieto, `rest` al tocar); onboarding `welcome`/`final`; hoja de info del ranking (quieto); historial vacío del ejercicio
- [x] Frase de descanso "Respira. Yo me admiro."; guardarraíles en `docs/rules/ui.md`
- [x] `npm test`, `npm run typecheck`, `npm run lint` — 260/260 tests (39 suites), typecheck limpio, lint 0 errores y sin warnings nuevos en archivos tocados
- [ ] Probar en el móvil: escenas `rankup`/`gains` tras los modales de logros, Reducir movimiento, texto grande (panel de perfil, hoja de ranking, onboarding), VoiceOver/TalkBack
- Riesgo: el asomo de `IdleGmo` puede coincidir en las pestañas con el GMO del panel de perfil

## Varias rutinas por usuario — capa de datos (#45) — 2026-12-21

- [x] Pruebas primero: `src/lib/__tests__/routinesStore.test.ts` (13) y `routineSync.test.ts` ampliado (11); fallaron antes de implementar
- [x] Store: `MAX_ROUTINES = 10`, `upsertRoutine` añade o edita y devuelve resultado (`limit` sin descartar), `canAddRoutine`, `removeRoutine` con `pendingDeleteIds`, `restoreRoutines`, `markRoutineDeleted`, `duplicateRoutine` con ids nuevos; `pendingIds` por rutina reemplaza `syncPending` (migración del snapshot antiguo)
- [x] Sync: sube cada pendiente y luego borra en remoto; `reconcileRoutine` restaura todas las remotas con días si no hay locales
- [x] Hooks: `useStoreRoutine` devuelve el resultado y avisa del límite; nuevo `useRemoveRoutine`
- [x] Live (solo lectura): sin unique en `routines.user_id`; RLS `routines write own` (ALL) permite insertar/borrar lo propio; días y ejercicios en cascada. Sin migración
- [x] `npm test` 246/246 (38 suites), `npm run typecheck` limpio, `npm run lint` 0 errores (sin warnings en archivos tocados)
- [ ] UI (react-native-ui-engineer): lista/selector de rutinas, crear otra, borrar, límite; `templates.tsx` aún dice "reemplazará" pero ahora añade
- [ ] Probar en el móvil: crear 2 rutinas, cambiar la activa, borrar una, reinstalar y recuperar ambas
- Riesgo: la rutina activa es solo local; al recuperar en otro dispositivo queda activa la más reciente. Rutinas remotas antiguas (de cuando se reemplazaba) solo vuelven en un dispositivo sin rutinas locales

## Recuperar contraseña con código (#42) — 2026-12-21

- [x] `src/lib/auth/otpCode.ts` (`normalizeOtpCode`, `sanitizeOtpInput`) con prueba primero: `src/lib/__tests__/otpCode.test.ts` (8 tests)
- [x] `verifyRecoveryCode` → `verifyOtp({ type: 'recovery' })`; `otp_expired`/código inválido → "El código no es válido o caducó. Pide uno nuevo."
- [x] `auth/check-email` (reset): campo de 6 cifras (`oneTimeCode`, teclado numérico), "Continuar" solo con código válido, reenviar código; éxito → `/auth/reset-password`. El enlace sigue como respaldo
- [x] Live (Management API): `mailer_otp_length` 8 → 6 y `mailer_templates_recovery_content` = `supabase/templates/recovery.html`; PATCH 200, GET 200, lectura igual al archivo con `{{ .Token }}` y `{{ .ConfirmationURL }}`
- [x] `npm test` 229/229 (37 suites), `npm run typecheck` limpio, `npm run lint` 0 errores (118 warnings previos, ninguno en archivos tocados)
- [ ] Probar en el móvil: pedir código, escribirlo, crear contraseña y entrar (también con el email abierto en el PC)
- Riesgo: el límite del SMTP integrado sigue en 2 emails/hora; el correo de reautenticación por defecto también pasa a 6 cifras (la app no lo usa)

## GMO con vida — 2026-12-17

- [x] Propuesta por piezas en `docs/gmo-demo.html`: descanso, récord, final y 4 tamaños de brazo
- [x] Aprobado y puesto en la app: descanso, récord y resumen, con 18 frases
- [x] Visto en web: récord, descanso normal, logro encima, final y movimiento reducido
- [x] Récord: scoop y cara empolvada en lugar de lentes (pedido del usuario)
- [x] GMO se asoma tras 20 s sin tocar las pestañas (pausa de 5 min, máximo 3 por sesión); espía con un ojo, sin piernas
- [x] GMO saluda en los estados vacíos de Social y Rutinas; retirado el webp estático
- [ ] Ver en el móvil: fluidez y GMO asomándose en cada pestaña
- [ ] Decidir si los estados vacíos (Social, Rutinas) usan también el GMO nuevo

## Publicaciones más limpias — 2026-12-17

- [x] Tarjeta de entrenamiento sin cajas, barra ni etiqueta roja; datos en una línea
- [x] Ejercicios con su dibujo y récord junto al ejercicio; sin carrusel automático
- [x] Rango del autor como texto; esqueleto de carga alineado
- [x] Visto en web: sesión con récords, post antiguo, PR y carga
- [ ] Ver en el móvil el feed y la pantalla de publicar

## Requisitos de tiendas y limpieza del feed — 2026-12-17

- [x] Denunciar y bloquear en publicaciones, comentarios, perfiles, eventos y comunidades
- [x] Lista de usuarios bloqueados en Configuración
- [x] Términos, normas y privacidad legibles en registro y Configuración (borrador)
- [x] Retirados los botones de Apple/Google que solo decían «Próximamente»
- [x] Sin permisos de cámara ni micrófono
- [x] Acciones del post solo con iconos; sin icono de bíceps en el selector de Hitos
- [x] 29 suites / 180 tests, typecheck limpio, lint 0 errores; pantallas vistas en web
- [x] `0056_fix_account_deletion` en live como `20261217182258`; borrado y rechazo de cuenta ajena probados con rollback
- [ ] Filtro automático de fotos en servidor
- [ ] Responsable y correo en `LEGAL_CONTACT`, revisión legal y versión web
- [ ] Probar denuncia, bloqueo y borrado con una cuenta de prueba en el móvil

Detalle: `docs/store-release.md`.

## Semana de lunes a viernes + fallos de sesión — 2026-12-17

- [x] Día de la semana por sesión, intercambio al elegir uno ocupado y vista semanal
- [x] CTA: hoy → pendiente de esta semana → próximo; sin días asignados sigue la rotación
- [x] Plantilla de 5 días, atajo `lunes a viernes` y copiar/pegar día en el editor
- [x] `Terminar` disponible siempre; salir permite continuar luego
- [x] Día vacío no puede iniciarse; rutina sin ejercicios no se guarda
- [x] Sync de rutina con reintento, recuperación en dispositivo nuevo y borrado remoto
- [x] 23 suites / 147 tests, typecheck limpio, lint 0 errores
- [x] Columna `weekday` desplegada en live; espejo `20261217145303_0054_routine_day_weekday.sql`
- [x] Once migraciones live `20260806211650`–`20260806212532` recuperadas y verificadas por MD5
- [x] Cliente adaptado a live: perfil con `get_my_profile()`, guardado con `update`, foto de perfil persistida, fecha de nacimiento y consentimiento en el registro
- [x] Registro en libras convertido a kg; la unidad elegida en Ajustes se guarda en la cuenta
- [x] Puntos calculados en servidor (+10 día, +30 meta semanal), reintento de entrenos no subidos y cliente sin escritura de puntos
- [x] `0055_server_rank_points` desplegada en live como `20261217152312`, idéntica al archivo
- [ ] Bio es solo local: la carga del perfil remoto la reemplaza
- [ ] Smoke en Expo Go con cuenta real: login, editar perfil/foto, registro nuevo y restaurar rutina
- [ ] Revisión legal del consentimiento y publicar política de privacidad/términos (el registro los nombra sin enlace)
- [ ] Permitir retirar el consentimiento desde Ajustes (`withdraw_health_data_consent()` ya existe) y pedirlo a las 4 cuentas previas
- [ ] Smoke físico Expo Go

Pendiente: los supersets tienen modelo y sync, pero no existe UI para crearlos.

## Limpieza visual general — 2026-07-29

### Implementación

- [x] Tabs visibles: Social, Comunidad, Ejercicio, Progreso y Perfil
- [x] Header Social: título corto, búsqueda y notificaciones; sin saludo ni bot naranja
- [x] Refresh inmóvil con `gmo-mark-transparent.png` y una sola vuelta
- [x] Acción `Actualizar feed` expuesta por la lista para tecnología asistiva
- [x] Radios casi rectos y glow retirado de cards/botones ordinarios
- [x] Jerarquía neutral: crema para datos, metadata muted y rojo para acción/PR/estado
- [x] `Stat` reutilizado en Perfil y peso corporal
- [x] Calendario 6×7 con gap GitHub de 4 px
- [x] AGENTS, CLAUDE, agentes/skills, overview, arquitectura y roadmaps sincronizados

### Verificación

- [x] `npm test -- --runInBand` — 20 suites / 128 tests / 0 fallos
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores / 0 warnings
- [x] Export Android final — 2063 módulos / HBC 6,19 MB
- [x] Revisión `code-quality-reviewer` — sin hallazgos accionables
- [ ] Smoke físico Expo Go: 360/390/430/768, texto grande, TalkBack y Reduce Motion

Riesgo restante: falta confirmar en dispositivo el rotor/acción accesible del
refresh, transparencia renderizada y densidad de la tab Comunidad en 360 px.

Siguiente paso: revisión final y smoke físico Expo Go.

## Continuidad de carga + refresh GMO — 2026-07-29

### Implementación

- [x] La siguiente serie laboral hereda el peso real de la última completada
- [x] Carry limitado al mismo `WorkoutExercise` y resuelto por IDs estables
- [x] Targets editados/completados quedan protegidos; calentamientos completan sin propagar peso
- [x] Las repeticiones conservan su contrato de autofill histórico independiente
- [x] Feed inmóvil con el mark GMO optimizado como indicador
- [x] Una sola vuelta de 360° por refresh; termina tras respuestas rápidas
- [x] Sin borde, glow, gradiente ni loop; Reduce Motion estático
- [x] AGENTS, CLAUDE, agentes/skills, overview, arquitectura, roadmaps y prompts sincronizados

### Verificación

- [x] Test focal de carry — 8/8
- [x] `npm test -- --runInBand` — 20 suites / 128 tests / 0 fallos
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores / 0 warnings
- [x] Export Android — 2063 módulos / HBC 6,19 MB
- [x] Revisión final `code-quality-reviewer` — sin hallazgos accionables
- [ ] Smoke físico Expo Go: carry, edición protegida, refresh corto/largo y Reduce Motion

Riesgo restante: la validación visual y táctil necesita dispositivo físico Expo Go.

Siguiente paso: ejecutar gates completos y probar el flujo en un teléfono.

## Sprint en cierre — Workout abierto + GMO en descanso (2026-07-29)

### Implementación

- [x] `WorkoutMetric` compartido para peso, reps, tiempo y resumen
- [x] `BigStepperInput` sin `Card raised`; peso/reps conservan geometría idéntica
- [x] Progreso normal crema/neutral; rojo reservado al CTA, PR y estados relevantes
- [x] Robot GMO montado después de cada serie mediante `RestMascotCoach`
- [x] Frase estable y entrada finita; Reduce Motion renderiza estado estático
- [x] `RestRing` factual, sin gradiente, juicio de recuperación ni rango 2–5 min
- [x] Splash, glow, copy rotatorio y pulso continuo retirados del workout ordinario
- [x] Descanso desplazable en pantallas cortas con CTA fijo; columna tablet 600 px
- [x] Timer ajustable, pills de hasta 20 series y cierre de PR accesibles
- [x] Crash Fabric con peso decimal `22.5` eliminado: accessibilityValue text-only
- [x] AGENTS, CLAUDE, agentes/skills, overview, arquitectura, roadmaps y prompts sincronizados

### Verificación

- [x] `npm test -- --runInBand` — 20 suites / 122 tests / 0 fallos
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores / 0 warnings
- [x] Export Android — 2062 módulos / HBC 6,19 MB
- [x] QA visual estático — overflow, texto grande, 20 series, PR y Reduce Motion cerrados
- [x] Auditoría de rendimiento — RestRing sin animación JS; mascota UI-thread finita
- [x] Regresión `numericAccessibilityValue` — sin `now/min/max` enteros
- [x] Revisión final `code-quality-reviewer` — fix Fabric sin hallazgos accionables
- [ ] Smoke físico Expo Go — 360/390/430/768, landscape, texto grande y descanso restaurado

Riesgo restante: el workout conserva dos ticks de estado por segundo durante
serie/descanso. Es comportamiento previo; medir commits/FPS con React Profiler en
dispositivo antes de justificar una refactorización de relojes.

Siguiente paso: smoke físico del workout en Expo Go y registrar capturas/fallos.

## Recuperación completa del working tree — 2026-07-29

- [x] Recuperadas 285 ediciones exactas desde transcripciones Codex del
      2026-07-26 al 2026-07-28
- [x] Restaurados C3: celebración de rango, refresh fijo, GMO Rating radial,
      calendario 6×7, mapa/selector de hitos, perfil compacto y editor numérico
- [x] Restaurados contratos anteriores: volumen muscular, objetivos múltiples,
      privacidad repo-only, auth multi-cuenta y agentes Caveman
- [x] `profiles.goals` y `complete_signup(..., goals text[])` alineados con live
- [x] SQL live ausente recuperado como `20260727210212`,
      `20260727211100` y `20260727223657`
- [x] Contrato retirado `0053_profile_goals.sql` eliminado
- [x] `npm test -- --runInBand` — 20 suites / 121 tests / 0 fallos
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores / 0 warnings
- [x] Export Android final — 2059 módulos / HBC 6,19 MB
- [ ] Smoke físico Expo Go
- [x] Revisión final `code-quality-reviewer` — cableado de Progreso y privacidad corregidos

Riesgos:

- `0051`/`0052` no están live y no se deben desplegar antes de reconciliar el
  ledger completo.
- El advisor live reporta 64 funciones `SECURITY DEFINER` ejecutables por `anon`;
  requiere auditoría ACL separada.
- No hay Edge Functions desplegadas; `generate_routine` local no está activo live.

Siguiente paso histórico: smoke físico Expo Go sobre Feed/Rutinas/Progreso/Perfil.

## Sprint en verificación — agentes visuales móviles (2026-07-26)

Objetivo: convertir `.claude` en un sistema especializado para dirección,
implementación, motion, QA y rendimiento de una app gym/social juvenil.

### Implementación

- [x] Caveman reducido a estilo, ownership y definición de terminado
- [x] Guardrails de dominio extraídos a skill propia
- [x] `frontend-design` limitado a web; Expo/RN redirigido al sistema móvil
- [x] Skills de producto móvil, arte gym/social, motion, accesibilidad, performance,
  QA visual y assets
- [x] Agentes de director visual, UI RN, motion, QA visual y performance
- [x] Agentes existentes recortados y sin boilerplate/MCP UUID obsoleto
- [x] Boundary visual→Supabase y routing por impacto documentados
- [x] AGENTS, CLAUDE, prompts, arquitectura, overview y roadmaps sincronizados

### Verificación

- [x] Frontmatter/nombres/referencias — 9 agentes, 10 skills, 9 referencias válidas
- [x] Dry-run de Feed, timer, fotos privadas y Perfil — routing/boundary PASS
- [x] `npm test -- --runInBand` — 13 suites / 85 tests / 0 fallos
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores; 1 warning previo en `app/workout/active.tsx:1727`
- [x] Revisión `code-quality-reviewer` — ownership, permisos read-only, memoria y
  docs legacy corregidos

### Riesgo restante

- Los agentes Markdown no controlan un dispositivo físico por sí solos.
- QA visual mantiene screenshots y smoke Expo Go como evidencia manual.
- Ningún cambio visual de producto fue incluido en este sprint.
- El dry-run de Perfil detectó deuda presentacional/accesible; queda para el
  primer piloto, sin mezclarla con este sprint de tooling.

### Siguiente paso ejecutable

1. Usar Perfil como primera pantalla piloto.
2. Corregir orden identidad→tabs sticky, semántica de tabs e iconos accesibles
   dentro de una allowlist visual.
3. Comparar screenshots 360/390/430/768 antes de extender el sistema.

## Sprint en verificación — estabilidad pre-release + dashboard + privacidad (2026-07-26)

Objetivo: cerrar deuda que rompe confianza antes de añadir features.

### Implementación

- [x] Checkpoint Git `3c6f69a`
- [x] Rescate selectivo `0047`–`0050`; sin merge de `oneRepMax` ni repos de sync regresivos
- [x] `0039` restaurada desde contrato live
- [x] `0051` conserva supersets dentro de `sync_workout_snapshot` transaccional
- [x] Perfil propio: FlashList única, tabs sticky, FeedItem canónico, paginación y cache coherente
- [x] Rutinas: score `/100`, weak groups y consejos eliminados
- [x] Mapa muscular de volumen restaurado como series equivalentes estimadas solo en editor/Rutinas
- [x] Cinco bandas gris/amarillo/lima/verde/rojo + toque factual por ejercicio
- [x] Objetivo principal + secundarios múltiples en onboarding
- [x] Objetivos pendientes aislados por cuenta; sesión inicial sin reconciliación duplicada
- [x] Logout y cambio A→B limpian perfil, historial, rutinas, logros y Query cache
- [x] Rutina personalizada retorna explícitamente al tab Rutinas
- [x] `profiles.goals` live persiste principal + secundarios
- [x] Generador estructural sin reasoning, proveedor ni copy prescriptivo
- [x] Superseries legacy inválidas se disuelven al hidratar; swap no rompe contigüidad
- [x] Rollback social revierte deltas sin borrar mutaciones concurrentes
- [x] Contrato repo-only de privacidad conservado; el compositor muestra solo Público hasta desplegar RLS/RPC
- [x] Fotos bloqueadas para Seguidores/Privado mientras `post-photos` sea público
- [x] Cliente legacy conserva publicación Pública si `0052` aún no está desplegada
- [x] AGENTS, CLAUDE, Caveman, agentes, overview, arquitectura y roadmaps sincronizados
- [ ] Reconciliar ledger hosted completo (`0051`/`0052` ya están live)

### Verificación

- [x] `npm test -- --runInBand` — 13 suites / 85 tests / 0 fallos
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores / 1 warning preexistente
- [x] Bundle Android — 2034 módulos / HBC 6,05 MB
- [x] `npm run exercises:audit` — 1324 fuente / 46 matches / 0 media importada
- [x] Revisión final `code-quality-reviewer` — limpia tras corregir auth y aislamiento A→B
- [ ] Smoke físico Expo Go: 360/390/430/768 px, lifecycle, perfil, publicación y privacidad
- [ ] Matriz SQL owner/follower/stranger/anon después de desplegar `0052`
- [ ] Smoke SQL de `profiles.goals`: orden, duplicados y cliente legacy

### Riesgo restante

- `0051`/`0052` ya están live como `20260806*`; no volver a desplegar los archivos numéricos.
- Seguidores/Privado fallan de forma explícita contra el backend actual; Público usa RPC legacy.
- El bucket público impide privacidad real de fotos; media restringida permanece bloqueada.
- El contrato live de objetivos es `profiles.goals`; no restaurar
  `profiles.secondary_goals`.
- Las bandas del mapa son referencia estimada; no miden esfuerzo, recuperación o crecimiento real.

### Siguiente paso ejecutable

1. Respaldar schema + ledger hosted, reconciliar la historia completa en una ventana única.
2. Ejecutar matrices SQL de supersets y privacidad (ya live).
3. Smoke Expo Go: mapa interactivo, onboarding múltiple y rutina personalizada.
4. Completar smoke físico general en 360/390/430/768 px.

## Recuperación — Comunidad (`gmup`) + consistencia visual (2026-07-29)

Contexto: dos eventos destructivos el 2026-07-29 borraron trabajo sin commitear.
Hacia las 04:0x se revirtieron archivos ya trackeados (el commit `210d47b`
—"NO COMPILA"— fue un rescate parcial) y hacia las 10:5x un `git clean -fd`
eliminó los no trackeados. Comunidad/`gmup` **sí sobrevivió** en el rescate: faltaban su
cableado y 4 dependencias, y el proyecto no compilaba (17 errores de `tsc`).

### Recuperado

- [x] `SkeletonRows`, `isEventFinished`, `RankEmblem` y `bottomInset` de
      `CommunitiesExplorer` — las 4 dependencias que rompían Comunidad
- [x] `RankEmblem` extraído como fuente única; `RankBadge` lo consume
- [x] Pestaña Comunidad (`gmup`) cableada como 2ª página del PagerView (5 pestañas);
      `MainTabName` y `TabIcon` ampliados; shell del icono ajustado para que
      "Progreso" no trunque a 360 px
- [x] `/discover` reducido a búsqueda de atletas (586 → 252 líneas): Eventos,
      Comunidades y Ranking viven ahora solo en Comunidad
- [x] 14 cabeceras migradas a `ScreenHeader`, incluidos los `Header` locales de
      `publish.tsx` y `profile/[username].tsx`
- [x] `Stat` unificado, `Badge` con borde/icono/`warning`, `Button` con
      `accessibilityRole`/`State` en ambas ramas, `Input` con label asociado +
      `required` + contador, `Toast` con iconografía semántica y live region
- [x] `Icon` 43 → 49 (`alert`, `info`, `trash`, `filter`, `more`, `wifi-off`)
- [x] `ConfirmProvider` montado; cierre de sesión migrado a `useConfirm()`
- [x] `EmptyState` + `SkeletonRows` en Notificaciones y Discover
- [x] `RankProgress` en el héroe de perfil y `StreakRing` en Progreso
      (`daysThisWeek` deja de ser invisible)
- [x] Barrel `ui/index.ts` exporta las 6 primitivas que faltaban
- [x] `TabIcon.focused` engrosa el trazo; tabs de perfil con `tab`/`tablist`

### Eliminado

- `src/components/MuscleVolumeMap.tsx` — huérfano (ninguna pantalla lo
  importaba) y causante de 12 de los 17 errores. Su dependencia
  `src/lib/muscleVolume.ts` se perdió sin fuente recuperable. Reversible con
  `git show 210d47b:src/components/MuscleVolumeMap.tsx`.

### Verificación

- [x] `npm test` — 11 suites / 66 tests / 0 fallos
- [x] `npm run typecheck` — 0 errores (partía de 17)
- [x] `npm run lint` — 0 errores; 2 warnings previos (`_layout.tsx:214`,
      `workout/active.tsx:1727`)
- [x] `expo export --platform android` — bundle completo, 6.08 MB
- [ ] Smoke Expo Go — **no ejecutado**

### Riesgo restante

- Perdidos sin recuperación: `src/lib/muscleVolume.ts`, `routineQualityScore.ts`,
  `workoutVisibility.ts` y sus 3 suites de test (90 → 66 tests). Ninguno tiene
  ya consumidores, así que no rompen el build.
- Sin runtime observado: `ConfirmProvider`, la 5ª pestaña y las 14 cabeceras no
  se han visto en dispositivo.
- Los 11 `<Modal>` siguen con chrome propio; `Sheet` solo lo usa `ConfirmDialog`.

### Siguiente paso ejecutable

1. Smoke en Expo Go: pestaña GMUP, sus 4 vistas y los enlaces a `/discover`.
2. Decidir si el mapa de volumen muscular vuelve como feature nueva.
3. Migrar los 11 modales a `Sheet`, empezando por `CommentSheet`.

## Corrección — Selector de progreso con altura estable (2026-07-24)

Objetivo: mantener cabecera, buscador y filtros en una posición fija aunque la
consulta deje muchos, uno o cero ejercicios.

### Implementación

- [x] Sheet del picker con altura explícita de 90 % del viewport disponible
- [x] `FlatList` limitada al espacio interior; resultados ya no definen el alto del modal
- [x] Estado vacío centrado dentro de la misma superficie
- [x] Sin cambio en selección, filtros, historial, persistencia o Supabase
- [x] AGENTS, CLAUDE, Caveman, agentes, memoria, arquitectura y roadmaps actualizados

### Verificación

- [x] Suite completa — 11 suites / 66 tests / 0 fallos
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores / 2 warnings preexistentes
- [x] Bundle Android — 2033 módulos / HBC 6,03 MB
- [x] Revisión `code-quality-reviewer` — sin hallazgos P0–P3
- [ ] Smoke físico Android/iOS: muchos, uno y cero resultados; teclado abierto/cerrado

### Riesgo restante

- El layout visual necesita confirmación física con teclado y safe areas reales.
- Landscape y Dynamic Type máximo siguen sin validación física.

### Siguiente paso ejecutable

1. Smoke físico en 360/390/430/768 px con filtros combinados.
2. Validar teclado, landscape y Dynamic Type máximo.
3. Continuar C2-1 después del smoke sin mezclar alcance.

## Sprint en cierre — Picker visual + progreso sin Trabajo (2026-07-22)

Objetivo: reconocer variantes por imagen y simplificar la comparación a señales
directas: carga, repeticiones y tiempo registrado.

### Implementación

- [x] Miniatura WebP local en ejercicio seleccionado y filas del picker
- [x] `expo-image` con cache/recycling y fallback dumbbell para asset/ID ausente
- [x] `Trabajo` retirado del selector y timeline principal de Progreso
- [x] Hub: tendencia carga/reps y récord secundario de reps; sin comparación por trabajo
- [x] Trabajo conservado como dato factual en ledgers y tarjeta/share social
- [x] Campos/cálculos de volumen muertos retirados de helpers de progreso
- [x] Sin dependencia ni cambio Supabase/RLS/RPC/Storage/migraciones
- [x] AGENTS, CLAUDE, Caveman, agentes, overview, arquitectura y roadmaps actualizados

### Verificación

- [x] Suite completa — 11 suites / 66 tests / 0 fallos
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores / 2 warnings preexistentes
- [x] Bundle Android — 2033 módulos / HBC 6,03 MB
- [x] Revisión `code-quality-reviewer` — limpia tras corregir fallback métrico, campos muertos y accesibilidad
- [ ] Smoke físico: thumbnails, fallback, Carga/Reps/Tiempo, hub y ledger

### Riesgo restante

- Las imágenes son decorativas; identificación textual y accesibilidad siguen mandando.
- Sin dispositivo conectado no puede cerrarse recycling, memoria ni lectura visual real.

### Siguiente paso ejecutable

1. Smoke físico con ejercicios con/sin asset y varias densidades.
2. Continuar C2-1 después del smoke sin mezclar alcance.
3. Auditar C2-2 después del smoke sin ampliar el alcance de Progreso.

## Sprint en cierre — Selector de progreso escalable (2026-07-22)

Objetivo: encontrar rápidamente un ejercicio entrenado aunque existan muchas
variantes, sin convertir Progreso en guía ni añadir estado remoto.

### Implementación

- [x] Carrusel horizontal retirado de `Progreso por ejercicio`
- [x] Fila compacta muestra ejercicio, metadata, sesiones, fecha y acceso al picker
- [x] Modal buscable con Recientes, Más entrenados y Todos
- [x] Búsqueda sin diacríticos sobre la lista completa entrenada
- [x] Filtros combinables por músculo primario y equipo
- [x] IDs legacy sin catálogo permanecen disponibles en Todos/búsqueda
- [x] Selección conserva métricas factuales, rango, punto→sesión y hub del ejercicio
- [x] Sin dependencia, persistencia, recomendación ni cambio Supabase/RLS/RPC/migración
- [x] AGENTS, CLAUDE, Caveman, agentes, overview, arquitectura y roadmaps actualizados

### Verificación

- [x] Tests del picker y suite completa — 11 suites / 66 tests / 0 fallos
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores / 2 warnings preexistentes
- [x] Bundle Android — 2033 módulos / HBC 6,03 MB
- [x] Revisión `code-quality-reviewer` — limpia tras bloquear hub legacy y completar etiquetas accesibles
- [ ] Smoke físico: muchos ejercicios, teclado, Back, TalkBack y filtros combinados

### Riesgo restante

- El historial remoto de un dispositivo nuevo conserva el límite actual de 100 workouts.
- No hay infraestructura de tests de componentes RN; interacción queda cubierta por smoke.
- Sin dispositivo conectado no puede cerrarse teclado, foco, safe-area ni TalkBack.

### Siguiente paso ejecutable

1. Smoke físico del picker en 360/390/430/768 px.
2. Continuar C2-1 en loaders restantes sin mezclar alcance.
3. Auditar C2-2 después del smoke; el Modal nativo actual no completa la consolidación.

## Sprint en cierre — Secciones sin bordes laterales + Skeleton C2-1 (2026-07-22)

Objetivo: eliminar marcos laterales de paneles informativos en toda la app y
unificar cargas iniciales sin añadir dependencia ni alterar estados de datos.

### Implementación

- [x] `Card variant="section"`: radio 0, solo separadores superior/inferior
- [x] `stream`, defaults y tiles `raised` compactos permanecen intactos
- [x] Secciones migradas en Rutinas, Progreso, Perfil, Logros y hub de ejercicio
- [x] Secciones migradas en workout activo, onboarding, evento y rutina vacía
- [x] Formularios, controles, botones, inputs, modales, estados y círculos conservan borde
- [x] `Skeleton` + `SkeletonGroup` compartidos; un pulso por grupo
- [x] Reduce Motion detiene el pulso y conserva skeleton estático
- [x] Feed, conexiones, posts propios, peso principal y detalle de peso migrados
- [x] Skeleton solo en carga inicial vacía; cache/refetch/paginación/mutación intactos
- [x] Sin dependencia nueva ni cambios en Supabase/Post/RLS/RPC/migraciones
- [x] AGENTS, CLAUDE, Caveman, agentes, arquitectura, overview y roadmaps actualizados

### Verificación

- [x] `npm test -- --runInBand` — 10 suites / 58 tests / 0 snapshots
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores / 2 warnings preexistentes
- [x] Bundle Android — 2031 módulos / HBC 6,01 MB
- [x] Revisión `code-quality-reviewer` — limpia tras corregir carga cacheada, reduced-motion y cierre lateral inmutable
- [ ] Smoke físico: secciones, carga inicial, refetch con cache y reduced-motion

### Riesgo restante

- Notificaciones, discovery y comunidades conservan loaders anteriores; C2-1 sigue parcial.
- Sin dispositivo conectado no puede cerrarse inspección visual ni reduced-motion.

### Siguiente paso ejecutable

1. Smoke físico de secciones y loaders en 360/390/430/768 px.
2. Continuar C2-1 en notificaciones/discovery/comunidades sin tocar paginación.
3. Auditar el siguiente bloque C2 después del smoke, sin ampliar alcance de producto.

## Sprint en cierre — Stream social edge-to-edge (2026-07-22)

Objetivo: usar el ancho de pantalla en superficies públicas tipo Instagram sin
degradar legibilidad, controles contenidos ni contratos sociales existentes.

### Implementación

- [x] `Card variant="stream"`: radio 0 y solo separadores superior/inferior
- [x] `SocialStreamColumn`: ancho móvil completo y máximo 600 px centrado
- [x] Feed/FlashList sin padding lateral; compositor, skeleton y estados alineados
- [x] `FeedItem` stream para manual, workout, PR, rank_up, streak y achievement
- [x] Copy/metadata/reacciones/acciones a 16 px y targets táctiles de 44 px
- [x] Fotos manual/workout/PR 4:5 full-bleed sin radio
- [x] PR dorado sin doble marco; animación limitada a líneas superior/inferior
- [x] `WorkoutShareCard` conserva rail/divisor y elimina marco estadístico lateral
- [x] Muro comunitario reutiliza `FeedItem layout="stream"`
- [x] `CommunityCard` y `EventCard` exponen `layout` con default `contained`
- [x] Preview y publicaciones propias edge-to-edge; formularios siguen contenidos
- [x] Perfil público: galería 3 columnas, gap 1 px, sin margen/radio/borde exterior
- [x] Sin dependencias ni cambios en `Post`, Supabase, RLS, RPC o migraciones
- [x] AGENTS, CLAUDE, Caveman, agentes, overview, arquitectura, roadmaps y prompts actualizados

### Verificación

- [x] `npm test -- --runInBand` — 10 suites / 58 tests / 0 snapshots
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores / 3 warnings preexistentes
- [x] Bundle Android — 2030 módulos / HBC 6,01 MB
- [x] Revisión `code-quality-reviewer` — limpia tras corregir targets 44 px, padding y footer
- [x] Expo Web diagnosticado — bloqueado por import nativo de `react-native-pager-view`; no valida UI
- [ ] Smoke físico Expo Go/Android: 360/390/430/768 px y acciones sociales

### Riesgo restante

- Falta inspección física en los cuatro anchos, incluyendo reciclado/paginación y
  todos los tipos de post con contenido real.
- Expo Web no sirve como sustituto: Metro falla al importar
  `react-native/Libraries/Utilities/codegenNativeCommands` desde PagerView.

### Siguiente paso ejecutable

1. Smoke físico en 360/390/430 px y tablet 768 px con capturas.
2. Continuar con una plantilla exportable de workout + mapa muscular.

## Sprint en cierre — Social factual e historial navegable (2026-07-22)

Objetivo: convertir el entrenamiento guardado en contenido social útil y conectar
Progreso con el historial real, sin añadir guía automática ni controles ficticios.

### Implementación

- [x] `WorkoutShareCard` rectangular compartida por compositor y Feed
- [x] Metadata tipada/legacy-safe para duración, series, reps, `kg·rep`, músculos y ejercicios
- [x] Migración `0044` conserva firma, lock, publicación monotónica y ACL authenticated-only
- [x] Migración `0045` evita comparar PR históricos contra sesiones futuras
- [x] Migración `0046` desempata PR por `started_at`, `created_at` e ID
- [x] Share nativo desde Feed y Comunidad solo incrementa contador tras compartir
- [x] Texto externo incluye métricas reales en KG/LB y grupos musculares traducidos
- [x] Publicación exitosa marca `isPublished` local y excluye el workout del compositor
- [x] `mergeHistory` reconcilia `isPublished` de forma monotónica entre dispositivos
- [x] Cada punto de Progreso conserva `workoutId` y abre el registro exacto
- [x] `WorkoutResultsModal` muestra un ledger factual; sin deltas ni felicitaciones comparativas
- [x] Summary post-workout deja de declarar mejoras o caídas automáticamente
- [x] Helpers comparativos muertos retirados junto con sus contratos redundantes
- [x] Switches locales sin efecto de privacidad/notificaciones retirados de Configuración
- [x] Publicación bloquea doble toque, recupera un ID de workout stale y rechaza números parciales
- [x] Hidratación local tolera JSON corrupto y registra fallos de persistencia
- [x] AGENTS, CLAUDE, skill Caveman, memorias de agentes, overview, arquitectura y roadmaps actualizados

### Verificación

- [x] `npm test -- --runInBand` — 10 suites / 58 tests / 0 snapshots
- [x] `npm run typecheck` — 0 errores
- [x] `npm run lint` — 0 errores / 3 warnings preexistentes
- [x] Bundle Android — 2029 módulos / HBC 6,00 MB
- [x] Revisión `code-quality-reviewer` — cierre limpio tras corregir P1/P2/P3
- [x] `git diff --check` — limpio
- [x] `0044`/`0045`/`0046` live; última versión `20260722140530`: firma/ACL/search_path/contrato verificados; 0 datos mutados
- [ ] Smoke visual en Expo Go/Android: compositor, Feed, share nativo y punto→sesión

### Riesgo restante

- La plantilla externa aún es texto; falta exportar imagen PR/racha/mes con mapa muscular.
- La privacidad social sigue siendo pública para usuarios autenticados; no hay switches
  hasta que existan columnas, RPC/RLS y reglas de feed completas.
- Las notificaciones siguen fuera de alcance hasta el salto a development build.
- Posts anteriores a `0044` muestran solo las claves legacy disponibles.
- El ledger de migraciones live usa timestamps y no alinea con los archivos
  numéricos `0001–0046`; un `db push` futuro queda bloqueado hasta reconciliarlo.

### Siguiente paso ejecutable

1. Link/auth de Supabase CLI, auditoría del schema live y reparación del ledger
   completo; no usar `--include-all` ni reparar solo `0044`/`0045`/`0046`.
2. Smoke físico de tarjeta social, share y navegación desde la gráfica.
3. Diseñar una sola plantilla de imagen de workout con mapa muscular antes de
   multiplicarla a PR/racha/mes.

## Sprint completado — Roadmap visual y workout competitivo (2026-07-19)

Objetivo: reducir fricción para entrenar y convertir el sistema visual en una
base reutilizable sin añadir dependencias ni romper Expo Go.

### Implementación

- [x] Tokens de metales y gradientes reutilizables
- [x] Escala tipográfica con `lineHeight` y `letterSpacing` por variante
- [x] `Text.tsx` usa los tokens tipográficos como fuente única
- [x] Tipografía crítica del workout activo migrada a variantes
- [x] Primitivas nuevas: `IconButton`, `Chip`, `SegmentedControl`
- [x] Tab bar con `PressableScale`, accesibilidad y haptics sin duplicar
- [x] CTA persistente en Feed para empezar o continuar entrenamiento
- [x] CTA muestra rutina/día y progreso de series cuando hay sesión activa
- [x] Reanudación segura en la primera serie pendiente; no reemplaza el workout activo
- [x] Workout activo persistido en AsyncStorage con cola serializada de escrituras
- [x] Reanudación funciona aunque la rutina fuente haya sido eliminada
- [x] Benchmark incremental: Strava strength 2026, Hevy sync y Fitbod Focus Exercises
- [x] Regla de documentación obligatoria añadida a AGENTS, workflow y skill caveman
- [x] Serie anterior por posición + fallback y autofill que no pisa ediciones
- [x] Banner de PR en vivo con detección histórica conservadora
- [x] Descanso persistido por timestamp; reanuda tras background/remount
- [x] Validación previa al finish; pendiente avisa y datos inválidos bloquean
- [x] Calculadora de discos para barra 20/15 kg, discos configurables y kg/lb
- [x] Records por ejercicio basados solo en series efectivas completadas
- [x] Gráfica con ejes mínimos, tooltip táctil y accesibilidad ajustable
- [x] Tendencias de carga, reps y tiempo sin estimaciones de fuerza; trabajo solo en ledger/social
- [x] Estancamiento y caída permanecen visibles sin corregirse ni calificarse
- [x] Comparación redundante “última vs anterior” retirada
- [x] Peso corporal separado del rendimiento de ejercicios
- [x] Racha, rangos, leaderboard y volumen semanal retirados de Progreso; calendario + hitos usan evidencia factual
- [x] Datos legacy fuera de 1–999 reps o 0–1000 kg excluidos con predicado compartido
- [x] Trabajo usa unidad explícita `kg·rep`/`lb·rep`; carga conserva `kg`/`lb`
- [x] Tendencia mixta con lastre/peso corporal cambia a reps comparables
- [x] Selector de peso y borrado de medición accesibles por tap/lector de pantalla
- [x] Modales, query, helper y estado fijado del Progreso anterior eliminados
- [x] Hub `/exercise/[id]`: Información · Historial · Récords
- [x] Estados de error/refetch preservando cache en toda Comunidad
- [x] Primitivas migradas en Discover y formularios de Eventos
- [x] Icono, splash, adaptive icon, favicon y nueve emblemas reales
- [x] Rutinas y Feed comparten `nextRoutineDay`; templates confirman reemplazo
- [x] exercises-dataset auditado e integrado solo para 46 instrucciones seguras
- [x] Media Gym visual excluida; commit/licencias documentados
- [x] Edición de evento persiste fecha/hora y ofrece error con retry
- [x] RPC `0041` sincroniza el workout completo con transacción + advisory lock
- [x] `0042` revoca grants automáticos; RPC ejecutable solo por `authenticated`
- [x] `0043` evita que retry stale despublique un workout ya publicado
- [x] `Text` evita line-height heredado al sobrescribir font-size
- [x] CTA del hub selecciona Rutinas mediante request explícito al PagerView
- [x] Snapshot legado con serie inválida reabre el editor y se puede reparar
- [x] Nuevo icono GMO de rostro-robot crema/negro/rojo
- [x] Una mascota WebP de 25 KB reutilizada en Feed, Rutinas y Summary
- [x] Icono, splash y adaptive config comparten `assets/icon.png`; dos copias eliminadas
- [x] Caveman permanente para root, agentes y workflow
- [x] Sistema visual casi rectangular: superficies 2–4 px y círculos solo semánticos
- [x] Racha semanal desde historial + `weeklyGoalDays`, lunes–domingo local
- [x] Racha se refresca al volver a foreground o cruzar de semana
- [x] Migración v2 re-siembra tiers de racha antiguos sin borrar otros logros
- [x] Runner Jest/Expo y 49 contratos puros en 7 suites

### Verificación

- [x] `npm run typecheck` final integrado — 2026-07-19, 0 errores
- [x] `npm run lint` integrado — 2026-07-19, 0 errores / 3 warnings preexistentes
- [x] `npm test` — 2026-07-19, 7 suites / 49 tests / 0 snapshots
- [x] Bundle Android (`expo export`) — 2026-07-19, 2025 módulos / HBC 5,99 MB
- [x] `npm run exercises:audit` — 1324 fuente / 46 matches / 0 media importada
- [x] `npm audit` diagnóstico — 22 vulnerabilidades en árbol de producción /
  23 totales; sin `--force` porque las remediaciones propuestas cambian Expo
- [x] Revisión `code-quality-reviewer` — hallazgos P1/P2/P3 corregidos;
  cierre final con 0 hallazgos P0–P3
- [x] Desplegar/verificar `0041`–`0043`: atomicidad, ACL y publicación monotónica
- [x] Smoke SQL `true → snapshot false → true`; rollback dejó 0 filas — 2026-07-19
- [ ] Smoke manual en Expo Go:
  - Feed sin rutina → abre plantillas
  - Feed con rutina → abre el día sugerido
  - Feed con sesión activa → reanuda primera serie pendiente
  - Swipe y tap entre las 4 tabs
  - Progreso muestra carga/reps/tiempo, conserva líneas planas/descendentes y cada punto abre su sesión
  - Picker muestra WebP local/fallback; ledger y tarjeta social conservan Trabajo factual
  - Peso corporal no se mezcla con la carga del entrenamiento
  - VoiceOver/TalkBack anuncia tabs y CTA
  - Verificar robot GMO en máscaras de launcher, splash, Feed, Rutinas y Summary
  - Editar fecha/hora de evento, guardar y volver a abrir
  - Forzar retry de sync parcial y confirmar árbol completo en servidor

### Riesgo restante

- La sugerencia de “próximo día” sigue siendo cíclica; falta calendario real.
- Las primitivas existen y ya se migraron en Comunidad/Eventos; otras pantallas
  aún usan Pressable/hex locales.
- Falta smoke físico de background/reinicio, modal de discos y máscaras de icono.
- Expo web no permite el smoke visual porque `react-native-pager-view` importa un
  módulo nativo; validar Progreso en Expo Go/Android.
- RPC `0041` ya está desplegada; falta smoke físico con retry concurrente desde
  dos clientes y confirmación visual del árbol remoto.
- La media de exercises-dataset requiere licencia propia de Gym visual.
- El árbol npm aún reporta 1 vulnerabilidad crítica y 2 altas; clasificar cada
  advisory y actualizar dentro de la versión de Expo compatible, sin aplicar
  upgrades mayores automáticos.

## Siguiente secuencia ejecutable

### 1. C0 — cerrar logging y consistencia visual

- [x] Columna “anterior” + autofill por serie
- [x] Banner de PR en vivo al completar set
- [x] Migrar Discover/Eventos a `Chip`, `IconButton` y `SegmentedControl`
- [ ] Reducir hex fuera de tokens con inventario reproducible
- [x] Degradación/error explícito en Feed y Comunidad

### 2. C1 — identidad visual crítica

- [x] Reemplazar identidad launcher/splash/favicon con una sola fuente optimizada
- [x] Reemplazar los 9 emblemas de `assets/ranks/`
- [x] Rediseñar los 9 emblemas con silueta propia por rango (2026-12-17; de 3,7 MB a 0,9 MB)
- [x] Sustituir las fotos sin licencia clara por ilustraciones CC BY-SA 4.0 animadas,
      pasos numerados y pantalla de créditos ([fuentes](exercise-media-sources.md))
- [ ] Ilustrar los 40 ejercicios que muestran icono
- [x] Añadir mascota propia compartida a estados vacíos y celebración

### 3. B1 — fiabilidad y retención

- [x] Rest timer basado en timestamps y resistente a background/remount
- [ ] Notificación local de descanso; salto coordinado a development build
- [x] Rendimiento real por ejercicio + Records/PRs sin fuerza estimada
- [ ] Sentry mínimo
- [x] Validar workout antes de guardar

### 4. C2 — progreso moderno

- [x] Charts con ejes, tooltip, selector de rango y drill-down a la sesión real
- [x] Score y mapa prescriptivo retirados; mapa factual de volumen compartido restaurado
- [x] Detalle de ejercicio: Información · Historial · Records
- [x] Tarjeta factual workout + share externo de texto
- [ ] Imágenes shareables de PR/racha/mes + mapa muscular con privacidad real

### 5. B2 — diferenciación validada por benchmark

- [ ] Evaluar exportación detallada a Strava (API, permisos y privacidad)
- [ ] Supersets, warm-up automático y RPE (plate calculator ya completado)
- [ ] Ejercicios personalizados

## Filtro de contenido — 2026-12-17

- [x] Textos y fotos públicas revisados en servidor con OpenAI; sin revisión no se publica
- [x] Corregido en live (`20261217211130`) el borrado de publicaciones con foto (`0057`), que también rompía el borrado de cuenta
- [x] Migraciones probadas en Postgres local con OpenAI simulado; Jest 208
- [x] Clave en Vault; `upload_photo` v1 desplegada; `0058` live como `20261218035552` (texto ofensivo bloqueado en prueba con rollback)
- [ ] Probar fotos desde el móvil y revisar las fotos anteriores al filtro

## Deuda conocida

- [x] Generador estructural local sin reasoning ni dependencia de proveedor
- [x] Racha local derivada de historial + meta semanal
- [ ] Cambio KG↔LB en workout activo puede redondear inputs
- [x] Templates confirman antes de reemplazar la rutina activa
- [ ] Algunas pantallas aún usan `Pressable` directo y estilos/hex inline
- [x] `README.md` sincronizado con SDK, catálogo, assets y features actuales
- [ ] 163 ejercicios del dataset externo requieren mapeo manual conservador

## Hitos cerrados

- [x] Auth email, recuperación y onboarding server-driven
- [x] Feed social v2, búsqueda, followers/following y perfiles públicos
- [x] Body measurements y timeline de peso
- [x] Comunidades, roles, eventos y leaderboards
- [x] Catálogo local de 220 ejercicios con ilustraciones offline (180)
- [x] Logros offline por niveles con backfill silencioso y modal de celebración
- [x] Instagram OAuth y coach IA retirados del cliente
- [x] Migración `0040_drop_ai_coach.sql`

## Protocolo de cierre

Seguir [workflow.md](../skills/workflow.md): actualizar este archivo en cada
request con cambios, rotar [prompts.md](../skills/prompts.md), sincronizar los
roadmaps afectados y registrar checks, riesgo y siguiente paso.

## Barra de pestañas de cristal — 2026-12-18

- [x] `GlassTabBar`: cápsula flotante con Liquid Glass en iOS 26+ y desenfoque en el resto
- [x] Burbuja de pestaña activa con resorte; salta con Reducir movimiento; opaca con Reducir transparencia
- [x] Typecheck, lint y Jest 208; forma revisada en web (sin cristal real)
- [x] Sustituida por `NativeTabs` (2026-12-18): la imitación no convencía en el iPhone
- [ ] Revisar en iPhone con iOS 26 y en Android: cambio de pestaña, encogerse al bajar, asomo de GMO

## Barra nativa en iPhone y Android — 2026-12-18

- [x] `NativeTabs`: Liquid Glass en iOS 26 con encogido al bajar; Material 3 en Android
- [x] Android: `expo-symbols` + `expo-font` instalados (los iconos `md` fallaban sin ellos)
- [x] Espacio inferior por plataforma con `useTabBarClearance` / `useTabBarTop`
- [x] Typecheck, Jest 208, export iOS + Android y expo-doctor 20/20
- [x] iPhone (iOS 26) confirmado por el usuario el 2026-12-18: Liquid Glass real con lente al cambiar de pestaña
- [ ] Confirmar en un Android real: iconos Material, pastilla roja, etiquetas, final de listas

## Correo de recuperación con la marca — 2026-12-18

- [x] Plantilla `supabase/templates/recovery.html` con tokens de la app, GMO y "¿Cómo se te va a olvidar la contraseña? Pff."
- [x] Imagen pública servida por la función `email-assets` (sin claves de Storage)
- [x] Publicado en live 2026-12-18: `email-assets` v1 (200 image/png) y plantilla + asunto aplicados (lectura idéntica al repo)
- [ ] Ver el correo real en Gmail/iPhone

## Reorganización de instrucciones para IA — 2026-12-18

- [x] `AGENTS.md` = fuente común para cualquier IA (148 líneas); `CLAUDE.md` importa `@AGENTS.md` y añade solo herramientas de Claude
- [x] 42 reglas de dominio + 7 convenciones movidas literal a `docs/rules/{workout,routines,ranks,social,account,ui,supabase}.md`; comprobado por script que ninguna línea se perdió (solo se reescribió la lista de agentes)
- [x] Skills en formato `.claude/skills/<nombre>/SKILL.md` + 7 `gmo-rules-*`; Claude los lista como disponibles
- [x] Comandos `/siguiente`, `/verificar`, `/probar-movil`
- [ ] Siguiente sesión: confirmar que Claude carga `@AGENTS.md` y usa los `gmo-rules-*` al tocar cada área

## Orden de ramas — 2026-12-18

- [x] Inventario de las ramas antiguas en `docs/memory/rescate-ramas-2026-12.md` (rescatado / pendiente / descartado)
- [x] `eas.json` + `.easignore` rescatados sin `channel`; `npx expo config --type public` sin errores
- [x] Reglas de ramas en `AGENTS.md`; CI en `.github/workflows/ci.yml`
- [x] PR #9 unido a `main` (CI `verify` en verde); PR #1–#8 cerrados con nota
- [ ] Usuario: borrar ramas viejas en GitHub; las etiquetas no hacen falta porque `refs/pull/1..8/head` conservan cada rama (comprobado)
- [ ] Usuario: proteger `main` en GitHub (solo pull requests, CI obligatorio)

## GitHub profesional — 2026-12-18

- [x] Etiquetas (P0–P2, tipo, área, `bloqueado-usuario`), hito #1 `v0.1.0 – prueba en tiendas`, issues #12–#29 desde el tablero y `docs/store-release.md`
- [x] Plantillas de PR e issues (fallo, función), Dependabot (solo seguridad npm + acciones), reglas en `AGENTS.md`
- [x] `scrum-master` lee issues; `sprint.md` referencia `#n`
- [ ] Usuario (#29): proteger `main`, solo squash merge, borrar ramas al unir, borrar ramas viejas; crear tablero de Projects

## Fichas y privacidad de tiendas (#12) — 2026-12-18

- [x] `docs/store-listing.md`: ficha ES, etiquetas Apple, seguridad de datos Google, salud, clasificación, pendientes; cada dato cita su archivo
- [x] Apple leído (app-privacy-details y guías 1.2, 5.1.1(v), 5.1.3, 1.4.1); páginas de Google y límites de Apple no verificados (`support.google.com` no resuelve; límites Apple 404)
- [x] Sin SDK de analítica, anuncios ni rastreo en `package.json`/`src`/`app`
- [ ] Hallazgo: la exportación (`src/lib/downloadUserData.ts`) es solo local y no cubre publicaciones, fotos ni medidas; `legalDocs.ts` promete "exportar tus datos". Falta `time_zone` en la política
- [ ] Usuario: #24 contacto, #25 URLs públicas, #26 revisión legal; contrastar Google en Play Console

## Puntos y ranking: fase 1 (#36) y botón de información (#37) — 2026-12-18

- [x] `src/lib/rankProgress.ts` con 7 pruebas; `PointsSummary` en el resumen; hoja "Cómo funciona el ranking"
- [x] Revisión de código: corregidos perfil ausente (→ "se actualizarán"), espera máxima de 15 s y doble vibración
- [x] Jest 221, typecheck y lint sin avisos nuevos
- [ ] En el móvil: contador, barra, ceremonia de rango tras los logros, vibración y hoja con lector de pantalla
- Riesgo conocido: `pointsBefore` sale del perfil en caché; si se ganaron puntos en otro dispositivo, "ganados" puede incluirlos

## 2026-12-21 · #45 UI Mis rutinas
- [x] `MyRoutinesSheet` (activar, editar, duplicar, borrar con confirmación, nueva rutina con límite); plantillas y editor manejan `limit`
- [x] Jest 246, typecheck y lint sin avisos nuevos en archivos tocados
- [ ] En el móvil: hoja con lector de pantalla, objetivos de 44 px, límite de 10 y borrar la activa
- Ajustes tras revisión (#45): la confirmación de borrado vive dentro de "Mis rutinas" (sin modal encima, que iOS descarta) y duplicar sincroniza al momento con `useDuplicateRoutine`
- 2026-12-21: máximo de rutinas bajado a 2 por decisión del usuario (podría subir con suscripción); al restaurar se quedan las 2 más recientes; Jest 247

## 2026-12-21 · Miniatura de mapa muscular para ejercicios sin dibujo
- [x] `ExerciseThumb` / `ExerciseMuscleFigure` + `src/lib/exerciseThumb.ts` (5 pruebas, fallaron antes de implementar); aplicado en selector de rutinas, cambio de ejercicio y miniaturas del entreno activo, selector de progreso, tarjeta de entreno y ficha/hero. La mancuerna queda solo para ids sin datos musculares
- [x] Jest 252, typecheck limpio, lint 0 errores (archivos tocados sin warnings nuevos frente a HEAD)
- [ ] En el móvil: legibilidad a 40–56 px, tocar la silueta selecciona la fila, hero en pantalla pequeña, lector de pantalla y fluidez de las listas
- Siguiente paso: revisión visual en Expo Go
- 2026-12-21 revisión: GMO espera a que el servidor confirme los puntos antes de animarse (sin encadenar escenas) y la racha "antes" se mide en la semana de inicio del entreno

## 2026-12-22 · #38 Ligas semanales en el servidor
- [x] Live `20261222003100_0060_weekly_leagues`: `league_groups`/`league_members` (RLS sin grants), `profiles.league_opt_out` (sin grant de columna + trigger que ignora escrituras del cliente), premio `league_podium`, trigger de inscripción en `rank_point_awards`, cierre `private.close_league_weeks()`, RPC `get_my_league`, `get_my_last_league_result`, `set_league_opt_out`; pg_cron `weekly-league-close` `15 12 * * 1`
- [x] Live `20261222003450_0061_export_leagues`: `export_my_data()` añade `league_memberships` (copia literal de 0059 verificada por md5 antes)
- [x] Prueba en live con transacción revertida (25 usuarios de prueba): grupos 20+5; una inscripción por semana; opt-out quita y bloquea la inscripción, escritura directa del cliente ignorada, volver reinscribe; bloqueo oculto en ambos sentidos (19 visibles); semana cerrada no admite altas; cierre ×2 = 1 grupo y luego 0; podio 50/30/20 con desempate por quién llegó antes; `rank_points` = suma de premios; anon sin EXECUTE; authenticated sin SELECT en tablas ni en la columna
- [x] Advisors security: solo avisos esperados (RLS sin políticas en las 2 tablas por diseño; RPC definer para authenticated como el resto)
- [x] Antitrampas ya vigente en `award_workout_points` (≥1 serie completada, no calentamiento, reps ≥ 1); sin cambios
- [x] `src/lib/repos/leagues.ts` + `src/lib/queries/leagues.ts`; 4 pruebas nuevas; Jest 301, typecheck limpio, lint 0 errores (archivos nuevos sin avisos)
- [ ] Primer cierre real: lunes 2026-12-28 12:15 UTC (revisar `cron.job_run_details`)
- [ ] Fase 3 (UI): pantalla de liga, resumen del lunes, interruptor de salida, texto en `rankingInfo.ts`; invalidar `leagueKeys.all` tras confirmar puntos
- [ ] Política de privacidad (`legalDocs.ts`) debe nombrar las ligas (nombre, foto y puntos semanales visibles para tu grupo; se puede salir)
- Riesgo: el grupo se elige con el rango al inscribirse; el desempate usa `created_at` del premio (hora de subida), no la hora del entreno

## 2026-12-22 · #39 Pantalla de liga (fase 3)
- [x] Vista "Liga" en Comunidad, resumen semanal descartable, salida y vuelta con confirmación, textos de ranking y privacidad; `SegmentedControl` con `fitContent` para que quepan cinco vistas
- [x] Helpers puros `leagueText.ts` y `leagueRecap.ts` con pruebas; `resetLocalData` borra `gmo:league-recap:v1`
- [ ] En el móvil: cinco pestañas en pantalla pequeña y con letra grande, tirar para actualizar, lector de pantalla, confirmaciones, resumen del lunes y GMO
- [ ] Revisión legal del párrafo "Ligas semanales" (#26)
- Siguiente paso: revisión visual en Expo Go con una cuenta con liga (primer cierre real 2026-12-28)
- 2026-12-22 revisión de #39: selector de Comunidad con anchos por contenido en Yoga (flex 0), "la semana termina el domingo a medianoche", "A N puntos del 3.º", aviso de error de salida aunque cambies de vista, sin estado de reincorporación pegado; GMO de la hoja del ranking con accesorios
