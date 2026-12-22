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
- **Data export:** live `export_my_data()` is format_version 2 (`20261221234254_0059_complete_data_export`,
  applied 2026-12-22 with `apply_migration`; SECURITY DEFINER, every subquery filters by `auth.uid()`,
  EXECUTE only for `authenticated`). New tables with user data must be added to it. Next free number: `0060`.
- Supabase changes are owned by the Supabase/backend role (`supabase-fullstack-engineer` in Claude Code).
