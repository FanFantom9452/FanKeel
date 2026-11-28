---
status: design-intent
task: task-20261127T225042
last_verified: 2026-11-28
---

# PM 視角 station — plan index

**Spec:** [2026-11-28-pm-station-design.md](2026-11-28-pm-station-design.md)
**Planned at:** 631993576
**Mockup:** `.fankeel/build/2026-11-28-pm-station/mockup.html` (data-block names: shell-nav, shell-top, task-filters, task-table, detail-gate, detail-thread, detail-code, detail-spend, phone-shell, gate-actions)

## 共用介面

`stamp` everywhere is the bare `20261127T225042` form; `task-<stamp>` appears only in commit trailers and file names.

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `R` bullet in a spec | A | C | a first-level bullet under a numbered `## <n>.` heading opening `- R<n> <text>`; struck: `- ~~R<n> <text>~~ — <why>`; ids unique per spec |
| `reqsOf` in `lib/plantasks.js` | A | C | `reqsOf(specText) → [{ id: 'R1', text: string, section: '1', struck: boolean }]`, spec order; `[]` when the spec has no `R` bullet |
| `## Coverage` row | A | C | `\| R1 \| <promise text> \| Task 4 \|` or `\| R2 \| <promise text> \| struck — <why> \|`; header `\| R \| promise \| task \|` |
| `coverageOf` in `lib/plantasks.js` | A | C, D | `coverageOf(planText) → [{ id: 'R1' \| null, promise: string, task: number \| null, struck: string \| null }]`; `id` is `null` for an old two-column row |
| `**Covers:**` line | A | C | inside a `## Task N:` body: `**Covers:** R1, R3` or `**Covers:** none — <why>` |
| `coversOf` in `lib/plantasks.js` | A | B, C | `coversOf(taskBody) → string[]` (ids, `[]` for `none` or no line) |
| `ledger.js brief` Covers line | A | B | the brief prints one line `Covers: R1, R3` (or `Covers: none`) under its title |
| `ledger.js complete` range rule | A | C | `complete <n>` on a task whose `coversOf` is non-empty exits 1 with `ledger: Task <n> covers R… — pass --range <base>..<head>` unless `--range` is given |
| `commit.js --req` | B | C | `node scripts/commit.js … --req R1,R3` appends the trailer line `Fankeel-Req: R1,R3`; ids must match `^R\d+$`, else exit 1 `commit: --req <bad> is not R<n>` |
| per-task evidence table | B | C | the verifier's evidence file table header `\| R \| 主張 \| 證據 \|`; the `R` cell holds `R1` or `R1, R3` or `-` |
| `threadOf` in `lib/thread.js` | C | D | `threadOf(root, stamp) → { stamp, state: 'ok' \| 'before-design' \| 'no-ids' \| 'legacy', reqs: [{ id, text, components: string[], tasks: [{ n, name, why }], commits: [{ sha, subject, why, files: string[] }], evidence: [{ claim, proof }], gaps: ('task' \| 'commit' \| 'evidence')[], more: { commits: number, evidence: number } }] }`; at most 20 commits and 20 evidence per req |
| `summaryOf` in `lib/thread.js` | C | D | `summaryOf(root, stamp) → { planDone: number, planTotal: number, gaps: number } \| null` — no git, ledger and Coverage only |
| `GET /station/v3/tasks` | D | E, F | `?cursor=<opaque>&limit=1..100` (default 100) → `{ rows: [{ stamp, title, project, root, stage, route: string[], state: 'running' \| 'gate' \| 'stopped' \| 'done', planDone, planTotal, gaps, tokens, sessions: string[] }], next: string \| null }`; one row per `task-<stamp>`, its sessions grouped |
| `GET /station/v3/s/<id>/thread` | D | E | `<id>` is a session id (as every v3 `s/<id>/` route; E passes `row.sessions[0]`), mapped to that entry's bare stamp; `threadOf` plus `stages: [{ stage, path: string \| null, plain: { done, result, decide, risk } \| null }]` (`path` is the stage report, repo-relative; E opens it through the existing `/station/files` content route as plain text — that is R22 until the shared renderer lands) and `gate: { question, options: string[] } \| null` |
| `GET /station/v3/threads` | D | F | `?kind=req\|commit\|evidence&cursor=&limit=1..100&project=` → `{ rows: [{ stamp, project, title, ...the req, commit or evidence item }], next }` |
| `station-ui/src/v3/pm/api.ts` | E | F | `fetchTasks(cursor?) `, `fetchThread(id)`, `fetchThreads(kind, cursor?, project?)` returning the shapes above |
| `station-ui/src/v3/pm/Shell.tsx` | E | F | `<PmShell tab={'projects'\|'tasks'\|'reqs'\|'commits'\|'evidence'\|'spend'}>` renders `shell-nav`, `shell-top` and its children; route `#/pm/<tab>` and `#/pm/tasks/<stamp>` |
| `pm-<tab>` pages | F | E | `station-ui/src/v3/pm-tabs/index.ts` calls `registerPage('pm-' + tab, PageView)` on `station-ui/src/v3/pages.ts` for projects, reqs, commits, evidence, spend; E's `main.tsx` eager-globs `./pm-tabs/index.ts` and renders `pageOf('pm-' + tab)` with `{ id, query }` as `<PmShell>`'s child for every tab but `tasks`; E routes `#/review/spend?…` as well as `#/pm/spend` to `<PmShell tab="spend">` |
| `Fankeel-Req:` trailer order | B | C | `--req` gives Task, Req, Session; a batch-file message line gives Req, Task, Session — C reads `Fankeel-Req:` by key, never by position |
| data-block names | E, F | G | literal `data-block` attributes in the source: `shell-nav`, `shell-top`, `task-filters`, `task-table`, `detail-gate`, `detail-thread`, `detail-code`, `detail-spend`, `phone-shell`, `gate-actions` (E); `tab-projects`, `tab-reqs`, `tab-commits`, `tab-evidence`, `tab-spend` (F); approve control `data-action="approve"` |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A ids | [2026-11-28-pm-station-a-ids.md](2026-11-28-pm-station-a-ids.md) | §1 bullets 1–3, 5 | `lib/plantasks.js`, `scripts/ledger.js`, `skills/fankeel-design/SKILL.md`, `skills/fankeel-plan/SKILL.md`, `tests/plan-reqs.test.js` | 450 | `reqsOf`, `coverageOf`, `coversOf`, brief Covers line, complete range rule | none |
| B commit | [2026-11-28-pm-station-b-commit.md](2026-11-28-pm-station-b-commit.md) | §1 bullets 4, 6 | `scripts/commit.js`, `skills/fankeel-verify/SKILL.md`, `agents/fankeel-verifier.md`, `lib/stages.js`, `skills/fankeel-build/SKILL.md`, `tests/commit-req.test.js` | 350 | `commit.js --req`, evidence table | none |
| C thread | [2026-11-28-pm-station-c-thread.md](2026-11-28-pm-station-c-thread.md) | §2 | `lib/thread.js`, `tests/thread.test.js`, `tests/fixtures/thread/` | 600 | `threadOf`, `summaryOf` | A, B |
| D routes | [2026-11-28-pm-station-d-routes.md](2026-11-28-pm-station-d-routes.md) | §4 | `lib/station-v3-tasks.js`, `scripts/station.js`, `tests/station-v3-tasks.test.js` | 500 | the three routes | C |
| E shell | [2026-11-28-pm-station-e-shell.md](2026-11-28-pm-station-e-shell.md) | §3 bullets 1–3, 7–8 | `station-ui/src/v3/pm/`, `station-ui/src/v3/route.ts`, `station-ui/src/v3/main.tsx` | 800 | `pm/api.ts`, `pm/Shell.tsx` | D |
| F tabs | [2026-11-28-pm-station-f-tabs.md](2026-11-28-pm-station-f-tabs.md) | §3 bullets 4–6 | `station-ui/src/v3/pm-tabs/` | 600 | none | E |
| G bundle | [2026-11-28-pm-station-g-bundle.md](2026-11-28-pm-station-g-bundle.md) | §3 bullets 7–8 docs, §4 budget | `assets/station-v3/`, `.fankeel/render.json`, `docs/02-architecture/users.md`, `docs/01-guide/station.md` | 250 | none | F |

build order: A, B; C waits for A and B; D waits for C; E waits for D; F waits for E; G waits for F.
