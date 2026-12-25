# Social, privacy and moderation

Read this before changing feed, posts, workout sharing, profiles seen by others, privacy, reports/blocks, legal texts and the content filter. Rules are binding; the code is authoritative when they disagree, and then this file must be fixed.

- **Where posts live:** the feed is `src/components/feed/SocialFeed.tsx`, first section (`Publicaciones`) of
  Comunidad (`app/(tabs)/gmup.tsx`). Inicio only previews up to 3 posts from other people and links there;
  never move the composer line or the full feed back to Inicio.
- **Comunidad (harmonised layout, approved 2026-12-23):** `PosterTitle` "Tu gente." with Search and "+", and three
  `TextTabs`: Publicaciones, Liga, Grupos. There is no Explorar view; full lists are their own screens
  (`/communities`, `/events`, `/ranking`). `GroupsView` shows up to 4 rows each of your groups, upcoming events and
  people to follow; loading, error and empty take one line. The "+" sheet owns every way to publish or create.
  The line under the title comes from `peopleTodayText` and only names people whose posts are in the feed.
  Say "grupo" in the UI for a `community`; "Comunidad" is only the tab. Never show raw server errors in the feed.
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
- **Saving and publishing a workout:** finishing stores the session first, then the `save` phase shows
  `SaveWorkoutForm` ("Guardar entreno": prefilled name, facts, description, visibility, photo) and only
  after it the summary with GMO and points. `/publish?mode=workout` reuses the same form. "Ahora no" keeps
  the workout unpublished; leaving never loses it. The three visibilities are active because
  live RPCs and RLS filter through `can_view_post`/`can_view_workout`. Errors go through
  `src/lib/publishError.ts`: never show a raw Postgres message.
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
  background. Main labels are `Inicio · Comunidad · Ejercicio · Progreso · Perfil`;
  internal tab keys remain unchanged.
- **Comment sheets:** posts and events share `src/components/ui/CommentsModal.tsx`. The full-screen container
  avoids the keyboard, never the height-capped sheet (that hid the text box and Send on iPhone); the list shrinks.
- **Post actions:** icon plus count only (`BicepIcon`, comment, share), no text labels,
  separator or separate reaction summary. Accessible names stay complete.
- **Workout post layout:** `WorkoutShareCard` has no boxes, rail or red: title, muted
  muscles, one line of facts (time, sets, work, records) and up to four exercise rows
  with bundled thumbnails. `workoutPostRows` picks the rows and keeps exercises with a
  record visible. Gold is only for records; the author's rank is plain text in the meta line.
- **Personal profile (harmonised layout, approved 2026-12-23):** one FlashList, flat: two-colour name, tappable
  followers/following, photo (opens Edit), bio, two visible buttons
  (Editar perfil, Compartir; never behind a bottom sheet, user decision 2026-12-25), `WeeklyActivityChart` (12 weeks of trained time, past weeks
  orange, current cream), rows for rank (`/profile/my-rank`), Logros, Publicaciones (`/profile/my-posts`) and Ajustes,
  then flat session rows. No cards, other shortcut buttons, tabs or GMO. The calendar is reached from Progreso; tapping the
  streak on Inicio explains the protector. Static routes under `/profile/` that are
  not reserved need a hyphen, which usernames cannot contain. Settings alone owns sign-out.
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
