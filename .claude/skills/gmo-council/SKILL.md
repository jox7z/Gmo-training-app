---
name: gmo-council
description: Council review for GMO changes. Every specialist of an affected area reviews the finished work, answers the others' findings and votes; then a final council checks the areas together. Use after implementation and before calling any app change done.
---

# GMO council

The main session convenes the council, passes the messages between members and keeps the record.
Subagents do not call each other.

## Seats

`requirements-verifier` sits on every council. The chair speaks for the area in the final council.

| Area | Chair | Members | Guests |
|---|---|---|---|
| entreno | `workout-session-engineer` | `workout-rest-engineer`, `workout-save-engineer`, `exercise-catalog-engineer` | `routine-sync-engineer` if saved data changes |
| progreso | `strength-progress-engineer` | `training-calendar-engineer`, `body-weight-engineer`, `streak-achievement-engineer` | `workout-save-engineer` if history is read differently |
| rutinas | `routine-editor-engineer` | `weekly-plan-engineer`, `routine-quality-engineer`, `routine-sync-engineer` | `workout-session-engineer` if starting a workout changes |
| social | `feed-engineer` | `publish-engineer`, `community-event-engineer`, `people-notification-engineer`, `moderation-engineer` | `database-security-reviewer` if visibility changes |
| rangos | `rank-engineer` | `league-engineer`, `streak-achievement-engineer` | `database-engineer` if points or thresholds change |
| cuenta | `onboarding-navigation-engineer` | `auth-access-engineer`, `profile-settings-engineer`, `privacy-legal-engineer` | `database-security-reviewer` if personal data changes |
| datos | `database-engineer` | `edge-function-engineer`, `database-security-reviewer` | the specialist whose feature uses the change |
| diseño | `gmo-visual-director` | `design-system-engineer`, `gmo-mascot-engineer`, `motion-performance-engineer`, `mobile-visual-qa`, `accessibility-reviewer`, `react-native-performance-auditor` | the specialist who owns the screen |

- Any visible change convenes **diseño** as well as its own area. Any SQL, RPC, function or Auth change convenes **datos**.
- Whoever wrote the change answers questions but does not vote on it and does not chair. If the chair wrote it,
  the first member listed who did not write it chairs.
- Tooling or documentation changes that do not touch the app need no council.

## Before the council

1. `build-verify` has passed. A failing gate goes back to the owner first.
2. Prepare one packet for everybody: the user's literal request, the numbered acceptance points, the gate result,
   screenshots if any, and the full diff including new files, saved to a file outside the repository
   (some members have no shell).
3. Record `git status --short`. It must be identical after the council.

## Round 1 — independent review

Start all members in parallel. Each works alone, reads the code around the diff and reviews with its own lens
("In council" in its agent file). Nobody edits, runs migrations or changes any environment.

```text
member:
vote: APRUEBO | CAMBIOS | NO ME AFECTA
points: <n> CUMPLE | NO CUMPLE | SIN VERIFICAR — evidence
findings: <severity> file:line — problem, concrete case, fix, owner
not_checked:
```

Severity: **bloquea** (request not met, wrong result, data loss, privacy, broken use) or **mejora** (everything else).

## Round 2 — cross-examination

Send every member all the round 1 findings. Each answers every finding with `CONFIRMO`, `REFUTO` or
`FUERA DE MI ÁREA`, with evidence, and adds what the others missed. Agreement without evidence does not count.

## Verdict

The chair writes one verdict: points met, confirmed blockers with owner, refuted findings with the reason,
improvements and what stays unverified.

- Approved only when no confirmed blocker remains and `requirements-verifier` marks no point `NO CUMPLE`.
- Votes do not override evidence: one proven blocker stops the change.
- A privacy, security or data-loss finding from `database-security-reviewer` or `privacy-legal-engineer` is dropped
  only with proof that it cannot happen.
- Blockers return to their owner, one assignment each. Then repeat the gate and convene again those who
  found them, `requirements-verifier` and anyone whose files changed.
- After two failed cycles, or when members disagree about what the user wants, stop and ask the user one question.

## Final council

When more than one area met: one chair per area, `code-quality-reviewer` and `requirements-verifier`, using the same
two rounds. It looks only at the seams: contracts between areas, contradictory behavior and the whole request.
`code-quality-reviewer` chairs and is the only one who writes the final verdict.

## Report to the user

In Spanish: each requested point with its state, what the council found and corrected, disagreements that remain and
what only the user can check. Never present `SIN VERIFICAR` as done.
