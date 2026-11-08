---
status: current
task: task-20261107T230812
---

# TODO 全表盤點 11-08 (2) — plan index

**Spec:** [2026-11-08-gate-board-design.md](2026-11-08-gate-board-design.md)

Five groups, no `Modify:` or `Test:` path shared between any two. Each group plan is an ordinary plan with its own Global Constraints, Risks, tasks and Coverage, and its own ledger.

| group | plan file | spec sections | files | interface it exposes | depends on |
|---|---|---|---|---|---|
| A gate | [2026-11-08-patrol2-a-gate.md](2026-11-08-patrol2-a-gate.md) | spec §1, §2, §3; TODO design-13, design-14 | `assets/station/gate-frame.js`, `assets/station/gate-frame.css`, `assets/station/mobile.js`, `assets/station/mobile.css`, `lib/handoff.js`, `lib/stages.js` (ALWAYS block only), `assets/station/focus-page.js`, `docs/90-agent/reference/gate-layout.md`, their own new tests `tests/gate-frame-*.test.js`, `tests/handoff-decision.test.js` | `formatProblem(gate, next, route)` (lib/handoff.js) returns `{at, detail}` for the first failure — a stem with no `，<決定>？` after `project : task`, or an option description past 100 characters (CJK counts one) — else `null`; the station gate page renders every entry of `questions`, and `POST /answer` already takes a map covering every question | none |
| B board | [2026-11-08-patrol2-b-board.md](2026-11-08-patrol2-b-board.md) | spec §4, §5, §6, §7, §8 | `assets/station/board-edit.js`, `assets/station/board-edit.css`, `assets/station/station.css` (the `svg text` rule at :189 only), `lib/board-look.js`, `lib/board.js`, `lib/chartroom/core/*`, `lib/chartroom/geometry/*`, `lib/chartroom/README.md`, `scripts/board.js`, `scripts/station.js` (`state()` at :896-906 only), their own new tests `tests/board-*.test.js`, `tests/chartroom-*.test.js` | `.board` records: node `"to":["<id>",…]` expands to edges on read; node `"lane":"<name>"`; node `"shape":"fork"`; file order kept on write; `node scripts/board.js check <f>` prints `ok: 0 problems` and exits 0 on a valid board | none |
| C skill | [2026-11-08-patrol2-c-skill.md](2026-11-08-patrol2-c-skill.md) | [2026-11-08-skill-slim-detail-design.md](2026-11-08-skill-slim-detail-design.md) `後續 build` | `skills/fankeel/SKILL.md`, `skills/fankeel-survey/SKILL.md` (a source-note paragraph; its `CAPS['fankeel-survey']` raised to the measured size), the `docs/90-agent/reference/*.md` pages the moved text goes to, `tests/skill-size.test.js`, tests anchored on moved lines | `wc -c skills/fankeel/SKILL.md` ≤ the new `CAPS.fankeel` in tests/skill-size.test.js | none |
| D docs and TODO | [2026-11-08-patrol2-d-docs.md](2026-11-08-patrol2-d-docs.md) | TODO station-81, away-5 (to Watch, `if:` a real auto-mode run hits a hard stop), a new TODO: port lib/chartroom back to F:/ymlab/Latex/production/Chartroom | `docs/90-agent/reference/station.md`, `docs/90-agent/todo/station-81.md`, `docs/90-agent/todo/away-5.md`, one new `docs/90-agent/todo/*.md`, a measurement record under `docs/90-agent/reports/` | none | none |
| E suite | [2026-11-08-patrol2-e-suite.md](2026-11-08-patrol2-e-suite.md) | TODO test-19 `剩下的` | the longest test files measured now, split into new files; `docs/90-agent/todo/test-19.md` | none — and E never splits or moves a test file A, B or C lists | after: none at write time; at build, E measures after A, B and C have landed their tests |

build order: A, B, C and D at once; E after A, B and C have landed, because the longest-file measurement must include their new tests.

Out of this round (stay in TODO): 實走一次 worktree land, iPhone 掃配對 QR, 在真的 iPhone 上驗證配對 QR; all Blocked and Watch entries.
