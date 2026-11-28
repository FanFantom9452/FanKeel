---
status: design-intent
task: task-20261127T225042
last_verified: 2026-11-28
---

# PM station, group G (bundle, render pages, docs) Implementation Plan

**Goal:** ship the PM shell that groups D, E1, E2 and F wrote. Rebuild the committed v3 bundle once. Register its two render pages, and repoint the three v3 rows whose hashes the shell now draws. Then write the shell into the user map and the user guide.
**Architecture:** `npm run build` in `station-ui/` writes `assets/station-v3/` through `v3Bundle()` (station-ui/vite.config.ts:113). After E2 registers `pm-tasks`, `#/`, `#/task/<id>` (no `?tab=`) and `#/gate/<id>` draw `PmShell` instead of the old home, task page and gate page (e-shell plan, Risks; e-shell-notes item 3). So `v3-home`, `v3-task` and `v3-gate` in `.fankeel/render.json` keep their names and urls, but now wait on the shell's `task-table` and `detail-thread`. Their `src` gains `station-ui/src/v3/pm/**`, and `tests/station-v3-budget.test.js` `ROWS` and `SCREENS` follow. Two new rows, `pm-tasks` at 1440×900 and `pm-tasks-305` at 305×900, are added. users.md gains a `pm 任務` screen whose `## Scale` row is measured from `/station/v3/tasks` against this machine's registries. docs/01-guide/station.md gains a section on the `/v3#/pm` shell, in Traditional Chinese.
**Tech Stack:** Vite 8.3.8, React 19.3.1, Tailwind 4.3.5 (station-ui/package.json devDependencies); Node's built-in `node:test`; the station's own `serve()` (scripts/station.js:430).
**Spec:** [2026-11-28-pm-station-design.md](2026-11-28-pm-station-design.md)
**Planned at:** 631993576

## Global Constraints

- No dependency is added anywhere. The root `package.json` has no `dependencies`, and nothing under `station-ui/` ships (docs/02-architecture/users.md:15).
- `npm run build` in `station-ui/` writes `assets/station-v2/` and then `assets/station-v3/` (station-ui/vite.config.ts:157 `plugins: [react(), tailwindcss(), indexHtml(), lazyBundles(), v3Bundle()]`). The v3 build empties its own folder first (station-ui/vite.config.ts:106 `emptyOutDir: true`).
- `assets/station-v3/` holds exactly `app.css`, `app.js` and `index.html` (tests/station-v3-budget.test.js:40-42).
- `app.js` parses as a classic script. It contains no `import.meta`, no `import(`, no `process.env` and no `station-data.js` (tests/station-v3-budget.test.js:52-59). It carries the `screen` data-block (tests/station-v3-budget.test.js:61-63). `PmShell` draws its tab page inside `<main data-block="screen" data-page={'pm-' + tab}>` (e-shell plan, `Shell.tsx`), so `[data-block="screen"] …` selectors still hold inside the shell.
- Every render.json row whose name starts `v3-` must match the `ROWS` list in tests/station-v3-budget.test.js:239-247 exactly in `url`, `viewport` and `ready`. Its `src` must list the row's directory, `assets/station-v3/**` and `scripts/station.js`, and never `assets/station-v2/**` (:249-265). It may wait only on names `app.js` ships (:267-275), and it needs `SCREENS` markup that its `ready` is tested on in Chrome (:279-344). The two new rows are named `pm-tasks` and `pm-tasks-305` (design §3), so neither list covers them.
- `tests/blocks.test.js:213-222` needs a `v3-home` row whose `src` reaches data-blocks and none of whose `covers:` lines is gone. `:226-237` needs no v3 row to have a gone cover. Covers point at `v3-home#…` (station-ui/src/v3/home/Home.test.tsx:1-7, Rail.test.tsx:1-4, shell.test.tsx:1-6), at `v3-task#…` (task/TaskPage.test.tsx, Tabs.test.tsx, ChangeMap.test.tsx) and at `v3-gate#…` (task/GateAnswer.test.tsx:1-5). So the three repointed rows keep every `src` entry they list now and add the shell's. They are not retired. A cover is "gone" when its block is in none of the row's `src` files (scripts/blocks.js:207).
- Every path a render row names without a `*` must exist (tests/render-json-repo.test.js:45-52). No url may name a disk path (tests/render-json-portable.test.js:34-36).
- 305 is the narrowest phone viewport render.json declares (`"viewport": "305,900"`, .fankeel/render.json:28 and :31).
- users.md keeps `last_verified: 2026-11-24` (tests/worktree-land-order.test.js:53, `/^last_verified: 2026-11-24$/m`). Do not bump it.
- users.md `## Scale` has one row per `## Screens` entry, in the same order. The name is the text before ` (`. Each row has four cells, a digit in cells 2 and 3, and bytes matching `\d+(,\d{3})* B` in cell 4. The section keeps a `measured: ` line (tests/users-doc-scale.test.js:34-50).
- users.md keeps the phrase `the four tabs 現在, 工作, 檔案 and 回顧` and the line saying the 11-18 side nav was `replaced` (tests/users-doc-scale.test.js:52-56). It also keeps the roles table and `roles ↔ render.json: match` unchanged (tests/users-doc.test.js:13-22).
- docs/01-guide/ pages are written in Traditional Chinese. This plan is written in English.
- Commits go through `node scripts/commit.js <commit file>`: the paths one per line, a blank line, then the message (scripts/commit.js:4-8). Version numbers move only through `scripts/version.js`, and that happens at land, not in this group (CONTRIBUTING.md:29).
- Run one `npm test` at a time (docs/01-guide/development.md:217). An implementer runs only the test commands its own task names.

## Risks

- `npm run build` also rewrites `assets/station-v2/`, which this group does not own. That is fine when v2's source has not changed since its last commit, because the output comes out byte for byte the same. — Task 1 — after the build, `git status --porcelain assets/station-v2` must print nothing. If it prints anything, stop, commit nothing under `assets/station-v2/`, and report the paths.
- The `ready` selectors assume the shell ships `task-table` and `detail-thread`. Those are the index's `data-block names` row (共用介面) and the e-shell plan's literals. — Task 1 — step 2 checks the built `app.js` for every name the rows wait on before Task 2 writes them. A `false` means stop and report; the names are E's to keep.
- `v3-task` and `v3-gate` open the live task `20e8a5f8-…` (tests/station-v3-budget.test.js:232). That task was finished before `R` ids existed, so its thread is `legacy`. E draws that as `detail-thread` with `data-state="empty"` (2026-11-28-pm-station-e2-detail.md:387-388, `Detail.tsx`; its error state at :473), and the selector accepts it. It does not draw `detail-gate` there, because the task has no open gate. So neither row waits on `detail-gate`. — Task 2.
- The old rows' `states.empty` urls (`#/task/00000000-…`, `#/gate/00000000-…`) open the shell on a session with no thread. The detail then draws `detail-thread` with `data-state="error"`, so a state shot would time out. — Task 2 — the two rows drop `states`. `v3-home` never had one.
- Since `#/` is the shell, the `@slow` budget walk (tests/station-v3-budget.test.js:204-227) measures the 任務 table's first `/station/v3/tasks?limit=100` against `HOME_CAP` 50,000 B (encoded), and checks that no page scrolls. Neither test is G's. — Task 2 — step 6 runs the file with a browser when one is found. If the home or no-scroll subtest fails, report the numbers and do not change `HOME_CAP`; it is the design's call.
- `serve()` writes the leads it was given to `roots.json` in the real config directory (scripts/station.js:433-437), and that includes its `cwd`. — Task 3 — the measuring script runs with cwd `F:/ymlab/fankeel`, the main checkout, which the station already knows. That way no new lead is written.
- The station on 127.0.0.1:28888 may be the installed plugin's older build, which has no `/station/v3/tasks` route. — Task 3 — measure through an in-process `serve()` from this worktree's `scripts/station.js`, never through curl against 28888. — Task 2 — shooting the five rows against 28888 is left to verify, after land.

## Task 1: Rebuild the v3 bundle

**Covers:** none — the bundle is the build output of E1, E2 and F's code. Their requirements are covered by their own tasks, and Task 2 registers the render pages R17 names.
**Components:** none
**Files:**
- Modify: `assets/station-v3/app.js` — rebuilt by `npm run build`, now with the PM shell and its tabs
- Modify: `assets/station-v3/app.css` — rebuilt alongside it
- Read: `station-ui/vite.config.ts` — `v3Bundle()`, `v3Out()`: where the build writes
- Read: `station-ui/src/v3/pm/Shell.tsx` — `shell-nav` (group E1)
- Read: `station-ui/src/v3/pm/Tasks.tsx` — `task-table` (group E2)
- Read: `station-ui/src/v3/pm/Detail.tsx` — `detail-thread` (group E2)
- Read: `tests/station-v3-budget.test.js` — the rules the v3 bundle is held to

`assets/station-v3/index.html` is rewritten from `V3_INDEX` (station-ui/vite.config.ts:61) and does not change, so it is not a `Modify:` entry. If `git status` shows it changed, add it to the commit file.

**Interfaces:**
- Consumes: `station-ui/src/v3/pm/Shell.tsx` — `<PmShell tab={'projects'|'tasks'|'reqs'|'commits'|'evidence'|'spend'}>`, route #/pm/<tab> (index 共用介面, group E1); the data-block names row (E1, E2, F).
- Produces: `assets/station-v3/app.js`, which ships `screen`, `shell-nav`, `task-table` and `detail-thread`. Task 2's `ready` selectors wait on them.

**Dispatch:** implementer, opus — the profile floor for this architectural task.

1. Type-check and build the station UI. Both must exit 0:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f/station-ui && npm run check && npm run build
   ```

   Then check that v2 came out unchanged and that v3 changed:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && git status --porcelain assets/station-v2 assets/station-v3
   ```

   You should see lines for `assets/station-v3/app.js` and `assets/station-v3/app.css` only. An `assets/station-v2/` line means stop, as Risks says.

2. Check that the bundle ships every name the render rows will wait on:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node -e "const js=require('fs').readFileSync('assets/station-v3/app.js','utf8');for(const n of ['screen','shell-nav','task-table','detail-thread','home-rail','task-page','gate-page'])console.log(n, new RegExp('[\"\\x27\`]'+n+'[\"\\x27\`]').test(js))"
   ```

   Every name should print `true`. `home-rail`, `task-page` and `gate-page` are still in the bundle, because the old pages draw them while their `pm-<tab>` page is unregistered and the old task page still draws `task-page` under `?tab=`. A `false` for `task-table` or `detail-thread` means stop and report, as Risks says.

3. Run the bundle's own tests. The `@slow` browser tests skip when no browser is found:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node --test tests/station-v3-budget.test.js tests/station-v3-routes.test.js
   ```

   Every test should pass. The render rows still wait on `home-rail`, `task-page` and `gate-page`, which step 2 showed are still shipped.

4. Commit. Write the commit file `.fankeel/build/task-20261127T225042/scratch/commit-g1.md`:

   ```text
   assets/station-v3/app.js
   assets/station-v3/app.css

   build: station v3 bundle with the PM shell and its tabs
   ```

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node scripts/commit.js .fankeel/build/task-20261127T225042/scratch/commit-g1.md
   ```

## Task 2: Render rows — pm-tasks, pm-tasks-305, and v3-home, v3-task, v3-gate on the shell

**Covers:** R17
**Components:** none
**Files:**
- Modify: `.fankeel/render.json` — replace the `v3-home`, `v3-task` and `v3-gate` rows (lines 68, 70, 76); add `pm-tasks` and `pm-tasks-305` after `v3-spend`
- Modify: `tests/station-v3-budget.test.js` — `ROWS` and `SCREENS` for the three repointed rows
- Read: `tests/blocks.test.js` — `v3-home` keeps blocks and no gone cover (:213-237)
- Read: `scripts/blocks.js` — what makes a cover gone (:207)
- Read: `lib/shots.js` — `parseTargets`, used to check that the rows parse
- Read: `tests/render-json-repo.test.js` — every named path exists

**Interfaces:**
- Consumes: `assets/station-v3/app.js` from Task 1 with `task-table` and `detail-thread`; the shell routes `#/`, `#/task/<id>`, `#/gate/<id>` → `<PmShell tab="tasks">` (2026-11-28-pm-station-e-shell.md :115-116, :227, group E1); `GET /station/v3/tasks` and `GET /station/v3/s/<id>/thread` (group D), which the pages read.
- Produces: render.json pages `pm-tasks` and `pm-tasks-305`; `v3-home`, `v3-task` and `v3-gate` waiting on the shell. No other group uses them; verify shoots them.

**Dispatch:** implementer, opus — the profile floor for this architectural task.

1. Write the failing test. In `tests/station-v3-budget.test.js`, replace the `ROWS` block (lines 235-247) with:

   ```js
   // [name, hash, the page group's directory its src must list, the `ready` selector: matches only once the page's data is in]
   // A task tab row waits for its panel to leave 讀取中…, not only for the card: the panel mounts with its own loading line.
   const TAB = SCREEN + '[data-block="task-page"]:has(.tp-panel):not(:has(.tp-panel [data-state="loading"])):not(:has(.tp-panel [data-state="error"]))';
   const TABS = ['files', 'diff', 'chat', 'dispatch', 'spend'];
   // pm-station design §3 R18: #/, #/task/<id> (no ?tab=) and #/gate/<id> open the PM shell's 任務 tab. The rows keep
   // their names (their covers: lines stay), wait on the table or the task's thread, and list station-ui/src/v3/pm/**.
   const PM_TABLE = SCREEN + '[data-block="task-table"]:not([aria-busy="true"])' + NOT_LOADING;
   const PM_DETAIL = SCREEN + '[data-block="detail-thread"]' + NOT_LOADING;
   const ROWS = [
       ['v3-home', '#/', 'station-ui/src/v3/pm/**', PM_TABLE],
       ['v3-list', '#/list', 'station-ui/src/v3/home/**', SCREEN + '[data-block="task-list"]:not([aria-busy="true"]):not([data-state="error"])'],
       ['v3-task', '#/task/' + LIVE_ID, 'station-ui/src/v3/pm/**', PM_DETAIL],
       ...TABS.map((t) => ['v3-task-' + t, '#/task/' + LIVE_ID + '?tab=' + t, 'station-ui/src/v3/task/**', TAB]),
       ['v3-gate', '#/gate/' + LIVE_ID, 'station-ui/src/v3/pm/**', PM_DETAIL],
       ['v3-review', '#/review', 'station-ui/src/v3/review/**', SCREEN + '[data-block="review-overview"]:has([data-block="rv-big"]):not(:has([data-state="loading"]))'],
       ['v3-spend', '#/review/spend', 'station-ui/src/v3/review/**', SCREEN + '[data-block="spend-table"]' + NOT_LOADING],
   ];
   ```

   In `tests/station-v3-budget.test.js`, replace the `v3-home` entry of `SCREENS` (lines 280-283) with:

   ```js
       [['v3-home'],
           '<div data-block="task-pane"><div data-block="task-table" data-state="loading" aria-busy="true"></div></div>',
           '<div data-block="task-pane"><div data-block="task-table" data-state="error" role="alert"></div></div>',
           ['<div data-block="task-pane"><div data-block="task-table"><table></table></div></div>', '<div data-block="task-pane"><div data-block="task-table" data-state="empty"></div></div>', '<div data-block="task-pane"><div data-block="task-table" data-state="filtered-empty"></div></div>']],
   ```

   In `tests/station-v3-budget.test.js`, replace the `v3-task` entry (lines 288-291) with one entry that serves both rows the shell's detail draws:

   ```js
       [['v3-task', 'v3-gate'],
           '<aside data-block="detail"><section data-block="detail-thread" data-state="loading" aria-busy="true"></section></aside>',
           '<aside data-block="detail"><section data-block="detail-thread" data-state="error"></section></aside>',
           ['<aside data-block="detail"><section data-block="detail-thread"></section></aside>', '<aside data-block="detail"><section data-block="detail-thread" data-state="empty"></section></aside>']],
   ```

   Delete the `v3-gate` entry (lines 296-299, from `[['v3-gate'],` to the `data-state="answered"` line), since the entry above now serves it.

2. Run the test and watch it fail on the render.json rows that do not match yet:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node --test --test-name-pattern="render.json shoots every v3 page" tests/station-v3-budget.test.js
   ```

   The run should fail with `v3-home`, because its `ready` is still `home-rail`.

3. In `.fankeel/render.json`, replace the whole `v3-home` line (line 68) with:

   ```json
       { "name": "v3-home", "url": "http://127.0.0.1:28888/v3#/", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/route.ts", "station-ui/src/v3/pm/**", "lib/station-v3-tasks.js", "station-ui/src/v3/Shell.tsx", "station-ui/src/v3/GateDrawer.tsx", "station-ui/src/v3/Palette.tsx", "station-ui/src/v3/home/**", "station-ui/src/v3/task/GateAnswer.tsx", "lib/station-v3.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block=\"task-table\"]:not([aria-busy=\"true\"]):not([data-state=\"loading\"]):not([data-state=\"error\"])" },
   ```

   In `.fankeel/render.json`, replace the whole `v3-task` line (line 70) with:

   ```json
       { "name": "v3-task", "url": "http://127.0.0.1:28888/v3#/task/20e8a5f8-8952-46ed-9fc3-d05ac8782b31", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/route.ts", "station-ui/src/v3/pm/**", "lib/station-v3-tasks.js", "lib/thread.js", "station-ui/src/v3/Shell.tsx", "station-ui/src/v3/task/**", "lib/station-v3-card.js", "lib/station-v3-spend.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block=\"detail-thread\"]:not([data-state=\"loading\"]):not([data-state=\"error\"])" },
   ```

   In `.fankeel/render.json`, replace the whole `v3-gate` line (line 76) with:

   ```json
       { "name": "v3-gate", "url": "http://127.0.0.1:28888/v3#/gate/20e8a5f8-8952-46ed-9fc3-d05ac8782b31", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/route.ts", "station-ui/src/v3/pm/**", "lib/station-v3-tasks.js", "lib/thread.js", "station-ui/src/v3/Shell.tsx", "station-ui/src/v3/task/**", "lib/station-v3-card.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block=\"detail-thread\"]:not([data-state=\"loading\"]):not([data-state=\"error\"])" },
   ```

   In `.fankeel/render.json`, the `v3-spend` row (line 78) is the last entry of `pages`. Add a comma after its closing `}` and insert these two rows after it:

   ```json
       { "name": "pm-tasks", "url": "http://127.0.0.1:28888/v3#/pm/tasks", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/route.ts", "station-ui/src/v3/pm/**", "lib/station-v3-tasks.js", "lib/thread.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block=\"task-table\"]:not([aria-busy=\"true\"]):not([data-state=\"loading\"]):not([data-state=\"error\"])" },
       { "name": "pm-tasks-305", "url": "http://127.0.0.1:28888/v3#/pm/tasks", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/route.ts", "station-ui/src/v3/pm/**", "lib/station-v3-tasks.js", "lib/thread.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "305,900", "ready": "[data-block=\"screen\"] [data-block=\"task-table\"]:not([aria-busy=\"true\"]):not([data-state=\"loading\"]):not([data-state=\"error\"])" }
   ```

4. Check that the five rows parse, follow the v3 rows' `src` rules, wait only on names `app.js` ships, and leave no cover gone:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node -e "
   const fs=require('fs');const {parseTargets}=require('./lib/shots.js');const blocks=require('./scripts/blocks.js');
   const text=fs.readFileSync('.fankeel/render.json','utf8');const t=parseTargets(text);const js=fs.readFileSync('assets/station-v3/app.js','utf8');
   const want=['v3-home','v3-task','v3-gate','pm-tasks','pm-tasks-305'];
   for(const p of JSON.parse(text).pages.filter(p=>want.includes(p.name))){
     const names=[...p.ready.matchAll(/data-block=\"([^\"]+)\"/g)].map(m=>m[1]);
     console.log(p.name,t.pages.has(p.name),p.viewport,p.src.includes('station-ui/src/v3/pm/**'),!p.src.includes('assets/station-v2/**'),names.every(n=>js.includes(JSON.stringify(n))),!p.states);
   }
   const table=blocks.table('.',blocks.load('.').targets).pages.filter(p=>want.includes(p.page));
   for(const p of table)console.log(p.page,'gone',p.covers.filter(c=>!p.blocks.some(b=>b.block===c.block)).length);"
   ```

   You should see `true … true true true true` for every row: `1440,900` for four rows and `305,900` for `pm-tasks-305`. Every row should print `gone 0`.

5. Run the tests that read the repo's render.json and the v3 bundle. They must pass:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node --test tests/station-v3-budget.test.js tests/blocks.test.js tests/render-json-repo.test.js tests/render-json-portable.test.js tests/render-json-cells.test.js tests/render-drill-cells.test.js tests/station-v2-render-json.test.js tests/shots-origins.test.js tests/users-doc.test.js tests/guard-frontend.test.js
   ```

6. If step 5 skipped the browser tests (`no Chromium-family browser`), run the v3 file again with the browser named, so the `ready` markup test and the `@slow` walk run. Use the path from the user's memory note on `FANKEEL_BROWSER`:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe" node --test tests/station-v3-budget.test.js
   ```

   The `ready` markup test must pass. If the `@slow` walk fails on `home` bytes or on a scroll, report the printed numbers, as Risks says, and commit anyway.

7. Commit. Write the commit file `.fankeel/build/task-20261127T225042/scratch/commit-g2.md`:

   ```text
   .fankeel/render.json
   tests/station-v3-budget.test.js

   feat: render pages pm-tasks, pm-tasks-305; v3-home, v3-task, v3-gate wait on the PM shell
   ```

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node scripts/commit.js .fankeel/build/task-20261127T225042/scratch/commit-g2.md --req R17
   ```

## Task 3: The pm 任務 screen in users.md, and the shell in the station guide

**Covers:** R18, R19
**Components:** none
**Files:**
- Modify: `docs/02-architecture/users.md` — `source_of_truth`, a PM shell line under `## Frame`, a `pm 任務` entry in `## Screens`, its `## Scale` row and the measurement note
- Modify: `docs/01-guide/station.md` — frontmatter, the v2 top-bar sentence scoped to `/` and `/v2`, a new section `## 任務管理（/v3）`
- Read: `tests/station-v3-routes.test.js` — how a test drives `serve(opts)`, which returns `{ url, close }`
- Read: `station-ui/src/v3/pm/Shell.tsx` — the tab labels and routes the guide names (group E1)
- Read: `tests/users-doc-scale.test.js` — the Scale row format
- Read: `tests/users-doc.test.js` — the roles table that must not change
- Read: `tests/worktree-land-order.test.js` — the `last_verified` pin on users.md

**Interfaces:**
- Consumes: `GET /station/v3/tasks` — `?cursor=<opaque>&limit=1..100` → `{ rows: [{ stamp, title, project, root, stage, route, state, planDone, planTotal, gaps, tokens, sessions }], next: string | null }` (index 共用介面, group D); `<PmShell tab=…>` with routes #/pm/<tab> and #/pm/tasks/<stamp> (group E1).
- Produces: none.

**Dispatch:** implementer, opus — the profile floor for this architectural task.

1. Measure the `pm 任務` row. Run this from the main checkout, so `serve()` writes no new lead into `roots.json`. It starts an in-process `serve()` from this worktree's code and reads the first page of /station/v3/tasks. fetch decodes gzip, so the byte count is uncompressed. It then walks every page to count tasks and projects, and prints the Scale row:

   ```sh
   cd F:/ymlab/fankeel && node - <<'EOF'
   const { serve } = require('F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f/scripts/station.js');
   (async () => {
       const s = await serve({ port: 0, idleMs: 60e3, open: false });
       // serve() joins a live station on the shared config dir (scripts/station.js:451-455); that one is the installed build, not this worktree.
       if (s.joined) throw new Error('a live station answered at ' + s.url + ' — rerun with serve({ configDir: <a temp dir>, … }) so this worktree serves; never stop the user's station');
       try {
           const body = await (await fetch(s.url + 'station/v3/tasks?limit=100')).text();
           let page = JSON.parse(body);
           let tasks = page.rows.length;
           const projects = new Set(page.rows.map((r) => r.project));
           while (page.next) {
               page = await (await fetch(s.url + 'station/v3/tasks?limit=100&cursor=' + encodeURIComponent(page.next))).json();
               tasks += page.rows.length;
               for (const r of page.rows) projects.add(r.project);
           }
           const bytes = Buffer.byteLength(body).toLocaleString('en-US');
           console.log('| pm 任務 | ' + tasks + ' tasks across ' + projects.size + ' projects | about 1,600 | ' + bytes + ' B — `/station/v3/tasks?limit=100`, the first page; the right panel\'s `/station/v3/s/<id>/thread` loads only on a row\'s selection |');
       } finally {
           s.close();
       }
   })();
   EOF
   ```

   It prints the row, already in the users.md format. The task count should be close to 131. If it is not, write the printed number anyway; it is what was measured. Note `git rev-parse --short HEAD` for the measurement note.

2. In `docs/02-architecture/users.md`, replace the `source_of_truth:` line (line 4) with this one. Leave `last_verified: 2026-11-24` as it is:

   ```md
   source_of_truth: .fankeel/render.json, station-ui/src/components/Shell.tsx, assets/station-v2/index.html, lib/station.js, scripts/station.js, station-ui/package.json, lib/remote.js, hooks/pane.ts, lib/overview-fields.json, hooks/pane-svg.ts, station-ui/src/v3/pm/Shell.tsx, lib/station-v3-tasks.js
   ```

3. In `docs/02-architecture/users.md` `## Frame`, add this bullet after the `- Navigation:` bullet (line 17) and before `- Pane:`:

   ```md
   - PM shell: on `/v3`, `PmShell` in `station-ui/src/v3/pm/Shell.tsx` (route #/pm/<tab>; a task at #/pm/tasks/<stamp>) is a second frame for the one person who runs every project's tasks. A fixed left column holds 專案, 任務, 需求, Commit, 證據 and 花費, with 設定 at the bottom; each is one filterable table, and the selected row's detail opens in a right panel. At 305 wide the column moves to the bottom, the table becomes cards and the panel opens as a full page. `/v3#/`, `/v3#/task/<id>` and `/v3#/gate/<id>` open this shell on the 任務 tab; `/v3#/task/<id>?tab=…` keeps the older task page, and `/v2` is unchanged.
   ```

4. In `docs/02-architecture/users.md` `## Screens`, add this entry after `- Pane overview …` (line 102), as the last entry:

   ```md
   - pm 任務 (the `/v3#/pm/tasks` table: one row per task across every project, with its stage bar, plan n/m, tokens and the requirement thread's 缺 count; the selected task's thread in the right panel) — kind: dashboard
   ```

5. In `docs/02-architecture/users.md` `## Scale`, add the row step 1 printed as the last row of the table, after `| Pane overview | … |` (line 121). Its shape:

   ```md
   | pm 任務 | 131 tasks across 32 projects | about 1,600 | 61,234 B — `/station/v3/tasks?limit=100`, the first page; the right panel's `/station/v3/s/<id>/thread` loads only on a row's selection |
   ```

   The numbers in this fence only show the shape. Paste the line step 1 printed, not this one.

6. In `docs/02-architecture/users.md`, after the last bullet under `measured:` (`- Transcript: …`, line 130), add this bullet. Use the HEAD sha from step 1 and today's date:

   ```md
   - pm 任務: measured 2026-11-28 at <the short sha step 1 noted>, through an in-process `serve()` of this worktree's `scripts/station.js` over this machine's registries, run from the main checkout. Tasks and projects are counted over every page of `/station/v3/tasks?limit=100`; the bytes are the first page's body, uncompressed. About 1,600 a year is the ~5 recorded tasks a day of `Recorded tasks` above, over twelve months, less the sessions grouped into one task. The first page's cap is 200 KB with 1,600 fixture tasks, asserted in `tests/station-v3-tasks.test.js` (group D); the thread's cap is 50 KB for 20 `R`s.
   ```

7. Check the users.md tests:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node --test tests/users-doc-scale.test.js tests/users-doc.test.js tests/worktree-land-order.test.js
   ```

8. In `docs/01-guide/station.md`, replace the frontmatter (lines 1-5) with:

   ```md
   ---
   status: current
   last_verified: 2026-11-28
   source_of_truth: docs/90-agent/reference/station.md, station-ui/src/App.tsx, lib/station.js, lib/desktop.js, station-ui/src/v3/pm/Shell.tsx, lib/station-v3-tasks.js
   ---
   ```

9. In `docs/01-guide/station.md` line 22, the sentence about the top bar is v2's. Replace its opening `頁首是一條頂列：` with:

   ```md
   `/` 與 `/v2` 的頁首是一條頂列：
   ```

10. In `docs/01-guide/station.md`, insert this section after the 關卡 paragraph that ends 「…專案卡則連到專案的架構圖。」 and the board paragraph after it (line 36), before `## 週報`. Check the tab labels against `station-ui/src/v3/pm/Shell.tsx`. If the code names one differently, write the code's word:

    ```md
    ## 任務管理（/v3）

    `/v3#/pm/tasks` 是給一個人管很多專案任務用的另一個入口：左邊一排固定的分頁，每個分頁是一張可以篩選的表，點一列，右邊打開那一列的細節。`/v2` 照舊不動；`/v3#/`、`/v3#/task/<id>` 與 `/v3#/gate/<id>` 也會在這個殼裡打開「任務」分頁，後兩個直接打開那個任務；帶 `?tab=` 的 `/v3#/task/<id>?tab=…` 仍是原本的 v3 任務頁。

    左邊的分頁由上而下是「專案」「任務」「需求」「Commit」「證據」「花費」，最下面是「設定」。一打開選在「任務」，頂列有搜尋框。

    | 分頁 | 網址 | 看什麼 |
    |---|---|---|
    | 任務 | `#/pm/tasks` | 所有專案的任務排成一張表，一個 `task-<stamp>` 一列，它的幾個 session 收在同一列：狀態、任務、專案、站（七格的條）、plan n/m、token、需求線「缺 n」。上面可以篩「進行中」「等你批准」「停了沒收」「全部」，旁邊有專案、站、排序三個選單。一次讀 100 列，捲到底再讀下一頁。 |
    | 專案 | `#/pm/projects` | 任務表照專案分組，每組寫幾個任務、plan n/m 的加總與 token 的加總。 |
    | 需求 | `#/pm/reqs` | 每個任務 design 寫的 `R` 編號跨任務排成一張表，每列標著任務與專案；可以只看一個專案，或只看有「缺」的。 |
    | Commit | `#/pm/commits` | 同上，一列一個 commit，附它屬於哪個任務、哪個 `R`。 |
    | 證據 | `#/pm/evidence` | 同上，一列一筆 verify 寫的證據。 |
    | 花費 | `#/pm/spend` | 在殼裡打開原本的花費頁（`/v3#/review/spend`）。 |

    在任務表點一列，網址變成 `#/pm/tasks/<stamp>`，右邊打開這個任務：最上面是麵包屑與七站的鏈，接著是 gate 框（問你什麼、前面每一站的四行摘要、一顆「去批准」），再來是需求線、「程式做了什麼」（每個 commit 一行，附「為什麼」）、按站分的花費（和已完成任務的中位數比），最後一個連結打開原本的 v3 任務頁，那裡還有檔案、diff、對話與派工分頁。站的完整報告要點開才讀，在共用的報告渲染做好之前先以純文字顯示。

    需求線把一個任務從頭串到尾：R1 → 元件 → plan 任務 → commit → 證據。`R` 編號是 design 寫在每條承諾開頭的（`- R1 推播失敗要重試三次`），plan 的每個任務寫 `**Covers:** R1, R3`，commit 帶 `Fankeel-Req: R1,R3`，verify 的證據表多一欄 `R`。元件是那個 plan 任務的檔案所在的最上層資料夾（`lib/`、`station-ui/`、`skills/`）；一個任務跨兩個資料夾就標兩個，沒列檔案的寫「未列檔案」。哪一段接不上就寫「缺」，任務表上的「缺 n」就是這個任務有幾段接不上。每個 `R` 最多列 20 個 commit、20 筆證據，再多寫「還有 n」。還沒過 design 的任務寫「design 站之後才有需求線」；spec 沒有 `R` 編號時只有一列「spec 沒有 R 編號」，標「缺」；這套編號上線之前就做完的任務寫「舊格式，沒有需求線」。

    手機寬度（最窄 305）時，左邊那排分頁移到畫面底部，表改成一張張卡片，點一張整頁打開細節。

    任務表的第一頁只讀 `/station/v3/tasks` 的 100 列，不跑 git，plan n/m 與「缺 n」來自 ledger 與 plan 的 Coverage 表；右邊的細節在點了那一列之後才讀 `/station/v3/s/<id>/thread`。
    ```

11. Check that the guide's own test still passes:

    ```sh
    cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node --test tests/weekly-skill.test.js
    ```

12. Commit. Write the commit file `.fankeel/build/task-20261127T225042/scratch/commit-g3.md`:

    ```text
    docs/02-architecture/users.md
    docs/01-guide/station.md

    docs: pm 任務 screen and scale in users.md; the /v3 PM shell in the station guide
    ```

    ```sh
    cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node scripts/commit.js .fankeel/build/task-20261127T225042/scratch/commit-g3.md --req R18,R19
    ```

## Coverage

| R | promise | task |
|---|---|---|
| R17 | At 305 wide — the narrowest phone page `.fankeel/render.json` declares — the tabs move to a bottom bar, the table becomes cards, and the panel opens as a full page; render.json gains `pm-tasks` and `pm-tasks-305`. | Task 2 |
| R18 | `/v3#/task/<id>` and `/v3#/gate/<id>` open the new shell on that task; v2 stays at `/v2`. docs/01-guide/station.md describes the shell. | Task 3 |
| R19 | A new `/station/v3/tasks?cursor=&limit=100` returns task rows; n/m and 缺 n come from the ledger and the Coverage table counts, without git. Its first page with 1,600 fixture tasks stays under 200 KB, a test asserts it. | Task 3 |
