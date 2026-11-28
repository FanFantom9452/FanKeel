# E2 detail — notes for the plan stage

1. **共用介面 rows E2 needs from E1.** `ledger.js --plan <index> lint` names 17 E2 crossings that the table does not list. Proposed rows (all produced by E1, used by E2):

   | 名字 | 產出組 | 使用組 | 精確形狀 |
   |---|---|---|---|
   | `station-ui/src/v3/route.ts` | E1 | E2 | `PmTab = 'projects' \| 'tasks' \| 'reqs' \| 'commits' \| 'evidence' \| 'spend'`; `hrefPm(tab: PmTab, id?: string \| null, query?: URLSearchParams \| Record<string, string> \| null) → string` (`#/pm/<tab>`, `#/pm/tasks/<id>`); `goPm(tab, id?, query?) → void` |
   | `station-ui/src/v3/pm/api.ts` (types and helpers) | E1 | E2 | types `TaskRow`, `TasksPage`, `Plain`, `ThreadReq`, `Spend = { stages: { stage: string; tokens: number }[]; median: Record<string, number> \| null }`, `ThreadPayload` (with `spend: Spend`), `ReportText`; `tasksPath(cursor?) → string`, `threadPath(sessionId) → string`, `fetchReport(project, path) → Promise<ReportText>`, `tokText(n) → string` (K units) |
   | `TASKS_MS` in `station-ui/src/v3/pm/Shell.tsx` | E1 | E2 | `export const TASKS_MS = 15000` — the shell and the 任務 tab poll `tasksPath()` at this interval, one request |
   | `station-ui/src/v3/pm/fixtures.ts` | E1 | E2, F | `rowOf(stamp, over?: Partial<TaskRow>) → TaskRow`, `threadOf(over?: Partial<ThreadPayload>) → ThreadPayload` (its `spend` has a median), `serve(route: (url, init?) => unknown) → vi.fn` stubbing `fetch` |
   | `pm-tasks` page | E2 | E1 | `station-ui/src/v3/pm/Tasks.tsx` ends with `registerPage('pm-tasks', TasksTab)`; E1's `main.tsx` eager-globs `./pm/Tasks.tsx` and draws it inside `<PmShell tab="tasks">` |

2. **Test files in no owns cell.** E1 writes `station-ui/src/v3/pm/fixtures.ts`, `pm/api.test.ts`, `pm/shell.test.tsx`; E2 writes `pm/Detail.test.tsx`, `pm/Tasks.test.tsx`. Neither row's `owns` names them; lint does not flag it, but adding them keeps the owns rule literal.
