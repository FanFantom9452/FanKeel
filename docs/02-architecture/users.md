---
status: current
last_verified: 2026-11-29
source_of_truth: .fankeel/render.json, station-ui/src/components/Shell.tsx, assets/station-v2/index.html, lib/station.js, scripts/station.js, station-ui/package.json, lib/remote.js, hooks/pane.ts, lib/overview-fields.json, hooks/pane-svg.ts, station-ui/src/v3/pm/Shell.tsx, lib/station-v3-tasks.js
---

# Users

fankeel keeps long Claude Code tasks on a route of stages; its front end is the station, a page on this machine listing every session and the gate each one waits at.

nature: tool, app

## Frame

- Framework and components: the station is built from `station-ui/` (React 19.3.1, Vite 8.3.8, Tailwind 4.3.5, Radix, cmdk, Sonner and Vaul, all `devDependencies` of `station-ui/package.json`) into `assets/station-v2/` by `npm run build` there; nothing under `station-ui/` ships, and the root `package.json` has no `dependencies`. The plain HTML, CSS and JavaScript pages that came before it left in the 2026-11-17 cutover; since then both `/` and `/v2` serve the React station.
- Shell: the React station's frame, `Shell` in `station-ui/src/components/Shell.tsx` — one full-width top bar (the project switch, the four tabs 現在, 工作, 檔案 and 回顧, the live dot, the bell with the gates waiting, ⌘K search and the 偏好 gear) and no side nav, with appearance and the old footer facts under 偏好 (`PrefsNav`, `About`); the phone page at `/m`; and the page that holds it, `assets/station-v2/index.html` at `/v2`, which a paired phone reaching it through the tailnet is sent on to `/m` from unless it asks `?full=1` (`lib/remote.js`). The phone page at `/m` has four tabs, 等你, Sessions, TODO and 回顧, and opens a session from its row.
- Navigation: on this page "tabs" on the desktop always means the top bar's four tabs 現在, 工作, 檔案 and 回顧 (`TABS` in `station-ui/src/components/Shell.tsx`), with 偏好 behind the gear. The 11-18 decision's five-item side nav (現在 · Sessions · 專案 · 花費 · 文件) was replaced by these four tabs in the React station ([2026-11-18-station-rework.md](../03-decisions/2026-11-18-station-rework.md) keeps the decision as it was taken). 等你, Sessions, TODO and 回顧 are the phone page's own tabs at `/m`.
- PM shell: on `/v3`, `PmShell` in `station-ui/src/v3/pm/Shell.tsx` (route #/pm/<tab>; a task at #/pm/tasks/<stamp>) is a second frame for the one person who runs every project's tasks. A fixed left column holds 專案, 任務, 需求, Commit, 證據 and 花費, with 設定 at the bottom; each is one filterable table except 花費, which holds the v3 spend page, and the selected task's detail opens in a right panel. At 640 wide and below the column moves to the bottom with Commit, 證據 and 設定 under 更多, the task table becomes cards and the panel covers the whole page. `/v3#/`, `/v3#/task/<id>` and `/v3#/gate/<id>` open this shell on the 任務 tab; `/v3#/task/<id>?tab=…` keeps the older task page, and `/v2` is unchanged.
- Pane: inside Claude Code itself, the fankeel mod (`hooks/pane.ts`) draws one side pane on the terminal and on Claude Desktop.
  Desktop has six tabs (`TABS` in `hooks/pane-status.ts`), each opening with the one question it answers.
  Overview asks does this session need me now, and agents asks who is running, for how long, who sent whom.
  Shell asks which background commands still run and how they ended, and tasks asks what is left on the plan.
  Notes asks what was written down, and spend asks where the money went.
  On the spend tab the money is a ring split by kind; pressing a kind dims the others and lists that kind's agents under the ring.
  Each shows its $ and share, largest first, and the ×, Esc or a second press on the kind closes the list.
  The pills carry their counts and never truncate.
  Since 2026-11-17 it is the mod's only drawing.
  The two rows above the prompt (the Band) are no longer drawn.
  What they held is in the Pane's overview, in the order of `lib/overview-fields.json`.
  That order is the gate with its seconds left, the files another session also holds, and away.
  Next is the task with its route as a station timeline, then ctx / 5h / 7d, the counts and the spend.
  Every overview block but the clash carries a › and opens its tab; the gate opens the station's gate page (`#/s/<id>/gate`).
  The agents tab folds each agent's own agents away at its chevron and marks one quiet past ten minutes as stalled.
  The overview's TODO block comes right after the summary cards (`hooks/pane-status.ts:1323`, `indexOf('summary') + 0.5`).
  It holds one row of TODO, the open count, then each state's word and count.
  With a survey to show, pressing it opens the Pane's todo tab (`hooks/pane-status.ts:1328`, `todo: 'todo' as const`).
  With none, it opens the station's TODO panel.
  On Desktop the block is drawn as the ring split by state (`hooks/pane-svg.ts:1432`, `const t = todoSvg(`).
  A session with no task entry gets plain rows, no drawing (`hooks/pane-svg.ts:1426`, `if (!entry) {`).
  The foot is a status bar two rows high.
  Its first row holds 模型 with the model, 思考 with the effort as a five-step bar, and 遠端, the Remote Control chip.
  The chip is a dot when connected, a hollow ring when not, and a dashed ring where the session file cannot be read; the version follows when it fits.
  Its second row holds the station button, 監控站, or, when no station runs, an outline button 「啟動監控站」 that starts the station in the background (showing 「啟動中…」, then the normal 監控站 button); a failed start shows 「沒啟動：<reason>」 and the button can be pressed again.
  The language button, EN, sits beside it.
  Short of width the version drops first (to row 2's left edge, or away), then the remote icon.
  Then the model name is cut in its middle before 思考 drops, and again before 模型 drops, which goes last.
  Remote Control and the mobile app draw no mod (`PLACES` in `hooks/pane.ts`); there the phone page `/m` shows the same overview fields.

## Roles

| role | the problem it comes to solve | the three things it sees first | most frequent task: entry → steps → done (steps) | cannot see or do |
|---|---|---|---|---|
| guest | which of my sessions needs me now, and what it is asking | the sessions waiting at a gate; each one's task and stage; the gate countdown float, which carries the question and its options | answer a gate: any station page → pick an option on the floating gate countdown, sent as `POST /answer` only while the hook holds the gate on the station (1); without the float, home → the session → 關卡 → option (3); on the phone at `/m`, 等你 → a one-question single-select gate is answered on its row (the row button or a left swipe, with 5 s to 復原) (2); any other gate → open the session page → tap its gate bar → pick an option in the sheet (3) | nothing hidden on this machine — the station serves its one user; through the tailnet a paired phone is refused the loopback-only routes (`remote.policy`) |

roles ↔ render.json: match

## Entry

The one user runs many sessions at once and comes in four ways:

- From chat, on the desktop: a session at a gate prints the station's gate page, `http://127.0.0.1:28888/#/s/<id>/gate`, on a line of its own; the user clicks it to read the survey report, the design or the plan and answer there.
- From the station's home, 現在, when several sessions run: to see which one waits on them.
- From the phone, through the tailnet, at `/m`: 等你 opens first, and a gate is answered on its row or in the session's sheet.
- Inside Claude Code: the Pane overview of the session in front of them.

## Jobs

In this order, every time:

1. Find the session that waits on me and what it asks — 現在 or `/m` 等你, on the first screen.
2. Read what the gate rests on — the report, the plan or the mockup the link opens — enough to pick.
3. Answer — pick an option or type my own, and see that it was sent.

Once a task has ended, a fourth, not every time:

- Confirm — open the task's card and see, on its first screen, whether it landed or where it stopped and why, each promise as 有實跑, 只有 commit, 沒做 or 劃掉, and what is still owed and by whom (`docs/90-agent/reference/task-card.md`).

## Not shown

- The same session list drawn in full on more than one page: each set of data has one page that holds its full version (11-18 decision).
- Ended sessions on the first screen: 現在 and `/m` 等你 hold the sessions waiting or running, not all 950.
- A block whose purpose the user has to ask about (`docs/90-agent/reports/2026-11-24-station-history.md`, problem 5).
- A phone frame on a desktop task the user did not ask a phone for.

## Success

Targets, from the 11-18 decision's 30-second glance between tasks:

| job | done when |
|---|---|
| 1 find | the waiting session and its question are on the first screen 2 s after the page opens, with 0 scrolls at 1440×900 and at 390 wide |
| 2 read | from the chat link, the gate page shows the question and the report's first section 2 s after the click: 1 click |
| 3 answer | 1 click on the gate float or 1 tap on the `/m` row; 3 clicks at most from any other page (the `## Roles` row) |
| 4 confirm | the card's first screen holds 狀態, every `R` promise with its state and the 還欠 list, at 0 scrolls at 1440×900 for a task of up to 6 promises; a task with no `R` says 這個任務沒有列出承諾 |

Today the first screen loads the whole 11,503,049 B pack of `## Scale`, far more than a 2 s first screen needs; the load times were not measured on this run, so whether job 1 and job 2 meet their 2 s is not known; a screen task over the design stage's threshold (200 rows or 500 KB) carries a `## Loading` section and a budget test.

## Screens

- 現在 (Now: the sessions waiting at a gate and what is running, on one screen) — kind: dashboard
- 工作 (Work: a task card with its tabs Diff, Gate, Dispatch, Trail and Chat, and the drawer of changed files)
- 檔案 (Files: the tree, search, content and diff against HEAD, and editing)
- 回顧 (Review: overview, dashboard, explore and spend over tasks and versions) — kind: dashboard
- 偏好 (Preferences: the settings page, moved into the frame as it was)
- /m 等你 (phone: the sessions waiting at a gate, answered on the row where one question is enough) — kind: phone-home
- /m Sessions (phone: every open session, grouped 等你, 在跑 and 停著, each row with its project, machine and online dot)
- /m TODO (phone: the project's TODO list)
- /m 回顧 (phone: the tasks that finished)
- /m session (phone: one session, its chat, its changed files, and a gate bar that opens the options)
- /m ☰ menu (phone: 範圍 to switch the project scope, 檔案 to read a changed file, 設定 and 關於)
- Pane overview (the side pane inside Claude Code: does this session need me now) — kind: dashboard
- pm 任務 (the `/v3#/pm/tasks` table: one row per task across every project, with its stage bar, plan n/m, tokens and the requirement thread's 缺 count; the selected task's thread in the right panel) — kind: dashboard

## Scale

One row per screen in `## Screens`. `rows now` counts the largest list the screen holds; `first-screen payload` is the bytes it fetches before it shows anything, uncompressed. A design's `volume:` line takes its numbers from here.

| screen | rows now | rows in a year | first-screen payload |
|---|---|---|---|
| 現在 | 950 sessions across 32 projects | about 4,700 | 11,503,049 B — `/station/station-data.js`, fetched again every 3 s |
| 工作 | 950 sessions, the same pack | about 4,700 | 11,503,049 B — the same pack |
| 檔案 | 6,779 tracked files in this repo | about 42,800 | 11,503,049 B — the same pack, before the tree is read |
| 回顧 | 116 recorded tasks in this repo | about 2,000 | 11,503,049 B — the same pack, before `/station/spend` or `/station/review.json` |
| 偏好 | 23 profile keys | 23 | 11,503,049 B — the same pack |
| /m 等你 | 0 sessions at a gate | under 20, bounded by the sessions open at once | 19,765 B — `/station/mobile.json` |
| /m Sessions | 1 running task, 0 stopped | under 20, bounded by the sessions open at once | 19,765 B — `/station/mobile.json` |
| /m TODO | 57 open entries of 752 in this repo | about 5,600 entries, of them open under 200 | 5,245 B — `/station/todos.json?root=F:/ymlab/fankeel` |
| /m 回顧 | 40 finished tasks in `mobile.json`'s `done` | about 2,000 recorded tasks | 19,765 B — `/station/mobile.json` |
| /m session | 1 session; the longest transcript here is 5,231 lines | 1 session | 95,275 B — `/station/phone.json?id=c0702a43-56de-423a-a80e-d643fc089bec`, the 11-24 judgement's session |
| /m ☰ menu | 32 projects | 32 or a few more; projects are added by hand | 19,765 B — `/station/mobile.json` |
| Pane overview | 1 session | 1 session | 0 B over the network — the mod reads this machine's files |
| pm 任務 | 884 tasks across 22 projects | about 4,100 | 34,763 B — `/station/v3/tasks?limit=100`, the first page; the right panel's `/station/v3/s/<id>/thread` loads only on a row's selection |

measured: 2026-11-24 at bb829ffeb, against the station serving 127.0.0.1:28888.

- Sessions, projects, profile keys: `/station/station-data.js` parsed — `sessions` 950, `projects` 32, `profileKeys` 23; 310 sessions started in the last 30 days, so about 3,770 more a year.
- Bytes: `curl -s -o /dev/null -w "%{size_download}" <route>` per route, no gzip. The 11-24 judgement serialised the same pack offline at 10,131,018 B, 3,018,020 B gzipped.
- Files: `git ls-files | wc -l` is 6,779; 3,785 at the last commit before 2026-10-25, so about 3,000 more a month.
- Recorded tasks: `ls -d docs/90-agent/records/task-*` is 116, the first added 2026-11-02, about 5 a day.
- TODO: `ls docs/90-agent/todo` is 752, 349 at the last commit before 2026-10-25; 57 files have no `state: done`.
- Transcript: the largest `.jsonl` in this project's Claude Code folder, `wc -l`.
- pm 任務: measured 2026-11-28 at ab9e6088b, with this worktree's `lib/station-v3-tasks.js` `tasksOf` over the same `gather()` that `scripts/station.js` serves the route from, against this machine's registries and run from the main checkout. An in-process `serve()` joined the station already running at 127.0.0.1:28888, which answered the same first page at the same 34,763 B. Tasks and projects are counted over every page of `limit=100`; the bytes are the first page's body, uncompressed. 270 of the 884 tasks started in the last 30 days, so about 3,240 more a year on top of the 884. The first page stays under 200 KB with 1,600 fixture tasks, asserted in `tests/station-v3-tasks.test.js`; one task's thread is capped at 50 KB (`THREAD_MAX` in `lib/station-v3-tasks.js`).
