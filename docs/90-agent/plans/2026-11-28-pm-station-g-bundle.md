---
status: design-intent
task: task-20261127T225042
last_verified: 2026-11-28
---

# PM station, group G (bundle, render pages, docs) Implementation Plan

**Goal:** ship the PM shell groups D, E and F wrote: rebuild the committed v3 bundle once, register its two render pages, and write the shell into the user map and the user guide.
**Architecture:** `npm run build` in `station-ui/` writes `assets/station-v3/` through `v3Bundle()` (station-ui/vite.config.ts:113). Two rows are added to `.fankeel/render.json`, one at 1440×900 and one at 305×900. users.md gains a `pm 任務` screen whose `## Scale` row is measured from `/station/v3/tasks` against this machine's registries. docs/01-guide/station.md gains a section on the `/v3#/pm` shell, in Traditional Chinese.
**Tech Stack:** Vite 8.3.8, React 19.3.1, Tailwind 4.3.5 (station-ui/package.json devDependencies); Node's built-in `node:test`; the station's own `serve()` (scripts/station.js:430).
**Spec:** [2026-11-28-pm-station-design.md](2026-11-28-pm-station-design.md)
**Planned at:** 631993576

## Global Constraints

- No dependency is added anywhere. The root `package.json` has no `dependencies`, and nothing under `station-ui/` ships (docs/02-architecture/users.md:15).
- `npm run build` in `station-ui/` writes `assets/station-v2/` and then `assets/station-v3/` (station-ui/vite.config.ts:157 `plugins: [react(), tailwindcss(), indexHtml(), lazyBundles(), v3Bundle()]`). The v3 build empties its own folder first (station-ui/vite.config.ts:106 `emptyOutDir: true`).
- `assets/station-v3/` holds exactly `app.css`, `app.js` and `index.html` (tests/station-v3-budget.test.js:40-42).
- `app.js` parses as a classic script. It contains no `import.meta`, no `import(`, no `process.env` and no `station-data.js` (tests/station-v3-budget.test.js:52-59). It carries the `screen` data-block (tests/station-v3-budget.test.js:61-63).
- A render.json row whose name starts `v3-` is held to the fixed `ROWS` list and the `SCREENS` markup (tests/station-v3-budget.test.js:239-247, :316-339). The two new rows are named exactly `pm-tasks` and `pm-tasks-305` (design §3), so neither of those lists has to change. They still follow the v3 rows' rules: `src` lists `assets/station-v3/**` and `scripts/station.js`, and never `assets/station-v2/**` (tests/station-v3-budget.test.js:261-263).
- 305 is the narrowest phone viewport render.json declares (`"viewport": "305,900"`, .fankeel/render.json:28 and :31).
- users.md keeps `last_verified: 2026-11-24` (tests/worktree-land-order.test.js:53, `/^last_verified: 2026-11-24$/m`). Do not bump it.
- users.md `## Scale` has one row per `## Screens` entry, in the same order. The name is the text before ` (`. Each row has four cells, a digit in cells 2 and 3, and bytes matching `\d+(,\d{3})* B` in cell 4. The section keeps a `measured: ` line (tests/users-doc-scale.test.js:34-50).
- users.md keeps the phrase `the four tabs 現在, 工作, 檔案 and 回顧` and the line saying the 11-18 side nav was `replaced` (tests/users-doc-scale.test.js:52-56). It also keeps the roles table and `roles ↔ render.json: match` unchanged (tests/users-doc.test.js:13-22).
- docs/01-guide/ pages are written in Traditional Chinese. This plan is written in English.
- Commits go through `node scripts/commit.js <commit file>`: the paths one per line, a blank line, then the message (scripts/commit.js:4-8). Version numbers move only through `scripts/version.js`, and that happens at land, not in this group (CONTRIBUTING.md:29).
- Run one `npm test` at a time (docs/01-guide/development.md:217). An implementer runs only the test commands its own task names.

## Risks

- `npm run build` also rewrites `assets/station-v2/`, which this group does not own. That is fine when v2's source has not changed since its last commit, because the output comes out byte for byte the same. — Task 1 — after the build, `git status --porcelain assets/station-v2` must print nothing. If it prints anything, stop: commit nothing under `assets/station-v2/` and report the paths.
- Groups E and F choose the data-block names the shell draws. The mockup names `task-table` and `phone-shell`, but the code may differ, and this plan's `ready` selectors assume `task-table`. — Task 1 — step 2 searches the built `app.js` and `station-ui/src/v3/pm/` for the names before render.json is written. If `task-table` is missing, use the block E's `PmShell` draws around the 任務 table, and report the change.
- `serve()` writes the leads it was given to `roots.json` in the real config directory (scripts/station.js:433-437), and that includes its `cwd`. — Task 2 — the measuring script runs with cwd `F:/ymlab/fankeel`, the main checkout, which the station already knows. That way no new lead is written.
- The station on 127.0.0.1:28888 may be the installed plugin's older build, which has no `/station/v3/tasks` route. — Task 2 — measure through an in-process `serve()` from this worktree's `scripts/station.js`, never through curl against 28888. — Task 1 — shooting `pm-tasks` against 28888 is left to verify, after land.

## Task 1: Rebuild the v3 bundle and register pm-tasks, pm-tasks-305

**Covers:** R17
**Components:** none
**Files:**
- Modify: `assets/station-v3/app.js` — rebuilt by `npm run build`, now with the PM shell
- Modify: `assets/station-v3/app.css` — rebuilt alongside it
- Modify: `.fankeel/render.json` — two pages, `pm-tasks` and `pm-tasks-305`, after `v3-spend`
- Read: `station-ui/vite.config.ts` — `v3Bundle()`, `v3Out()`: where the build writes
- Read: `station-ui/src/v3/pm/Shell.tsx` — the data-block names `PmShell` draws (group E)
- Read: `tests/station-v3-budget.test.js` — the rules the v3 bundle and v3 rows are held to
- Read: `lib/shots.js` — `parseTargets`, used to check that the two rows parse

`assets/station-v3/index.html` is rewritten from `V3_INDEX` (station-ui/vite.config.ts:61) and does not change, so it is not a `Modify:` entry. If `git status` shows it changed, add it to the commit file.

**Interfaces:**
- Consumes: `station-ui/src/v3/pm/Shell.tsx` — `<PmShell tab={'projects'|'tasks'|'reqs'|'commits'|'evidence'|'spend'}>`, route #/pm/<tab> (index 共用介面, group E); `GET /station/v3/tasks` (group D), which the page reads.
- Produces: render.json pages `pm-tasks` and `pm-tasks-305`. No other group uses them; verify shoots them.

**Dispatch:** implementer, opus — the profile floor for this architectural task.

1. Type-check and build the station UI. Both must exit 0:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f/station-ui && npm run check && npm run build
   ```

   Then check that v2 came out unchanged and v3 changed:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && git status --porcelain assets/station-v2 assets/station-v3
   ```

   Expect lines for `assets/station-v3/app.js` and `assets/station-v3/app.css` only. Any `assets/station-v2/` line means stop, as Risks says.

2. Check that the bundle ships the names the `ready` selectors will wait on:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node -e "const js=require('fs').readFileSync('assets/station-v3/app.js','utf8');for(const n of ['screen','shell-nav','task-table'])console.log(n, new RegExp('[\"\\x27\`]'+n+'[\"\\x27\`]').test(js))"
   ```

   Expect `screen true`, `shell-nav true` and `task-table true`. A `false` for `task-table` is the second risk: search the PM shell's source (group E's Shell.tsx and the files beside it) for `data-block=` and use the name on the element holding the 任務 rows in both rows below.

3. In `.fankeel/render.json`, the `v3-spend` row (line 78) is the last entry of `pages`. Add a comma after its closing `}` and insert these two rows after it:

   ```json
       { "name": "pm-tasks", "url": "http://127.0.0.1:28888/v3#/pm/tasks", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/route.ts", "station-ui/src/v3/pm/**", "lib/station-v3-tasks.js", "lib/thread.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"task-table\"]:not([aria-busy=\"true\"]):not([data-state=\"loading\"]):not([data-state=\"error\"])" },
       { "name": "pm-tasks-305", "url": "http://127.0.0.1:28888/v3#/pm/tasks", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/route.ts", "station-ui/src/v3/pm/**", "lib/station-v3-tasks.js", "lib/thread.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "305,900", "ready": "[data-block=\"task-table\"]:not([aria-busy=\"true\"]):not([data-state=\"loading\"]):not([data-state=\"error\"])" }
   ```

4. Check that both rows parse, follow the v3 rows' `src` rules, and wait only on names `app.js` ships:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node -e "
   const fs=require('fs');const {parseTargets}=require('./lib/shots.js');
   const text=fs.readFileSync('.fankeel/render.json','utf8');const t=parseTargets(text);const js=fs.readFileSync('assets/station-v3/app.js','utf8');
   for(const p of JSON.parse(text).pages.filter(p=>p.name.startsWith('pm-'))){
     const names=[...p.ready.matchAll(/data-block=\"([^\"]+)\"/g)].map(m=>m[1]);
     console.log(p.name,t.pages.has(p.name),p.viewport,p.src.includes('assets/station-v3/**'),!p.src.includes('assets/station-v2/**'),names.every(n=>js.includes(JSON.stringify(n))));
   }"
   ```

   Expect `pm-tasks true 1440,900 true true true` and `pm-tasks-305 true 305,900 true true true`.

5. Run the tests that hold the bundle and the render rows. They must pass. The `@slow` browser tests skip when no browser is found:

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node --test tests/station-v3-budget.test.js tests/station-v3-routes.test.js tests/guard-frontend.test.js
   ```

6. Commit. Write the commit file `.fankeel/build/task-20261127T225042/scratch/commit-g1.md`:

   ```text
   assets/station-v3/app.js
   assets/station-v3/app.css
   .fankeel/render.json

   feat: station v3 bundle with the PM shell; render pages pm-tasks, pm-tasks-305
   ```

   ```sh
   cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node scripts/commit.js .fankeel/build/task-20261127T225042/scratch/commit-g1.md --req R17
   ```

## Task 2: The pm 任務 screen in users.md, and the shell in the station guide

**Covers:** R18, R19
**Components:** none
**Files:**
- Modify: `docs/02-architecture/users.md` — `source_of_truth`, a PM shell line under `## Frame`, a `pm 任務` entry in `## Screens`, its `## Scale` row and the measurement note
- Modify: `docs/01-guide/station.md` — frontmatter, the v2 top-bar sentence scoped to `/` and `/v2`, a new section `## 任務管理（/v3）`
- Read: `tests/station-v3-budget.test.js` — how a test drives `serve(opts)`, which returns `{ url, close }` (:129-148)
- Read: `station-ui/src/v3/pm/Shell.tsx` — the tab labels and routes the guide names (group E)
- Read: `tests/users-doc-scale.test.js` — the Scale row format
- Read: `tests/users-doc.test.js` — the roles table that must not change
- Read: `tests/worktree-land-order.test.js` — the `last_verified` pin on users.md

**Interfaces:**
- Consumes: `GET /station/v3/tasks` — `?cursor=<opaque>&limit=1..100` → `{ rows: [{ stamp, title, project, root, stage, route, state, planDone, planTotal, gaps, tokens, sessions }], next: string | null }` (index 共用介面, group D); `<PmShell tab=…>` with routes #/pm/<tab> and #/pm/tasks/<stamp> (group E).
- Produces: none.

**Dispatch:** implementer, opus — the profile floor for this architectural task.

1. Measure the `pm 任務` row. Run this from the main checkout, so `serve()` writes no new lead into `roots.json`. It starts an in-process `serve()` from this worktree's code and reads the first page of /station/v3/tasks. fetch decodes gzip, so the byte count is uncompressed. It then walks every page to count tasks and projects, and prints the Scale row:

   ```sh
   cd F:/ymlab/fankeel && node - <<'EOF'
   const { serve } = require('F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f/scripts/station.js');
   (async () => {
       const s = await serve({ port: 0, idleMs: 60e3, open: false });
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
   - PM shell: on `/v3`, `PmShell` in `station-ui/src/v3/pm/Shell.tsx` (route #/pm/<tab>; a task at #/pm/tasks/<stamp>) is a second frame for the one person who runs every project's tasks. A fixed left column holds 專案, 任務, 需求, Commit, 證據 and 花費, with 設定 at the bottom; each is one filterable table, and the selected row's detail opens in a right panel. At 305 wide the column moves to the bottom, the table becomes cards and the panel opens as a full page. `/v3#/task/<id>` and `/v3#/gate/<id>` open this shell on that task; `/v2` is unchanged.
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

   `/v3#/pm/tasks` 是給一個人管很多專案任務用的另一個入口：左邊一排固定的分頁，每個分頁是一張可以篩選的表，點一列，右邊打開那一列的細節。`/v2` 照舊不動；`/v3#/task/<id>` 與 `/v3#/gate/<id>` 也會在這個殼裡打開那個任務。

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

11. Check the guide's own test still passes:

    ```sh
    cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node --test tests/weekly-skill.test.js
    ```

12. Commit. Write the commit file `.fankeel/build/task-20261127T225042/scratch/commit-g2.md`:

    ```text
    docs/02-architecture/users.md
    docs/01-guide/station.md

    docs: pm 任務 screen and scale in users.md; the /v3 PM shell in the station guide
    ```

    ```sh
    cd F:/ymlab/fankeel/.claude/worktrees/intelligent-lichterman-33e12f && node scripts/commit.js .fankeel/build/task-20261127T225042/scratch/commit-g2.md --req R18,R19
    ```

## Coverage

| R | promise | task |
|---|---|---|
| R17 | At 305 wide — the narrowest phone page `.fankeel/render.json` declares — the tabs move to a bottom bar, the table becomes cards, and the panel opens as a full page; render.json gains `pm-tasks` and `pm-tasks-305`. | Task 1 |
| R18 | `/v3#/task/<id>` and `/v3#/gate/<id>` open the new shell on that task; v2 stays at `/v2`. docs/01-guide/station.md describes the shell. | Task 2 |
| R19 | A new `/station/v3/tasks?cursor=&limit=100` returns task rows; n/m and 缺 n come from the ledger and the Coverage table counts, without git. Its first page with 1,600 fixture tasks stays under 200 KB, a test asserts it. | Task 2 |
