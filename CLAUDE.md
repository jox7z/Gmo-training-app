# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Gmo Training — a Strava-inspired gym training app: workouts, weekly streaks, a ranked
points system, and a social feed. Expo (managed) + React Native + Supabase.
The app and most code comments/UI strings are in **Spanish**; match that when editing.

The README is partly stale (it claims Expo SDK 51 / Reanimated 3 / 24 exercises and
old rank thresholds). Trust the code: `package.json` (SDK 54, RN 0.81, React 19,
Reanimated 4), `src/data/exercises.ts` (catalog), and `src/theme/tokens.ts` (ranks).

## Commands

```bash
npm start            # Expo dev server (scan QR with Expo Go)
npm run android      # / npm run ios / npm run web
npm run tunnel       # expo start --tunnel (device on a different network)
npm run lint         # expo lint (eslint-config-expo, flat config)
npm run typecheck    # tsc --noEmit  — run this after changes; strict mode is on
```

There is **no test runner configured** — no `test` script and no test files. "Verifying"
a change means `npm run typecheck` + `npm run lint`, and exercising it in Expo Go.

Supabase (backend is already deployed to a real project; `.env` holds live keys):

```bash
supabase functions deploy generate_routine
supabase secrets set GEMINI_API_KEY=... ANTHROPIC_API_KEY=... OPENAI_API_KEY=...
# Migrations live in supabase/migrations/ (0001..00NN) and apply in numeric order.
```
## Subagents
- Always after creating the plan for any feature or change, use the agent of supabase-fullstack-engineer. After completing all the process always check with the code-quality-reviewer agent. If the plan its a new feature, clear the context of the subagent.

## Architecture

### Routing (Expo Router, file-based)
`app/` is the route tree. `experiments.typedRoutes` is on, so route strings are
type-checked. Path alias **`@/*` → `src/*`** (see `tsconfig.json`).

`app/_layout.tsx` is the **single source of truth for navigation/auth gating** — it is
the only place that decides where the user goes. Key invariants there:
- When Supabase is configured, the **server** decides onboarding state via the
  `is_profile_complete` RPC (`profileComplete` in the store), **not** the local
  `onboarded` flag. The local flag is only a fallback when a network call *fails*
  (distinguishing "profile doesn't exist" → signOut, from "network timed out" → keep
  the user in). This split exists to fix a real bug where stale AsyncStorage skipped
  onboarding for new accounts.
- Every auth/profile fetch is wrapped in a timeout (`withTimeout`, `FETCH_TIMED_OUT`
  sentinel) because Android cold starts can hang the Supabase auth call and freeze the
  splash loader forever. Don't remove these guards.
- Routes outside `(tabs)` that are still "authed" (modals, profile sub-pages, etc.) are
  whitelisted in `inAllowedAuthedRoute`; add new top-level authed routes there or they
  get bounced to `/(tabs)`.
- **CASE 3 bounces everything to `/onboarding` while `profileComplete === false`.** Any
  post-onboarding flow must therefore `completeOnboarding()` + `setProfileComplete(true)`
  *before* navigating, never after (see the custom-routine branch of `onboarding.tsx`).

### State: two layers, kept separate
- **Local client state — Zustand** (`src/store/app.ts`, `workouts.ts`, `routines.ts`),
  each persisted to AsyncStorage and `hydrate()`d at startup *regardless of auth*.
  `app.ts` holds the user profile, streak, onboarding flag. `workouts.ts` holds the
  active workout + history and computes totals (reps, active/rest seconds) on finish.
  `profileComplete` is session-only state and is deliberately **not** persisted.
- **Server state — React Query** (`@tanstack/react-query`). Provider + a global
  `QueryClient` are in `app/_layout.tsx`; window-focus refetch is wired to React
  Native `AppState` via `focusManager`.

### Data access: repos vs queries
- `src/lib/repos/*` — plain async functions that talk to Supabase (the only place
  raw `supabase.from(...)`/RPC calls and DB-row↔domain mapping live).
- `src/lib/queries/*` — React Query hooks wrapping repos: query-key factories
  (e.g. `feedKeys`), optimistic updates (`onMutate`/`onError` rollback), and cache
  invalidation. The feed is an `useInfiniteQuery` with cursor paging; mutations patch
  the infinite cache in place rather than refetching to preserve FlashList scroll.
- `src/lib/supabase.ts` — the client, the `isSupabaseConfigured` guard, and
  `callEdgeFunction`. When Supabase isn't configured the app runs offline against
  local stores using the `LOCAL_USER_ID` sentinel (`'local-user'`).

### Edge functions (Deno) — `supabase/functions/`
- `generate_routine/` — AI routine generation (pairs with the offline heuristic in
  `src/lib/routineGenerator.ts`). Uses the shared provider secrets
  (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`).
  > The **AI coach was fully removed** (migration `0040_drop_ai_coach.sql`): the
  > `coach/` function, the `coach.tsx` screen + `src/lib/{coach,queries/coach,repos/coach}.ts`,
  > and the DB objects `ai_usage_log`, `ai_response_cache`, `ai_conversations`,
  > `ai_messages`, `ai_usage_remaining()`, `increment_cache_hit()` are all gone. Don't
  > reintroduce coach wiring. The provider secrets stayed (shared with generate_routine).
- `instagram_oauth/` — **legacy, no client entry point**: the Instagram OAuth linking
  flow was removed from the app (no screen calls it anymore; `src/lib/instagram.ts`
  was deleted). The function and its secrets (`IG_APP_ID`, `IG_APP_SECRET`,
  `IG_STATE_SECRET`) remain in the repo/backend but are inert. Don't wire new UI to
  it without re-reading its deploy notes (`--no-verify-jwt`, public GET `/callback`).

## Domain rules to respect

- **Weight unit:** the DB always stores **kg**; display converts to the user's unit.
  Use `src/lib/units.ts` `formatWeight` for *exercise set* weights (treats `<= 0` as
  bodyweight → "Peso corporal"); use the separate `formatWeight` in `src/lib/progress.ts`
  for *body-weight* tracking. They are not interchangeable.
- **Ranks** are defined in `src/theme/tokens.ts` (9 tiers: rookie, bronze, silver, gold,
  platinum, diamond, elite, titan, olympus, with `min` point thresholds). `tokens.ts` is
  authoritative — the README's thresholds are outdated. `migrateProfile` in `app.ts`
  remaps the legacy `legend` rank to `olympus`. Each rank has a **custom emblem image**
  (LoL-style crest) bundled at `assets/ranks/<id>.png`, mapped statically in
  `src/theme/rankImages.ts` (`RANK_IMAGES`, keyed by `RankId` — RN can't `require()` a
  dynamic path, so the map is spelled out). `RankBadge`, the profile hero
  (`app/(tabs)/profile.tsx`) and the rank ladder (`app/(tabs)/progress.tsx`) render the
  emblem. The shipped PNGs are **placeholders** (a copy of the app icon); dropping the
  real artwork in with the same filenames is all that's needed — no code change.
- **Objetivos (multi-goal):** a profile has `goals: Goal[]` (never a single `goal`) —
  see `UserProfile` in `src/store/app.ts`. Onboarding's `goal` step is multi-select
  (at least 1 required). In the DB (migration `0041_multi_goal_system.sql`) the source
  of truth is `profiles.goals text[]` (NOT NULL, 1-4 values, CHECK against the 4 valid
  goals); the legacy `profiles.goal` column stays but is **derived** — the trigger
  `trg_sync_profile_goals` sets `goal = goals[1]`, and if an old client writes only
  `goal` it rebuilds `goals` from it. Never send `goal` in `toDb()`
  (`src/lib/repos/profile.ts`) — send `goals` only. `complete_signup` now takes an 8th
  arg `goals text[] default null` (the 7-arg overload was dropped) and derives `goal`
  itself, so `completeSignup()` passes `goal: null`.
  Routine prescription blends the goals instead of switching on one:
  `getGoalWeights` (1/n per selected goal) → `repsForMultipleGoals` (weighted
  min/max/sets) and `restSecondsForMultipleGoals` (weighted rest, rounded to 15s, min
  30s) in `src/lib/routineGenerator.ts`; per-goal baselines live in `GOAL_PROFILES`
  there. `labelGoals(goals)` renders the Spanish label list joined with `" + "` (used
  by routine descriptions and `app/profile/settings.tsx`). The same weighting is
  mirrored in `supabase/functions/generate_routine/index.ts` (`Input.goals: Goal[]`);
  that function has **no client caller and is not deployed**.
- **Muscle optimization** uses fractional set counting: a primary muscle gets 1 set per
  working set, each `secondary` muscle gets 0.5. See `Exercise` in `src/data/exercises.ts`
  and `src/lib/optimizationScore.ts`.
- **Achievements (logros)** — Duolingo-style tiered system, **fully client-side & offline**
  (no Supabase tables). `src/lib/achievements.ts` is the authoritative catalog + pure
  engine: each track has escalating *tiers* and a `measure(ctx)` derived entirely from
  local `Workout[]` history + streak. Categories: `strength` (all-time top-set weight per
  big lift — bench-press/squat/deadlift/overhead-press — at standard kg milestones),
  `streak` (consecutive-week streak via `weekStreakFromHistory`, computed from history
  because the local `streakWeeks` counter never increments past onboarding), `consistency`
  (workout count, lifetime reps), `variety` (distinct exercises). `src/store/achievements.ts`
  persists unlocked tierIds+dates (`gmo:achievements:v1`) and `sync(ctx)` returns only the
  *newly* unlocked for celebration. The `seeded` flag does a one-time **silent backfill at
  startup** (`app/_layout.tsx`, after hydration) so existing history doesn't spam the
  celebration; `app/workout/active.tsx finalize()` calls `sync` after `finishWorkout` and
  queues new unlocks into `AchievementUnlockModal` over the Summary. UI: full screen
  `app/achievements.tsx` (whitelisted authed route), `AchievementMedal` + `AchievementUnlockModal`
  in `src/components/achievements/`, and the profile "Logros" tab renders real engine data.
  To add a track/tier, edit `ACHIEVEMENTS` only — UI and store pick it up automatically.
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
- **Instagram:** the OAuth linking/verification flow was retired from the client —
  only the manual, unverified `instagram_username` field remains (edited in
  `app/profile/edit.tsx`, displayed/opened via `openInstagram` from `src/lib/linking.ts`).
  `profiles.instagram_verified`/`instagram_user_id` still exist in the DB and the
  trigger `protect_instagram_verification` (migration 0039) still blocks any client
  write to them (it auto-degrades to unverified when `instagram_username` changes).
  Never add these columns to `toDb()` in `src/lib/repos/profile.ts`. The
  `instagramVerified` field may linger in types/mappings for existing data, but no UI
  shows a verified badge anymore.
- **Exercise images** are bundled (not remote) in `assets/exercises/<id>.webp`, generated
  by `scripts/fetch-exercise-images.mjs` (public-domain source) so the picker works
  offline. Regenerate via that script rather than hand-adding files.
- **Account deletion (borrar cuenta)** — `app/profile/settings.tsx` → `DeleteAccountModal`
  (`src/components/DeleteAccountModal.tsx`, requires typing `BORRAR`) → `deleteAccount()`
  in `src/lib/repos/profile.ts` → RPC **`delete_user_account(p_user_id)`** (migration
  `0042_delete_account_rpc.sql`, **applied**). The RPC is `SECURITY DEFINER` but authorizes
  by hand (`auth.uid() = p_user_id`, else `42501`), deletes every table explicitly in one
  implicit transaction, then best-effort deletes `auth.users` (swallows
  `insufficient_privilege` so the data wipe still commits). Two gotchas baked in:
  `exercises.created_by → profiles.id` is the **only** FK without cascade, so it must be
  set to `NULL` first or the profile delete fails with 23503; deleting a user cascades
  away the communities/events they created (no ownership transfer). On success the client
  also wipes local state — `clearAll()` on the workouts/routines stores, `reset()` on the
  achievements store, `queryClient.clear()` — then `signOut()` (which drives the redirect
  from `app/_layout.tsx`). Optional JSON export before deleting lives in
  `src/lib/downloadUserData.ts` (built from local stores only, shared via `Share.share`).

## Conventions

- All UI colors/spacing/radii/ranks come from `src/theme/tokens.ts`; reusable UI
  primitives are in `src/components/ui/`. The app is dark-mode only.
- **Press feedback:** use `src/components/ui/PressableScale.tsx` (Reanimated spring
  scale + optional haptic) instead of bare `Pressable` for tappable cards/icons.
  `Button` has its own built-in effect — don't wrap it. List items in the training
  section animate with `FadeInDown` (stagger capped at `Math.min(i, 8)`) +
  `LinearTransition`; never put `entering`/`layout` on FlashList items (recycler crash).
- New IDs: `uuidv4()` from `src/lib/ids.ts`.
- Workout save (`repos/workouts.ts`) is idempotent — duplicate-key (`23505`) is
  swallowed, and `ensureWorkoutSynced` checks existence before insert. Preserve this
  when touching the publish/sync path.

## MCP
- If we have made any change on the Supabase data base, the supabase-fullstack-engineer agent needs to complete the changes

## End
- Update the claude.md and skills each time after completing every request to not loose the context