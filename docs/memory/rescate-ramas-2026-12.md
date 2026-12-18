# Rescate de ramas antiguas — 2026-12-18

Las ramas `feat/initial-app-foundation` y `feat/roadmap-sprint1`…`sprint7` crecieron en paralelo
a la rama que acabó siendo la versión real. Antes de archivarlas se revisaron los archivos que solo
existían en ellas (95 en `sprint7` contra `chore/expo-sdk-58-oedysx`, 51 en `initial-app-foundation`).

Nada se pierde. Sus pull requests (#1–#8) se cerraron sin unir el 2026-12-18, y GitHub guarda el último
commit de cada uno aunque se borre la rama (`refs/pull/1/head` … `refs/pull/8/head`, comprobado: coinciden
con el final de cada rama). Para recuperar una: abrir su pull request cerrado y pulsar **Restore branch**, o
`git fetch origin pull/8/head:feat/roadmap-sprint7`. Por eso no hacen falta etiquetas de archivo.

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

## Pasos para el usuario

En GitHub → **Branches** (o `https://github.com/jox7z/Gmo-training-app/branches`), borrar con la papelera:
`feat/initial-app-foundation`, `feat/roadmap-sprint1` … `feat/roadmap-sprint7` y `chore/expo-sdk-58-oedysx`.

O desde el PC:

```bash
git push origin --delete feat/initial-app-foundation feat/roadmap-sprint1 feat/roadmap-sprint2 feat/roadmap-sprint3 feat/roadmap-sprint4 feat/roadmap-sprint5 feat/roadmap-sprint6 feat/roadmap-sprint7 chore/expo-sdk-58-oedysx
```
