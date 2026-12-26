# AGENTS.md — GMO Training

Instructions for any AI coding assistant (Claude Code, Codex, Cursor, Copilot, Gemini…)
working in this repository. This file is the shared source of truth; `CLAUDE.md` imports
it and adds Claude-only tooling. Keep this file short: detailed rules live in
`docs/rules/` and are read when the task touches that area.

## What this is

Gmo Training — a Strava-inspired gym training app: workouts, weekly streaks, a ranked
points system, and a social feed. Expo (managed) + React Native + Supabase.
The app and most code comments/UI strings are in **Spanish**; match that when editing.

The README is synchronized with the current SDK/catalog baseline. The code remains
authoritative: `package.json` (SDK 58, RN 0.88, React 19, Reanimated 4),
`src/data/exercises.ts` (catalog), and `src/theme/tokens.ts` (ranks).

## Commands

```bash
npm start            # expo start --go (QR for Expo Go)
npm run start:pruebas # same app against the test Supabase project (docs/rules/supabase.md)
npm run tunnel       # Expo Go on another network; also required to test auth email links
npm run android      # / npm run ios / npm run web
npm run lint         # expo lint (flat config)
npm run typecheck    # tsc --noEmit, strict
npm test             # Jest + jest-expo, pure contracts in src/lib/__tests__
npx expo-doctor      # dependency/config health
```

Verification = `npm test` + `npm run typecheck` + `npm run lint`, then Expo Go on a real
device for UI or lifecycle work. Expo Web is not a substitute for native runtime.

## Read before you change an area

| If the task touches… | Read first |
|---|---|
| Active workout, set editor, progress, charts, calendar, history, achievements, exercise art | `docs/rules/workout.md` |
| Routine editor/builder, exercise picker, weekly plan, routine sync, quality score | `docs/rules/routines.md` |
| Ranks, emblems, rank-up posts, rank points | `docs/rules/ranks.md` |
| Feed, posts, sharing, privacy, reports/blocks, legal texts, content filter | `docs/rules/social.md` |
| Sign-up, profile, goals, settings, password recovery, auth emails, account deletion | `docs/rules/account.md` |
| Screens, components, tokens, motion, GMO mascot, tab bar, navigation | `docs/rules/ui.md` |
| Migrations, RPCs, Edge Functions, anything on the live Supabase project | `docs/rules/supabase.md` |
| What to do next | GitHub Issues (milestone and priority) and `docs/memory/sprint.md` |
| Store release blockers | `docs/store-release.md` |

## Rules that are never broken

- UI strings and code comments are in **Spanish**; keep them that way.
- The database always stores **kg**; convert only for display.
- Rank points and ranks are **awarded by the server**; never send `rank_points` or `current_rank` from the client.
- `app/_layout.tsx` is the only place that decides navigation/auth redirects.
- Raw Supabase calls live only in `src/lib/repos/*`; React Query hooks in `src/lib/queries/*`.
- The Supabase project is **live with real users**: never change it without mirroring the change in the repo
  (`supabase/migrations/`, `supabase/functions/`, `supabase/templates/`) and in `docs/rules/supabase.md`.
- Never put secrets, tokens or keys in code, Markdown or chat. The OpenAI moderation key lives only in Vault.
- Never restore removed features listed in `docs/rules/*` (AI coach, Instagram OAuth UI, scraped exercise photos,
  PagerView tabs, imitation glass tab bar).
- New IDs: `uuidv4()` from `src/lib/ids.ts`. Colors/spacing/radii come from `src/theme/tokens.ts`; dark mode only.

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
  has no entry point for it: templates live in `src/data/routineTemplates.ts`.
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

## Team roles and workflow

Work is split by part of the app, not by "frontend" and "backend". Each part has one specialist who owns its screens,
logic and data access (Claude Code implements them in `.claude/agents/`; other tools can follow the same split):

- **Areas** — workout, progress, routines, social, ranks, account, data, design and control.
- **One assignment, one goal, one owner.** Work that crosses parts is split. Two agents never edit the same file at once.
- **Acceptance points** — the user's request becomes a numbered list that is checked point by point at the end.
- **Council** — the specialists of each affected area review the finished change, answer each other's findings and give
  one verdict; a final council checks the areas together. Reviewers never edit.

Areas and flow: `.claude/skills/gmo-team-workflow/SKILL.md`. Council: `.claude/skills/gmo-council/SKILL.md`, with the rounds of `.claude/skills/council/SKILL.md`
(plain Markdown, tool-agnostic).

## Issues, branches and releases

- **Work lives in GitHub Issues.** Every bug, feature or blocker is an issue with labels: type
  (`bug`, `feature`, `chore`), priority (`P0` production/data/privacy, `P1` blocks release or users,
  `P2` nice to have), area (`area:workout`, `area:routines`, `area:ranks`, `area:social`,
  `area:account`, `area:ui`, `area:supabase`, `area:release`) and `bloqueado-usuario` when only the
  user can do it. Release scope uses milestones (`v0.1.0 – prueba en tiendas`).
- Read them with `gh issue list` or `gh api repos/jox7z/Gmo-training-app/issues`.
- Pull requests use `.github/pull_request_template.md` and say `Closes #<n>`.

- `main` is the real app. Never commit to it directly; changes arrive through a pull request (squash merge).
- One short-lived branch per task, named `type/short-description`: `feat/`, `fix/`, `chore/`, `docs/`
  (for example `feat/ejercicios-personalizados`, `fix/recuperar-contrasena`). Delete it after merging.
- No branches per sprint: the sprint lives in `docs/memory/sprint.md`.
- Releases are tags on `main` (`v0.1.0`, `v0.2.0`…). Closed or merged branches are deleted: GitHub keeps
  each pull request's last commit (`refs/pull/<n>/head`) and offers "Restore branch".
- Every pull request must pass the CI gate (`.github/workflows/ci.yml`: test, typecheck, lint).

## Definition of done

- The change is complete, not a stub; unrelated work is preserved.
- `npm test`, `npm run typecheck` and `npm run lint` pass; anything that could not run is stated.
- UI/lifecycle work is checked on a device (or listed as pending for the user).
- `docs/memory/checklist.md` gets a dated entry with evidence and remaining risk;
  `docs/memory/sprint.md` is updated; affected `docs/rules/*` are updated in the same change.
- Never claim device behavior, store compliance or live changes without evidence.
