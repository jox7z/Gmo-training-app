# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Gmo Training — a Strava-inspired gym training app: workouts, weekly streaks, a ranked
points system, and a social feed. Expo (managed) + React Native + Supabase.
The app and most code comments/UI strings are in **Spanish**; match that when editing.

The README is synchronized with the current SDK/catalog baseline. The code remains
authoritative: `package.json` (SDK 58, RN 0.88, React 19, Reanimated 4),
`src/data/exercises.ts` (catalog), and `src/theme/tokens.ts` (ranks).

## Commands

```bash
npm start            # expo start --go (QR para Expo Go; sin --go sale el de dev client)
npm run android      # / npm run ios / npm run web
npm run tunnel       # expo start --tunnel (device on a different network)
npm run lint         # expo lint (eslint-config-expo, flat config)
npm run typecheck    # tsc --noEmit  — run this after changes; strict mode is on
npm test             # Jest + jest-expo; pure lib contracts
```

Pure logic is covered by Jest (`jest-expo`) under `src/lib/__tests__/`.
Verification means `npm test` + typecheck + lint, then Expo Go for UI/lifecycle.

Supabase (backend is already deployed to a real project; `.env` holds live keys):

```bash
supabase functions deploy generate_routine
# Migrations live in supabase/migrations/ (0001..00NN) and apply in numeric order.
```
## Subagents
- Route by ownership instead of invoking Supabase for every task:
  - `gmo-visual-director`: read-only visual brief, hierarchy, states and allowlist.
  - `react-native-ui-engineer`: presentation-only Expo/RN implementation.
  - `motion-performance-engineer`: Reanimated, gestures, haptics and measured motion.
  - `mobile-visual-qa`: read-only screenshot/device/state review.
  - `react-native-performance-auditor`: read-only FPS/render/image/bundle evidence.
  - `supabase-fullstack-engineer`: domain helpers, auth, repos, queries, stores,
    persistence, auth gating in `app/_layout.tsx`, media privacy, Storage, RLS,
    RPCs, Edge Functions or migrations.
  - `build-verify` and `code-quality-reviewer`: final automated and code gates.
  - `scrum-master`: picks the single next step, names the owner, writes the handoff and
    keeps `docs/memory/sprint.md` (the only sprint board). Edits only that file.
  - `test-engineer`: failing test first for bugs; contract tests in `src/lib/__tests__`.
  - `release-engineer`: EAS, app config, permissions, store metadata, `docs/store-release.md`.
- **Team workflow:** `.claude/skills/gmo-team-workflow.md` defines roles, the board,
  the flow (scrum-master → test-engineer for bugs → owner → build-verify →
  code-quality-reviewer / mobile-visual-qa → board), the handoff format and the
  user-only gates. Start a cycle with `/siguiente` (`.claude/commands/siguiente.md`), which asks
  `scrum-master` for the next step and waits for approval.
- **Caveman is permanent for every agent.** Start delegated prompts with `CAVEMAN`,
  require action-first concise reporting, strict ownership and no filler. The single
  source is `.claude/skills/caveman.md`.
- Visual agents must read the relevant `.claude/skills/gmo-*`,
  `mobile-visual-*` and `react-native-performance.md` contracts. They may render
  existing hooks/selectors but must not mutate data contracts or forbidden paths
  without a handoff to `supabase-fullstack-engineer`.
- `react-native-ui-engineer` may edit visual theme values only inside its allowlist;
  rank IDs, thresholds and progression semantics are domain-owned.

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
  `app.ts` holds the user profile, derived weekly progress and onboarding flag.
  `src/lib/weeklyStreak.ts` derives streak/days-this-week from history plus
  `weeklyGoalDays`. `workouts.ts` holds the
  active workout + history and computes totals (reps, active/rest seconds) on finish.
  Its serialized AsyncStorage queue reports write failures, and hydration validates
  the persisted shape before replacing safe defaults.
  `profileComplete` is session-only state and is deliberately **not** persisted.
  Logout and account changes clear profile, workouts, routines, achievements and
  React Query cache through serialized resets; never merge local history across users.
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
- `generate_routine/` — authenticated heuristic routine structure. It returns
  editable days/exercises without scores, reasoning or automatic advice. The client
  currently uses its local equivalent and has no edge-function entry point.
  > The **AI coach was fully removed** (migration `0040_drop_ai_coach.sql`): the
  > `coach/` function, the `coach.tsx` screen + `src/lib/{coach,queries/coach,repos/coach}.ts`,
  > and the DB objects `ai_usage_log`, `ai_response_cache`, `ai_conversations`,
  > `ai_messages`, `ai_usage_remaining()`, `increment_cache_hit()` are all gone. Don't
  > reintroduce coach wiring. Provider secrets may remain configured remotely but
  > current repository code does not consume them.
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
  (`app/(tabs)/profile.tsx`) and ranking surfaces render the emblem. The shipped
  PNGs are original GMO vector art with one distinct silhouette per rank,
  generated by `scripts/generate-rank-emblems.mjs` (edit the script, never the PNGs); the atlas lives in `assets/brand/`. Preserve filenames and the static map when replacing them.
  Render shared crests through `RankEmblem`. Social `rank_up` metadata resolves
  through `resolveRankMilestone`: require both old/new ranks, accept camel/snake
  keys, map `legend` to `olympus`, celebrate only promotions and keep invalid,
  equal or descending changes neutral. Normalize remote profile ranks through
  `resolveUserRank`, preferring finite non-negative points. Points
  and ranks are awarded by the server (see **Rank points**).
- **Workout numeric editor:** `numericInput.ts` owns comma parsing, finite checks,
  rounding and bounds. Reps stay integer 1–999 and stored weight 0–1000 kg.
  Update active sets through stable entry/set IDs; stale mutations return `false`.
  Commit both drafts before save, serialize valid changes through the persistence
  queue, and never let haptic failure reject the mutation. Keep decimal
  `TextInput.accessibilityValue` text-only; Fabric can crash while coercing
  `now/min/max` values such as `22.5` into native integers. The next unedited
  working set in the same exercise inherits the latest completed working-set
  weight through `completeSetAndCarryWeightById`; completion and carry persist in
  one snapshot. Warmups, other exercises and edited/completed targets never do.
- **Active workout visual rhythm:** render weight, reps, elapsed rest and progress
  facts through the open `WorkoutMetric` hierarchy. Normal progress stays
  cream/neutral; primary red belongs to the phase CTA and explicit records or
  relevant states. Every rest phase includes `RestMascotCoach` with one stable
  phrase and one finite scene; Reduce Motion shows the final pose. `RestRing` is elapsed
  time only and cannot claim recovery or prescribe minutes. Do not restore
  rotating phrases, pulsing progress, set-start splash, ordinary glow or
  decorative gradients; `ExerciseHero` keeps the name below the drawing, without scrim.
- **GMO animado:** `src/components/GmoCharacter.tsx` draws GMO in SVG pieces moved by
  native transforms; choreography, lines and arm sizes are pure data in
  `src/lib/gmoScenes.ts`. Scenes `rest`, `record` and `end` play once per mount and hold
  their final pose; never loop them or animate SVG props. One shared clock drives every
  piece (`valueAt`), so dropped frames cannot desync limbs. Arms stay behind the body;
  only the right forearm passes in front while eating the scoop. Arms grow with `streakWeeks`
  (4/8/12). Lines are cocky but kind: no body or weight jokes, no rest advice, no
  promised results. The summary scene waits (`play`) until achievement modals close.
  Empty states use `MascotState`, where GMO waves once (`hello`). The static webp is gone.
- **Idle GMO:** `IdleGmo` wraps the main tabs and makes GMO peek from alternating sides
  after 20 s without touches: one eye and a waving arm, leaning from the edge, never the full face, legs or shadow. Policy lives in `src/lib/gmoPeek.ts` (5 min cooldown, 3 per
  session). It observes touches without consuming them and stays silent with a screen
  reader, open keyboard, background app or any screen covering the tabs (workouts).
- **Routine quality score:** `src/lib/routineQualityScore.ts` is the only source.
  It returns a deterministic 0–100 score from coverage (35%), volume (30%),
  frequency (20%) and structure (15%), rendered through `RoutineQualityCard`.
  Show the compact `GMO Rating` radial, the four-part 2×2 breakdown and one
  planning disclaimer; hide contributed points and long explanations. It is
  local/derived only:
  never persist it, hide the formula, add weak-group verdicts, prescribe changes,
  infer recovery or promise results.
- **Achievements (logros)** — Duolingo-style tiered system, **fully client-side & offline**
  (no Supabase tables). `src/lib/achievements.ts` is the authoritative catalog + pure
  engine: each track has escalating *tiers* and a `measure(ctx)` derived entirely from
  local `Workout[]` history + streak. Categories: `strength` (all-time top-set weight per
  big lift — bench-press/squat/deadlift/overhead-press — at standard kg milestones),
  `streak` (consecutive weeks meeting `weeklyGoalDays`, computed from history with
  grace for the current incomplete week), `consistency`
  (workout count, lifetime reps), `variety` (distinct exercises). `src/store/achievements.ts`
  persists unlocked tierIds+dates (`gmo:achievements:v1`, payload version 2) and `sync(ctx)` returns only the
  *newly* unlocked for celebration. The `seeded` flag does a one-time **silent backfill at
  startup** (`app/_layout.tsx`, after hydration) so existing history doesn't spam the
  celebration. Version 2 silently re-seeds only legacy `streak-*` tiers after the
  history-based rule change, preserving every other unlock date. `finalize()` in
  `app/workout/active.tsx` calls `sync` after `finishWorkout` and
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
- **Rank points (server-owned):** migration `0055`
  (live as `20261217152312`) awards +10 per local training day and +30 once per week when
  `weekly_goal_days` is met; points never drop. `rank_point_awards` makes each award
  unique, and a trigger derives `current_rank` from the nine `RANKS` thresholds and
  ignores client writes. Keep both in sync with `tokens.ts`. Never send
  `rank_points`/`current_rank` from the client; refresh them with
  `refreshRankPoints`. `addPoints` is offline-only. Failed workout uploads are retried
  on the next auth snapshot by `src/lib/workoutSync.ts`.
- **Own profile contract:** live hides body/settings columns of `profiles` from direct
  SELECT. Read the own profile only through `get_my_profile()` and write it with
  `updateProfile` (plain `update`; `upsert` fails with 42501 because ON CONFLICT reads
  through EXCLUDED). Never select those columns or loosen the grants. `complete_signup`
  requires `birth_date` (18+, `src/lib/birthDate.ts`) and an explicit, unchecked-by-default
  health consent. Changing `HEALTH_DATA_CONSENT_TEXT` in `src/lib/legal.ts` requires
  a new `HEALTH_DATA_CONSENT_VERSION`. Parse signup body weight through
  `parseBodyWeightInput`; unit changes persist remotely because the remote profile
  replaces local state on startup.
- **Auth links (password recovery, email confirmation):** the Supabase client keeps
  `detectSessionInUrl: false`; `app/_layout.tsx` reads incoming URLs with `expo-linking`
  and `applyAuthCallbackUrl` (`src/lib/auth`) stores the session from the fragment
  tokens or PKCE code, parsed only by `parseAuthCallbackUrl` (`auth/callbackUrl.ts`).
  `type=recovery` opens `/auth/reset-password`; expired or invalid links return to
  `/auth/forgot-password?error=…`. Supabase Auth allows `gmo://**` and, only while testing,
  `exp://*.exp.direct/--/**`; it rejects `exp://` URLs with an IP host, so recovery in
  Expo Go needs `npm run tunnel`. Rejected redirects fall back to the Site URL (`gmo://`).
- **Auth emails:** the recovery email is `supabase/templates/recovery.html` (subject
  `¿Olvidaste tu contraseña? Pff.`), applied through the Management API
  (`mailer_templates_recovery_content`). It follows app tokens (black base, `bg.elevated`
  section, cream title, ember CTA, 3 px radius) and shows GMO from the public Edge
  Function `email-assets` (`verify_jwt = false`, static PNG only), generated by
  `scripts/generate-email-assets.mjs` from `assets/brand/gmo-email.png`. Gmail blocks
  `data:` images and Storage writes need secret keys, so keep that function. Edit the
  repo template and re-apply; never edit only the dashboard copy.
- **Leaving a workout:** `Terminar` is always available and saves completed sets;
  closing offers resume later or discard. Never make discard the only exit.
- **Instagram:** the OAuth linking/verification flow was retired from the client —
  only the manual, unverified `instagram_username` field remains (edited in
  `app/profile/edit.tsx`, displayed/opened via `openInstagram` from `src/lib/linking.ts`).
  `profiles.instagram_verified`/`instagram_user_id` still exist in the DB and the
  trigger `protect_instagram_verification` (migration 0039) still blocks any client
  write to them (it auto-degrades to unverified when `instagram_username` changes).
  Never add these columns to `toDb()` in `src/lib/repos/profile.ts`. The
  `instagramVerified` field may linger in types/mappings for existing data, but no UI
  shows a verified badge anymore.
- **Exercise art** is bundled (not remote) in `assets/exercises/` and generated by
  `scripts/generate-exercise-art.mjs` from Workout Guide and Everkinetic at pinned
  commits (CC BY-SA 4.0). Each drawn exercise has a thumbnail plus one or two
  positions; the script also writes `src/data/exerciseImages.ts` and `SOURCES.md`.
  Never edit outputs by hand, never map a different movement (no match → icon, 40
  today), and never restore the old free-exercise-db photos: they were scraped without
  rights. Attribution is mandatory: keep `src/lib/credits.ts`, `app/profile/credits.tsx`
  and `THIRD_PARTY_NOTICES.md` in sync. `ExerciseDemo` swaps start/end positions with
  no crossfade; Reduce Motion shows both side by side. See
  `docs/memory/exercise-media-sources.md`.
- **External exercise dataset:** `scripts/sync-exercises-dataset.mjs` pins
  `hasaneyldrm/exercises-dataset` and imports only conservatively matched
  instruction metadata. Never copy its `images/` or `videos/`: Gym visual owns
  them and cloning grants no media license. See `THIRD_PARTY_NOTICES.md`.
- **Brand identity:** `assets/icon.png` is the single runtime source for app icon,
  splash and adaptive icon. The only in-app mascot is
  `src/components/GmoCharacter.tsx`. Do not fork per-screen copies.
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
  `MuscleVolumeMap` is the shared interactive view in routine editor and active
  routine, not Progress. Keep its estimation disclaimer and factual
  exercise/frequency breakdown. The separate transparent routine score may consume
  these bands; never infer recovery, diagnosis or automatic advice from them.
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
  bundled `exerciseImage(id)` assets through `expo-image`; missing/legacy IDs fall
  back to the dumbbell icon. Never fetch exercise thumbnails remotely. Keep the
  picker sheet at a stable height: filtering/search changes only the results region,
  never the header, controls or sheet position. Muscle selection uses an internal
  two-column grid with `Todos`.
- **Workout history detail:** `WorkoutResultsModal` is a factual session ledger.
  Keep duration, effective sets, reps, work and recorded set rows; never restore
  congratulatory comparison cards, deltas or automatic improvement copy. Points in
  `TimeSeriesChart` open the exact `workoutId` represented by the chart.
- **Social workout metadata:** migration `0044` enriches `posts.metadata` without a
  new table/column. Parse it only through `src/lib/workoutPostMetadata.ts`; legacy
  `duration_min`/`muscle_group` posts remain supported. `WorkoutShareCard` is the
  shared composer/feed visual. Successful publication must call
  `markWorkoutPublished`, and published sessions stay out of the composer.
  Migration `0046` gives PR baselines a total order over
  `(started_at, coalesce(created_at, started_at), id)`; future sessions and equal
  timestamps cannot create duplicate historical PRs.
- **Workout privacy:** `Workout.visibility` and
  `profiles.default_workout_visibility` use `public | followers | private`; legacy
  data defaults to `public`. The workout is the source of truth. Restricted workout
  posts must be filtered consistently by RLS and every `SECURITY DEFINER` social
  RPC. `post-photos` remains public, so followers/private workouts cannot attach a
  photo until media uses private storage and signed URLs.
- **Social stream layout:** public/social surfaces opt into `Card variant="stream"`
  and `SocialStreamColumn`: full width on phones, max 600 px centered on larger
  screens, no lateral border/radius and 8 px between posts. Reusable social cards
  default to `contained`, so Feed/community/discovery/profile call sites must pass
  `layout="stream"` explicitly. Keep copy/actions inset 16 px, media full-bleed 4:5
  and tap targets at least 44 px. Forms, modals, auth, routines, Progress, private
  history and settings remain contained. Public profile galleries use 3 columns,
  1 px gaps and no outer margin.
  Feed refresh uses `StaticPullToRefresh`: only the optimized GMO mark descends,
  the list remains fixed, 72 px vertical intent triggers manual refresh, and
  horizontal intent yields through manual direction-dominance activation. The mark makes one complete turn per refresh, finishes that turn
  after a fast response, never loops, and stays static under Reduce Motion. Use
  `assets/brand/gmo-mark-transparent.png`; never restore the icon's square
  background. The Social header contains its short title, Search and Notifications
  only. Main labels are `Social · Comunidad · Ejercicio · Progreso · Perfil`;
  internal tab keys remain unchanged.
- **Section surfaces:** informational panels use `Card variant="section"`: square,
  top/bottom separators only, no lateral border. `raised` remains for compact
  selectable/navigable tiles, forms and controls. Inputs, buttons, state badges,
  modals and genuine circles keep their own complete border geometry.
- **Visual hierarchy:** use intentional space and shared `Stat`/workout metrics
  instead of nested bordered cards. Keep ordinary surfaces free of decorative
  glow, labels in sentence case, titles short, primary values cream and metadata
  muted. Red belongs to actions, records and relevant states.
- **Loading skeletons:** reuse `src/components/ui/Skeleton.tsx`; one
  `SkeletonGroup` owns one pulse for all child bones. Skeletons replace only an
  initial empty load, never cached data during refetch, pagination indicators,
  pull-to-refresh or mutation feedback. Reduce Motion keeps them static.
- **Motion preference:** `useReduceMotion` treats the initial unknown state as
  reduced. Never start an entrance or native-modal animation before the system
  preference resolves.
- **Sheet focus:** new `Sheet` call sites provide `returnFocusTarget` when opened
  from a concrete control. Use `initialFocusRef` when its title is not the best
  first screen-reader target.
- **Personal profile:** own profile is a factual dashboard over one FlashList root:
  compact rank strip, overlapping 72 px avatar, identity/summary, sticky tabs,
  canonical `FeedItem` posts with pagination, activity and achievements. The
  three-dot menu owns Share Profile and Settings; no gear or Account card.
  Settings alone owns sign-out.
- **Reduce Motion:** active-workout phase/rest-mascot/summary motion,
  routine-editor entrances and repeating PR effects resolve to static state and
  stop stale animations. Set splashes, rotating rest phrases and pulsing progress
  are retired.
- **Profile goals:** live `profiles.goals` stores the ordered selection and mirrors
  `goals[0]` into legacy `goal`. `secondaryGoals` are the remaining unique
  priorities and do not merge training prescriptions. `complete_signup` accepts
  `goals text[]`. Custom onboarding
  enters the editor with `origin=onboarding` and returns explicitly to the requested
  Routines tab instead of relying on `router.back()` after `replace`.
- **Settings honesty:** workout privacy is valid only with migration `0052` and full
  RLS/RPC enforcement. Notifications stay absent until native delivery and contextual
  permission exist.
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

- **Moderation and store rules:** every surface with another person's content opens
  `ModerationSheet` (report + block in one Sheet; never chain sibling Modals, iOS drops
  them). Reasons mirror the `reports.reason` CHECK. Events and communities report their
  creator as `user` with a reference in `details`. `list_event_comments` does not filter
  blocks, so `EventCommentSheet` does. Legal texts live in `src/lib/legalDocs.ts` and open
  with `LegalSheet`; update them whenever collected data or providers change. Never show
  "coming soon" controls. Account deletion removes files through the Storage API first
  (`deleteUserFiles`): Supabase rejects SQL deletes on `storage.objects`. Migration `0056`
  (live as `20261217182258`) removed that delete from `delete_user_account`; never restore it.
  Release blockers: `docs/store-release.md`.
- **Content filter:** public text and photos are reviewed by OpenAI `omni-moderation-latest`
  on the server and fail closed. Text: `private.moderate_text` triggers (migration `0058`,
  errors `GMO01` blocked / `GMO02` unavailable). Photos: only the `upload_photo` Edge
  Function writes to the buckets (`core.ts` is pure and tested); URL columns accept only the
  author's own reviewed files. A new public text or photo column needs its trigger. The key
  lives in Vault as `openai_api_key`; never in the client. `0057` is live as
  `20261217211130`; `0058` is live as `20261218035552` and `upload_photo` is deployed with
  JWT verification. Post files are deleted by the
  client through the Storage API, never by a SQL trigger.
- **Post actions:** icon plus count only (`BicepIcon`, comment, share), no text labels,
  separator or separate reaction summary. Accessible names stay complete.
- **Workout post layout:** `WorkoutShareCard` has no boxes, rail or red: title, muted
  muscles, one line of facts (time, sets, work, records) and up to four exercise rows
  with bundled thumbnails. `workoutPostRows` picks the rows and keeps exercises with a
  record visible. Gold is only for records; the author's rank is plain text in the meta line.

## Conventions

- All UI colors/spacing/radii/ranks come from `src/theme/tokens.ts`; reusable UI
  primitives are in `src/components/ui/`. The app is dark-mode only.
- Surfaces use the almost-square radius tokens (2–4 px). Reserve `radius.full`
  for genuine circles such as avatars, dots, rings and circular indicators.
- **Press feedback:** use `src/components/ui/PressableScale.tsx` (Reanimated spring
  scale + optional haptic) instead of bare `Pressable` for tappable cards/icons.
  `Button` has its own built-in effect — don't wrap it. List items in the training
  section animate with `FadeInDown` (stagger capped at `Math.min(i, 8)`) +
  `LinearTransition`; never put `entering`/`layout` on FlashList items (recycler crash).
- New IDs: `uuidv4()` from `src/lib/ids.ts`.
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
- **Main tab bar:** `app/(tabs)/_layout.tsx` uses Expo Router `NativeTabs`
  (`expo-router/native-tabs`): the system tab bar (Liquid Glass on iOS 26+, minimizes on
  scroll down; Material 3 on Android with a tinted indicator pill). Tabs change by tapping
  only; there is no pager swipe. Icons are SF Symbols (iOS) and Material Symbols via `md`
  (Android, needs `expo-symbols` + `expo-font`). On iOS only `tintColor` is set so the
  system draws glass and vibrancy; Android appearance lives in `ANDROID_APPEARANCE`.
  Keep the five labels. Do not rebuild a custom/imitation glass bar.
  Tab content reserves bottom space only through `useTabBarClearance` (iOS: inset + bar,
  Android: 0 because Expo Router already insets content above the bar); full-screen
  overlays such as `IdleGmo` use `useTabBarTop`. Tab screens using `Screen` pass `inTabs`.
- Screens outside the tabs request a main tab through `src/store/mainTabs.ts`;
  the tabs layout navigates to that tab route and consumes the request.

## MCP
- If we have made any change on the Supabase data base, the supabase-fullstack-engineer agent needs to complete the changes

## End
- Treat Markdown as part of definition of done. Update checklist, affected
  roadmaps, this file/AGENTS and skills after each completed request.
