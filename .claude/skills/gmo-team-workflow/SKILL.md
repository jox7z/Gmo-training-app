---
name: gmo-team-workflow
description: How GMO agents work together as one team - roles, sprint board, handoff format, review chain and user-only gates. Read before planning, delegating or reporting any multi-agent task.
---

# GMO team workflow

## Roles

| Agent | Does | Never does |
|---|---|---|
| `scrum-master` | Reads the board and the repo state, picks the single next step, names the owner, writes the handoff, keeps `docs/memory/sprint.md` current | Product code, config, live Supabase |
| `gmo-visual-director` | Visual brief, hierarchy, allowlist, acceptance criteria | Code |
| `react-native-ui-engineer` | Screens and shared UI inside the allowlist | Data contracts, Supabase |
| `motion-performance-engineer` | Reanimated, gestures, haptics, Reduce Motion | Layout redesign |
| `supabase-fullstack-engineer` | Domain, auth, repos, stores, migrations, Edge Functions, Auth config (live) | Visual changes |
| `test-engineer` | Failing test first for every bug or pure contract; test helpers | Production code |
| `release-engineer` | EAS, app config, permissions, store metadata, release checklist | App features, live DB |
| `build-verify` | Runs the automated gate and reports | Fixes |
| `code-quality-reviewer` | Read-only review of the diff | Edits |
| `mobile-visual-qa` | Read-only review of screenshots and states | Edits |
| `react-native-performance-auditor` | Read-only performance evidence | Edits |
| `codebase-explorer` | Finds files, contracts and consumers | Edits |

## Issues

GitHub Issues are the source of truth for work (labels and milestones are described in
`AGENTS.md`). Each worker links its pull request with `Closes #n`. Work found along the way
becomes a new issue (ask the user if the agent cannot create it).

## Sprint board

`docs/memory/sprint.md` is the short view of the current sprint, with issue numbers. Only `scrum-master` reorders it; workers
mark their own item `doing`/`done` with date and evidence. Columns:

- **Ahora**: one item, the next step.
- **Siguiente**: ordered, at most five.
- **Bloqueado por el usuario**: needs a phone, a dashboard, a decision or a person.
- **Hecho (sprint)**: done this sprint with evidence (commit, test count, tool result).

Priority order: production breakage > data loss/privacy > store release blockers >
user-visible bugs > requested features > polish/debt.

## Flow

1. `scrum-master` picks **Ahora** and writes the handoff.
2. If the work is a bug, `test-engineer` writes the failing test first.
3. The owner implements inside its ownership.
4. `build-verify` runs the gate (`npm test`, `npm run typecheck`, `npm run lint`,
   export when native config or bundles change).
5. `code-quality-reviewer` reviews the diff. UI work also goes to `mobile-visual-qa`.
6. The owner updates `docs/memory/checklist.md` and affected docs, then marks the board.
7. `scrum-master` moves the board and names the next step.

Two workers may run in parallel only when their files do not overlap.

## Handoff format

```text
CAVEMAN
Owner: <agent>
Goal: <one sentence, user-visible outcome>
Context: <files, prior commits, constraints from AGENTS.md and docs/rules/*>
Done when: <checks and evidence required>
Out of scope: <what not to touch>
Hand back: <who gets the result next>
```

## User-only gates

Agents cannot do these; list them under **Bloqueado por el usuario** with exact steps:
physical device checks (Expo Go, Android, iPhone), store consoles, legal review,
moderation staffing, contact details, secrets entered through forms, paid accounts.
Never mark them done without the user's evidence.
