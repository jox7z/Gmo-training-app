# Rescate de ramas antiguas — 2026-12-18

Las ramas `feat/initial-app-foundation` y `feat/roadmap-sprint1`…`sprint7` crecieron en paralelo
a la rama que acabó siendo la versión real. Antes de archivarlas se revisaron los archivos que solo
existían en ellas (95 en `sprint7` contra `chore/expo-sdk-58-oedysx`, 51 en `initial-app-foundation`).

Nada se pierde: cada rama queda guardada como etiqueta `archivo/<nombre>`
(`git checkout archivo/sprint-7`, o en GitHub, en Tags).

## Rescatado ahora

- `eas.json` y `.easignore` (de `sprint7`), sin `channel` porque el proyecto no usa `expo-updates`.

## Pendiente de rescatar (backlog, con dueño)

| Qué | Dónde estaba | Dueño | Nota |
|---|---|---|---|
| Supersets (`supersets.ts`, `SupersetBadge`, pruebas) | sprint7 | supabase-fullstack-engineer → react-native-ui-engineer | Ya estaba en la lista de deseos |
| Series de calentamiento (`warmupSets.ts`, `WarmupSuggestionSheet`, pruebas) | sprint7 | supabase-fullstack-engineer → react-native-ui-engineer | Sin prescribir cargas: revisar contra `docs/rules/workout.md` |
| Ejercicios personalizados (`CreateExerciseSheet`, `repos/exercises.ts`) | sprint7 | supabase-fullstack-engineer | `0058` revocó INSERT en `exercises`: necesita RPC propia y filtro de texto |
| Explorar rutinas públicas (`app/routine/explore.tsx`, `public/[id].tsx`) | sprint7 | supabase-fullstack-engineer | Revisar privacidad y moderación antes |
| Filtros del historial (`workoutHistoryFilters.ts`, `ActivityFiltersSheet`) y ejercicios recientes (`recentExercises.ts`) | initial-app-foundation | react-native-ui-engineer | Con sus pruebas |
| Estado de error común (`ErrorState`, `queryState.ts`) | sprint7 | react-native-ui-engineer | Comparar con los estados actuales |
| Pruebas: `units`, `passwordPolicy`, `achievements`, `format`, tiendas | sprint7 / initial | test-engineer | Adaptarlas al código actual |
| Auditoría de rendimiento (`docs/memory/performance-audit-2026-08-01.md`) | initial-app-foundation | react-native-performance-auditor | Revisar si sigue vigente |

## Descartado a propósito (no recuperar)

- **1RM estimado** (`oneRepMax.ts`, `app/records.tsx`, pruebas): las reglas prohíben fórmulas de máximo estimado.
- **Puntuación de optimización** (`optimizationScore.ts`, `MuscleOptimizationTable`, `RoutineScoreCard`): sustituida por `routineQualityScore`.
- **Navegación antigua** (`TabIcon`, `tabsNav.ts`): sustituida por `NativeTabs`.
- **Fotos de ejercicios sin licencia** (`fetch-exercise-images.mjs`, 32 imágenes en `assets/exercises/`): se copiaron sin derechos.
- **Mascotas anteriores** (`GmoMascot`, `WorkoutPrMascot`): la única mascota es `GmoCharacter`.
- **Iconos sueltos** (`splash.png`, `adaptive-icon.png`): `assets/icon.png` es la única fuente.
- **Inicio con Apple/Google** (`app/auth/callback.tsx`, `auth/oauth.ts`): se quitó; volverá solo con implementación completa.
- **Piezas sustituidas** (`AppBottomSheet`, `ExercisePickerSheet`, `ExerciseDetailSheet`, `CommentSheetView`,
  `WeeklyMuscleHeatmapCard`, `StartWorkoutFab`, ilustraciones de estados vacíos): hoy existen `Sheet`,
  `ExercisePicker`, `MuscleVolumeMap`, `WorkoutLaunchCTA` y `MascotState`.
- **Calculadora de discos antigua** (`plates.ts`, `PlateCalculatorSheet`): ya existe `plateCalculator.ts`.
