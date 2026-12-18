# CLAUDE.md

@AGENTS.md

## Claude Code specifics

Everything above (imported from `AGENTS.md`) applies. This section adds Claude-only tooling.

### Agents (`.claude/agents/`)

- `scrum-master` — next step, owner and handoff; edits only `docs/memory/sprint.md`.
- `gmo-visual-director` — read-only visual brief and allowlist.
- `react-native-ui-engineer` — presentation-only implementation; theme values only inside its allowlist.
- `motion-performance-engineer` — Reanimated, gestures, haptics, Reduce Motion.
- `supabase-fullstack-engineer` — domain, auth, stores, repos, `app/_layout.tsx` gating, Storage, RLS,
  RPCs, Edge Functions, migrations and Auth config. **Every change to the live Supabase project goes
  through this agent.** It has the Supabase MCP tools and a Management API token (`api.supabase.com`).
- `test-engineer` — failing test first; contract tests in `src/lib/__tests__`.
- `release-engineer` — EAS, app config, permissions, store metadata, `docs/store-release.md`.
- `build-verify`, `code-quality-reviewer`, `mobile-visual-qa`, `react-native-performance-auditor`,
  `codebase-explorer` — gates and read-only help.

Flow and handoff format: `.claude/skills/gmo-team-workflow/SKILL.md`. Delegated prompts start with
`CAVEMAN` (`.claude/skills/caveman/SKILL.md`): action-first, strict ownership, no filler.

### Skills (`.claude/skills/<name>/SKILL.md`)

Loaded on demand by description. `gmo-rules-*` skills point to the matching `docs/rules/*.md`;
the design/motion/QA skills hold visual contracts. Visual agents read the relevant `gmo-*`,
`mobile-visual-*` and `react-native-performance` skills before working.
Visual agents may render existing hooks/selectors but never change data contracts or forbidden
paths without a handoff to `supabase-fullstack-engineer`; rank IDs, thresholds and progression
semantics are domain-owned even when they live in `src/theme/tokens.ts`.

### Commands (`.claude/commands/`)

- `/siguiente` — ask the scrum master for the next step; waits for approval.
- `/verificar` — run the automated gate and report.
- `/probar-movil` — steps to test the current change on a phone with Expo Go.

### Keeping instructions healthy

- Shared facts go in `AGENTS.md` or `docs/rules/*`, never only here, so other AI tools see them too.
- Add a rule when the same correction is needed twice; delete rules about removed features.
