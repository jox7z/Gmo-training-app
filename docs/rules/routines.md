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
  "Personalizada": days are **fixed** by the chosen weekly frequency (`pickSplit(days)`
  in `src/lib/routineGenerator.ts`, now exported), so it only does exercise
  add/remove plus copy/paste of a whole day into another. Defaults for
  sets/reps/rest come from `repsForMultipleGoals` / `restSecondsForMultipleGoals`
  using the `goalsJson` param. Paste regenerates ids at *paste* time (not copy) so the
  same source day can be pasted into several targets. Both screens share
  `src/components/ExercisePicker.tsx` — edit the picker there, not in a screen.
- **Weekly plan:** `RoutineDay.weekday` is optional (0 = Monday … 6 = Sunday) and
  `src/lib/weeklyPlan.ts` owns defaults, swaps, week status and the CTA suggestion:
  today, then missed this week, then next. Routines without weekdays keep the
  history rotation in `routineSchedule.ts`. Empty days are never suggested or started.
- **Routine sync:** screens save through `useStoreRoutine`, never `saveRoutine`
  directly. `syncPending` is persisted; `routineSync.ts` serializes uploads, retries
  on the next auth snapshot and restores the newest remote routine only when the
  device has none. `saveRoutine` deletes removed days/exercises last. Migration
  `0054` adds `routine_days.weekday` and is live as `20261217145303`; the client
  fallback covers databases without it. The eleven live
  migrations `20260806211650`–`20260806212532` are mirrored byte for byte.
  `20260806211650` and `20260806212157` are the live versions of `0051`/`0052`;
  those numeric files are superseded and must never be pushed.
