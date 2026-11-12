---
status: design-intent
last_verified: 2026-11-13
---

# TODO 全表盤點 11-13 F 組（小補丁）Implementation Plan

**Goal:** 收掉 docs-16、audit-7、audit-8 三筆缺口，並依使用者決定把 station-95 以 `todo.js done` 關掉。
**Architecture:** docs-16 在 `scripts/docs-health.js` 加一格 `flows`（讀 `scripts/docs-audit.js` sweep 已有的 `flows`），並把 drive.md 與 registry.md 改成程式實際行為；audit-7 把 `scripts/bench.js` 的兩個 `--cap` 迴圈判斷抽進新的 `lib/benchcap.js`（`batch` 與 `calls`），用替身函式數呼叫次數，不用假 claude；audit-8 只補一個測試檔，斷言 `record.js show` 的「任務卡：<path>」那行。
**Tech Stack:** Node >=22.13（`package.json` engines），`node:test`，無任何依賴。
**Spec:** [../records/task-20261112T194201/survey.md](../records/task-20261112T194201/survey.md)
**Index:** [2026-11-13-patrol-index.md](2026-11-13-patrol-index.md)（F 組；與他組無共用介面，`depends on: none`）

## Global Constraints

- 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`。`lib/` 不得 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）——`lib/benchcap.js` 只 require `./bench.js`。
- 每個匯出名都要有 importer（`tests/source.test.js:144`）；新檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。`lib/benchcap.js` 只匯出 `batch`、`calls`，兩者都由 `scripts/bench.js` 使用。
- 不加依賴：`package.json` 沒有 `dependencies`，`"private": true`，`engines.node` 是 `>=22.13`。
- 檔頭 `'use strict';`，4 格縮排（`lib/`、`scripts/`、多數 `tests/`），單引號。測試用的暫存目錄一律從 `tests/tmp.js` 拿（`tmp(prefix)`）。
- `capStop` 的行為已被 `tests/bench-rules-arm.test.js:44-49` 釘住：剩 $0.50 以上可跑，訊息是 `capped: $14.51 of $15 spent — stopped before round 3 (fix-bug bare), 8 of 12 runs done`；`CAP_FLOOR = 0.5`（`lib/bench.js:53`）。不改 `lib/bench.js`。
- `record.js show` 的卡片行形狀：`'任務卡：' + recordsRel(root) + '/task-' + <started 去掉 -: 取前 15 字> + '/card.md'`，只在檔案存在時印（`scripts/record.js:750-752`）；`recordsRel` 是 `docs.bucketFor(root, 'records').rel`（`scripts/record.js:144-146`）。
- `docs-audit` 的 `sweep()` 回傳 `flows: [{ file, line, name, unknown }]`（`scripts/docs-audit.js:827-830`、`:874`），`defects()` 已把它算進去（`:1023`）。
- TODO 一律用 `node scripts/todo.js done <id> --sha <sha> --session <id>` 關，`--sha` 必填（`lib/todo.js:549`）；沒有 `TODO.md`（`CONTRIBUTING.md:27`）。在 worktree 裡跑時用該 worktree 的 `scripts/todo.js`，不要帶 `--root` 指回主 checkout。
- 實作者只跑自己的測試檔，不跑整套；整套由 parent 在 commit 前跑 `suite.js --fast`。
- 改到的 reference 頁把 frontmatter `last_verified` 改成 `2026-11-13`；`node scripts/docs-check.js` 不得多出新發現。
- 版本號不在本組動（land 時 `scripts/version.js` 處理）。

## Risks

- `scripts/docs-health.js` 多一格 `flows` 會讓 `tests/station-docs-health.test.js:48` 的六格斷言轉紅；該檔已在 F 組 owns — Task 1 — 第 1 步同時把第 48 行改成七格、第 37 行測試名改 `seven cells`、第 56 行後補 `flows` 為 null 的斷言（該檔只有這兩行寫死六格，已逐行確認）。
- 文件頁 `assets/station/docs-page.js` 用自己的 `kinds()` 清單畫格，不會自動顯示 `flows` 格；docs-16 的完成條件只要求 docs-health 輸出有這欄，畫面不在本組範圍 — Task 1 — 只確認 `docs-page.js` 遇到未知的 cell key 不會壞（它只讀 `kinds()` 列出的 key）。
- 把 `scripts/bench.js` 的迴圈改成 callback 後，`break` 變成 `return`，行為需逐行等價（`row.error` 寫入時機、`stopped.txt` 與 provenance 的寫入順序） — Task 2 — 先跑 `node --test tests/bench-rules-arm.test.js tests/bench.test.js` 確認原有測試全綠，再改。
- `record.js show` 在沒有 git 的暫存目錄裡跑 `taskcard.cardOf` — Task 3 — `tests/taskcard.test.js:79-89` 已證明 bare 目錄不會 throw，照它的種子形狀寫。

## Task 1: docs-16 — docs-health 的 flows 格、drive.md 的 handoverAt、registry.md 的檔案計數

**Files:**
- Modify: `scripts/docs-health.js` — `one()` 的 `cells` 加 `flows`，檔頭「six cells」改「seven cells」
- Modify: `docs/90-agent/reference/drive.md` — 第 5 步補 drive 答交棒時寫 `handoverAt`
- Modify: `docs/90-agent/reference/registry.md` — 第 3、18、34、40、41、46 行：日期，與「五個檔／四個 sibling／第六個 EMITTED 名」改成不寫死數字
- Read: `scripts/docs-audit.js` — `sweep()` 的 `flows` 形狀（`:827-830`）
- Read: `scripts/drive.js` — `:163-166` `handoverAnswered`、`:210-224` 交棒寫入與 `gateClose`
- Read: `lib/registry.js` — `:903-911` `handover()`
- Read: `lib/station.js` — `:1391-1392` `MODULES`、`EMITTED`
- Read: `lib/flows.js` — `regionsIn`、`renderRegions`
- Read: `tests/docs-audit-flows.test.js` — 種子頁與 region 的寫法
- Read: `lib/docs.js` — `write`、`PRESETS.flat`（新測試的 `project()` 用它鋪 docs 佈局）
- Read: `assets/station/docs-page.js` — `kinds()` 只畫它列出的 cell key（Risks 第二條要確認未知 key 不會壞）
- Test: `tests/docs-health-flows.test.js`
- Test: `tests/station-docs-health.test.js` — 第 37 行測試名、第 48 行的格名清單、第 56 行後補 `flows` 為 null

**Interfaces:**
- Consumes: `audit.sweep(dir, since, now).flows: Array<{file: string, line: number, name: string, unknown: boolean}>`；`station.EMITTED: string[]`
- Produces: `health.health(dirs, now).projects[i].cells.flows: { n: number, items: Array<{path: '<file>:<line>', name: string, unknown: boolean}> } | null`；Task 1 的 commit（Task 3 用它的 sha 關 docs-16）

**Dispatch:** implementer, sonnet — 計畫帶了全部程式與文字；轉錄加測試。

1. Write the failing test.

   新檔 `tests/docs-health-flows.test.js`：

   ```js
   'use strict';
   // docs-16: the 文件 page's health row carries a flows cell — docs-audit already
   // counts a stale or unknown generated flow region as a defect — and the two
   // reference pages this batch left behind say what the code does.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const docs = require('../lib/docs.js');
   const flows = require('../lib/flows.js');
   const station = require('../lib/station.js');
   const health = require('../scripts/docs-health.js');
   const tmp = require('./tmp.js');

   const REPO = path.join(__dirname, '..');
   const NOW = Date.UTC(2026, 10, 13, 12, 0, 0);
   const HEAD = '---\nstatus: current\nlast_verified: 2026-11-13\n---\n\n# Guide\n\n';
   const region = (name, body) => ['<!-- flow:' + name + ' -->', body, '<!-- /flow -->'].join('\n');
   const STALE = '```mermaid\nflowchart TB\n  old --> route\n```';
   const page = (...rel) => fs.readFileSync(path.join(REPO, ...rel), 'utf8');

   function project(files) {
       const root = tmp('fankeel-docs-health-flows-');
       for (const [rel, body] of Object.entries(files)) {
           const full = path.join(root, ...rel.split('/'));
           fs.mkdirSync(path.dirname(full), { recursive: true });
           fs.writeFileSync(full, body);
       }
       docs.write(root, docs.PRESETS.flat);
       return root;
   }

   test('a stale generated region and an unknown one fill the flows cell, path:line and name each', () => {
       const stale = HEAD + region('route', STALE) + '\n';
       const unknown = HEAD + region('routes', STALE) + '\n';
       const root = project({ 'docs/README.md': '# docs\n\n- [a](a.md)\n- [b](b.md)\n', 'docs/a.md': stale, 'docs/b.md': unknown });
       const p = health.health([{ pkey: 'f', name: 'flows', dir: root }], NOW).projects[0];
       assert.equal(p.cells.flows.n, 2);
       assert.deepEqual(p.cells.flows.items.slice().sort((x, y) => x.path.localeCompare(y.path)), [
           { path: 'docs/a.md:' + flows.regionsIn(stale)[0].line, name: 'route', unknown: false },
           { path: 'docs/b.md:' + flows.regionsIn(unknown)[0].line, name: 'routes', unknown: true },
       ]);
   });

   test('a region matching what lib/flows.js draws leaves the flows cell null', () => {
       const root = project({ 'docs/README.md': '# docs\n\n- [a](a.md)\n', 'docs/a.md': HEAD + flows.renderRegions(region('route', '')) + '\n' });
       assert.equal(health.health([{ pkey: 'g', name: 'fresh', dir: root }], NOW).projects[0].cells.flows, null);
   });

   test('drive.md says the handover answer writes handoverAt through registry.handover', () => {
       const text = page('docs', '90-agent', 'reference', 'drive.md');
       assert.match(text, /`handoverAt`/);
       assert.match(text, /`registry\.handover`/);
       assert.match(text, /`registry\.gateClose`/);
   });

   test('registry.md counts no station files by hand: EMITTED is the list', () => {
       const text = page('docs', '90-agent', 'reference', 'registry.md');
       for (const stale of [/five files/, /four siblings/, /sixth `EMITTED`/, /excludes all five/, /three assets/]) assert.doesNotMatch(text, stale);
       assert.match(text, /every name in `EMITTED`/);
       assert.ok(station.EMITTED.length > 6, 'the list the old wording counted has outgrown it');
       assert.ok(station.EMITTED.includes('station/detail'), 'the one directory the detail row names');
   });
   ```

   In `tests/station-docs-health.test.js`, 第 37 行換成：

   ```js
   test('a project reads as seven cells: drift, index and broken here, the rest null', () => {
   ```

   In `tests/station-docs-health.test.js`, 第 48 行換成：

   ```js
       assert.deepEqual(Object.keys(p.cells).sort(), ['broken', 'diagram', 'drift', 'flows', 'index', 'landed', 'unfiled']);
   ```

   In `tests/station-docs-health.test.js`, 第 56 行 `assert.equal(p.cells.diagram, null);` 之後加一行：

   ```js
       assert.equal(p.cells.flows, null);
   ```

2. Run it and watch it fail.

   ```sh
   node --test tests/docs-health-flows.test.js tests/station-docs-health.test.js
   ```

   預期：`station-docs-health` 的第一個測試紅（沒有 `flows` 鍵）；新檔四個測試都紅（`cells.flows` 是 `undefined`；drive.md 沒有 `handoverAt`；registry.md 仍有 `five files`）。

3. Write the minimal implementation — `scripts/docs-health.js`.

   In `scripts/docs-health.js`, 檔頭第 4 行把 `six cells read off scripts/docs-audit.js's sweep and` 換成：

   ```js
   // searchDirs), seven cells read off scripts/docs-audit.js's sweep and
   ```

   In `scripts/docs-health.js`, `one()` 的 `cells` 裡，`diagram:` 那行之後加一行：

   ```js
               flows: cell((a.flows || []).map((x) => ({ path: x.file + ':' + x.line, name: x.name, unknown: x.unknown }))),
   ```

4. Write the minimal implementation — `docs/90-agent/reference/drive.md`.

   In `docs/90-agent/reference/drive.md`, frontmatter 改成：

   ```md
   ---
   status: current
   last_verified: 2026-11-13
   source_of_truth: scripts/drive.js, lib/handoff.js, lib/render.js, lib/registry.js
   ---
   ```

   In `docs/90-agent/reference/drive.md`, 第 23 行（第 5 步）整行換成：

   ```md
   5. The first question's answer decides: its own option one runs `task.js stage <next>` (or `task.js down` at the route's end), a pause runs `task.js next`, and anything else runs the same stage again with the answer file's path in the prompt. Before option one moves the stage, the driver records the gate as answered with `registry.gateClose`, since no `AskUserQuestion` ran for `hooks/resume.js` to see; and when that answer is the handover — the stage and label `handoverLabels` names — it first makes the write `hooks/resume.js` makes: `registry.handover` sets `handoverAt` and pre-answers every later stage of the route, with the profile's `preanswer.rules`. Either write failing stops the drive on `error`, its `detail` naming the gate.
   ```

5. Write the minimal implementation — `docs/90-agent/reference/registry.md`.

   In `docs/90-agent/reference/registry.md`, frontmatter 第 3 行改成 `last_verified: 2026-11-13`：

   ```md
   last_verified: 2026-11-13
   ```

   In `docs/90-agent/reference/registry.md`, 第 18 行（樹狀圖）換成：

   ```md
   │   ├── .gitignore          sessions/, map.md, build/, index.html and station/ — every name in the station's EMITTED
   ```

   In `docs/90-agent/reference/registry.md`, 第 34 行裡這一段 `— two names that cover the five files and the directory it emits, rather than the `EMITTED` list itself, because a directory is one line where five paths under it would be five` 換成：

   ```md
   — two names that cover every name in `EMITTED` (`lib/station.js`): `index.html`, and under `station/` the page's stylesheets and scripts, `station-data.js`, `flows.json` and the `detail` directory — rather than the list itself, because one directory line covers what would otherwise be one line per emitted file, and a module added to the page needs no new line
   ```

   In `docs/90-agent/reference/registry.md`, 第 40 行與第 41 行的第一欄各有一處 `, and its four siblings under `station/``，兩處都換成：

   ```md
   , and the rest of `EMITTED` under `station/`
   ```

   In `docs/90-agent/reference/registry.md`, 第 40 行第三欄的 `the station page — a static shell, its three assets and the scan.` 換成：

   ```md
   the station page — a static shell, its stylesheets and scripts (`MODULES`, read off the shell by `modulesOf`), `station-data.js` holding the scan, and `flows.json`.
   ```

   In `docs/90-agent/reference/registry.md`, 第 41 行第二欄的 `excludes all five` 換成：

   ```md
   excludes all of them
   ```

   In `docs/90-agent/reference/registry.md`, 第 46 行的 `— the sixth `EMITTED` name, a directory rather than a file, and the one the `index.html` row above does not cover |` 換成：

   ```md
   — the last `EMITTED` name, the one directory among them, and the one the `index.html` row above does not cover |
   ```

6. Run it and watch it pass.

   ```sh
   node --test tests/docs-health-flows.test.js tests/station-docs-health.test.js
   node scripts/docs-check.js
   ```

   預期：兩檔全綠；docs-check 對 drive.md、registry.md 沒有新發現。

7. Commit. docs-16 由 Task 3 關（本 task 的 Modify 已滿 FILE_CAP 3）。

   ```sh
   git add tests/docs-health-flows.test.js tests/station-docs-health.test.js scripts/docs-health.js docs/90-agent/reference/drive.md docs/90-agent/reference/registry.md
   git commit -m "fix: docs-16 docs-health flows cell, drive handoverAt, registry EMITTED wording"
   ```

## Task 2: audit-7 — `--cap` 迴圈判斷抽進 `lib/benchcap.js` 並單元測試

**Files:**
- Modify: `lib/benchcap.js` — 新檔：`batch(schedule, cap, run)`、`calls(total, cap, spent, call)`
- Modify: `scripts/bench.js` — `runOne()` 的呼叫迴圈（`:147-170`）改用 `benchcap.calls`；`run` 的批次迴圈（`:392-409`）改用 `benchcap.batch`；頂端加 require
- Modify: `docs/90-agent/todo/audit-7.md` — 由 `todo.js done` 關閉
- Read: `lib/bench.js` — `capStop`（`:86-91`）、`CAP_FLOOR`（`:53`）、`takeGate`、`claudeArgs`、`callError`
- Read: `tests/bench-rules-arm.test.js` — `:44-49` 已釘住的 `capStop` 訊息
- Test: `tests/benchcap.test.js`

**Interfaces:**
- Consumes: `bench.capStop(spent: number, cap: number, item: {round, project, arm}, done: number, total: number) → string | null`
- Produces: `benchcap.batch(schedule: Array<{round, project, arm}>, cap: number, run: (item, left: number) => {claudeUsd: number}) → { spent: number, done: number, stop: string | null }`；`benchcap.calls(total: number, cap: number, spent: () => number, call: (i: number, left: number) => string | null) → string | null`

**Dispatch:** implementer, sonnet — 計畫帶了全部程式；轉錄加測試。

1. Write the failing test.

   新檔 `tests/benchcap.test.js`：

   ```js
   'use strict';
   // audit-7: the two --cap decisions scripts/bench.js makes, counted with a
   // stand-in run function rather than a claude: the batch stops before the run
   // capStop names, and a run's calls stop once under $0.50 of its cap is left.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const benchcap = require('../lib/benchcap.js');

   const items = (n) => Array.from({ length: n }, (_, i) => ({ round: i + 1, project: 'fix-bug', arm: 'bare' }));

   test('batch runs while $0.50 or more of the cap is left, and runs no item after that', () => {
       const seen = [];
       const out = benchcap.batch(items(6), 15, (item, left) => {
           seen.push([item.round, left]);
           return { claudeUsd: 5 };
       });
       assert.deepEqual(seen, [[1, 15], [2, 10], [3, 5]]);
       assert.equal(out.done, 3);
       assert.equal(out.spent, 15);
       assert.equal(out.stop, 'capped: $15.00 of $15 spent — stopped before round 4 (fix-bug bare), 3 of 6 runs done');
   });

   test('batch with exactly $0.50 left still runs; under it, nothing runs', () => {
       let n = 0;
       assert.equal(benchcap.batch(items(2), 0.5, () => { n++; return { claudeUsd: 0 }; }).stop, null);
       assert.equal(n, 2);
       n = 0;
       const out = benchcap.batch(items(2), 0.49, () => { n++; return { claudeUsd: 0 }; });
       assert.equal(n, 0);
       assert.equal(out.done, 0);
       assert.match(out.stop, /stopped before round 1 \(fix-bug bare\), 0 of 2 runs done$/);
   });

   test('calls stops before the call that would start under $0.50, and makes no call after it', () => {
       let spent = 0;
       const made = [];
       const stop = benchcap.calls(5, 2, () => spent, (i, left) => {
           made.push([i, Number(left.toFixed(2))]);
           spent += 0.6;
           return null;
       });
       assert.deepEqual(made, [[0, 2], [1, 1.4], [2, 0.8]]);
       assert.equal(stop, 'capped: $1.80 spent before call 4 of 5');
   });

   test('calls hands a call\'s own error back and makes no further call; all calls done is null', () => {
       const made = [];
       const stop = benchcap.calls(3, 10, () => 0, (i) => {
           made.push(i);
           return i === 1 ? 'call 2 of 3: exit 1' : null;
       });
       assert.deepEqual(made, [0, 1]);
       assert.equal(stop, 'call 2 of 3: exit 1');
       assert.equal(benchcap.calls(2, 10, () => 0, () => null), null);
   });

   test('scripts/bench.js takes both cap decisions from lib/benchcap.js', () => {
       const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'bench.js'), 'utf8');
       assert.match(src, /benchcap\.batch\(/);
       assert.match(src, /benchcap\.calls\(/);
       assert.doesNotMatch(src, /left < 0\.5/);
       assert.doesNotMatch(src, /bench\.capStop\(/);
   });
   ```

2. Run it and watch it fail.

   ```sh
   node --test tests/benchcap.test.js
   ```

   預期：`Cannot find module '../lib/benchcap.js'`。

3. Write the minimal implementation — `lib/benchcap.js`.

   新檔 `lib/benchcap.js`：

   ```js
   'use strict';
   // audit-7: the two --cap decisions scripts/bench.js makes, here so a test can
   // count runs without a claude. `batch` runs a schedule's items while
   // lib/bench.js's capStop allows; `calls` runs one item's claude calls while
   // CALL_FLOOR or more of that item's own cap is left.
   const bench = require('./bench.js');

   // Under this, a call would start with too little --max-budget-usd to finish a turn.
   const CALL_FLOOR = 0.5;

   // run(item, left) returns the run's row; its claudeUsd is what the run spent.
   function batch(schedule, cap, run) {
       let spent = 0;
       let done = 0;
       for (const item of schedule) {
           const stop = bench.capStop(spent, cap, item, done, schedule.length);
           if (stop) return { spent, done, stop };
           const row = run(item, cap - spent);
           spent += Number(row && row.claudeUsd) || 0;
           done += 1;
       }
       return { spent, done, stop: null };
   }

   // call(i, left) returns an error string to stop on, or null to go on;
   // spent() reads what the item has cost so far.
   function calls(total, cap, spent, call) {
       for (let i = 0; i < total; i++) {
           const left = cap - spent();
           if (left < CALL_FLOOR) return 'capped: $' + spent().toFixed(2) + ' spent before call ' + (i + 1) + ' of ' + total;
           const failed = call(i, left);
           if (failed) return failed;
       }
       return null;
   }

   module.exports = { batch, calls };
   ```

4. Write the minimal implementation — `scripts/bench.js`.

   In `scripts/bench.js`, 第 25 行 `const bench = require('../lib/bench.js');` 之後加：

   ```js
   const benchcap = require('../lib/benchcap.js');
   ```

   In `scripts/bench.js`, `runOne()` 裡從 `const t0 = Date.now();`（第 147 行）到呼叫迴圈結束的 `}`（第 170 行）整段換成：

   ```js
           const t0 = Date.now();
           const stopped = benchcap.calls(prompts.length, ctx.cap, () => row.claudeUsd, (i, left) => {
               if (row.route && i > 0 && !bench.takeGate(dir, row.session)) {
                   return 'call ' + (i + 1) + ' of ' + prompts.length + ': the gate could not be recorded — no task record';
               }
               const args = ['-p', ...(i === 0 ? ['--session-id', row.session] : ['--resume', row.session]),
                   '--max-budget-usd', left.toFixed(2), ...bench.claudeArgs(ROOT, null, arm.plugin)];
               const r = spawnClaude(args, { cwd: dir, env, input: prompts[i], encoding: 'utf8', timeout: 45 * 60e3, maxBuffer: 64 * 1024 * 1024 });
               row.exit.push(r.status);
               // --resume reports cost cumulatively (ab.sh), so the run's spend is the largest seen.
               const out = lastJson(r.stdout);
               if (out && typeof out.total_cost_usd === 'number') row.claudeUsd = Math.max(row.claudeUsd, out.total_cost_usd);
               const failed = bench.callError(r);
               return failed ? 'call ' + (i + 1) + ' of ' + prompts.length + ': ' + failed : null;
           });
           if (stopped) row.error = stopped;
   ```

   In `scripts/bench.js`, `run` 的批次迴圈，從 `let spent = 0;`（第 392 行）到 `for` 結束的 `}`（第 409 行）整段換成：

   ```js
       const capped = benchcap.batch(schedule, cap, (item, left) => {
           const p = projects[item.project];
           const row = runOne({ name: item.project, conf: p.conf, project: p.dir, cap: left, keep: Boolean(a.values.keep), batchDir,
               tag: bench.runTag(item, many) }, item);
           fs.appendFileSync(path.join(batchDir, 'runs.jsonl'), JSON.stringify(row) + '\n');
           console.log(row.tag + ' pass=' + row.pass + ' $' + row.claudeUsd.toFixed(4) + ' ' + row.wallS + 's' + (row.error ? ' — ' + row.error : ''));
           return row;
       });
       if (capped.stop) {
           console.log(capped.stop);
           fs.appendFileSync(log, 'stopped: ' + capped.stop + '\n');
           fs.writeFileSync(path.join(batchDir, 'stopped.txt'), capped.stop + '\n');
       }
   ```

   `console.log('batch: ' + batchDir);` 與其後兩行不動。

5. Run it and watch it pass.

   ```sh
   node --test tests/benchcap.test.js tests/bench-rules-arm.test.js tests/bench.test.js
   ```

   預期：全綠。再手動確認：把 `lib/benchcap.js` 的 `if (stop) return { spent, done, stop };` 註解掉跑一次，第一個測試轉紅（`seen` 多出第 4 輪以後）；把 `if (left < CALL_FLOOR) ...` 註解掉，第三個測試轉紅。確認後還原。

6. Commit, then close audit-7.

   ```sh
   git add lib/benchcap.js tests/benchcap.test.js scripts/bench.js
   git commit -m "test: audit-7 bench --cap loops in lib/benchcap.js, counted without a claude"
   node scripts/todo.js done audit-7 --sha $(git rev-parse --short HEAD) --session dc55dfdb-fa31-4c10-971d-632ddfeb99de
   node scripts/todo-check.js
   git add -u docs/90-agent/todo
   git commit -m "docs: close audit-7"
   ```

## Task 3: audit-8 — `record.js show` 卡片路徑的測試；關掉 docs-16、audit-8、station-95

**Files:**
- Modify: `docs/90-agent/todo/audit-8.md` — 由 `todo.js done` 關閉
- Modify: `docs/90-agent/todo/station-95.md` — 由 `todo.js done` 關閉（使用者在 survey gate 選「關掉條目」）
- Modify: `docs/90-agent/todo/docs-16.md` — 由 `todo.js done` 關閉，sha 取 Task 1 的 commit
- Read: `scripts/record.js` — `:144-146` `recordsRel`、`:743-754` `show()`
- Read: `lib/docs.js` — `bucketFor(root, 'records').rel`
- Read: `lib/registry.js` — `ensureLayout`、`writeSession`
- Read: `lib/taskcard.js` — `:75-89` `linesOf` 印 9 行
- Read: `tests/taskcard.test.js` — `:79-89` bare 目錄的種子形狀
- Read: `docs/03-decisions/2026-11-12-station-react-v2.md` — 它的 git 歷史給 station-95 的 sha
- Test: `tests/record-show-card.test.js`

**Interfaces:**
- Consumes: Task 1 的 commit（`git log --format=%h -1 -- scripts/docs-health.js`）；CLI `node scripts/record.js show <id> --root <dir>`，最後一行在 card.md 存在時是 `任務卡：<records rel>/task-<YYYYMMDDTHHMMSS>/card.md`
- Produces: none

**Dispatch:** implementer, sonnet — 計畫帶了全部程式；轉錄加測試。

1. Write the failing test.

   新檔 `tests/record-show-card.test.js`：

   ```js
   'use strict';
   // audit-8: record.js show ends with 任務卡：<path> once land has filed card.md
   // (scripts/record.js:752), and prints no such line before it has.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const docs = require('../lib/docs.js');
   const registry = require('../lib/registry.js');
   const tmp = require('./tmp.js');

   const A = 'cccccccc-1111-4111-8111-111111111111';
   const SCRIPT = path.join(__dirname, '..', 'scripts', 'record.js');
   const LINE = "    const filed = stamp && fs.existsSync(path.join(root, ...rel.split('/'))) ? ['任務卡：' + rel] : [];";

   function seed() {
       const root = tmp('fankeel-record-show-card-');
       registry.ensureLayout(root);
       registry.writeSession(root, A, { task: '卡片路徑', stage: 'land', route: ['build', 'land'], active: false, claims: [],
           started: '2026-11-13T09:08:07.000Z', updated: '2026-11-13T10:00:00.000Z' });
       return root;
   }

   const show = (root) => execFileSync(process.execPath, [SCRIPT, 'show', A.slice(0, 8), '--root', root], { encoding: 'utf8' });

   test('a filed card.md is the last line: 任務卡：<records>/task-<started>/card.md', () => {
       const root = seed();
       const rel = docs.bucketFor(root, 'records').rel + '/task-20261113T090807/card.md';
       fs.mkdirSync(path.join(root, ...path.posix.dirname(rel).split('/')), { recursive: true });
       fs.writeFileSync(path.join(root, ...rel.split('/')), '# 任務卡：卡片路徑\n');
       const lines = show(root).trimEnd().split('\n');
       assert.equal(lines.length, 10, 'the nine card lines and the path');
       assert.equal(lines[lines.length - 1], '任務卡：' + rel);
   });

   test('before land files one, show prints the nine card lines and no 任務卡： line', () => {
       const out = show(seed());
       assert.equal(out.trimEnd().split('\n').length, 9);
       assert.doesNotMatch(out, /^任務卡：/m);
   });

   test('scripts/record.js still builds the 任務卡： line where show prints it', () => {
       const src = fs.readFileSync(SCRIPT, 'utf8').split(/?
/);
       assert.ok(src.includes(LINE), 'show() lost or changed the filed-card line this file covers');
   });
   ```

2. Run it and watch it pass, then watch it fail.

   ```sh
   node --test tests/record-show-card.test.js
   ```

   這是補既有行為的測試，預期一跑就綠（三個測試）。本 task 不改 `scripts/record.js`（不在 F 組 owns，只讀）：第三個測試逐字斷言 `:752` 那行仍在，該行被刪或改寫時它轉紅，第一個測試也因少了最後一行而轉紅。實際的變異（把 `['任務卡：' + rel]` 換成 `[]`）留給 verify 的 mutator 做，實作者不動該檔；跑完 `git diff --exit-code scripts/record.js` 必須成功。

   ```sh
   git diff --exit-code scripts/record.js
   ```

3. Commit, then close audit-8, station-95 and docs-16（Task 1 已 commit 之後）。

   station-95 的 sha 是記下 v2 選型的決策文件那個 commit（`git log --format=%h -1 -- docs/03-decisions/2026-11-12-station-react-v2.md` 得 `9b3d75413`）。

   ```sh
   git add tests/record-show-card.test.js
   git commit -m "test: audit-8 record show prints the filed card path"
   node scripts/todo.js done audit-8 --sha $(git rev-parse --short HEAD) --session dc55dfdb-fa31-4c10-971d-632ddfeb99de
   node scripts/todo.js done station-95 --sha 9b3d75413 --session dc55dfdb-fa31-4c10-971d-632ddfeb99de
   node scripts/todo.js done docs-16 --sha $(git log --format=%h -1 -- scripts/docs-health.js) --session dc55dfdb-fa31-4c10-971d-632ddfeb99de
   node scripts/todo-check.js
   git add -u docs/90-agent/todo
   git commit -m "docs: close audit-8, station-95 and docs-16"
   ```

## Coverage

| promise | task |
|---|---|
| docs-16 三頁補上本批新增的欄位 — grep `docs/90-agent/reference/drive.md` 的 handoverAt 為 0 筆，三處缺口都還在 — do now | Task 1（條目在 Task 3 關） |
| audit-7 bench --cap 迴圈缺測試 — `scripts/bench.js:149` 的迴圈沒有測試，只有純函式 `capStop` 有 — needs the user（使用者選：抽到 lib 再測） | Task 2 |
| audit-8 record show 卡片路徑缺測試 — `scripts/record.js:752` 印「任務卡：」那行沒有測試 — do now | Task 3 |
| station-95 UI 元件庫參考清單 — `docs/03-decisions/2026-11-12-station-react-v2.md` 已選 React+Vite+shadcn，事件已發生 — needs the user（使用者選：關掉條目） | Task 3 |
