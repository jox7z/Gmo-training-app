# Workouts, progress and achievements

Read this before changing active workout, numeric set editor, progress screens, charts, calendar, muscle milestones, muscle-volume map, history detail, achievements, exercise art and the exercise dataset. Rules are binding; the code is authoritative when they disagree, and then this file must be fixed.

- **Weight unit:** the DB always stores **kg**; display converts to the user's unit.
  Use `src/lib/units.ts` `formatWeight` for *exercise set* weights (treats `<= 0` as
  bodyweight → "Peso corporal"); use the separate `formatWeight` in `src/lib/progress.ts`
  for *body-weight* tracking. They are not interchangeable.
- **Workout numeric editor:** `numericInput.ts` owns comma parsing, finite checks,
  rounding and bounds. Reps stay integer 1–999 and stored weight 0–1000 kg.
  Update active sets through stable entry/set IDs; stale mutations return `false`.
  Commit both drafts before save, serialize valid changes through the persistence
  queue, and never let haptic failure reject the mutation. Keep decimal
  `TextInput.accessibilityValue` text-only; Fabric can crash while coercing
  `now/min/max` values such as `22.5` into native integers. A set passes
  its weight to the next unedited one through `completeSetAndCarryWeightById` only when that weight differs from last session's: last session's 60/70/80 must stay 60/70/80 (hand-typed sets carry
  `edited` in the local session, so they survive the app being killed); completion and carry persist in
  one snapshot. Warmups, other exercises and edited/completed targets never do.
- **Active workout visual rhythm:** render weight, reps, elapsed rest and progress
  facts through the open `WorkoutMetric` hierarchy. Normal progress stays
  cream/neutral (except the set poster and the `BigStepperInput` color fields); orange belongs to explicit records or
  relevant states. The rest phase has no mascot (user request 2026-12-31): the clock, ±15 s as plain text, what comes
  next with its weight and reps, and one button. `RestRing` shows elapsed
  time unless a rest applies to that exercise (below); it never claims recovery or recommends minutes. Do not restore
  rotating phrases, pulsing progress, set-start splash, ordinary glow or
  decorative gradients.
- **How to do it (user request 2026-12-31):** `src/data/exerciseSteps.ts` holds our own three or four one-line steps for every
  exercise (position, effort, return); a new exercise needs them (a test checks it). `/exercise/[id]` opens as a sheet from any
  exercise: moving drawing, steps, muscles, and Historial and Récords as flat rows. Never bring back the long dataset texts or boxes.
- **Two views of one session (user request 2026-12-30):** `useWorkoutView` (per phone, `gmo:workout-view:v1`) picks
  `guided` (`SetEditor`: straight to weight and reps, no separate drawing screen) or `list` (`WorkoutListView`: every
  exercise with previous mark, kg, reps and ✓; rest in `WorkoutRestBar`; the rest in `ExerciseMenuSheet`). Both use the same
  `completeSet`, records and rest, so switching never loses anything. Never fork that logic per view. `WorkoutListView` is
  `memo` with stable `listActions`: the screen repaints every second. An empty cell is flagged, never saved as the old value.
- **Exercise always visible:** the drawing stays beside the name in both views and opens the exercise information.
- **Previous marks:** `handleWarmupDone` fills every set from the last session; a swapped exercise does the same.
- **Active time** is measured only for sets done entirely on screen in `guided` (`workoutSession.openSet`); minimizing or
  opening the list leaves the set untimed. Trends show time only when every set of the session has it, never a partial sum.
- **Ruta (rest puzzle):** original GMO path puzzle (own name, art and generated
  boards; never copy another product's). Only the rest phase offers it, through a
  subtle 44-point button that does not move the clock or the phase CTA. Rules and
  generator live in `src/lib/pathPuzzle.ts`; `RestPuzzle` is presentation in the
  shared `Sheet`. Each game is capped at 3 minutes (closing the sheet or
  restarting the path does not reset the clock), the rest clock stays visible, and
  the sheet closes when the timed rest ends or the phase or screen is left. A finished board moves on to the next level
  after 1.5 s (6×6 from level 4; the level lasts while the app is open). No points, ranks,
  achievements or server writes; only best time per board size is kept on the
  device (`gmo:ruta:v1`, `src/lib/pathPuzzleStats.ts`). No path or win animation.
- **Live record (user request 2026-12-30):** `detectSetRecord` compares the saved set with all history and today's earlier
  sets, plus later ones that beat it, so the trophy stays on the best: more weight than ever, or more reps than ever at that same weight. The celebration compares with everything done
  today (`againstAllToday`), so checking sets out of order never celebrates less than today's best. No history, no record. `RecordLine` shows it
  for 5 s as loose text with a small GMO in the rest phase and as one line in the list, then leaves by itself: no box, no
  full-screen celebration, nothing to close (user request 2026-12-31).
- **Warm-up:** shows the session chosen in Inicio or Ejercicio; never ask again for the day there.
- **Optional rest timer (user request 2026-12-29, on trial in the branch):** a standard rest applies
  to every exercise (starts at 1:30, `DEFAULT_REST`; the user edits or turns it off in Ajustes or from any exercise). An
  exercise may have its own `restTimerSeconds`: no value = standard, 0 = no timer (`resolveRest`). The standard lives on the
  phone (`src/store/restPreference.ts`), not in the account. `restSeconds` is an old internal default nobody
  chose: never show it or count down from it. During the rest, `RestRing` counts down, then says "Descanso listo" and keeps
  counting up; ±15 s changes only that rest and the chip only that session. `src/lib/restNotification.ts` schedules one local
  notification for the end and removes it when the next set starts, the time changes or the workout ends. Permission is
  asked at the first timed rest; without it the clock still works.
  After zero, +15 s adds from now and −15 s does nothing. No alert after the last set. Android needs exact alarms
  (`SCHEDULE_EXACT_ALARM`, denied by default from Android 14): otherwise the alert may be a little late. A live countdown on the lock screen needs `expo-widgets`,
  which does not run in Expo Go.
- **Skip or reorder today (user request 2026-12-29, on trial in the branch):** the header text opens `WorkoutExerciseList`
  (set and rest phases, never while logging): go to any exercise, skip it or recover it; "Saltar" is also in the set phase.
  `src/lib/workoutPosition.ts` owns what comes next: same exercise, later ones, then those left behind, never skipped ones.
  `skipped` lives only in the open session: `finishWorkout` removes unfinished skipped exercises (`withoutSkipped`), keeps
  their completed sets, and never touches the routine. Never fill in made-up sets to move on.
- **Leaving a workout (user request 2026-12-30):** the header arrow minimizes without asking. Nothing floats over
  the app (the user rejected the bar): the Ejercicio tab itself shows the rest countdown or "En curso" (`useWorkoutTab`) and its
  screen shows the open session with "Continuar", back to the same exercise (`useWorkoutScreen`).
  `RestWatcher` (root) is the only owner of the end-of-rest notification and haptic, so minimizing never stops them.
  `Terminar` is always available and saves completed sets; discarding is only there and asks twice.
- **Progress metrics:** use only completed, non-warmup sets. Exercise trends expose
  only top load, total reps or recorded active time; body weight stays separate.
  Work (`weightKg * reps`) is not a selectable progress metric or comparative
  record; keep it only as factual `kg·rep`/`lb·rep` in session ledgers and social
  workout summaries. Flat or falling trends are valid. Never add estimated max
  formulas, rep prescriptions, opaque scores or automatic verdicts. Reuse
  `hasValidSetPerformance` for the 1–999 reps / 0–1000 kg bounds.
- **Muscle-volume map:** `src/lib/muscleVolume.ts` owns planned and completed
  muscle-volume calculations. It exposes estimated equivalent sets: primary 1,
  secondary 0.5, with optional per-exercise overrides. Reference zones are
  0 none, <5 minimal, 5–9.5 effective, 10–20 productive and >20 very high.
  `MuscleVolumeMap` is the shared view in routine editor and active routine, not Progress: body plus one bar per muscle,
  lit from 10 sets (`WELL_TRAINED_SETS`), dim below, outline when untrained; tapping shows the exercises. The user rejected
  multicolor, traffic-light and neon palettes (2026-12-30) and chose the line figure. Keep the reference disclaimer and factual
  exercise/frequency breakdown. The separate transparent routine score may consume
  these bands; never infer recovery, diagnosis or automatic advice from them.
- **Muscle figure (user choice 2026-12-30):** `MuscleMap` draws the body in cream line like the exercise art; only muscles
  with a color are filled. Leave untrained muscles out of `colors`. Under 72 px it stays solid: lines would clog.
- **Progress tab layout (chosen by the user 2026-12-23):** flat, no cards: `PosterTitle`, GitHub-style
  `TrainingHeatmap`, Músculos, Fuerza, Peso corporal. `trainingHeatmap.ts` owns 17 local Monday-first weeks; the
  tone is the day's completed non-warmup sets (fixed cuts 8/14/20) and a trained day is never empty. The whole
  heatmap is one button to `/profile/training-calendar`. `StrengthSection` shows
  the 3 most trained exercises with their real best load; "+x kg" is how much that record rose in 90 days
  (`strengthRecord`), never shown when it did not rise. Tapping a row opens its chart. With no choice made, the
  muscle map starts on the highest-level muscle; `Todos` lists the four base lifts.
- **Workout history (chosen by the user 2026-12-26):** Perfil shows only the last 3 workouts and "Ver los N entrenos",
  which opens `/profile/training-calendar`. There a day selects and its workouts appear below with each exercise's best
  set; tapping a workout opens its results. No full list in Perfil. The phone holds at least the last
  `REMOTE_WORKOUTS_LIMIT` (100); from the 100th newest back there may be
  gaps (two phones), so those months are read from the cloud (`useMonthHistory`) and never
  written to the store, so streaks, records and achievements keep their source. `src/lib/workoutHistory.ts` owns the
  title: day name, or muscles when the name did not come back from the cloud.
- **Progress calendar and muscle milestones:** `trainingCalendar.ts` owns the fixed
  Monday-first 6×7 monthly grid, current-month clamp, local civil dates and exact
  workout drill-down. `muscleMilestones.ts` reuses the four strength tracks and
  thresholds in `ACHIEVEMENTS`, accepts only completed non-warmup plausible sets,
  retains load/reps/date/session evidence and lowers secondary muscles one level.
  Never add estimated 1RM, population comparisons or duplicate thresholds. Its
  stable searchable selector contains `Todos`, 12 muscles and hit/no-hit sections;
  filtering changes only results and keyboard opening elevates/shrinks that region.
- **Exercise progress picker:** `ExerciseProgressPicker` receives only exercises
  already present in `buildExercisePerformance(history)`, never the full catalog.
  Search runs over that complete trained list with diacritic-insensitive matching;
  Recent shows the latest six, Most trained sorts by session count, and muscle /
  equipment filters use catalog metadata. Unknown legacy IDs remain visible in
  All and search. Keep selection local to the screen; do not add persistence,
  Supabase aggregation, recommendations or progression verdicts. Picker rows reuse
  the shared `ExerciseThumb` (bundled art, else muscle map; unknown/legacy IDs keep
  the dumbbell icon). Never fetch exercise thumbnails remotely. Keep the
  picker sheet at a stable height: filtering/search changes only the results region,
  never the header, controls or sheet position. Muscle selection uses an internal
  two-column grid with `Todos`.
- **Workout history detail:** `WorkoutResultsModal` is a factual session ledger.
  Keep duration, effective sets, reps, work and recorded set rows; never restore
  congratulatory comparison cards, deltas or automatic improvement copy. Points in
  `TimeSeriesChart` open the exact `workoutId` represented by the chart.
- **Achievements (logros)** — Duolingo-style tiered system, **fully client-side & offline**
  (no Supabase tables). `src/lib/achievements.ts` is the authoritative catalog + pure
  engine: each track has escalating *tiers* and a `measure(ctx)` derived entirely from
  local `Workout[]` history + streak. Categories: `strength` (all-time top-set weight per
  big lift — bench-press/squat/deadlift/overhead-press — at standard kg milestones),
  `streak` (consecutive weeks meeting `weeklyGoalDays`, computed from history with
  grace for the current incomplete week and streak protectors; protected weeks do not add), `consistency`
  (workout count, lifetime reps), `variety` (distinct exercises). `src/store/achievements.ts`
  persists unlocked tierIds+dates (`gmo:achievements:v1`, payload version 3) and `sync(ctx)` returns only the
  *newly* unlocked for celebration. The `seeded` flag does a one-time **silent backfill at
  startup** (`app/_layout.tsx`, after hydration) so existing history doesn't spam the
  celebration. Version 2 silently re-seeds only legacy `streak-*` tiers after the
  history-based rule change, preserving every other unlock date. Version 3 repeats that
  silent `streak-*` re-seed because the streak protector (`docs/rules/ranks.md`) can lengthen
  past streaks; the streak track measures the protected streak. `finalize()` in
  `app/workout/active.tsx` calls `sync` after `finishWorkout` and
  queues new unlocks into `AchievementUnlockModal` over the Summary. UI: full screen
  `app/achievements.tsx` (whitelisted authed route), `AchievementMedal` + `AchievementUnlockModal`
  in `src/components/achievements/`, and the profile "Logros" tab renders real engine data.
  To add a track/tier, edit `ACHIEVEMENTS` only — UI and store pick it up automatically.
- **Exercise art** is bundled (not remote) in `assets/exercises/` and generated by
  `scripts/generate-exercise-art.mjs` from Workout Guide and Everkinetic at pinned
  commits (CC BY-SA 4.0). Each drawn exercise has a thumbnail plus one or two
  positions; the script also writes `src/data/exerciseImages.ts` and `SOURCES.md`.
  Never edit outputs by hand, never map a different movement (no match → muscle map,
  32 today), and never restore the old free-exercise-db photos: they were scraped without
  rights. Attribution is mandatory: keep `src/lib/credits.ts`, `app/profile/credits.tsx`
  and `THIRD_PARTY_NOTICES.md` in sync. `ExerciseDemo` swaps start/end positions with
  no crossfade; Reduce Motion shows both side by side. See
  `docs/memory/exercise-media-sources.md`.
- **Exercise thumbnail fallback:** every exercise image goes through
  `src/components/ExerciseThumb.tsx` (`ExerciseThumb` in rows, `ExerciseMuscleFigure`
  large with the caption "Músculos que trabaja"). View and labels come from
  `src/lib/exerciseThumb.ts`: primary muscles orange, secondary peach
  (`colors.muscleRole`, user choice 2026-12-25, provisional; never cream/white; Progreso keeps `colors.heat`); `full_body` highlights its listed muscles. The dumbbell is only for
  IDs without catalog muscle data. Keep it static and memoized (list rows), and keep
  `pointerEvents="none"` on the silhouette: the SVG library puts `onPress` on every path.
- **Exercise detail, Información:** "Músculos" shows front and back silhouettes, then one row for the primary and one for
  the helpers with the same color swatch, then Equipo and Tipo. No muscle chips or icon tiles. The library has one
  deltoid shape on both sides: `musclesOnSide` hides the rear head in front and the front head behind, and the row text
  names the exact head. The body follows the profile's sex. With font scale ≥ 1.35 the role goes under the names.
- **External exercise dataset:** `scripts/sync-exercises-dataset.mjs` pins
  `hasaneyldrm/exercises-dataset` and imports only conservatively matched
  instruction metadata. Never copy its `images/` or `videos/`: Gym visual owns
  them and cloning grants no media license. See `THIRD_PARTY_NOTICES.md`.
- **Legacy workout ids:** until 2026-05-30 local workouts had 8-character ids, which the server rejects (`22P02`).
  `workoutPersistence.ts` turns any non-UUID id into a deterministic UUID (`uuidFromText`) while hydrating and marks the
  workout as not published. Never use a random id there: each retry would create a duplicate workout.
