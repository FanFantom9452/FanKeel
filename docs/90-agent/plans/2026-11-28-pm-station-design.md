---
status: design-intent
last_verified: 2026-11-28
source_of_truth: this page and its mockup .fankeel/build/2026-11-28-pm-station/mockup.html (approved at task-20261127T225042's design gate); becomes current when the 任務 tab ships
---

# PM 視角的 station：左側 tab 的內部管理系統，一條需求線

Task: task-20261127T225042. One person runs many projects' tasks and acts as their own PM. The station is that person's central manager: tasks, stages, plan completion, token spend, retros, and — new — one requirement thread per task, R1 → component → plan task → commit → evidence. The user rejected a station organised around sessions, then four other first screens, and picked **E 物件分頁**: a fixed left tab bar of objects, each tab one filterable table, the selected row's detail in a right panel.

Today the chain breaks at every hop: promises are unnumbered bullets, the plan's `## Coverage` matches them by quoted text (skills/fankeel-plan/SKILL.md:433), commits carry only `Fankeel-Task: task-<stamp>` (scripts/commit.js:334), the ledger's commit range is optional (lib/ledger.js:35), and the evidence table cites judgements, not tasks (skills/fankeel-verify/SKILL.md:69). The only shared id is the task stamp, which covers the whole task.

## 1. One requirement id, carried by every stage

- R1 A design's promise bullet opens with its id, `R<n>` (`- R1 推播失敗要重試三次`), numbered once per task in the order written; skills/fankeel-design/SKILL.md says so. The author keeps an id when rewording; nothing detects a rename.
- R2 The plan's `## Coverage` table becomes `| R | promise | task |`; `ledger.js lint` (scripts/ledger.js, its coverage check in lib/plantasks.js) refuses a spec `R` with no row and a row whose `R` the spec lacks.
- R3 Each plan task carries `**Covers:** R1, R3`, or `**Covers:** none — <why>`; `ledger.js lint` refuses a task with neither.
- R4 `ledger.js brief` prints the task's `Covers:` ids; `scripts/commit.js` takes `--req R1,R3` and writes a `Fankeel-Req: R1,R3` trailer beside `Fankeel-Task`. A commit with no `--req` gets no trailer.
- R5 `ledger.js complete` refuses a task that has a `Covers:` id and no `--range`; ledgers written before this keep the optional range (lib/ledger.js:35 stays as it reads old lines).
- R6 Verify's per-task evidence rows (skills/fankeel-verify/SKILL.md) gain an `R` column holding one or more ids, comma separated; `-` marks a row that proves no single `R` (a suite run, a cross-cutting check).

## 2. The thread, built on read

- R7 `lib/thread.js` builds one task's thread from disk: the spec's `R` bullets, the plan's Coverage and `Covers:` lines, the ledger's ranges, `git log` trailers inside those ranges, and the evidence files. It writes nothing and keeps no cache file.
- R8 For each `R` it returns the tasks, the commits (subject, the plan task's purpose as 為什麼, changed `path:line`) and the evidence rows; a hop with nothing is `缺`. At most 20 commits and 20 evidence rows per `R`, then `還有 <n>`.
- R9 A component is a top directory the plan task's files sit in (`lib/`, `station-ui/`, `skills/`); a task in two directories shows two component tags on one row, and a task listing no files shows `未列檔案`.
- R10 A task before design has no thread: 「design 站之後才有需求線」. A spec with no `R` bullets gives one row, 「spec 沒有 R 編號」, marked `缺`. Tasks finished before this lands show 「舊格式，沒有需求線」.

## 3. The shell: left tabs

- R11 The station opens on a fixed left tab bar — 專案、任務、需求、Commit、證據、花費, 設定 at the bottom — with the 任務 tab selected and a search box in the top bar.
- R12 任務 is one table across every project, one row per task (`task-<stamp>`, its sessions grouped): 狀態, 任務, 專案, 站 (seven-segment bar), plan n/m, token, 需求線 缺 n; filters 進行中／等你批准／停了沒收／全部, and 專案、站、排序 dropdowns.
- R13 Selecting a row opens the right panel: breadcrumb, the seven-station chain, the gate box (what it asks, each earlier stage's four plain lines, one 去批准 button), the 需求線 matrix, 程式做了什麼 with a 為什麼 line per commit, 花費 by stage against the median of finished tasks, and a link to the existing v3 task page for its files, diff, chat and dispatch tabs, which stay.
- R14 專案 is the 任務 table grouped by project, with each group's task count, n/m sum and token sum.
- R15 花費 opens the existing spend page (`/v3#/review/spend`) inside the shell.
- R16 需求、Commit、證據 are cross-task tables: every task's `R` rows, commits and evidence rows, each with its task and project, filterable by project and 缺.
- R17 At 305 wide — the narrowest phone page `.fankeel/render.json` declares — the tabs move to a bottom bar, the table becomes cards, and the panel opens as a full page; render.json gains `pm-tasks` and `pm-tasks-305`.
- R18 `/v3#/task/<id>` and `/v3#/gate/<id>` open the new shell on that task; v2 stays at `/v2`. docs/01-guide/station.md describes the shell.

## 4. Loading

- R19 A new `/station/v3/tasks?cursor=&limit=100` returns task rows; n/m and 缺 n come from the ledger and the Coverage table counts, without git. Its first page with 1,600 fixture tasks stays under 200 KB, a test asserts it.
- R20 The panel fetches `/station/v3/s/<id>/thread` when a row is selected; a test asserts a 20-`R` fixture stays under 50 KB.
- R21 需求、Commit、證據 read `/station/v3/threads?kind=req|commit|evidence&cursor=`, built from each task's thread, a hundred rows a page.
- R22 A stage's full report is fetched only when opened, as html from the shared renderer task-20261127T211413 is building; until that lands the panel shows the report as plain text.

## Not in this design

- Teams, assignees, reminders, cycles, permissions — the user is one person.
- Editing requirements from the station: design and plan write ids, the station reads.
- Retiring v2 or the v3 task page's tabs.
