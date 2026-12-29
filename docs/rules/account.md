# Account and auth

Read this before changing sign-up, profile, goals, settings, password recovery, auth emails, Instagram field and account deletion. Rules are binding; the code is authoritative when they disagree, and then this file must be fixed.

- **Own profile contract:** live hides body/settings columns of `profiles` from direct
  SELECT. Read the own profile only through `get_my_profile()` and write it with
  `updateProfile` (plain `update`; `upsert` fails with 42501 because ON CONFLICT reads
  through EXCLUDED). Never select those columns or loosen the grants. `complete_signup`
  requires `birth_date` (18+, `src/lib/birthDate.ts`) and an explicit, unchecked-by-default
  health consent. Changing `HEALTH_DATA_CONSENT_TEXT` in `src/lib/legal.ts` requires
  a new `HEALTH_DATA_CONSENT_VERSION`. Parse signup body weight through
  `parseBodyWeightInput`; unit changes persist remotely because the remote profile
  replaces local state on startup.
- **Profile goals:** live `profiles.goals` stores the ordered selection and mirrors
  `goals[0]` into legacy `goal`. `secondaryGoals` are the remaining unique
  priorities and do not merge training prescriptions. `complete_signup` accepts
  `goals text[]`. Custom onboarding
  enters the editor with `origin=onboarding` and returns explicitly to the requested
  Routines tab instead of relying on `router.back()` after `replace`.
- **Settings honesty:** workout privacy is valid only with migration `0052` and full
  RLS/RPC enforcement. The only notification is the local end-of-rest alert (`docs/rules/workout.md`);
  push notifications stay absent until native delivery and contextual permission exist.
- **Password recovery is code-first (#42):** `forgot-password` sends the email and
  opens `/auth/check-email?purpose=reset&email=…`, where the user types the 6-digit
  code (`mailer_otp_length = 6`, `mailer_otp_exp = 3600`). `normalizeOtpCode` /
  `sanitizeOtpInput` (`src/lib/auth/otpCode.ts`) clean it and `verifyRecoveryCode`
  (`src/lib/auth`) calls `verifyOtp({ type: 'recovery' })`, which emits
  `PASSWORD_RECOVERY` and stores the temporary session; the screen then replaces to
  `/auth/reset-password`. `inPasswordRecovery` in `app/_layout.tsx` covers both
  `check-email` and `reset-password`, so that session is never bounced to tabs. The
  code works on any device (email opened on a PC) and in Expo Go without a tunnel.
  Keep `OTP_CODE_LENGTH` equal to the live `mailer_otp_length`. New emails carry no
  link; the deep link below only serves emails already sent.
- **Auth links (password recovery fallback, email confirmation):** the Supabase client keeps
  `detectSessionInUrl: false`; `app/_layout.tsx` reads incoming URLs with `expo-linking`
  and `applyAuthCallbackUrl` (`src/lib/auth`) stores the session from the fragment
  tokens or PKCE code, parsed only by `parseAuthCallbackUrl` (`auth/callbackUrl.ts`).
  `type=recovery` opens `/auth/reset-password`; expired or invalid links return to
  `/auth/forgot-password?error=…`. Supabase Auth allows `gmo://**` and, only while testing,
  `exp://*.exp.direct/--/**`; it rejects `exp://` URLs with an IP host, so recovery in
  Expo Go needs `npm run tunnel`. Rejected redirects fall back to the Site URL (`gmo://`).
- **Auth emails:** sent through the project's own SMTP (`smtp.gmail.com`, dedicated GMO Gmail account, 30/h;
  move to Resend with a domain, #43). The password lives only in Supabase. The recovery email is
  `supabase/templates/recovery.html` (subject `Tu código de GMO`), applied through the Management API
  (`mailer_subjects_recovery`, `mailer_templates_recovery_content`). Chosen by the user: minimal, no GMO, no
  images and no link; `{{ .Token }}` must stay, exactly once, so recovery is by code only. Edit the repo
  template and re-apply; never edit only the dashboard copy. The Edge Function `email-assets` stays only
  because emails already sent load GMO from it.
- **Instagram:** the OAuth linking/verification flow was retired from the client —
  only the manual, unverified `instagram_username` field remains (edited in
  `app/profile/edit.tsx`, displayed/opened via `openInstagram` from `src/lib/linking.ts`).
  `profiles.instagram_verified`/`instagram_user_id` still exist in the DB and the
  trigger `protect_instagram_verification` (migration 0039) still blocks any client
  write to them (it auto-degrades to unverified when `instagram_username` changes).
  Never add these columns to `toDb()` in `src/lib/repos/profile.ts`. The
  `instagramVerified` field may linger in types/mappings for existing data, but no UI
  shows a verified badge anymore.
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
  `src/lib/downloadUserData.ts`: with Supabase and a real session it calls RPC
  `export_my_data()` through `fetchServerDataExport` (`src/lib/repos/dataExport.ts`) and adds
  the device-only achievements under `device.achievements` (`source: 'server'`); offline or on
  RPC failure it falls back to the local-store export marked `source: 'device'` with `aviso`.
  Shared via `Share.share`, title `userDataExportFileName()`. Live is format_version 2
  (`20261221234254_0059_complete_data_export.sql`): account, profile, workouts with sets and
  photos, body measurements, routines with days/exercises, custom exercises, posts, comments,
  reactions, weekly stats, streak, rank history, rank point awards, follows, blocks, reports
  made, communities created/memberships, events created/participations/comments and
  notifications. When a new table stores user data, add it to
  `export_my_data()` and to the privacy policy in the same change.
- **Health consent:** live `complete_signup` and `record_health_data_consent` accept any
  version matching `private.consent_version` (`^[A-Za-z0-9 ()._+-]{1,60}$`, no allowlist),
  so bumping `HEALTH_DATA_CONSENT_VERSION` needs no server change. Current version
  `2026-12-21` names body fat, muscle and water percentages and measurement notes. There is
  no re-consent flow: existing users keep the version they accepted.
