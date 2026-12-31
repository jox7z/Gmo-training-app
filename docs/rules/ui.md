# UI, brand, mascot and navigation

Read this before changing screens, components, theme tokens, motion, the GMO mascot, idle peek, tab bar and navigation between tabs. Rules are binding; the code is authoritative when they disagree, and then this file must be fixed.

- **Brand identity:** `assets/icon.png` is the single runtime source for app icon,
  splash and adaptive icon. The only in-app mascot is
  `src/components/GmoCharacter.tsx`. Do not fork per-screen copies.
- **GMO animado:** `src/components/GmoCharacter.tsx` draws GMO in SVG pieces moved by
  native transforms; choreography, lines and arm sizes are pure data in
  `src/lib/gmoScenes.ts`. Scenes `record`, `end`, `rankup` and `gains` play once per
  mount and hold their final pose; never loop them or animate SVG props. Only Inicio (`homeLoop`, `sleepLoop`, `egoLoop`) and the
  auth posters loop: GMO breathes, blinks and changes pose. Every pose there ends where it began so `loopStart` repeats
  without a jump, and nothing may stay still for more than 1.5 s (tested). One shared clock drives every
  piece (`valueAt`), so dropped frames cannot desync limbs. Arms stay behind the body;
  only the right forearm passes in front while eating the scoop. Arms grow with `streakWeeks`
  (4/8/12). Lines are cocky but kind: no body or weight jokes, no rest advice, no
  promised results. The summary scene waits (`play`) until achievement modals close.
  Empty states use `MascotState`, where GMO waves once (`hello`). The static webp is gone.
- **Palette, "Crema manda" (chosen by the user, contrast and stray hex tested in `palette.test.ts`):**
  one job per color. Cream `colors.action` fills buttons and whatever is selected (chips, checkboxes), always
  with `colors.ink` on top (`tone="ink"`). Orange `colors.primary` is the only accent: key word, progress, today,
  links; never a button. Backgrounds are black plus three cool charcoals (`colors.bg`). GMO keeps his own red
  (`colors.ember[500]`), used nowhere else in the UI. Green means "correct", pink-red means error or delete,
  gold means record or medal, and each rank keeps its color. The role of a muscle in an exercise uses
  `colors.muscleRole`, never cream. Intensity (muscle maps, calendars) uses
  `colors.heat`. Blue, lime and amber are retired. Olympic plate colors stay real because they carry meaning.
- **Poster look ("Cartel", chosen by the user):** Inicio and the active set use a full-bleed flat
  `colors.bg.card` field (no gradient or glow) with cream ink, one headline fragment in orange, `PosterButton`
  pills and round controls. This is the only exception to the square radii; do not spread it to lists, forms
  or reading screens.
- **Flat tab look (approved 2026-12-23 so the five tabs match):** Comunidad, Ejercicio, Progreso and Perfil open with
  `PosterTitle` (two inks), use `TextTabs` for views and `SectionTitle` + `FlatRow` for content on black with fine
  lines: no cards, no icon tiles, one `PosterButton` at most. Before adding a card or shortcut button to a tab, try a
  row. GMO is big only on Inicio.
- **Inicio (`app/(tabs)/index.tsx`):** first is the user's day. `src/lib/homeToday.ts` (tested) decides
  headline, detail, button and week dots; no copy lives in the screen. Users name
  days freely, so `dayFocus` reads the real exercises: the detail lists the muscles and a vague name
  ("Día 1", "B") is replaced by them in the headline; any other name is respected. GMO plays `homeLoop` (double biceps,
  then a scoop: both requested by the user) only while the tab is focused; Reduce Motion shows the final
  `gains` pose. The strip over the status bar matches the field while scrolling.
- **Typeface:** headlines and numbers use Unbounded (`displayFont`, 700/900), applied only by `Text` for
  `display`, `title`, `headline`, `metric`, `timer` and `metricLg` (or `display`). Never set `fontWeight`
  next to it (fake bold) and size it about 20 % below the system font: it is much wider. Body text stays
  on the system font. `app/_layout.tsx` waits at most 3 s for it, then falls back.
- **Auth screens (login, sign-up, recovery):** all use `AuthPoster` (`src/components/auth/`): the home's flat
  field with a two-ink headline (accent on its own line), GMO's line and GMO cropped by the form's edge. With
  the keyboard open the headline folds and GMO peeks. He closes his eyes (`noLook`, via `useGmoLooksAway`)
  while a password field has focus; on "¿La olvidaste?" he plays cocky with the smug face looking aside (`COCKY` in `egoLoop`, only there; the user rejected a mirror and a redrawn face); he never reacts to errors (`AuthNotice`). No autofocus on entry, so the
  poster is seen first. The code uses `CodeInput` (one cell per digit, one transparent field). Never put
  `letterSpacing` on a `TextInput`: iOS recycles the native view and leaks it into the next screen.
- **GMO moments (user request 2026-12-31: as present as Duolingo's owl, never uncomfortable):** he shows up between tasks and as a
  reward, never while someone types, reads a list, waits for the clock or uses a menu. The four moments: Inicio, where his mood
  follows the day (`homeMood`: asleep on rest days, cocky when done); 2.2 s after the last set of an exercise in `guided`
  (`ExerciseDone`: a tap skips it, the rest already runs, not after the last exercise nor together with a record); the summary, big, with his
  line and the figures; and `StreakMilestone` at 4, 8 and 12 weeks, before the summary, which then skips the streak achievement.
  `useGmoPreference` (Configuración, this phone only) turns him off during workouts; the end and the rest of the app stay.
  Also: auth posters, summary scenes (`rankup` > weekly goal > `tank` > `end`, via `summaryHero`), "Tus brazos de GMO" in Logros
  (`GmoGainsPanel`, static until tapped), onboarding `welcome` and `final`, the ranking info sheet (static), empty exercise
  history and the league view. Never use guilt for missed days.
- **GMO guardrails (binding):** one GMO per screen (the transient idle peek is the only overlay);
  he reacts only to confirmed facts; no GMO in errors, offline, no-results, moderation or legal
  screens; static on reading screens; no haptics of his own; when a streak breaks the arms drop
  silently (no message). His line is visible text and `accessibilityLabel` "GMO dice: …", without
  its own live region. Frequencies: `rankup` only on a real promotion (server points settled; no
  scene switch after the 15 s timeout), `gains` at most 3 times per streak (4/8/12 weeks), the
  weekly-goal line once per week.
- **GMO accessories (#53):** pieces are SVG in `GmoCharacter` (prop `accessories`, default none) that
  ride the same native transforms as the part they attach to. `accessoriesForRank`
  (`src/lib/gmoAccessories.ts`) decides: only the 3 most recently unlocked, always including the
  current rank's (bronze sweatband, silver wristbands, gold chain, platinum sunglasses on the
  forehead, diamond antenna gem, elite gloves, titan belt, olympus cape); rookie has none. Resolve
  the rank with `resolveUserRank` first (`legend` → `olympus`).
- **GMO tap reactions (#53):** `TAP_REACTIONS` plus the hidden `tapSecret` (5 rapid taps) in
  `gmoScenes.ts`, each ≤1.6 s and ending in the neutral pose. They play only on a user tap, never
  automatically; pick with `pickTapReaction` (never repeats the previous one). Still one GMO per
  screen. Under Reduce Motion GMO shows the final (neutral) pose.
- **GMO's tank top (user request 2026-12-30):** black and gold, straps from his shoulders, "GMO GYM" with our own drawing
  (never Gold's Gym's logo or name), too long and crumpled on the floor. Scene `tank` (workout summary, one of every five
  workouts via `wearsTankAt`, never over an achievement) and the tap reaction `tapTank`. The cloth lags behind his tilt with a spring; it
  hides chain, belt and cape. The lettering is outlined: do not load a font inside the SVG.
- **GMO wiring (#53):** the current user's GMO wears them everywhere it is wired through
  `useGmoAccessories` (`src/components/useGmoAccessories.ts`): record line, summary hero, empty
  states and idle peek; Logros passes `rank` as a prop. Onboarding (rookie) and other people never
  get them. Tapping is only wired in the Logros panel ("Toca a GMO"), which lists what GMO wears;
  5 taps within 2 s play `tapSecret`; under Reduce Motion a `GMO_LINES.tap` line replaces the
  animation.
- **Idle GMO:** `IdleGmo` wraps the main tabs and makes GMO peek from alternating sides
  after 20 s without touches: one eye and a waving arm, leaning from the edge, never the full face, legs or shadow. Policy lives in `src/lib/gmoPeek.ts` (5 min cooldown, 3 per
  session). It observes touches without consuming them and stays silent with a screen
  reader, open keyboard, background app or any screen covering the tabs (workouts).
- **No little squares (user request 2026-12-31):** a box means that something is typed or ticked there (kg/reps cells, checkboxes,
  calendar cells) or holds a photo. Icons go bare and a bit larger, exercise lists lead with the drawing and never a numbered tile,
  and states are plain text (`Badge` has no background) in sentence case. Achievement levels are one bar in segments.
  Before adding a `backgroundColor` behind an icon, a number or a label, don't.
- **Section surfaces:** informational panels use `Card variant="section"`: it only groups, with no
  background, lines or side padding. `raised` remains for compact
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
- **Reduce Motion:** active-workout phase/rest-mascot/summary motion,
  repeating PR effects resolve to static state and
  stop stale animations. Set splashes, rotating rest phrases and pulsing progress
  are retired.
- **Edit profile** opens static: no staggered entrances (user decision 2026-12-25).
- **Sheet focus:** new `Sheet` call sites provide `returnFocusTarget` when opened
  from a concrete control. Use `initialFocusRef` when its title is not the best
  first screen-reader target.
- All UI colors/spacing/radii/ranks come from `src/theme/tokens.ts`; reusable UI
  primitives are in `src/components/ui/`. The app is dark-mode only.
- Surfaces use the almost-square radius tokens (2–4 px). Reserve `radius.full`
  for genuine circles such as avatars, dots, rings and circular indicators.
- **Press feedback:** use `src/components/ui/PressableScale.tsx` (Reanimated spring
  scale + optional haptic) instead of bare `Pressable` for tappable cards/icons.
  `Button` has its own built-in effect — don't wrap it. Routine-editor lists do not
  animate in or when changing session (user decision 2026-12-26); never put `entering`/`layout` on FlashList items (recycler crash).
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
