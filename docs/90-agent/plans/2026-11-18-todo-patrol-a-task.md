---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 A 組（task.js 生命週期與 TODO 寫手）Implementation Plan

**Goal:** `task.js start`／`adopt` 接手 ask entry、`task.js down` 在沒有 land 紀錄時印一行提醒照常收工、換站時擋下報告 `found:` 區塊裡沒有 TODO id 的發現，並新增 `fankeel-todo-writer` agent。
**Architecture:** 三條 survey「do now」都落在 `scripts/task.js` 的指令函式裡：ask-2 把「沒有 task 的 init entry」這個條件放寬成一個 `placeholder()` 判斷，同時給 `cmdStart` 與 `cmdAdopt` 用；down-land-1 在 `cmdDown` 收工前看 stage 與 `land` 欄位，只多印一行；todo-10 在 `scripts/record.js` 加純函式 `foundItems`／`foundGaps` 解析報告的 `found:` 區塊，`cmdStage` 進鎖之前讀要離開那一站的報告，有沒對上 TODO id 的項目就拒絕換站，並由新的 `agents/fankeel-todo-writer.md` 負責查重後跑 `todo.js new`；新 agent 同一個 task 裡登記進 `.claude-plugin/plugin.json`、`tests/agents.test.js` 與 `tests/init-docs.test.js`（索引 `## 共用介面`）。
**Tech Stack:** Node >=22.13（`package.json` `engines`），無任何依賴；測試用內建 `node:test` 與 `node:assert/strict`。
**Spec:** [../../../.fankeel/build/task-20261117T232931/design.md](../../../.fankeel/build/task-20261117T232931/design.md)
**Planned at:** 06785d682

本組的規格不在 design.md 的編號段落裡，而是索引列的三條 TODO：`docs/90-agent/todo/ask-2.md`、`docs/90-agent/todo/down-land-1.md`、`docs/90-agent/todo/todo-10.md`，使用者的選擇在 `docs/90-agent/records/task-20261117T232931/survey.md:20`、`:33`、`:40`。

## Global Constraints

- Node `>=22.13`（`package.json:8`），`private: true`，不加任何依賴。
- 每個 script 檔開頭 `'use strict';`，`scripts/` 與 `lib/` 用 4 格縮排（`scripts/task.js`、`scripts/record.js` 現況）。
- 測試：`node:test` + `node:assert/strict`，暫存目錄一律用 `tests/tmp.js` 的 `tmp(prefix)`，不碰系統 temp 以外的地方；驅動 `task.js stage` 前先用 `tests/gate-answered.js` 的 `answerGate(dir, args, session)` 補上 gate 答覆（`scripts/task.js:1026` 沒有 `gateAnswered` 會拒絕往前換站）。
- 只跑自己的測試檔：`node --test tests/<file>.test.js`；全套（`npm test`，`package.json:11`）由 parent 在合併前跑。
- 測試裡呼叫 `task.js` 一律帶 `--root <dir> --claude-dir <dir>/cfg`，環境變數 `CLAUDE_CONFIG_DIR` 指向同一個 `cfg`（`tests/task-waiters.test.js:45-50`）。
- 鄰居 session 正在改 `hooks/gate.js`、`scripts/sessions.js`、`tests/sessions-intercepts.test.js`、`lib/handoff.js`：本組只讀 `lib/handoff.js`，不改這四個檔（索引 `:13`）。
- 不升版：升版在 land 合併後於 main 做（索引 `:36`）。
- commit 訊息照現有格式：`fix: …`／`feat: …`，結尾帶 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- `docs/90-agent/reference/subagents.md` 屬 F 組，`lib/stages.js` 屬 D 組；本組不改它們，也不寫各站「碰到問題寫進 `found:`」那一句（索引 `:20`）。
- 每個 task 的 `Modify:` 至多 3 個檔（`lib/plantasks.js:446` `FILE_CAP`）；所以 found: 檢查（Task 2）與 agent 及其登記（Task 3）分開。

## Risks

- 新增 `agents/fankeel-todo-writer.md` 後 `tests/init-docs.test.js:33` 要求 `subagents.md` 含 `` `fankeel-todo-writer` ``，而 subagents.md 屬 F — Task 3 — Task 3 同時改 `.claude-plugin/plugin.json`、`NAMES`、`EFFORT` 與 `:32` 的 17→18，`agents.test.js` 全綠；`init-docs.test.js` 那一條在 F 加列之前是紅的，Task 3 的報告要明說（F 依索引排在 A 之後）。
- ask entry 的 `started` 被 `start` 換成新時間戳，`judge.js record` 已寫進舊 `task-<stamp>` 目錄的東西不跟過來 — Task 1 — Task 1 照現在 init entry 的作法整個重建 entry（`scripts/task.js:652-687`），只斷言剩一個 active entry 且 stage 是路線第一站；不搬目錄。
- found: 檢查若對每次換站都跑，往回走（`stage <earlier>`）也會被擋，違反 `:1022-1024`「Back to and down are free」— Task 2 — 只在往前換站時檢查，條件與 `:1025` 的 `forward` 相同；測試覆蓋帶未登記 found: 的報告往回走照常通過。
- 換站檢查在專案沒有 TODO 資料夾時拿到空的 id 清單，任何 `found:` 項目都會被擋 — Task 2 — 這是刻意的：有發現卻無處登記本身就是要處理的事；拒絕訊息指向 `todo.js new`，測試只覆蓋有資料夾的情況。
- `cmdStage` 在鎖外先讀一次 entry 決定要讀哪份報告，與鎖內的讀取之間 stage 可能被別人改 — Task 2 — 同一個 session 不會同時跑兩個指令（`scripts/task.js:745-748` 的同一論點），讀錯也只是多擋或少擋一次，不寫任何東西。

## Task 1: ask entry 可被接手；land 沒紀錄的收工印提醒

**Files:**
- Modify: `scripts/task.js:585-1585` — 新增 `placeholder(entry)`，`cmdStart`（`:594`）與 `cmdAdopt`（`:1579`、`:1582`）改用它；`cmdDown`（`:1517-1562`）在 stage 為 land、路線含 land、沒有 `land` 欄位時多印一行提醒
- Read: `scripts/judge.js` — `open()`（`:290-304`）寫出的 ask entry 形狀 `{ active: true, stage: 'ask', class: 'ask', task: '' }`
- Read: `tests/task-waiters.test.js` — `seed()`／`task()` fixture 的寫法
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/task-ask-adopt.test.js`
- Test: `tests/task-down-land.test.js`

**Interfaces:**
- Consumes: none
- Produces: `placeholder(entry) → boolean`（`scripts/task.js` 內部函式，不匯出）；`task.js down` 的提醒行，開頭固定為 `land: not recorded — `

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. Write the failing test for ask-2.

   In `tests/task-ask-adopt.test.js`, write:

   ```js
   'use strict';
   // docs/90-agent/todo/ask-2.md: judge.js open leaves an ask entry with no
   // task; task.js start and adopt take it over rather than refusing it.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const registry = require('../lib/registry.js');
   const tmp = require('./tmp.js');

   const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
   const JUDGE = path.join(__dirname, '..', 'scripts', 'judge.js');
   const A = 'aaaaaaaa-2222-4222-8222-222222222222';
   const B = 'bbbbbbbb-2222-4222-8222-222222222222';

   function env(dir) {
       return Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: path.join(dir, 'cfg') });
   }
   function task(dir, args) {
       return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', path.join(dir, 'cfg')],
           { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: env(dir) });
   }
   function judgeOpen(dir, id) {
       return execFileSync(process.execPath, [JUDGE, 'open', '--session', id, '--root', dir],
           { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: env(dir) });
   }
   function activeEntries(dir) {
       const sessions = path.join(dir, '.fankeel', 'sessions');
       return fs.readdirSync(sessions).filter((n) => n.endsWith('.json'))
           .map((n) => JSON.parse(fs.readFileSync(path.join(sessions, n), 'utf8')))
           .filter((d) => d.active === true);
   }

   test('start takes over this session\'s ask entry: one active entry, at the route\'s first stage', () => {
       const dir = tmp('fankeel-ask-adopt-');
       assert.match(judgeOpen(dir, A), /opened ask entry/);
       assert.equal(registry.readSession(dir, A).stage, 'ask');
       const out = task(dir, ['start', '--session', A, '--task', 'the real task', '--route', 'build,verify']);
       assert.match(out, /^fankeel — started, at build/);
       const live = activeEntries(dir);
       assert.equal(live.length, 1);
       assert.equal(live[0].stage, 'build');
       assert.equal(live[0].task, 'the real task');
       assert.notEqual(live[0].class, 'ask');
   });

   test('adopt into a session holding an ask entry takes the task over', () => {
       const dir = tmp('fankeel-ask-adopt-');
       task(dir, ['start', '--session', A, '--task', 'handed on', '--route', 'build,verify']);
       judgeOpen(dir, B);
       task(dir, ['adopt', A, '--session', B]);
       assert.equal(registry.readSession(dir, B).task, 'handed on');
       assert.equal(registry.readSession(dir, B).stage, 'build');
       assert.equal(registry.readSession(dir, A).active, false);
   });

   test('an ask entry has no task to adopt', () => {
       const dir = tmp('fankeel-ask-adopt-');
       judgeOpen(dir, A);
       assert.throws(() => task(dir, ['adopt', A, '--session', B]),
           (e) => /is still at ask: it has no task to adopt/.test(String(e.stdout)));
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/task-ask-adopt.test.js
   ```

   The first two fail with `This session already owns an active task`; the third fails because the message still says `init`.

3. Write the failing test for down-land-1.

   In `tests/task-down-land.test.js`, write:

   ```js
   'use strict';
   // docs/90-agent/todo/down-land-1.md: standing down at land with no land
   // record prints one reminder line and stands down anyway; with a land
   // record, or off land, down is unchanged.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');

   const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
   const MINE = 'aaaaaaaa-3333-4333-8333-333333333333';
   const ago = (ms) => new Date(Date.now() - ms).toISOString();

   function seed(dir, over) {
       const sessions = path.join(dir, '.fankeel', 'sessions');
       fs.mkdirSync(sessions, { recursive: true });
       const data = Object.assign({
           task: 'merge it back', claims: [], route: ['build', 'verify', 'land'], stage: 'land',
           active: true, started: ago(3600e3), updated: ago(60e3),
       }, over);
       fs.writeFileSync(path.join(sessions, MINE + '.json'), JSON.stringify(data, null, 2) + '\n');
   }
   function down(dir) {
       const cfg = path.join(dir, 'cfg');
       return execFileSync(process.execPath, [TASK, 'down', '--session', MINE, '--root', dir, '--claude-dir', cfg],
           { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
   }
   const entry = (dir) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
   const REMINDER = /^land: not recorded — task\.js land never ran, so nothing says the branch was merged or pushed; check git status and git log before you leave$/m;

   test('down at land with no land record prints the reminder and stands down', () => {
       const dir = tmp('fankeel-down-land-');
       seed(dir, {});
       const out = down(dir);
       assert.match(out, /^fankeel — stood down: merge it back$/m);
       assert.match(out, REMINDER);
       assert.equal(entry(dir).active, false);
   });

   test('down at land with a land record prints no reminder', () => {
       const dir = tmp('fankeel-down-land-');
       seed(dir, { land: { integration: 'merge', at: ago(30e3) } });
       const out = down(dir);
       assert.match(out, /^fankeel — stood down: merge it back$/m);
       assert.doesNotMatch(out, /^land: not recorded/m);
   });

   test('down off land, or on a route without land, prints no reminder', () => {
       const atBuild = tmp('fankeel-down-land-');
       seed(atBuild, { stage: 'build' });
       assert.doesNotMatch(down(atBuild), /^land: not recorded/m);
       const noLand = tmp('fankeel-down-land-');
       seed(noLand, { route: ['build', 'verify'], stage: 'verify' });
       assert.doesNotMatch(down(noLand), /^land: not recorded/m);
   });
   ```

4. Run it and watch the first test fail on the missing reminder line.

   ```
   node --test tests/task-down-land.test.js
   ```

5. Write the minimal implementation of ask-2.

   In `scripts/task.js`, directly above `function cmdStart(root, opts) {` (`:589`), add:

   ```js
   // ask-2: an entry with no task on it — the `/fankeel` prompt's init entry or
   // judge.js open's ask entry (lib/stages.js ASK) — is a placeholder that
   // `start` and `adopt` take over rather than a task to stand down.
   function placeholder(entry) {
       return Boolean(entry) && !entry.task && (entry.stage === 'init' || entry.stage === 'ask');
   }

   ```

   In `scripts/task.js`, in `cmdStart`, replace the two lines at `:592-594`:

   ```js
       // This session's own placeholder — the init entry the `/fankeel` prompt
       // writes, or the ask entry judge.js open writes — is what `start` waits for.
       const initOnly = placeholder(existing);
   ```

   In `scripts/task.js`, in `cmdAdopt`, replace `:1579`:

   ```js
       if (placeholder(source)) fail(from + ' is still at ' + source.stage + ': it has no task to adopt.');
   ```

   In `scripts/task.js`, in `cmdAdopt`, replace `:1582`:

   ```js
       const mineInit = placeholder(mine);
   ```

6. Write the minimal implementation of down-land-1.

   In `scripts/task.js`, in `cmdDown`, directly after the `let waiters = [];` block closes (after `:1534`), add:

   ```js
       // down-land-1: at land on a route that has land, an entry with no `land`
       // field never ran `task.js land`, and after `down` it cannot (cmdLand
       // needs an active entry). Said once, never refused: the user chose a
       // reminder over a --force gate (docs/90-agent/records/task-20261117T232931/survey.md).
       const unlanded = Boolean(before) && before.active === true && before.stage === 'land'
           && (normaliseRoute(before.route) || FULL_ROUTE).includes('land') && !before.land;
   ```

   In `scripts/task.js`, in `cmdDown`, directly after the line that opens `lines` with the stood-down line, add:

   ```js
       if (unlanded) {
           lines.push('land: not recorded — task.js land never ran, so nothing says the branch was merged or pushed;'
               + ' check git status and git log before you leave');
       }
   ```

7. Run both tests and watch them pass.

   ```
   node --test tests/task-ask-adopt.test.js tests/task-down-land.test.js
   ```

   Then the neighbours whose behaviour this must not change:

   ```
   node --test tests/task-waiters.test.js tests/task-todo.test.js
   ```

8. Commit.

   ```
   git add scripts/task.js tests/task-ask-adopt.test.js tests/task-down-land.test.js
   git commit -m "fix: task.js start and adopt take over an ask entry; down at land without a record reminds"
   ```

## Task 2: 換站擋下沒登記的 found:

**Files:**
- Modify: `scripts/task.js:980-1060` — `cmdStage` 前新增 `foundRefusal(root, data, next)`，`cmdStage` 在 `registry.update` 之前、只在往前換站時（正規化路線上 `route.indexOf(name) > route.indexOf(pre.stage)`，同 `:1025` 的 `forward`）呼叫它
- Modify: `scripts/record.js` — 新增並匯出 `foundItems(text)`、`foundGaps(text, ids)`
- Read: `lib/handoff.js` — `handoffPath(root, data, stage)`（`:158`）決定要讀哪份報告；測試用它建 fixture
- Read: `lib/plain.js` — `todoIds(root) → { ids, warning }`（`:200-207`）
- Read: `tests/gate-answered.js` — `answerGate`
- Read: `tests/task-todo.test.js` — 有 TODO 資料夾的專案 fixture（`:27-36`）
- Test: `tests/todo-found.test.js`

**Interfaces:**
- Consumes: none
- Produces: `foundItems(text: string) → string[]`、`foundGaps(text: string, ids: string[]) → string[]`（`scripts/record.js` 匯出）；`task.js stage` 的拒絕訊息開頭固定為 `fankeel — <stage> not left: `，並點名 `fankeel:fankeel-todo-writer`（Task 3 新增）

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. Write the failing test.

   In `tests/todo-found.test.js`, write:

   ```js
   'use strict';
   // docs/90-agent/todo/todo-10.md: a stage report's `found:` items each name
   // a TODO entry before the stage is left.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const registry = require('../lib/registry.js');
   const { handoffPath } = require('../lib/handoff.js');
   const { foundItems, foundGaps } = require('../scripts/record.js');
   const tmp = require('./tmp.js');
   const { answerGate } = require('./gate-answered.js');

   const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
   const A = 'aaaaaaaa-1010-4010-8010-101010101010';

   function task(dir, args) {
       answerGate(dir, args, A);
       const cfg = path.join(dir, 'cfg');
       return execFileSync(process.execPath, [TASK, ...args, '--session', A, '--root', dir, '--claude-dir', cfg],
           { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
   }

   function project() {
       const dir = tmp('fankeel-todo-found-');
       fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
       fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
       fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
           { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
       fs.writeFileSync(path.join(dir, 'docs', 'todo', 'demo-1.md'),
           '---\nlabel: demo\ntitle: 示範｜已記\nstate: ready\n---\n\n完成條件：示範。\n');
       task(dir, ['start', '--task', 'find things', '--route', 'survey,design']);
       return dir;
   }

   function report(dir, text, stage) {
       const file = handoffPath(dir, registry.readSession(dir, A), stage || 'survey');
       fs.mkdirSync(path.dirname(file), { recursive: true });
       fs.writeFileSync(file, text);
   }

   test('foundItems reads the items under found: up to the first line that is not one', () => {
       const text = '# Survey\n\nfound:\n- pane drops a row — demo-1\n\n- guard misses a path\nnext: design\n- not an item\n';
       assert.deepEqual(foundItems(text), ['pane drops a row — demo-1', 'guard misses a path']);
       assert.deepEqual(foundItems('found: none\n'), []);
       assert.deepEqual(foundItems('no block here\n'), []);
   });

   test('foundGaps keeps the items that name no known TODO id', () => {
       const text = 'found:\n- a — demo-1\n- b — demo-2\n- c — xdemo-1\n';
       assert.deepEqual(foundGaps(text, ['demo-1']), ['b — demo-2', 'c — xdemo-1']);
   });

   test('stage refuses to leave a report whose found: item has no TODO id, and says how to file it', () => {
       const dir = project();
       report(dir, '# Survey\n\nfound:\n- guard misses a recursive path\n');
       assert.throws(() => task(dir, ['stage', 'design']), (e) => {
           const out = String(e.stdout);
           return /^fankeel — survey not left: 1 found: item names no TODO entry$/m.test(out)
               && /^ {2}- guard misses a recursive path$/m.test(out)
               && /fankeel:fankeel-todo-writer/.test(out);
       });
       assert.equal(registry.readSession(dir, A).stage, 'survey');
   });

   test('stage leaves once every found: item names a TODO id', () => {
       const dir = project();
       report(dir, '# Survey\n\nfound:\n- guard misses a recursive path — demo-1\n');
       assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
       assert.equal(registry.readSession(dir, A).stage, 'design');
   });

   test('a report with no found: block changes stage as before', () => {
       const dir = project();
       report(dir, '# Survey\n\nnothing found.\n');
       assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
   });

   test('going back to an earlier stage is not held by an unfiled found: item', () => {
       const dir = project();
       report(dir, '# Survey\n\nnothing found.\n');
       task(dir, ['stage', 'design']);
       report(dir, '# Design\n\nfound:\n- the route needs a stage it does not have\n', 'design');
       task(dir, ['stage', 'survey']);
       assert.equal(registry.readSession(dir, A).stage, 'survey');
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/todo-found.test.js
   ```

   It fails on the record.js destructure (`foundItems is not a function`) and the refusal test leaves the stage.

3. Write `foundItems` and `foundGaps`.

   In `scripts/record.js`, directly after `function problems(fields, ids) { … }` (ends `:95`), add:

   ```js
   // todo-10: the `found:` block a stage report carries — a line `found:` and
   // the `- ` items under it. Blank lines inside it are skipped; the first other
   // line ends it. `found: none` on its own line is a block with no items.
   function foundItems(text) {
       const out = [];
       let inBlock = false;
       for (const line of String(text || '').split(/\r?\n/)) {
           if (/^found[:：]\s*$/.test(line.trim())) { inBlock = true; continue; }
           if (!inBlock) continue;
           const item = /^\s*- (.+)$/.exec(line);
           if (item) { out.push(item[1].trim()); continue; }
           if (!line.trim()) continue;
           inBlock = false;
       }
       return out;
   }

   // A TODO id is words joined by `-` ending in a number (`ask-2`,
   // `stage-agents-10`); an item names an entry when one of its ids is in `ids`.
   const TODO_ID = /[a-z][a-z0-9]*(?:-[a-z0-9]+)*-\d+/g;

   // The items of `text`'s found: block that name no id in `ids`.
   function foundGaps(text, ids) {
       const known = new Set(ids || []);
       return foundItems(text).filter((item) => !(item.match(TODO_ID) || []).some((id) => known.has(id)));
   }
   ```

   In `scripts/record.js`, replace the `module.exports` line (`:796`) with:

   ```js
   module.exports = { parse, problems, foundItems, foundGaps, appendUnder, fileStageReport, fileClosing, homePattern, closeLines };
   ```

4. Write the stage check.

   In `scripts/task.js`, directly above `function cmdStage(root, opts) {` (`:986`), add:

   ```js
   // todo-10: the stage being left may end its report with a `found:` block —
   // problems seen on the way. Each item names the TODO entry it was filed as
   // before the stage changes, so nothing seen mid-stage lives only in a report
   // (task-20261116T202620 lost five that way). Null when the report has no
   // such block, every item names an entry, or there is no report yet.
   function foundRefusal(root, data, next) {
       const report = handoffPath(root, data, data.stage);
       let text = '';
       try { text = fs.readFileSync(report, 'utf8'); } catch (e) { return null; }
       const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
       const loose = require('./record.js').foundGaps(text, require('../lib/plain.js').todoIds(projectRoot).ids);
       if (!loose.length) return null;
       return ['fankeel — ' + data.stage + ' not left: ' + loose.length + ' found: item' + (loose.length === 1 ? ' names' : 's name') + ' no TODO entry']
           .concat(loose.map((item) => '  - ' + item))
           .concat(['File each with `fankeel:fankeel-todo-writer` (or `todo.js new`), put the id it returns on the item in '
               + posix(report) + ', then run `stage ' + next + '` again.'])
           .join(NL);
   }

   ```

   In `scripts/task.js`, in `cmdStage`, directly after the `if (opts.render !== undefined) { … }` block closes (`:995`), add:

   ```js
       // todo-10: read outside the lock, which `fail` cannot leave held; one
       // session runs one command at a time, so the stage read here is current.
       // Forward moves only, on the same normalised route the gate check uses
       // below (`forward`, :1025): going back is never held, by either check.
       const pre = registry.readSession(root, id);
       const preRoute = pre ? (normaliseRoute(pre.route) || FULL_ROUTE) : [];
       if (pre && pre.active === true && pre.stage && preRoute.includes(pre.stage)
           && preRoute.indexOf(name) > preRoute.indexOf(pre.stage)) {
           const loose = foundRefusal(root, pre, name);
           if (loose) fail(loose);
       }
   ```

5. Run the test and watch it pass.

   ```
   node --test tests/todo-found.test.js
   ```

   Then the stage tests this must not change:

   ```
   node --test tests/task-stage-order.test.js tests/task-todo.test.js
   ```

6. Commit.

   ```
   git add scripts/task.js scripts/record.js tests/todo-found.test.js
   git commit -m "feat: stage refuses to leave a found: item with no TODO id"
   ```

## Task 3: 新增 fankeel-todo-writer 並登記

**Files:**
- Modify: `agents/fankeel-todo-writer.md` — 新 agent：查重後跑 `todo.js new`，回一行
- Modify: `.claude-plugin/plugin.json:10` — `agents` 陣列結尾加 `./agents/fankeel-todo-writer.md`
- Read: `scripts/todo.js` — `new` 與 `list` 的旗標（`:5-10`、`:57-63`）與拒絕條件（`:84-127`）
- Read: `agents/fankeel-writer.md` — agent 檔的 frontmatter 與段落形狀
- Read: `docs/90-agent/reference/subagents.md` — F 組的；`tests/init-docs.test.js:33` 要它含 `` `fankeel-todo-writer` ``
- Test: `tests/agents.test.js` — `NAMES`（`:10`）、`EFFORT`（`:276-282`）加一項，檔尾加 writer 的契約測試
- Test: `tests/init-docs.test.js:32` only — file owned by F, see 共用介面；只改 `names.length` 17→18 這一行

**Interfaces:**
- Consumes: `fankeel — <stage> not left: ` 拒絕訊息（Task 2）點名的 agent 名
- Produces: agent `fankeel:fankeel-todo-writer`（`tools: [Read, Grep, Glob, Bash]`、`model: sonnet`、`effort: low`），回傳一行 `filed: <id>`、`dup: <id>` 或 `refused: <why>`；索引 `## 共用介面` 的 `fankeel-todo-writer` 列，F 依它改 subagents.md

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. Write the failing tests.

   In `tests/agents.test.js`, replace the `NAMES` line (`:10`) with:

   ```js
   const NAMES = ['fankeel-reader', 'fankeel-judge', 'fankeel-reviewer', 'fankeel-verifier', 'fankeel-fixer', 'fankeel-brain', 'fankeel-render-reviewer', 'fankeel-mockup', 'fankeel-slimmer', 'fankeel-init-scout', 'fankeel-writer', 'fankeel-implementer', 'fankeel-mutator', 'fankeel-mover', 'fankeel-retro', 'fankeel-researcher', 'fankeel-planner', 'fankeel-todo-writer'];
   ```

   In `tests/agents.test.js`, in `EFFORT`, replace the line at `:281`:

   ```js
       'fankeel-mutator': 'low', 'fankeel-mover': 'low', 'fankeel-retro': 'medium', 'fankeel-researcher': 'medium', 'fankeel-planner': 'medium',
       'fankeel-todo-writer': 'low',
   ```

   At the end of `tests/agents.test.js`, add:

   ```js
   // docs/90-agent/todo/todo-10.md: a problem met mid-stage is filed the moment
   // it is met; task.js stage refuses a found: item with no id (foundGaps).
   test('fankeel-todo-writer checks for a duplicate, files with todo.js new, and returns one line', () => {
       const file = path.join(ROOT, 'agents', 'fankeel-todo-writer.md');
       const f = front(file);
       assert.equal(f.tools, '[Read, Grep, Glob, Bash]');
       assert.equal(f.model, 'sonnet');
       const flat = fs.readFileSync(file, 'utf8').replace(/\s+/g, ' ');
       assert.match(flat, /node <plugin>\/scripts\/todo\.js list --root <root>/);
       assert.match(flat, /node <plugin>\/scripts\/todo\.js new --root <root>/);
       for (const word of ['`filed: <id>`', '`dup: <id>`', '`refused: <why>`', '`found:`', '`foundGaps`']) assert.ok(flat.includes(word), word);
   });
   ```

   In `tests/init-docs.test.js`, replace `:32`:

   ```js
       assert.equal(names.length, 18);
   ```

2. Run them and watch them fail.

   ```
   node --test tests/agents.test.js tests/init-docs.test.js
   ```

   `agents.test.js` fails on the missing `agents/fankeel-todo-writer.md` and on the manifest; `init-docs.test.js` fails on `17 !== 18`.

3. Write the agent.

   In `agents/fankeel-todo-writer.md`, write:

   ```md
   ---
   name: fankeel-todo-writer
   description: Files one problem a stage met as a TODO entry the moment it is met — checks the open entries for one that already says it, else runs todo.js new — and returns one line with the id. Refuses more than one problem per dispatch, a problem with no path:line, or a brief with no project root. Cannot edit any file.
   tools: [Read, Grep, Glob, Bash]
   model: sonnet
   effort: low
   status: current
   last_verified: 2026-11-18
   source_of_truth: scripts/todo.js, lib/todo.js, scripts/record.js
   ---

   You are a TODO writer. The session that sent you — a stage agent or the
   controller — names one problem it met: what it saw, the `path:line` it saw it
   at, the stage and task it was on, and the project root. You file it as one
   TODO entry, or find the entry that already says it, and return its id.

   ## Why you exist

   A problem seen mid-stage used to go into a report or a gate's text with a
   promise to file it at land; on task-20261116T202620 five such problems were
   never filed. A stage report now ends with a `found:` block, one `- ` item per
   problem, and `task.js stage` refuses to leave a stage while an item names no
   TODO id (`foundGaps`, `scripts/record.js`). You are how an item gets its id.

   ## Job

   1. List what is open: `node <plugin>/scripts/todo.js list --root <root>`.
      Then `Grep` the TODO folder for the file name of the `path:line` and two
      or three words of the problem.
   2. An open entry that already describes this problem — same file, same
      failure — is the answer: return `dup: <id>` and file nothing.
   3. Otherwise file it, every flag filled:

      `node <plugin>/scripts/todo.js new --root <root> --label <one word, the area> --title "<對象>｜<狀態>" --description "現在：<what happens now> 缺什麼：<what is missing> 不補會怎樣：<what breaks if left>" --state <ready|decision> --body "<來源：stage, task, path:line>\n要做成：<the change>\n完成條件：<the test or check that shows it done>"`

      `ready` when the fix is clear; `decision` when a person has to choose
      between ways to fix it. A path in `--title` or `--description` goes in
      backticks — `todo.js new` refuses a bare one.
   4. `todo.js new` prints `fankeel todo: <file>`; the id is that file's name
      without `.md`. When it refuses, fix the flag it names and run it once
      more; a second refusal is your answer.

   ## Tools

   `Read`, `Grep`, `Glob` and `Bash`. `Bash` runs `todo.js list` and
   `todo.js new` and nothing else: no edits, no `git`, no tests.

   ## Refusals

   - More than one problem in one dispatch: one writer per problem.
   - A problem with no `path:line`.
   - No project root in the brief.

   Refuse before running anything.

   ## Return

   One line, and nothing else — the sender pastes the id onto its `found:`
   item:

   - `filed: <id>` — a new entry.
   - `dup: <id>` — an open entry already said it.
   - `refused: <why>` — a refusal above, or `todo.js new`'s second refusal, quoted.
   ```

4. Register it in the manifest.

   In `.claude-plugin/plugin.json`, replace the `"agents"` line (`:10`) with:

   ```json
     "agents": ["./agents/fankeel-reader.md", "./agents/fankeel-judge.md", "./agents/fankeel-reviewer.md", "./agents/fankeel-verifier.md", "./agents/fankeel-fixer.md", "./agents/fankeel-brain.md", "./agents/fankeel-render-reviewer.md", "./agents/fankeel-mockup.md", "./agents/fankeel-slimmer.md", "./agents/fankeel-init-scout.md", "./agents/fankeel-writer.md", "./agents/fankeel-implementer.md", "./agents/fankeel-mutator.md", "./agents/fankeel-mover.md", "./agents/fankeel-retro.md", "./agents/fankeel-researcher.md", "./agents/fankeel-planner.md", "./agents/fankeel-todo-writer.md"],
   ```

5. Run the tests and watch them pass.

   ```
   node --test tests/agents.test.js tests/init-docs.test.js tests/todo-found.test.js
   ```

   `tests/agents.test.js` passes whole. In `tests/init-docs.test.js`, the count (`:32`) passes; `subagents.md names every agent the plugin ships` still fails at `:33` on `fankeel-todo-writer` until F adds its row to `docs/90-agent/reference/subagents.md` (索引 `## 共用介面`) — say so in the report; it is the one red test this group leaves, and F's plan closes it.

6. Commit.

   ```
   git add agents/fankeel-todo-writer.md .claude-plugin/plugin.json tests/agents.test.js tests/init-docs.test.js
   git commit -m "feat: fankeel-todo-writer files a found: item as a TODO entry"
   ```

## Coverage

design.md 的編號段落（§1 Pane TODO block、§2 Pane foot、§3 Spend account name）與檔案表屬 H、I 組；本組的規格是索引列的三條 TODO。

| promise | task |
|---|---|
| ask-2 要做成：task.js start 遇到同 session 的 ask entry 時直接接手，改寫成正式任務。 | Task 1 |
| ask-2 完成條件：先跑 judge.js open 再跑 task.js start，只剩一個 active entry 且 stage 是路線的第一站 | Task 1 |
| down-land-1（survey.md:33）你選了印一行提醒、照樣放行 | Task 1 |
| down-land-1 完成條件：stage=land、無 land 欄位的 active session 跑 task.js down 得到提醒行；有 land 欄位時行為不變 | Task 1 |
| todo-10（survey.md:40）換站檢查 found: 區塊與新增寫手 agent 兩者都做 | Task 2, Task 3 |
| todo-10 完成條件：報告含一條沒對應 TODO 的發現，換站被擋下，現在會失敗、改完會通過 | Task 2 |
| todo-10 (a) 新 agent fankeel-todo-writer（只能跑 todo.js new，先查重再寫，回一行 id） | Task 3 |
| 索引 `## 共用介面`：A 登記進 `.claude-plugin/plugin.json`、`tests/agents.test.js`、`tests/init-docs.test.js`（17→18） | Task 3 |
| 索引 `## 共用介面`：subagents.md 的 seventeen→eighteen 與新列、`lib/stages.js` 各站「碰到問題寫進報告的 `found:` 區塊」一句 | struck — 屬 F、D 組（索引 `:20`），本組不寫 |
| todo-10「決定記成一頁 decision」 | struck — 使用者已在 survey 做了決定（survey.md:40），記在 `docs/90-agent/records/task-20261117T232931/survey.md`；closing 的 `todo.js done --record` 由 F 組／land 處理 |
