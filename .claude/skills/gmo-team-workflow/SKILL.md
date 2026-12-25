---
name: gmo-team-workflow
description: How GMO agents work together as one team - areas, specialists, handoff format, councils, sprint board and user-only gates. Read before planning, delegating or reporting any multi-agent task.
---

# GMO team workflow

Precision comes first; token cost is not a reason to merge assignments or skip a review.

## Areas

Each specialist owns one part end to end. The exact files are under "Owns" in `.claude/agents/<name>.md`;
every app file has one owner.

| Area | Specialists |
|---|---|
| entreno | `workout-session-engineer`, `workout-rest-engineer`, `workout-save-engineer`, `exercise-catalog-engineer` |
| progreso | `training-calendar-engineer`, `strength-progress-engineer`, `body-weight-engineer`, `streak-achievement-engineer` |
| rutinas | `routine-editor-engineer`, `weekly-plan-engineer`, `routine-quality-engineer`, `routine-sync-engineer` |
| social | `feed-engineer`, `publish-engineer`, `community-event-engineer`, `people-notification-engineer`, `moderation-engineer` |
| rangos | `rank-engineer`, `league-engineer` |
| cuenta | `auth-access-engineer`, `onboarding-navigation-engineer`, `profile-settings-engineer`, `privacy-legal-engineer` |
| datos | `database-engineer`, `edge-function-engineer`, `database-security-reviewer` (read-only) |
| diseño | `gmo-visual-director` (read-only), `design-system-engineer`, `gmo-mascot-engineer`, `motion-performance-engineer`, `mobile-visual-qa` (read-only), `accessibility-reviewer` (read-only), `react-native-performance-auditor` (read-only) |
| control | `scrum-master`, `codebase-explorer`, `test-engineer`, `build-verify`, `requirements-verifier`, `code-quality-reviewer`, `release-engineer` |

## Flow

1. **Request.** The main session turns the user's words into numbered, checkable acceptance points. A real doubt
   about what the user wants is asked now, not guessed. When the user writes `/mejorar`, the points come from
   `.claude/skills/improve-prompt/SKILL.md`, once the user has accepted them.
2. **Split.** One assignment = one goal, one owner. Work that crosses parts becomes several assignments, ordered by
   dependency: data, then logic, then screen, then motion.
3. **Direction.** New or redesigned screens get a brief from `gmo-visual-director`.
4. **Test.** For a bug, `test-engineer` writes the failing test first.
5. **Build.** Each owner edits only its files. Owners run in parallel only when files and contracts do not overlap.
6. **Gate.** `build-verify` runs `npm test`, `npm run typecheck` and `npm run lint`, plus export when native config or
   bundles change.
7. **Council.** Each affected area meets, then the final council if there is more than one:
   `.claude/skills/gmo-council/SKILL.md` (seats and blocking rules) on top of `.claude/skills/council/SKILL.md` (rounds).
8. **Close.** The main session updates `docs/memory/checklist.md`, affected `docs/rules/*` and the board, and reports
   point by point.

## Published skills

Copied from GitHub at a fixed commit; origin, licence and changes are in the `ORIGIN.md` of each folder.
They complete the GMO rules and never replace them: when they disagree, `docs/rules/*` and the `gmo-*` skills win.

| Skill | Who reads it |
|---|---|
| `council` | the main session, for the rounds |
| `improve-prompt` | the main session, with `/mejorar` |
| `supabase` | database, security and Edge Function specialists |
| `supabase-postgres-best-practices` | database, security, routine sync and workout save |
| `callstack-react-native-best-practices` | performance, motion, feed and release |
| `swm-animations-gestures` | motion, mascot, rest, workout save, design system, feed and performance |
| `eas-app-stores` | release |

## Ownership

- New files belong to the specialist whose part they serve; add them to its "Owns" list in the same change.
- When a file moves or is deleted, update the list too.
- To change a file you do not own, stop and return:

```text
boundary:
behavior:
affected_contracts:
data_or_privacy_risk:
required_owner:
work_blocked:
```

- Only `database-engineer` applies SQL or Auth changes, and only `edge-function-engineer` deploys functions. Test
  project first; live only with the user's explicit approval for that change.

## Handoff format

```text
CAVEMAN
Owner: <agent>
Goal: <one sentence, user-visible outcome>
User said: <literal words that apply>
Acceptance: <numbered points covered>
Context: <files, contracts, earlier decisions, docs/rules/*>
Done when: <checks and evidence required>
Out of scope: <what not to touch>
Hand back: <who gets the result next>
```

## Issues and board

GitHub Issues are the source of truth for work (labels and milestones in `AGENTS.md`). Pull requests say
`Closes #n`. Work found along the way becomes a new issue (ask the user if the agent cannot create it).

`docs/memory/sprint.md` is the short view. Only `scrum-master` reorders it; the main session records finished items
with date and evidence. Columns: **Ahora** (one item), **Siguiente** (at most five, ordered), **Bloqueado por el
usuario** and **Hecho (sprint)**.

Priority: production breakage > data loss/privacy > store release blockers > user-visible bugs > requested
features > polish/debt.

## User-only gates

Agents cannot do these; list them under **Bloqueado por el usuario** with exact steps:
physical device checks (Expo Go, Android, iPhone), store consoles, legal review,
moderation staffing, contact details, secrets entered through forms, paid accounts.
Never mark them done without the user's evidence.
