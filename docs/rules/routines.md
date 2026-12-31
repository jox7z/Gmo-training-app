# Routines

Read this before changing routine editor, quick builder, exercise picker, weekly plan, routine sync and the routine quality score. Rules are binding; the code is authoritative when they disagree, and then this file must be fixed.

- **Routine quality score:** `src/lib/routineQualityScore.ts` is the only source.
  It returns a deterministic 0–100 score from coverage (35%), volume (30%),
  frequency (20%) and structure (15%), rendered through `RoutineQualityCard`.
  Show the compact `GMO Rating` radial, the four-part 2×2 breakdown and one
  planning disclaimer; hide contributed points and long explanations. It is
  local/derived only:
  never persist it, hide the formula, add weak-group verdicts, prescribe changes,
  infer recovery or promise results.
- **Routine authoring — two screens, one picker.** `app/routine/[id].tsx` is the full
  editor (rename routine/days, add/remove days, set steppers). `app/routine/builder.tsx`
  is the *quick builder* shown right after onboarding when the user picks
  "Personalizada": sessions come from the chosen weekly frequency (`pickSplit(days)`
  in `src/lib/routineGenerator.ts`), the user adds exercises, adds a day
  and copies/pastes a whole day into another. Defaults for
  sets/reps/rest come from `repsForMultipleGoals` / `restSecondsForMultipleGoals`
  using the `goalsJson` param. Paste regenerates ids at *paste* time (not copy) so the
  same source day can be pasted into several targets. Both screens share
  `src/components/ExercisePicker.tsx` — edit the picker there, not in a screen.
- **Exercise search:** `searchExercises` (`src/lib/exerciseSearch.ts`) matches name, muscle, equipment and the English
  name, without accents, plurals or a fixed word order. Typing resets the muscle filter to "Todos"; a chip then narrows.
- **Templates (user decision 2026-12-26):** `src/data/routineTemplates.ts` lists each session **once** ("Upper", "Lower"),
  never A/B copies, and without weekdays. Choosing one shows `TrainingModePicker` before saving; onboarding and the
  builder do not ask for weekdays. Someone who wants a different workout adds a session in the editor. Routines saved
  earlier with A/B days stay as they are.
- **In order by default (proposed to the user 2026-12-27, on trial in the branch):** a routine without weekdays is trained in
  rotation: what comes next depends on the last session done, and nothing is ever "pending". Fixed weekdays are optional and are
  chosen in "Cómo entrenas" (`app/routine/schedule.tsx`). There is no mode field: having weekdays *is* the fixed mode, so
  routines that already had them keep them. `rotationOrder` (`routineSchedule.ts`) owns the list. In order, volume and
  frequency are a weekly average: one round of the sessions × `weeklyFactor` (`weeklyGoalDays` / sessions), so five sessions
  with a goal of three never count as five. Always pass `perWeek`. Structure is scored on the sessions themselves.
  Going to "En orden" keeps the previous weekdays in `lastWeekdays` (local, lost on logout like `daysChangedAt`) to offer them again. A workout done before the
  weekdays last changed counts on its own day only; it never settles a new one.
- **Weekly plan:** `RoutineDay.weekdays` is an optional, never empty, sorted list (0 = Monday … 6 = Sunday): one session
  can fall on several weekdays, and each weekday belongs to one session (`toggleWeekday` moves it).
  `src/lib/weeklyPlan.ts` owns spreading (`spreadWeekdays`), week status and the CTA suggestion:
  today, then missed this week, then next. Training a session on its weekday completes that weekday; on another day it
  completes the first one still pending, never one before the routine existed or its weekdays last changed (`daysChangedAt`, local only); twice in one day counts once. Always use the suggestion's own `weekday`.
  Volume and quality use `expandWeek`, so a session on two weekdays counts twice and one without weekdays does not count when others have them. Routines without weekdays keep the
  history rotation in `routineSchedule.ts`. Empty days are never suggested or started.
- **Multiple routines (#45):** a user keeps up to `MAX_ROUTINES = 2` routines (user decision 2026-12-21; may grow with a future subscription). Restoring from the server keeps only the newest `MAX_ROUTINES`; extra remote routines stay in the database untouched
  (`src/store/routines.ts`). `upsertRoutine` edits in place by id or appends; the saved
  routine always becomes active and returns `{ ok: true, created }`, or
  `{ ok: false, reason: 'limit' }` for an 11th (never dropped silently; `canAddRoutine()` /
  `selectCanAddRoutine` let the UI block first). `activeRoutineId` is local-only (no DB
  column) and drives the weekly plan, the CTA suggestion and the quality score.
  `removeRoutine` falls back to the most recently created remaining routine, or null.
  `duplicateRoutine` regenerates routine/day/exercise ids and does not change the active one.
- **Ejercicio tab (user request 2026-12-31, ideas from MacroFactor and Hevy):** routine name (opens Mis rutinas) and "···"
  (`RoutineMenuSheet`: Editar rutina, Cómo entrenas, Calidad, Músculos). Below, `WeekStrip` with fixed days or
  `SessionTabs` in order; picking one only shows that session, never starts it. Then one title, one `PosterButton` and its exercises
  (`SessionExerciseRow`, opens how to do it). With nothing picked it shows `openingWeekday` (what is due; today once the week is complete, never a past day), or the open session.
  No boxes, no rows of settings on this screen.
- **Editing a routine (user feedback 2026-12-26):** "Editar rutina" is in the "···" menu of Ejercicio and opens the editor on
  the session on screen (`dayId`). In the editor the exercises come right after the session's name and weekdays;
  copy/delete and routine name go below (a new routine is named first). Weekdays appear there only with fixed days.
  User change 2026-12-28: the session name (`SessionNameInput`) and its weekdays go right under the tabs, above the
  exercises. A routine from scratch starts as "L · Día 1" (Monday marked), each "+ Día" takes the next free weekday, and the
  "Crear 5 días" button was removed: do not bring it back.
  Session tabs stay fixed above the list, and leaving with unsaved changes asks first (`usePreventRemove`).
  The exercise page opened from here (`from=editor`) hides "Elegir una rutina", which would drop unsaved changes. `RoutineExerciseRow` (shared with the builder) puts the drawing on the left
  with the sets beside it; tapping the drawing opens the exercise. Changing session is instant: no entering or layout
  animation in these lists. Rejected by the user: a read-only session screen, a header "Editar" and a week-assign mode.
- **"Mis rutinas" UI:** the Routines tab opens `MyRoutinesSheet` (`src/components/routines/`): tap a row to activate, row actions Editar/Duplicar/Borrar (confirm), and template / from-scratch creation disabled with a helper at the limit. Templates and the editor stay on screen when saving returns `limit`.
- **Routine sync:** screens save through `useStoreRoutine` and delete through
  `useRemoveRoutine` (`src/lib/useStoreRoutine.ts`), never the repo directly. The store
  persists `pendingIds` (routines to upload) and `pendingDeleteIds` (routines to delete
  remotely); hydration migrates the old boolean `syncPending` (`true`/missing → every
  routine pending, `false` → none) and drops malformed routines/ids. `routineSync.ts`
  serializes: upload each pending routine (`markRoutineSynced` ignores a confirmation if the
  routine object changed during upload), then `deleteRoutineRemote` each pending delete
  (`markRoutineDeleted` on success); failures stay pending for the next auth snapshot.
  `reconcileRoutine` flushes first; only when the device has no routines it restores every
  remote routine with days (except pending deletes), active = newest by `created_at`.
  Live `routines` has no unique constraint on `user_id` and RLS `routines write own`
  (`ALL`, `auth.uid() = user_id`) covers insert/update/delete; days/exercises cascade.
  `saveRoutine` deletes removed days/exercises last. Migration
  `0054` adds `routine_days.weekday` (live `20261217145303`). `0064` (live `20261226030814`) adds
  `routine_days.weekdays` (list); the client also
  writes the first weekday to the old column, and `readWeekdays` trusts the old column when an older app changed it.
  If a server lacks `0064`, `saveRoutine` returns `partial`: the first weekday is saved and the routine stays pending until the
  whole list goes up. Logging out before that loses the extra days. The eleven live
  migrations `20260806211650`–`20260806212532` are mirrored byte for byte.
  `20260806211650` and `20260806212157` are the live versions of `0051`/`0052`;
  those numeric files are superseded and must never be pushed.
