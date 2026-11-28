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
| `scripts/commit.js` `--req` | B | C | `node scripts/commit.js … --req R1,R3` appends the trailer line `Fankeel-Req: R1,R3`; ids must match `^R\d+$`, else exit 1 `commit: --req <bad> is not R<n>` |
| per-task evidence table | B | C | the verifier's evidence file table header `\| R \| 主張 \| 證據 \|`; the `R` cell holds `R1` or `R1, R3` or `-` |
| `threadOf` in `lib/thread.js` | C | D | `threadOf(root, stamp) → { stamp, state: 'ok' \| 'before-design' \| 'no-ids' \| 'legacy', reqs: [{ id, text, components: string[], tasks: [{ n, name, why }], commits: [{ sha, subject, why, files: string[] }], evidence: [{ claim, proof }], gaps: ('task' \| 'commit' \| 'evidence')[], more: { commits: number, evidence: number } }] }`; at most 20 commits and 20 evidence per req |
| `summaryOf` in `lib/thread.js` | C | D | `summaryOf(root, stamp) → { planDone: number, planTotal: number, gaps: number } \| null` — no git, ledger and Coverage only |
| `GET /station/v3/tasks` | D | E, F | `?cursor=<opaque>&limit=1..100` (default 100) → `{ rows: [{ stamp, title, project, root, stage, route: string[], state: 'running' \| 'gate' \| 'stopped' \| 'done', planDone, planTotal, gaps, tokens, sessions: string[] }], next: string \| null }`; one row per `task-<stamp>`, its sessions grouped |
| `GET /station/v3/s/<id>/thread` | D | E2 | `<id>` is a session id (as every v3 `s/<id>/` route; E passes `row.sessions[0]`), mapped to that entry's bare stamp; `threadOf` plus `stages: [{ stage, path: string \| null, plain: { done, result, decide, risk } \| null }]` (`path` is the stage report, repo-relative; E opens it through the existing `/station/files` content route as plain text — that is R22 until the shared renderer lands) and `gate: { question, options: string[] } \| null`; plus `spend: { stages: [{ stage, tokens }], median: { [stage]: number } | null }` — tokens per stage summed from the `detail.days` rows `lib/station-v3-spend.js` `factsOf` splits by stage, `median` from `lib/spend.js`, over over finished tasks of the same project (R13). `/station/v3/tasks` rows list the session holding the open gate first in `sessions` |
| `GET /station/v3/threads` | D | F | `?kind=req\|commit\|evidence&cursor=&limit=1..100&project=` → `{ rows, next }`; kind=req rows `{ stamp, project, title, id, text, components, tasks, gaps, more }`; kind=commit|evidence rows `{ stamp, project, title, req, ...item }` |
| `station-ui/src/v3/pm/api.ts` | E | F | `fetchTasks(cursor?) `, `fetchThread(id)`, `fetchThreads(kind, cursor?, project?)` returning the shapes above |
| `station-ui/src/v3/pm/Shell.tsx` | E | F | `<PmShell tab={'projects'\|'tasks'\|'reqs'\|'commits'\|'evidence'\|'spend'}>` renders `shell-nav`, `shell-top` and its children; route `#/pm/<tab>` and `#/pm/tasks/<stamp or session id>` (`#/task/<id>` and `#/gate/<id>` carry a session id) |
| `pm-<tab>` pages | F | E | `station-ui/src/v3/pm-tabs/index.ts` calls `registerPage('pm-' + tab, PageView)` on `station-ui/src/v3/pages.ts` for projects, reqs, commits, evidence, spend; E's `main.tsx` eager-globs `./pm-tabs/index.ts` and renders `pageOf('pm-' + tab)` with `{ id, query }` as `<PmShell>`'s child for every tab but `tasks`; E routes `#/review/spend?…` as well as `#/pm/spend` to `<PmShell tab="spend">` |
| `Fankeel-Req:` trailer order | B | C | `--req` gives Task, Req, Session; a batch-file message line gives Req, Task, Session — C reads `Fankeel-Req:` by key, never by position |
| `station-ui/src/v3/route.ts` | E1 | E2 | `PmTab = 'projects' \| 'tasks' \| 'reqs' \| 'commits' \| 'evidence' \| 'spend'`; `hrefPm(tab: PmTab, id?: string \| null, query?: URLSearchParams \| Record<string, string> \| null) → string` (`#/pm/<tab>`, `#/pm/tasks/<id>`); `goPm(tab, id?, query?) → void` |
| `station-ui/src/v3/pm/api.ts` (types and helpers) | E1 | E2 | types `TaskRow`, `TasksPage`, `Plain`, `ThreadReq`, `Spend = { stages: { stage: string; tokens: number }[]; median: Record<string, number> \| null }`, `ThreadPayload` (with `spend: Spend`), `ReportText`; `tasksPath(cursor?) → string`, `threadPath(sessionId) → string`, `fetchReport(pkey, path) → Promise<ReportText>` (pkey = the row's `root`, which `/station/files/read` matches against `docsearch.searchDirs`), `tokText(n) → string` (K units) |
| `TASKS_MS` in `station-ui/src/v3/pm/Shell.tsx` | E1 | E2 | `export const TASKS_MS = 15000` — the shell and the 任務 tab poll `tasksPath()` at this interval, one request |
| `station-ui/src/v3/pm/fixtures.ts` | E1 | E2, F | `rowOf(stamp, over?: Partial<TaskRow>) → TaskRow`, `threadOf(over?: Partial<ThreadPayload>) → ThreadPayload` (its `spend` has a median), `serve(route: (url, init?) => unknown) → vi.fn` stubbing `fetch` |
| `pm-tasks` page | E2 | E1 | `station-ui/src/v3/pm/Tasks.tsx` ends with `registerPage('pm-tasks', TasksTab)`; E1's `main.tsx` eager-globs `./pm/Tasks.tsx` and draws it inside `<PmShell tab="tasks">` |
| `station-ui/src/v3/pm/Tasks.tsx`, `station-ui/src/v3/pm/Detail.tsx` blocks | E2 | G | `Tasks.tsx` draws `[data-block="task-table"]`; `Detail.tsx` draws `[data-block="detail-thread"]` with `data-state` `ok`, `empty` (legacy/no-ids/before-design) or `error` |
| data-block names | E1, E2, F | G | literal `data-block` attributes in the source: `shell-nav`, `shell-top`, `task-filters`, `task-table`, `detail-gate`, `detail-thread`, `detail-code`, `detail-spend`, `phone-shell`, `gate-actions`, `task-pane`, `detail`, `detail-head` (E1, E2); `tab-projects`, `tab-reqs`, `tab-commits`, `tab-evidence`, `tab-spend` (F); approve control `data-action="approve"` |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A ids | [2026-11-28-pm-station-a-ids.md](2026-11-28-pm-station-a-ids.md) | §1 bullets 1–3, 5 | `lib/plantasks.js`, `scripts/ledger.js`, `skills/fankeel-design/SKILL.md`, `skills/fankeel-plan/SKILL.md`, `tests/plan-reqs.test.js` | 450 | `reqsOf`, `coverageOf`, `coversOf`, brief Covers line, complete range rule | none |
| B commit | [2026-11-28-pm-station-b-commit.md](2026-11-28-pm-station-b-commit.md) | §1 bullets 4, 6 | `scripts/commit.js`, `skills/fankeel-verify/SKILL.md`, `agents/fankeel-verifier.md`, `skills/fankeel-build/SKILL.md`, `tests/commit-req.test.js` | 350 | `commit.js --req`, evidence table | none |
| C thread | [2026-11-28-pm-station-c-thread.md](2026-11-28-pm-station-c-thread.md) | §2 | `lib/thread.js`, `tests/thread.test.js`, `tests/fixtures/thread/` | 600 | `threadOf`, `summaryOf` | A, B |
| D routes | [2026-11-28-pm-station-d-routes.md](2026-11-28-pm-station-d-routes.md) | §4 | `lib/station-v3-tasks.js`, `scripts/station.js`, `tests/station-v3-tasks.test.js` | 500 | the three routes | C |
| E1 shell | [2026-11-28-pm-station-e-shell.md](2026-11-28-pm-station-e-shell.md) | §3 bullets 1, 7–8 | `station-ui/src/v3/route.ts`, `station-ui/src/v3/main.tsx`, `station-ui/src/v3/pm/api.ts`, `station-ui/src/v3/pm/Shell.tsx`, `station-ui/src/v3/pm/shell.css`, `station-ui/src/v3/pm/fixtures.ts`, `station-ui/src/v3/pm/api.test.ts`, `station-ui/src/v3/pm/shell.test.tsx` | 520 | `pm/api.ts`, `pm/Shell.tsx` | D |
| E2 detail | [2026-11-28-pm-station-e2-detail.md](2026-11-28-pm-station-e2-detail.md) | §3 bullets 2–3, §4 R22 | `station-ui/src/v3/pm/Detail.tsx`, `station-ui/src/v3/pm/Tasks.tsx`, `station-ui/src/v3/pm/pm.css`, `station-ui/src/v3/pm/Detail.test.tsx`, `station-ui/src/v3/pm/Tasks.test.tsx` | 470 | none | E1 |
| F tabs | [2026-11-28-pm-station-f-tabs.md](2026-11-28-pm-station-f-tabs.md) | §3 bullets 4–6 | `station-ui/src/v3/pm-tabs/` | 600 | none | E1 |
| G bundle | [2026-11-28-pm-station-g-bundle.md](2026-11-28-pm-station-g-bundle.md) | §3 bullets 7–8 docs, §4 budget | `assets/station-v3/`, `.fankeel/render.json`, `tests/station-v3-budget.test.js`, `docs/02-architecture/users.md`, `docs/01-guide/station.md` | 250 | none | E2, F |

build order: A, B; C waits for A and B; D waits for C; E1 waits for D; E2 and F wait for E1; G waits for E2 and F.
