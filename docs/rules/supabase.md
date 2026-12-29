# Supabase live project and migrations

Read this before changing migrations, the live migration ledger, RPCs, workout sync, Edge Function deploys or any change to the live database. Rules are binding; the code is authoritative when they disagree, and then this file must be fixed.

- Workout save (`repos/workouts.ts`) is retry-safe through the transactional
  `sync_workout_snapshot` RPC (migration `0041`): advisory lock per workout,
  ownership validation, parent upsert and atomic child rebuild. Calls for the same
  workout are also serialized in-process. Never restore the old behavior that
  swallowed `23505` or returned merely because the parent existed. Migration
  `0042` restricts RPC execution to `authenticated`; do not broaden that grant.
  Migration `0043` makes publication monotonic; sync must never revert an existing
  `is_published = true`. Migration `0044` keeps the same
  `publish_workout(uuid,text,text,text)` signature, locks the workout row, publishes
  factual metadata and grants execution only to `authenticated`; `0045` corrects
  the temporal PR baseline and `0046` stabilizes timestamp ties. Hosted migration
  history records these as `20260722134052`, `20260722135450` and `20260722140530`,
  while the repo uses numeric filenames and the historical ledger is incomplete.
  Never use `db push --include-all` or repair only `0044`/`0045`/`0046`;
  link/authenticate CLI, audit the live schema and reconcile the
  full ledger with `supabase migration repair` first.
  Live continues through `20260727210212`/`20260727211100` (multi-goal system)
  and `20260727223657` (account deletion); exact SQL mirrors now exist locally.
  Numeric `0051`/`0052` are superseded by their `20260806*` live versions. The retired `0053_profile_goals.sql` contract must not be deployed:
  live uses `profiles.goals`, not `profiles.secondary_goals`.
- **Live project:** `fonaipdjgiahypcittxo`. Repo migrations live in `supabase/migrations/`; numeric files
  (`0001..00NN`) are history, timestamped files mirror what is live. Never push a numeric file that has a
  timestamped live version. Every live change must be mirrored in the repo and documented here or in the
  area rule file it affects.
- **Test project (staging):** `mbrnyjovkandnhqbkzpo`, "Gmo Training (pruebas)", free plan, created 2026-12-23, no real
  users. Every migration, RPC or function change runs there first, is checked with the app, and only then goes live.
  - Open the app against it with `npm run start:pruebas`; it reads `pruebas.env` (git-ignored: URL and
    publishable key; never name it `.env.*`, Metro would compile it) and refuses the live project. `npm start` keeps using the live project.
  - `supabase/baseline/`: `schema.sql` (whole live structure after `0062`), `catalog.sql` (exercises), `staging.sql`
    (test-only differences) and `seed.sql` (eight invented people; repeatable, refreshes dates). Never run them live.
    Later migrations go on top; to rebuild an empty project run the four files in that order, then migrations after `0062`.
  - Differences: photo URL checks use the test address; without `openai_api_key` in its Vault, texts pass unreviewed.
    No Edge Functions are deployed there, so photo uploads fail; Auth email settings are Supabase defaults.
  - Opening the app on the other project clears the local data of the previous account (`_layout.tsx`): sync first.
  - Free projects pause after days without use; restore from the dashboard.
- **Data export:** live `export_my_data()` is format_version 2 (`20261221234254_0059_complete_data_export`,
  applied 2026-12-22 with `apply_migration`; SECURITY DEFINER, every subquery filters by `auth.uid()`,
  EXECUTE only for `authenticated`). New tables with user data must be added to it. `0061_export_leagues`
  (live `20261222003450`) adds the additive key `league_memberships` (still format_version 2).
- **Weekly leagues:** `0060_weekly_leagues` (live `20261222003100`, applied 2026-12-22 after a rolled-back
  live test): tables `league_groups`/`league_members` (RLS on, no client grants, read only through RPCs),
  `profiles.league_opt_out` (no column grant; trigger `trg_protect_league_opt_out` ignores direct client
  writes), award kind `league_podium`, trigger `trg_join_league_on_award`, private
  `join_league`/`league_standings`/`close_league_weeks`/`league_closes_at`/`local_week_start`, public
  `get_my_league()`, `get_my_last_league_result()`, `set_league_opt_out(boolean)` (EXECUTE only
  `authenticated`) and pg_cron job `weekly-league-close` (`15 12 * * 1`). Contract in `docs/rules/ranks.md`.
  Next free number: `0066`.
- **Publishing fix:** `0062_fix_publish_workout_ambiguous_id` (live `20261222155008`, applied 2026-12-22
  after a rolled-back live test) qualifies `workout_id` in `publish_workout`; before it, every workout
  publication failed with `column reference "workout_id" is ambiguous`. In PL/pgSQL always qualify parameters that share a
  column name (`publish_workout.workout_id`).
- **Profile bio:** `0063_profile_bio` adds `profiles.bio` (public, max 160, reviewed by `trg_moderate_text`, column
  SELECT for `authenticated`). Live `20261225033532`, applied 2026-12-25 after the test project.
- **Several weekdays per session:** `0064_routine_day_weekdays` adds `routine_days.weekdays smallint[]` (1–7 values of 0–6,
  or NULL). Live `20261226030814`, applied 2026-12-26 after the test project (`20261226011423`).
  Contract in `docs/rules/routines.md`.
- **Rest timer:** `0065_routine_exercise_rest_timer` adds `routine_day_exercises.rest_timer_seconds smallint` (NULL = standard, 0 = no timer, or 5–3600). Test project `20261229002302` and `20261229163841` (check now allows 0; live gets both in the single `0065` file).
  **Pending live: needs the user's approval and goes before the client.** Without it `saveRoutine` returns `partial`.
- Owners in Claude Code: `database-engineer` (SQL, Auth config), `edge-function-engineer` (functions) and
  `database-security-reviewer` (read-only review).
