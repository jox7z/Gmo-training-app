# CLAUDE.md

@AGENTS.md

## Claude Code specifics

Everything above (imported from `AGENTS.md`) applies. This section adds Claude-only tooling.

### Agents (`.claude/agents/`)

- One specialist per part of the app, grouped in areas: entreno, progreso, rutinas, social, rangos, cuenta, datos,
  diseño and control. Table and flow: `.claude/skills/gmo-team-workflow/SKILL.md`; exact files: "Owns" in each agent.
- Never give one agent work from several parts: split it, one goal and one owner per assignment.
- Every app change ends in the council of each affected area, then the final council if there are several:
  `.claude/skills/gmo-council/SKILL.md` (seats, blockers) with the rounds of the published `council` skill.
  The main session convenes it; `requirements-verifier` always sits on it.
- **Live Supabase changes** go only through `database-engineer` (SQL, Auth config) and `edge-function-engineer`
  (functions), with the user's explicit approval for each change.
- The user prefers precision over token savings.

Delegated prompts start with `CAVEMAN` (`.claude/skills/caveman/SKILL.md`): action-first, strict ownership, no filler.

### Skills (`.claude/skills/<name>/SKILL.md`)

Loaded on demand by description. `gmo-rules-*` skills point to the matching `docs/rules/*.md`;
the design/motion/QA skills hold visual contracts. Visual agents read the relevant `gmo-*`,
`mobile-visual-*` and `react-native-performance` skills before working.
Seven skills come from GitHub (`council`, `improve-prompt`, `supabase`, `supabase-postgres-best-practices`,
`callstack-react-native-best-practices`, `swm-animations-gestures`, `eas-app-stores`): fixed version in their `ORIGIN.md`. GMO rules win over them.
Rank IDs, thresholds and progression semantics belong to `rank-engineer` even when they live in `src/theme/tokens.ts`.

### Commands (`.claude/commands/`)

- `/mejorar` — rewrite a rough request as clear acceptance points; waits for approval.
- `/siguiente` — ask the scrum master for the next step; waits for approval.
- `/consejo` — convene the council of each affected area on the current change.
- `/verificar` — run the automated gate and report.
- `/probar-movil` — steps to test the current change on a phone with Expo Go.

### Keeping instructions healthy

- Shared facts go in `AGENTS.md` or `docs/rules/*`, never only here, so other AI tools see them too.
- Add a rule when the same correction is needed twice; delete rules about removed features.
