---
status: design-intent
last_verified: 2026-11-16
---

# 任務交件聯鎖 — A 組：每任務檢查與紀錄 Implementation Plan

**Goal:** `.fankeel/suite.json` 多一層 `task`，`scripts/suite.js` 多 `--task-baseline` 與 `--task <base>..<sha>` 兩種跑法：全部跑完、單項時限、不拿鎖、與基準比行數，結果以 sha 為鍵寫進計畫 ledger 旁的 `task-check.json`。
**Architecture:** `lib/suite.js` 管讀層（`declared` 多 `task`）、跑一條（`runTaskEntry` 經 `--task-run` 包裝程序，逾時整棵程序樹砍掉）、判定（`checkTask`）與紀錄（`readTaskCheck`、`recordTaskBaseline`、`recordTaskRun`）；紀錄路徑是 `lib/ledger.js` 的 `taskCheckPath`。`scripts/suite.js` 只做參數、git diff、讀計畫第 `<n>` 個 task 的 Files、呼叫 B 組的 `suppressionsFor`，再印行；這兩種跑法不要 `--session`、不經 `withLock`。
**Tech Stack:** Node `>=22.13`（package.json `engines`），只用 `node:` 內建模組；測試 `node --test`；git CLI（測試用 `git init -b`）。
**Spec:** [2026-11-16-task-check-design.md](2026-11-16-task-check-design.md)
**Index:** [2026-11-16-task-check-index.md](2026-11-16-task-check-index.md)（A 組）
**Planned at:** fea1d00e9

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`、沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md`（`CONTRIBUTING.md:8`）。
- `lib/*.js` 是純函式、直接測；`lib/` 永不 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）。所以 `suppressionsFor`（`lib/lenses.js`）與 `parsePlan`（`lib/plantasks.js`）由 `scripts/suite.js` require，`lib/suite.js` 不碰它們。
- `scripts/*.js` 是 `lib/` 的薄包裝（`CONTRIBUTING.md:21`）。
- 每個 export 都要有 importer，新檔要先 `git add` 才看得到（`tests/source.test.js`，`CONTRIBUTING.md:24`）。新檔 `tests/suite-task.test.js`、`tests/suite-task-cli.test.js` 在 commit 步驟 `git add`。
- 不加任何 dependency：package.json 沒有 `dependencies`，只有 `engines.node >=22.13`。
- 測試 script：`npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；`test:fast` 另加 `--test-skip-pattern=@slow`。實作者只跑自己的測試檔，不跑全套。
- 暫存目錄一律用 `tests/tmp.js` 的 `tmp(prefix)`（程序結束時刪除）。
- `tests/suite-tiers.test.js` 與 `tests/ledger-render.test.js` 一字不改仍要綠（設計成功條件 6）。`tests/suite-tiers.test.js:37` 以 `deepEqual` 釘住 `declared(dir)` 是 `{ daily, nightly }`，所以沒寫 `task` 時的 `task: []` 必須是不可列舉屬性（`assert.deepStrictEqual` 只比可列舉的自有屬性）。
- `task` 層不拿 `lib/suitelock.js` 的鎖：`--task`／`--task-baseline` 不呼叫 `withLock`，也不檢查 `FANKEEL_BROWSER`（`browserProblem` 只為 render 測試）。
- 縮排：`lib/`、`scripts/` 四個空格；`tests/suite-tiers.test.js` 一系的測試檔兩個空格。`'use strict';` 開頭、單引號。
- commit 主旨 `type: 描述`（近期 log：`feat:`、`docs:`）。版本號只經 `scripts/version.js` 改，本組不動版本。
- 本組的路徑只限 owns：`lib/suite.js`、`scripts/suite.js`、`lib/ledger.js`、`tests/suite-task.test.js`、`tests/suite-task-cli.test.js`。`scripts/ledger.js` 的 `complete` 拒絕屬 C 組。
- 介面形狀照索引 `## 共用介面`：`TASK_TIMEOUT_MS`、`declared(tree).task`、`taskCheckPath`、`readTaskCheck`、`suite.js --task-baseline`、`suite.js --task`；`suppressionsFor` 照該表取用（B 組先 land）。

## Risks

- Windows 上 `spawnSync(cmd, { shell: true, timeout })` 逾時只砍 `cmd.exe`，孫程序握著 stdout 管線，`spawnSync` 要等它自己結束才回來，時限形同虛設 — Task 1 — 所以每條經 `lib/suite.js --task-run` 包裝程序跑：它用非同步 `spawn` 持有子程序，時間到在 win32 跑 `taskkill /pid <pid> /T /F`、其他平台 `process.kill(-pid)`（`detached: true` 讓子程序自成一組）；`runTaskEntry` 的測試要求睡 60 秒的檢查在 30 秒內回來。
- `declared(tree)` 多一個鍵會讓 `tests/suite-tiers.test.js:37` 的 `deepEqual` 變紅 — Task 1 — 沒寫 `task` 時用 `Object.defineProperty(out, 'task', { value: [], enumerable: false })`；有寫時照常可列舉。代價：`{ ...declared(tree) }` 會丟掉沒寫的 `task`，C 組要直接讀 `declared(tree).task`（索引就是這樣寫的）。實作完先跑 `node --test tests/suite-tiers.test.js`。
- `suppressionsFor` 在 B 組 land 前不存在，`scripts/suite.js` 頂端 require 它會讓整支 `suite.js` 載入失敗 — Task 2 — 開工前先確認 `node -e "console.log(typeof require('./lib/lenses.js').suppressionsFor)"` 印 `function`；不是就停，回報 B 組未 land。
- 索引說「沒有一條適用時印 `task-check: nothing to run` 並記 `ok: true`」，但 diff 若同時加了擋級跳過註解，記成 `ok: true` 會放過它 — Task 2 — 本組只在「全部 `skipped` 且 `suppressions.block` 為空」時走 nothing-to-run；有擋級註解時照一般輸出、判紅。這與索引的字面一致（那句講的是沒擋級註解的情況），但在 return 裡點名。
- 計畫檔與 `task-check.json` 以 basename 為鍵（`ledgerPath`），測試裡兩個暫存 repo 都叫 `docs/p.md` 時若共用 `--root` 會互相覆寫 — Task 2 — 每個測試各拿一個 `tmp('fankeel-taskroot-')` 當 `--root`，且 root 不在受測 repo 內，紀錄不會被 `git add -A` 收進下一個 commit。

## Task 1: `task` 層、單條跑法、判定與紀錄（`lib/suite.js`、`lib/ledger.js`）

**Files:**
- Modify: `lib/suite.js` — `TIERS` 加 `task`（沒寫時不可列舉的 `[]`）；新增 `TASK_TIMEOUT_MS`、`taskTimeout`、`runTaskEntry`、`touches`、`checkTask`、`readTaskCheck`、`recordTaskBaseline`、`recordTaskRun` 與 `--task-run` 包裝程序；require `./ledger.js` 的 `taskCheckPath`
- Modify: `lib/ledger.js` — 新增並匯出 `taskCheckPath`
- Read: `tests/tmp.js` — `tmp(prefix)` 暫存目錄
- Read: `tests/suite-tiers.test.js` — `project()` 的寫法照抄；第 37 行釘住兩層形狀，不改
- Test: `tests/suite-task.test.js`

**Interfaces:**
- Consumes: none
- Produces（形狀照索引 `## 共用介面`）：
  - `TASK_TIMEOUT_MS = 180000`（`lib/suite.js` 匯出）；`taskTimeout(env = process.env) → number`：`FANKEEL_TASK_TIMEOUT_MS` 是正整數時取它，否則 `TASK_TIMEOUT_MS`
  - `declared(tree).task: Array<{ dir, run }>`，沒寫時 `[]`，驗證規則與 daily 相同
  - `taskCheckPath(root: string, planFile: string) → string`（`lib/ledger.js`）
  - `readTaskCheck(root, planFile) → null | { unreadable: string } | { baseline: Base | null, runs: { [sha]: Run } }`
  - `runTaskEntry(tree, entry: { dir, run }, timeout = taskTimeout()) → Entry & { out: string }`
  - `checkTask(tree, entries, { range, n, files, suppressions, baseline, timeout?, run? }) → Run`
  - `recordTaskBaseline(root, planFile, { sha, at, entries }) → string`（檔案路徑；保留既有 `runs`）
  - `recordTaskRun(root, planFile, sha, run) → string`（`runs[sha] = run`；`fewer` 條目的 `code`、`lines`、`ms` 寫回 `baseline`）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

   In `tests/suite-task.test.js`, the whole file:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-16-task-check-design.md 做法 3, 4: the task tier
   // of .fankeel/suite.json, each entry run to the end under a time limit, judged
   // against the baseline and kept beside the ledger in task-check.json.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const suite = require('../lib/suite.js');
   const { taskCheckPath, ledgerPath } = require('../lib/ledger.js');
   const tmp = require('./tmp.js');

   const OK = 'node -e "process.exit(0)"';
   const FIX = '修根本原因，不要關掉檢查';

   function project(decl, dirs = []) {
     const dir = tmp('fankeel-task-');
     fs.mkdirSync(path.join(dir, '.fankeel'));
     for (const d of dirs) fs.mkdirSync(path.join(dir, d), { recursive: true });
     fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify(decl));
     return dir;
   }

   // A stand-in for runTaskEntry: each run string answers with its own code and line count.
   const fake = (by) => (tree, e) => ({ dir: e.dir, run: e.run, ms: 1, timeout: false, out: 'x\n'.repeat(by[e.run].lines), ...by[e.run] });
   const BASE = (entries) => ({ sha: 'b'.repeat(40), at: 'then', entries: entries.map((e) => ({ ms: 1, timeout: false, ...e })) });

   test('TASK_TIMEOUT_MS is 180 s; FANKEEL_TASK_TIMEOUT_MS replaces it only as a positive whole number', () => {
     assert.equal(suite.TASK_TIMEOUT_MS, 180000);
     assert.equal(suite.taskTimeout({}), 180000);
     assert.equal(suite.taskTimeout({ FANKEEL_TASK_TIMEOUT_MS: '500' }), 500);
     for (const bad of ['0', '-5', '1.5', 'soon', '']) assert.equal(suite.taskTimeout({ FANKEEL_TASK_TIMEOUT_MS: bad }), 180000, bad);
   });

   test('declared: a task tier is read and checked as daily is; absent it is [] and the two-tier shape is unchanged', () => {
     const dir = project({ task: [{ dir: 'web', run: ' npm run lint ' }] }, ['web']);
     assert.deepEqual(suite.declared(dir), { daily: [], nightly: [], task: [{ dir: 'web', run: 'npm run lint' }] });
     const none = suite.declared(project({ daily: [{ dir: '.', run: OK }] }));
     assert.deepEqual(none.task, []);
     assert.deepEqual(none, { daily: [{ dir: '.', run: OK }], nightly: [] });
     assert.deepEqual(suite.declared(project({ task: {} })), { error: '.fankeel/suite.json: task is not an array' });
     assert.deepEqual(suite.declared(project({ task: [{ dir: 'gone', run: OK }] })), { error: '.fankeel/suite.json: task[0] dir gone does not exist' });
   });

   test('taskCheckPath sits beside the ledger, keyed by the plan file', () => {
     const root = tmp('fankeel-task-');
     assert.equal(taskCheckPath(root, 'docs/plans/2026-11-16-x.md'), path.join(root, '.fankeel', 'build', '2026-11-16-x', 'task-check.json'));
     assert.equal(path.dirname(taskCheckPath(root, 'a/b.md')), path.dirname(ledgerPath(root, 'a/b.md')));
   });

   test('runTaskEntry runs in the entry dir and counts the non-empty lines of stdout and stderr', () => {
     const dir = project({}, ['a']);
     fs.writeFileSync(path.join(dir, 'a', 'three.js'), "console.log('one'); console.log(''); console.error('two'); console.log('three'); process.exit(3);\n");
     const r = suite.runTaskEntry(dir, { dir: 'a', run: 'node three.js' }, 60000);
     assert.deepEqual([r.dir, r.run, r.code, r.lines, r.timeout], ['a', 'node three.js', 3, 3, false]);
     assert.equal(typeof r.ms, 'number');
   });

   test('runTaskEntry stops a command at the time limit, its whole process tree, and records timeout with code null', () => {
     const dir = project({});
     fs.writeFileSync(path.join(dir, 'sleep.js'), 'setTimeout(() => {}, 60000);\n');
     const started = Date.now();
     const r = suite.runTaskEntry(dir, { dir: '.', run: 'node sleep.js' }, 1500);
     const spent = Date.now() - started;
     assert.equal(r.timeout, true);
     assert.equal(r.code, null);
     assert.equal(r.lines, 0);
     assert.ok(spent < 30000, 'the sleeping command was not stopped: ' + spent + ' ms');
   });

   test('checkTask judges each entry against its baseline: green, red, held, grew, fewer, timeout, and red with no base', () => {
     const entries = ['g', 'r', 'h', 'w', 'f', 't', 'n'].map((run) => ({ dir: '.', run }));
     const baseline = BASE([
       { dir: '.', run: 'g', code: 1, lines: 4 },
       { dir: '.', run: 'r', code: 0, lines: 0 },
       { dir: '.', run: 'h', code: 1, lines: 3 },
       { dir: '.', run: 'w', code: 1, lines: 3 },
       { dir: '.', run: 'f', code: 1, lines: 3 },
       { dir: '.', run: 't', code: 0, lines: 0 },
     ]);
     const run = fake({ g: { code: 0, lines: 0 }, r: { code: 1, lines: 2 }, h: { code: 1, lines: 3 }, w: { code: 1, lines: 4 }, f: { code: 1, lines: 2 }, t: { code: null, lines: 1, timeout: true }, n: { code: 2, lines: 1 } });
     const got = suite.checkTask('.', entries, { range: 'a'.repeat(7) + '..' + 'b'.repeat(7), n: 2, files: [], baseline, run });
     assert.deepEqual(got.entries.map((e) => [e.run, e.verdict, e.baseLines]), [['g', 'green', 4], ['r', 'red', 0], ['h', 'held', 3], ['w', 'grew', 3], ['f', 'fewer', 3], ['t', 'timeout', 0], ['n', 'red', null]]);
     assert.deepEqual([got.ok, got.n, got.range], [false, 2, 'aaaaaaa..bbbbbbb']);
     assert.ok(got.entries.every((e) => !('out' in e)), 'the command output went into the record');
     assert.deepEqual(got.suppressions, { block: [], list: [] });
     assert.match(got.tail, /^--- \.: r\nx\nx\n--- \.: w\n/);
     assert.match(got.tail, /\n--- \.: n\nx\n修根本原因，不要關掉檢查$/);
     assert.doesNotMatch(got.tail, /--- \.: [ghft]\n/);
   });

   test('checkTask: held, fewer and timeout pass with no tail; a block suppression alone fails', () => {
     const entries = [{ dir: '.', run: 'h' }, { dir: '.', run: 't' }];
     const baseline = BASE([{ dir: '.', run: 'h', code: 1, lines: 3 }]);
     const run = fake({ h: { code: 1, lines: 3 }, t: { code: null, lines: 0, timeout: true } });
     const pass = suite.checkTask('.', entries, { range: 'a..b', n: 1, files: [], baseline, run });
     assert.deepEqual([pass.ok, pass.tail], [true, '']);
     const hit = { file: 'a.js', line: 1, kind: 'no-rule', rule: null, reason: null };
     const named = { file: 'b.js', line: 2, kind: 'named', rule: 'no-console', reason: 'cli' };
     const blocked = suite.checkTask('.', entries, { range: 'a..b', n: 1, files: [], baseline, suppressions: { block: [hit], list: [named] }, run });
     assert.equal(blocked.ok, false);
     assert.deepEqual(blocked.suppressions, { block: [hit], list: [named] });
     assert.equal(blocked.tail, FIX);
     const listed = suite.checkTask('.', entries, { range: 'a..b', n: 1, files: [], baseline, suppressions: { block: [], list: [named] }, run });
     assert.equal(listed.ok, true);
   });

   test('checkTask runs dir "." always and another dir only when the range changed a file under it', () => {
     const ran = [];
     const run = (tree, e) => { ran.push(e.dir); return { dir: e.dir, run: e.run, code: 0, lines: 0, ms: 1, timeout: false, out: '' }; };
     const entries = [{ dir: '.', run: OK }, { dir: 'api', run: OK }, { dir: 'web', run: OK }, { dir: 'web/app', run: OK }];
     const got = suite.checkTask('.', entries, { range: 'a..b', n: 1, files: ['api/x.js', 'webby/y.js'], baseline: null, run });
     assert.deepEqual(ran, ['.', 'api']);
     assert.deepEqual(got.entries.map((e) => e.verdict), ['green', 'green', 'skipped', 'skipped']);
     assert.deepEqual(got.entries[2], { dir: 'web', run: OK, code: null, lines: 0, ms: 0, timeout: false, verdict: 'skipped', baseLines: null });
     assert.equal(got.ok, true);
     assert.equal(suite.touches('web', ['web/a.js']), true);
     assert.equal(suite.touches('./web/', ['web']), true);
   });

   test('readTaskCheck: null with no file, { unreadable } where it does not parse; runs and baseline kept side by side', () => {
     const root = tmp('fankeel-task-');
     const plan = 'docs/plans/p.md';
     const file = taskCheckPath(root, plan);
     assert.equal(suite.readTaskCheck(root, plan), null);
     fs.mkdirSync(path.dirname(file), { recursive: true });
     fs.writeFileSync(file, '{');
     assert.deepEqual(suite.readTaskCheck(root, plan), { unreadable: file });
     fs.rmSync(file);
     const entry = { dir: '.', run: 'x', code: 1, lines: 3, ms: 5, timeout: false };
     assert.equal(suite.recordTaskBaseline(root, plan, { sha: 'b'.repeat(40), at: 'then', entries: [{ ...entry, out: 'not kept' }] }), file);
     assert.deepEqual(suite.readTaskCheck(root, plan), { baseline: { sha: 'b'.repeat(40), at: 'then', entries: [entry] }, runs: {} });
     const run = { range: 'b..c', n: 1, at: 'now', ok: true, entries: [{ ...entry, lines: 2, ms: 4, verdict: 'fewer', baseLines: 3 }], suppressions: { block: [], list: [] }, tail: '' };
     assert.equal(suite.recordTaskRun(root, plan, 'c'.repeat(40), run), file);
     const rec = suite.readTaskCheck(root, plan);
     assert.deepEqual(rec.runs, { ['c'.repeat(40)]: run });
     assert.deepEqual(rec.baseline.entries, [{ ...entry, lines: 2, ms: 4 }]);
     assert.equal(rec.baseline.sha, 'b'.repeat(40));
     suite.recordTaskBaseline(root, plan, { sha: 'd'.repeat(40), at: 'later', entries: [entry] });
     assert.deepEqual(Object.keys(suite.readTaskCheck(root, plan).runs), ['c'.repeat(40)]);
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/suite-task.test.js
   ```

   Expected: `suite.taskTimeout is not a function`, `taskCheckPath is not a function`, and the `declared` test failing on the missing `task` key.

3. Write `taskCheckPath`.

   In `lib/ledger.js`, after `function ledgerPath(root, planFile) { … }` (ends line 54), add:

   ```js

   // The per-task check's record (docs/90-agent/plans/2026-11-16-task-check-design.md
   // 做法 3), beside progress.md: keyed by the plan file as the ledger is, because
   // `ledger.js complete` has --root and --plan but no --session.
   function taskCheckPath(root, planFile) {
       return path.join(path.dirname(ledgerPath(root, planFile)), 'task-check.json');
   }
   ```

   In `lib/ledger.js`, replace `module.exports` (line 149) with:

   ```js
   module.exports = { ledgerPath, taskCheckPath, header, owns, completed, completions, completionLine, isRange, rulingLine, fixLine, fixes, planLine, planRange, init, append, renderShips };
   ```

4. The task tier in `declared`.

   In `lib/suite.js`, after `const { pathToFileURL } = require('node:url');` (line 24), add:

   ```js
   const { taskCheckPath } = require('./ledger.js');
   ```

   In `lib/suite.js`, replace `const TIERS = ['daily', 'nightly'];` (line 164) with:

   ```js
   const TIERS = ['daily', 'nightly', 'task'];
   ```

   In `lib/suite.js`, in `declared`, replace the loop at lines 176-187 (`for (const tier of TIERS) {` through its closing `}`, the line before `return out;`) with:

   ```js
       for (const tier of TIERS) {
           const absent = raw[tier] === undefined;
           const list = absent ? [] : raw[tier];
           if (!Array.isArray(list)) return { error: '.fankeel/suite.json: ' + tier + ' is not an array' };
           for (const [i, e] of list.entries()) {
               const at = '.fankeel/suite.json: ' + tier + '[' + i + ']';
               if (!e || typeof e.dir !== 'string' || typeof e.run !== 'string' || !e.run.trim()) return { error: at + ' needs a string dir and a non-empty run' };
               const rel = path.relative(tree, path.resolve(tree, e.dir));
               if (path.isAbsolute(e.dir) || rel === '..' || rel.startsWith('..' + path.sep)) return { error: at + ' dir ' + e.dir + ' is outside the tree' };
               if (!fs.existsSync(path.join(tree, e.dir))) return { error: at + ' dir ' + e.dir + ' does not exist' };
           }
           const entries = list.map((e) => ({ dir: e.dir, run: e.run.trim() }));
           // The task tier (2026-11-16 task-check design) came after the other two.
           // Unwritten it is still [], but not enumerable, so a caller that compared
           // the whole answer with { daily, nightly } reads the shape it always did.
           if (tier === 'task' && absent) Object.defineProperty(out, 'task', { value: [], enumerable: false });
           else out[tier] = entries;
       }
   ```

5. Run, judge and record the task tier.

   In `lib/suite.js`, after `function runDeclared(…) { … }` (ends line 360) and before `function lostLine(file)`, add:

   ```js

   // The task tier (docs/90-agent/plans/2026-11-16-task-check-design.md 做法 3, 4):
   // every entry runs to the end — no stop at the first red — under a time limit
   // of its own and no lib/suitelock.js lock, since the tier holds no tests.
   const TASK_TIMEOUT_MS = 180000;
   const TIMEOUT_MARK = 'fankeel-task: timed out';
   const TAIL_LINES = 40;
   const FIX_AT_CAUSE = '修根本原因，不要關掉檢查';

   // FANKEEL_TASK_TIMEOUT_MS, a positive whole number of ms, replaces the limit — tests make it short.
   function taskTimeout(env = process.env) {
       const n = Number(env.FANKEEL_TASK_TIMEOUT_MS);
       return Number.isInteger(n) && n > 0 ? n : TASK_TIMEOUT_MS;
   }

   const nonEmpty = (text) => String(text || '').split(/\r?\n/).filter((l) => l.trim());

   // One entry, cwd tree/dir, through the --task-run wrapper at the bottom, which
   // kills the command's whole process tree at `timeout` ms: spawnSync's own
   // timeout with a shell kills only the shell on Windows, then waits on the
   // grandchild's pipes. An Entry — { dir, run, code (null on timeout), lines
   // (non-empty lines of stdout and stderr), ms, timeout } — plus `out`, the
   // output, which checkTask's tail reads and no record keeps.
   function runTaskEntry(tree, entry, timeout = taskTimeout()) {
       const env = { ...process.env, FANKEEL_TASK_CMD: entry.run, FANKEEL_TASK_MS: String(timeout) };
       delete env.NODE_TEST_CONTEXT;
       const started = Date.now();
       const r = spawnSync(process.execPath, [__filename, '--task-run'], { cwd: path.resolve(tree, entry.dir), env, encoding: 'utf8', windowsHide: true, maxBuffer: 256 * 1024 * 1024, timeout: timeout + 30000 });
       const ms = Date.now() - started;
       const err = String(r.stderr || '').split(/\r?\n/);
       const timedOut = err.includes(TIMEOUT_MARK) || Boolean(r.error && r.error.code === 'ETIMEDOUT');
       const out = String(r.stdout || '') + '\n' + err.filter((l) => l !== TIMEOUT_MARK).join('\n');
       return { dir: entry.dir, run: entry.run, code: timedOut ? null : r.status === null ? 1 : r.status, lines: nonEmpty(out).length, ms, timeout: timedOut, out };
   }

   // Whether an entry applies to a range that changed `files` (git diff
   // --name-only, `/`-separated): dir `.` always, else a file at or under dir.
   function touches(dir, files) {
       const d = String(dir).replace(/\\/g, '/').replace(/^\.\/+/, '').replace(/\/+$/, '');
       if (d === '' || d === '.') return true;
       return (files || []).some((f) => f === d || f.startsWith(d + '/'));
   }

   function baseEntry(baseline, e) {
       const list = baseline && Array.isArray(baseline.entries) ? baseline.entries : [];
       return list.find((b) => b.dir === e.dir && b.run === e.run) || null;
   }

   // 做法 4: green at the base (or no base, or a base that timed out) and red now
   // is red; red at the base is judged by its line count.
   function verdictOf(e, base) {
       if (e.timeout) return 'timeout';
       if (e.code === 0) return 'green';
       if (!base || base.timeout || base.code === 0) return 'red';
       if (e.lines > base.lines) return 'grew';
       if (e.lines < base.lines) return 'fewer';
       return 'held';
   }

   // The last TAIL_LINES lines of each red or grew entry, under `--- <dir>: <run>`,
   // and the one sentence the implementer gets back with them (video 08:56).
   function tailOf(results) {
       const parts = results.filter((r) => r.verdict === 'red' || r.verdict === 'grew')
           .map((r) => '--- ' + r.dir + ': ' + r.run + '\n' + nonEmpty(r.out).slice(-TAIL_LINES).join('\n'));
       return parts.concat([FIX_AT_CAUSE]).join('\n');
   }

   // One task's check over `range` (<base>..<sha>): the entries the range
   // touches run, the rest are `skipped`, each judged against `baseline`
   // (readTaskCheck's, or null). `suppressions` is lib/lenses.js suppressionsFor's
   // answer, which scripts/suite.js hands in. ok: no red, no grew, no block.
   // `run` is runTaskEntry; a test passes its own.
   function checkTask(tree, entries, { range, n, files, suppressions, baseline, timeout = taskTimeout(), run = runTaskEntry }) {
       const sup = suppressions || { block: [], list: [] };
       const results = entries.map((e) => {
           const base = baseEntry(baseline, e);
           const baseLines = base ? base.lines : null;
           if (!touches(e.dir, files)) return { dir: e.dir, run: e.run, code: null, lines: 0, ms: 0, timeout: false, verdict: 'skipped', baseLines, out: '' };
           const r = run(tree, e, timeout);
           return { ...r, verdict: verdictOf(r, base), baseLines };
       });
       const ok = !results.some((r) => r.verdict === 'red' || r.verdict === 'grew') && !sup.block.length;
       return {
           range, n, at: new Date().toISOString(), ok,
           entries: results.map(({ out, ...e }) => e),
           suppressions: { block: sup.block, list: sup.list },
           tail: ok ? '' : tailOf(results),
       };
   }

   // task-check.json beside the plan's ledger (lib/ledger.js taskCheckPath):
   // null with no file; { unreadable } where it does not parse; else
   // { baseline: { sha, at, entries } | null, runs: { [sha]: Run } }.
   function readTaskCheck(root, planFile) {
       const file = taskCheckPath(root, planFile);
       let text;
       try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
       let rec;
       try { rec = JSON.parse(text); } catch (e) { return { unreadable: file }; }
       if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return { unreadable: file };
       const runs = rec.runs && typeof rec.runs === 'object' && !Array.isArray(rec.runs) ? rec.runs : {};
       return { baseline: rec.baseline && typeof rec.baseline === 'object' ? rec.baseline : null, runs };
   }

   function writeTaskCheck(root, planFile, rec) {
       const file = taskCheckPath(root, planFile);
       fs.mkdirSync(path.dirname(file), { recursive: true });
       fs.writeFileSync(file, JSON.stringify(rec, null, 2) + '\n');
       return file;
   }

   // The build's starting point (做法 1), the runs already kept left as they were.
   function recordTaskBaseline(root, planFile, base) {
       const prev = readTaskCheck(root, planFile);
       const runs = prev && !prev.unreadable ? prev.runs : {};
       const entries = base.entries.map(({ out, ...e }) => e);
       return writeTaskCheck(root, planFile, { baseline: { sha: base.sha, at: base.at, entries }, runs });
   }

   // The Run under its full sha; a `fewer` entry's new count becomes the base
   // the next task is judged by (做法 4).
   function recordTaskRun(root, planFile, sha, run) {
       const prev = readTaskCheck(root, planFile);
       const kept = prev && !prev.unreadable ? prev : { baseline: null, runs: {} };
       let baseline = kept.baseline;
       if (baseline) {
           const fewer = run.entries.filter((e) => e.verdict === 'fewer');
           const entries = (Array.isArray(baseline.entries) ? baseline.entries : []).map((b) => {
               const f = fewer.find((e) => e.dir === b.dir && e.run === b.run);
               return f ? { ...b, code: f.code, lines: f.lines, ms: f.ms } : b;
           });
           baseline = { ...baseline, entries };
       }
       return writeTaskCheck(root, planFile, { baseline, runs: { ...kept.runs, [sha]: run } });
   }
   ```

   In `lib/suite.js`, replace `module.exports` (line 510) with:

   ```js
   module.exports = { concurrencyFor, concurrencyDeclared, aliveOthers, halveFor,greenTapPath, tapPath, parseTap, failedLeaves, redOwners, retryTarget, retryOnce, treeFor, sameRepo, testCommand, declared, runSuite, runDeclared, parseCoverage, coverageFlags, coverageFiles, recordPath, record, recordBaseline, againstBase, readRecord, redBefore, blocker, TASK_TIMEOUT_MS, taskTimeout, runTaskEntry, touches, checkTask, readTaskCheck, recordTaskBaseline, recordTaskRun };
   ```

6. The `--task-run` wrapper.

   In `lib/suite.js`, after `function relay(env = process.env) { … }` (ends line 530) and before `if (require.main === module && process.argv[2] === '--relay') relay();`, add:

   ```js

   // runTaskEntry's wrapper: the entry's command under a shell, its output passed
   // through, and at FANKEEL_TASK_MS its whole process tree killed — taskkill /T
   // on Windows, the process group elsewhere — then TIMEOUT_MARK on stderr and
   // exit 124. Without the tree kill a sleeping grandchild holds the pipes open.
   function taskRun(env = process.env) {
       const { spawn } = require('node:child_process');
       const limit = Number(env.FANKEEL_TASK_MS);
       const childEnv = { ...env };
       delete childEnv.FANKEEL_TASK_CMD;
       delete childEnv.FANKEEL_TASK_MS;
       const win = process.platform === 'win32';
       const child = spawn(env.FANKEEL_TASK_CMD, { windowsHide: true, cwd: process.cwd(), env: childEnv, shell: true, detached: !win, stdio: ['ignore', 'pipe', 'pipe'] });
       let late = false;
       const timer = setTimeout(() => {
           late = true;
           if (win) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
           else { try { process.kill(-child.pid, 'SIGKILL'); } catch (e) { child.kill('SIGKILL'); } }
       }, limit);
       child.stdout.on('data', (b) => process.stdout.write(b));
       child.stderr.on('data', (b) => process.stderr.write(b));
       child.on('error', () => { clearTimeout(timer); process.exitCode = 1; });
       child.on('close', (code) => {
           clearTimeout(timer);
           if (late) { process.stderr.write('\n' + TIMEOUT_MARK + '\n'); process.exitCode = 124; }
           else process.exitCode = code === null ? 1 : code;
       });
   }
   ```

   In `lib/suite.js`, after the last line (`if (require.main === module && process.argv[2] === '--relay') relay();`), add:

   ```js
   if (require.main === module && process.argv[2] === '--task-run') taskRun();
   ```

7. Run it and watch it pass:

   ```
   node --test tests/suite-task.test.js tests/suite-tiers.test.js tests/ledger-render.test.js tests/ledger.test.js
   ```

   Expected: all pass; `tests/suite-tiers.test.js` and `tests/ledger-render.test.js` unchanged and green.

8. Commit:

   ```
   git add lib/suite.js lib/ledger.js tests/suite-task.test.js
   git commit -m "feat: suite.json task tier runs each entry to the end under a time limit and records task-check.json"
   ```

## Task 2: `suite.js --task-baseline` 與 `--task <base>..<sha>`

**Files:**
- Modify: `scripts/suite.js` — 檔頭說明兩種跑法；新增 `usage`、`gitOut`、`diffArgs`、`taskSetup`、`exitOf`、`taskBaseline`、`namedFor`、`blockLine`、`listLine`、`taskCheck`；`parseArgs` 加 `task-baseline`、`task`、`plan`、`n`；`main` 在 `--nightly` 之前分派；require `isRange`、`parsePlan`、`suppressionsFor`
- Read: `lib/suite.js` — Task 1 的 `declared`、`taskTimeout`、`runTaskEntry`、`checkTask`、`readTaskCheck`、`recordTaskBaseline`、`recordTaskRun`
- Read: `lib/ledger.js` — `isRange(s)`：`<7-40 hex>..<7-40 hex>`
- Read: `lib/plantasks.js` — `parsePlan(text).tasks[i]`：`{ n, modify: string[], test: string[], … }`，`Modify:` 可帶 `:a-b`
- Read: `lib/lenses.js` — B 組的 `suppressionsFor(diffText, { named })`
- Read: `lib/registry.js` — `resolveRoot(value)`、`rootFor({ cwd })`，`scripts/ledger.js:743` 同樣的 root 認法
- Read: `tests/tmp.js` — `tmp(prefix)` 暫存目錄
- Test: `tests/suite-task-cli.test.js`

**Interfaces:**
- Consumes:
  - Task 1：`declared(tree).task`、`taskTimeout()`、`runTaskEntry(tree, entry, timeout)`、`checkTask(tree, entries, { range, n, files, suppressions, baseline })`、`readTaskCheck(root, planFile)`、`recordTaskBaseline(root, planFile, { sha, at, entries })`、`recordTaskRun(root, planFile, sha, run)`
  - B 組（索引 `## 共用介面`）：`suppressionsFor(diffText: string, { named = [] }) → { block: Hit[], list: Hit[] }`
  - `isRange(s) → boolean`（`lib/ledger.js`）、`parsePlan(text) → { header, tasks }`（`lib/plantasks.js`）
- Produces（形狀照索引 `## 共用介面`）：
  - `node <plugin>/scripts/suite.js --task-baseline --plan <f> [--root <dir>] [--tree <dir>]`：每條一行 `baseline <dir>: <run> — exit <code 或 timeout>, <lines> lines, <ms> ms`，最後 `task-check baseline: <n> entries at <sha8>`；沒有 `task` 層印 `task-check: no task tier`、exit 0
  - `node <plugin>/scripts/suite.js --task <base>..<sha> --plan <f> --n <n> [--root <dir>] [--tree <dir>]`：每條一行 `<verdict> <dir>: <run> — exit <code 或 timeout>, <lines> lines` 加（有基準時）` (base <baseLines>)`，`skipped` 印 `skipped <dir>: <run>`；接著 `block …`／`list …`、`起點就紅：<dir>: <run>、<baseLines> 行`，最後 `task-check: pass` 或 `task-check: red` 加 `tail`。exit：pass 0、red 1、用法錯誤 2；沒有一條適用（且沒有擋級註解）時印 `task-check: nothing to run`、exit 0

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

0. Check first: `node -e "console.log(typeof require('./lib/lenses.js').suppressionsFor)"` must print `function`. If it does not, group B has not landed: stop and return `blocked: suppressionsFor is not in lib/lenses.js`.

1. Write the failing test.

   In `tests/suite-task-cli.test.js`, the whole file:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-16-task-check-design.md 成功條件 2, 3, 4:
   // scripts/suite.js --task-baseline and --task on a scratch repository, the
   // record read back through lib/suite.js readTaskCheck.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync, spawnSync } = require('node:child_process');
   const suite = require('../lib/suite.js');
   const { main } = require('../scripts/suite.js');
   const tmp = require('./tmp.js');

   delete process.env.FANKEEL_TASK_TIMEOUT_MS;
   const OK = 'node -e "process.exit(0)"';
   // Prints n.txt's number of lines and exits 1, or exits 0 at 0.
   const COUNT = "const n = Number(require('fs').readFileSync('n.txt', 'utf8')); for (let i = 0; i < n; i++) console.log('error ' + i); process.exit(n ? 1 : 0);\n";
   const PLAN = [
     '# p', '', '## Task 1: change', '', '**Files:**', '- Modify: `api/x.js`', '- Modify: `eslint.config.js:1-5`', '',
     '**Dispatch:** implementer, sonnet — x.', '',
   ].join('\n');

   // A repository whose .fankeel/suite.json declares `task`, with one directory
   // per name in dirs, `files` written, the plan at docs/p.md, all committed.
   function repo(task, dirs = [], files = {}) {
     const dir = tmp('fankeel-taskcli-');
     const g = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
     g('init', '-q', '-b', 'main');
     g('config', 'user.name', 't');
     g('config', 'user.email', 't@t');
     g('config', 'commit.gpgsign', 'false');
     const write = (map) => {
       for (const [f, body] of Object.entries(map)) {
         fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
         fs.writeFileSync(path.join(dir, f), body);
       }
     };
     const commit = (map, msg) => {
       write(map);
       g('add', '-A');
       g('commit', '-q', '--no-verify', '-m', msg);
       return g('rev-parse', 'HEAD').trim();
     };
     const keep = Object.fromEntries(dirs.map((d) => [d + '/.keep', '']));
     const base = commit({ ...keep, ...files, '.fankeel/suite.json': JSON.stringify({ task }), 'docs/p.md': PLAN }, 'base');
     return { dir, base, commit, plan: path.join(dir, 'docs', 'p.md') };
   }

   const args = (r, root, ...more) => ['--plan', r.plan, '--root', root, ...more];
   const check = (r, root, range) => main(['--task', range, '--n', '1', ...args(r, root)]);

   test('成功條件 2: a range that changes only api/ runs api, skips web, and records the skip', () => {
     const r = repo([{ dir: 'api', run: OK }, { dir: 'web', run: OK }], ['api', 'web']);
     const root = tmp('fankeel-taskroot-');
     const base = main(['--task-baseline', ...args(r, root)]);
     assert.equal(base.ok, true, base.text);
     assert.match(base.text, /^baseline api: node -e "process\.exit\(0\)" — exit 0, 0 lines, \d+ ms\nbaseline web: .+\ntask-check baseline: 2 entries at [0-9a-f]{8}$/);
     const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
     const got = check(r, root, r.base + '..' + sha);
     assert.equal(got.ok, true, got.text);
     assert.equal(got.text, 'green api: ' + OK + ' — exit 0, 0 lines (base 0)\nskipped web: ' + OK + '\ntask-check: pass');
     const run = suite.readTaskCheck(root, r.plan).runs[sha];
     assert.deepEqual([run.ok, run.n, run.range], [true, 1, r.base + '..' + sha]);
     assert.deepEqual(run.entries.map((e) => [e.dir, e.verdict]), [['api', 'green'], ['web', 'skipped']]);
   });

   test('成功條件 3: red at the start and still 3 lines passes saying 起點就紅; 4 lines is red with both counts', () => {
     const r = repo([{ dir: '.', run: 'node count.js' }], [], { 'count.js': COUNT, 'n.txt': '3' });
     const root = tmp('fankeel-taskroot-');
     assert.match(main(['--task-baseline', ...args(r, root)]).text, /^baseline \.: node count\.js — exit 1, 3 lines, \d+ ms\n/);
     const same = r.commit({ 'api/x.js': 'x\n' }, 'same');
     const held = check(r, root, r.base + '..' + same);
     assert.equal(held.ok, true, held.text);
     assert.equal(held.text, 'held .: node count.js — exit 1, 3 lines (base 3)\n起點就紅：.: node count.js、3 行\ntask-check: pass');
     const more = r.commit({ 'n.txt': '4' }, 'more');
     const grew = check(r, root, same + '..' + more);
     assert.equal(grew.ok, false);
     assert.equal(grew.code, undefined, 'a red check exits 1, not the usage 2');
     assert.match(grew.text, /^grew \.: node count\.js — exit 1, 4 lines \(base 3\)\ntask-check: red\n--- \.: node count\.js\nerror 0\nerror 1\nerror 2\nerror 3\n修根本原因，不要關掉檢查$/);
     assert.equal(suite.readTaskCheck(root, r.plan).runs[more].ok, false);
   });

   test('fewer lines pass and become the base the next task is judged by', () => {
     const r = repo([{ dir: '.', run: 'node count.js' }], [], { 'count.js': COUNT, 'n.txt': '3' });
     const root = tmp('fankeel-taskroot-');
     main(['--task-baseline', ...args(r, root)]);
     const two = r.commit({ 'n.txt': '2' }, 'two');
     assert.equal(check(r, root, r.base + '..' + two).text, 'fewer .: node count.js — exit 1, 2 lines (base 3)\ntask-check: pass');
     assert.equal(suite.readTaskCheck(root, r.plan).baseline.entries[0].lines, 2);
     const three = r.commit({ 'n.txt': '3' }, 'three');
     assert.match(check(r, root, two + '..' + three).text, /^grew \.: node count\.js — exit 1, 3 lines \(base 2\)\n/);
   });

   test('成功條件 4: a check sleeping past the limit is stopped, recorded as timeout, and passes with a timeout line', () => {
     process.env.FANKEEL_TASK_TIMEOUT_MS = '1500';
     try {
       const r = repo([{ dir: '.', run: 'node sleep.js' }], [], { 'sleep.js': 'setTimeout(() => {}, 60000);\n' });
       const root = tmp('fankeel-taskroot-');
       const sha = r.commit({ 'a.txt': 'a\n' }, 'task');
       const started = Date.now();
       const got = check(r, root, r.base + '..' + sha);
       assert.ok(Date.now() - started < 30000, 'the sleeping check was not stopped');
       assert.equal(got.ok, true, got.text);
       assert.equal(got.text, 'timeout .: node sleep.js — exit timeout, 0 lines\ntask-check: pass');
       const e = suite.readTaskCheck(root, r.plan).runs[sha].entries[0];
       assert.deepEqual([e.verdict, e.code, e.timeout, e.baseLines], ['timeout', null, true, null]);
     } finally {
       delete process.env.FANKEEL_TASK_TIMEOUT_MS;
     }
   });

   test('a block-level suppression the range adds is red; a settings file the task names is no config block', () => {
     const r = repo([{ dir: 'api', run: OK }], ['api']);
     const root = tmp('fankeel-taskroot-');
     const sha = r.commit({ 'api/x.js': '// @ts-ignore\nconst x = 1;\n', 'eslint.config.js': 'module.exports = [];\n' }, 'task');
     const got = check(r, root, r.base + '..' + sha);
     assert.equal(got.ok, false, got.text);
     assert.match(got.text, /\nblock api\/x\.js:1 no-rule - — -\ntask-check: red\n/);
     assert.doesNotMatch(got.text, /eslint\.config\.js/);
     assert.equal(suite.readTaskCheck(root, r.plan).runs[sha].suppressions.block.length, 1);
   });

   test('diff.noprefix and a non-ASCII path under a declared dir: the entry runs and the suppression names the plain path', () => {
     const r = repo([{ dir: 'api', run: OK }], ['api']);
     execFileSync('git', ['config', 'diff.noprefix', 'true'], { cwd: r.dir });
     const root = tmp('fankeel-taskroot-');
     const sha = r.commit({ 'api/檔案.js': '// @ts-ignore\nconst x = 1;\n' }, 'task');
     const got = check(r, root, r.base + '..' + sha);
     const run = suite.readTaskCheck(root, r.plan).runs[sha];
     assert.deepEqual(run.entries.map((e) => [e.dir, e.verdict]), [['api', 'green']], got.text);
     assert.deepEqual(run.suppressions.block.map((h) => h.file), ['api/檔案.js']);
     assert.match(got.text, /\nblock api\/檔案\.js:1 no-rule - — -\n/);
   });

   test('no task tier, nothing to run, and usage errors exit 2', () => {
     const none = repo([], []);
     assert.deepEqual(main(['--task-baseline', ...args(none, tmp('fankeel-taskroot-'))]), { text: 'task-check: no task tier', ok: true });
     const r = repo([{ dir: 'web', run: OK }], ['web']);
     const root = tmp('fankeel-taskroot-');
     const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
     assert.deepEqual(check(r, root, r.base + '..' + sha), { text: 'task-check: nothing to run', ok: true });
     const run = suite.readTaskCheck(root, r.plan).runs[sha];
     assert.deepEqual([run.ok, run.entries.map((e) => e.verdict)], [true, ['skipped']]);
     assert.equal(check(r, root, 'HEAD').code, 2);
     assert.equal(main(['--task', r.base + '..' + sha, ...args(r, root)]).code, 2);
     assert.equal(main(['--task', r.base + '..' + sha, '--n', '9', ...args(r, root)]).code, 2);
     assert.equal(main(['--task-baseline', '--root', root]).code, 2);
     const cli = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'suite.js'), '--task', 'HEAD', '--n', '1', ...args(r, root)], { encoding: 'utf8', windowsHide: true });
     assert.equal(cli.status, 2, cli.stdout + cli.stderr);
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/suite-task-cli.test.js
   ```

   Expected: every test fails — without `--task-baseline`／`--task`, `main` stops at `suite: --session <id> is required.`

3. Document the two modes in the header.

   In `scripts/suite.js`, after line 66 (`// because a background shell does not reliably wake it (2026-11-04).`), add:

   ```js
   //   node scripts/suite.js --task-baseline --plan <f> [--root <dir>] [--tree <dir>]
   //   node scripts/suite.js --task <base>..<sha> --plan <f> --n <n> [--root <dir>] [--tree <dir>]
   // The `task` tier of .fankeel/suite.json (docs/90-agent/plans/2026-11-16-task-check-design.md
   // 做法 1, 3, 4) needs no session and takes no lock: every entry runs to the end
   // under lib/suite.js TASK_TIMEOUT_MS each. --task-baseline records where the
   // build starts; --task runs the entries the range touched, judges them against
   // that, adds lib/lenses.js suppressionsFor's verdict on the range's diff and
   // keeps the Run under <sha> in task-check.json beside the plan's ledger.
   // Exit: pass 0, red 1, usage 2; no task tier prints `task-check: no task tier`, exit 0.
   ```

4. The requires.

   In `scripts/suite.js`, after `const release = require('../lib/release.js');` (line 78), add:

   ```js
   const { isRange } = require('../lib/ledger.js');
   const { parsePlan } = require('../lib/plantasks.js');
   const { suppressionsFor } = require('../lib/lenses.js');
   ```

5. The two modes.

   In `scripts/suite.js`, after `function baselineRun(values, root, data, tree) { … }` (ends line 400) and before `function main(argv)`, add:

   ```js

   // --task and --task-baseline. A usage error exits 2, so a caller tells it from a red check.
   const usage = (text) => ({ text: 'suite: ' + text, ok: false, code: 2 });

   function gitOut(dir, args) {
       try {
           return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, maxBuffer: 256 * 1024 * 1024 });
       } catch (e) {
           return null;
       }
   }

   // The plan, its tree (--tree, else the git top of the plan's directory), the
   // root its ledger is under (scripts/ledger.js's reading of --root), the task
   // tier and the record so far — or { stop }: a usage error, or no task tier.
   function taskSetup(values) {
       if (typeof values.plan !== 'string' || !values.plan) return { stop: usage('--plan <file> is required with --task and --task-baseline.') };
       const plan = path.resolve(values.plan);
       if (!fs.existsSync(plan)) return { stop: usage('--plan ' + values.plan + ' does not exist') };
       if (values.tree !== undefined && typeof values.tree !== 'string') return { stop: usage('--tree needs a directory.') };
       if (values.root !== undefined && typeof values.root !== 'string') return { stop: usage('--root needs a directory.') };
       const tree = values.tree ? path.resolve(values.tree) : (gitOut(path.dirname(plan), ['rev-parse', '--show-toplevel']) || '').trim();
       if (!tree || !fs.existsSync(tree)) return { stop: usage(values.tree ? '--tree ' + values.tree + ' does not exist' : values.plan + ' is not inside a git repository — pass --tree <dir>') };
       const decl = suite.declared(tree);
       if (decl && decl.error) return { stop: usage(decl.error) };
       if (!decl || !decl.task.length) return { stop: { text: 'task-check: no task tier', ok: true } };
       const root = values.root ? registry.resolveRoot(values.root) : registry.rootFor({ cwd: process.cwd() });
       const rec = suite.readTaskCheck(root, values.plan);
       if (rec && rec.unreadable) return { stop: usage(rec.unreadable + ' does not parse — delete it and run --task-baseline again') };
       return { plan: values.plan, tree, root, entries: decl.task, rec };
   }

   const exitOf = (e) => (e.timeout ? 'timeout' : String(e.code));

   // Every git diff --task reads carries scripts/lenses.js's flags: plain
   // non-ASCII paths, a/ and b/ prefixes whatever diff.noprefix says, no color,
   // no external diff.
   const diffArgs = (range, ...more) => ['-c', 'core.quotepath=false', 'diff', '--no-color', '--no-ext-diff', '--src-prefix=a/', '--dst-prefix=b/', ...more, range];

   // 做法 1: every entry once, before the first task's BASE, kept as the baseline.
   function taskBaseline(values) {
       const s = taskSetup(values);
       if (s.stop) return s.stop;
       const sha = commitIn(s.tree, 'HEAD');
       const timeout = suite.taskTimeout();
       const entries = s.entries.map((e) => suite.runTaskEntry(s.tree, e, timeout));
       suite.recordTaskBaseline(s.root, s.plan, { sha, at: new Date().toISOString(), entries });
       const lines = entries.map((e) => 'baseline ' + e.dir + ': ' + e.run + ' — exit ' + exitOf(e) + ', ' + e.lines + ' lines, ' + e.ms + ' ms');
       return { text: lines.concat(['task-check baseline: ' + entries.length + ' entries at ' + (sha ? sha.slice(0, 8) : 'no repo')]).join('\n'), ok: true };
   }

   // The paths the plan's Task <n> names under Modify and Test, `:a-b` dropped:
   // a check's settings file among them is no `config` block (做法 5). null with no such task.
   function namedFor(planText, n) {
       const t = parsePlan(planText).tasks.find((x) => x.n === n);
       return t ? t.modify.concat(t.test).map((p) => p.replace(/:\d+-\d+$/, '')) : null;
   }

   const blockLine = (h) => 'block ' + h.file + ':' + h.line + ' ' + h.kind + ' ' + (h.rule || '-') + ' — ' + (h.reason || '-');
   const listLine = (h) => 'list ' + h.file + ':' + h.line + ' ' + h.rule + ' — ' + h.reason;

   // 做法 3, 4: the entries <base>..<sha> touched, judged against the baseline,
   // with the diff's suppressions, recorded under the full <sha>.
   function taskCheck(values) {
       if (typeof values.task !== 'string' || !isRange(values.task)) return usage('--task needs <base>..<sha>, each 7 to 40 hex.');
       const n = Number(values.n);
       if (!Number.isInteger(n) || n < 1) return usage('--n <n> is required with --task: the plan task the range is for.');
       const s = taskSetup(values);
       if (s.stop) return s.stop;
       const named = namedFor(fs.readFileSync(path.resolve(s.plan), 'utf8'), n);
       if (!named) return usage(s.plan + ' has no Task ' + n);
       const sha = commitIn(s.tree, values.task.split('..')[1]);
       if (!sha) return usage(values.task + ' is not a range of commits in ' + s.tree);
       const names = gitOut(s.tree, diffArgs(values.task, '--name-only'));
       const diff = gitOut(s.tree, diffArgs(values.task));
       if (names === null || diff === null) return usage('git diff ' + values.task + ' failed in ' + s.tree);
       const files = names.split(/\r?\n/).filter(Boolean);
       const sup = suppressionsFor(diff, { named });
       const run = suite.checkTask(s.tree, s.entries, { range: values.task, n, files, suppressions: sup, baseline: s.rec ? s.rec.baseline : null });
       suite.recordTaskRun(s.root, s.plan, sha, run);
       // Nothing applied and nothing to block: one line, the Run still kept.
       if (run.entries.every((e) => e.verdict === 'skipped') && !sup.block.length) {
           return { text: 'task-check: nothing to run', ok: true };
       }
       const out = run.entries.map((e) => (e.verdict === 'skipped'
           ? 'skipped ' + e.dir + ': ' + e.run
           : e.verdict + ' ' + e.dir + ': ' + e.run + ' — exit ' + exitOf(e) + ', ' + e.lines + ' lines' + (e.baseLines === null ? '' : ' (base ' + e.baseLines + ')')));
       out.push(...sup.block.map(blockLine), ...sup.list.map(listLine));
       out.push(...run.entries.filter((e) => e.verdict === 'held').map((e) => '起點就紅：' + e.dir + ': ' + e.run + '、' + e.baseLines + ' 行'));
       out.push('task-check: ' + (run.ok ? 'pass' : 'red'));
       if (!run.ok) out.push(run.tail);
       return { text: out.join('\n'), ok: run.ok };
   }
   ```

6. Parse and dispatch.

   In `scripts/suite.js`, in `main`, replace the `options:` line of `parseArgs` (line 405) with:

   ```js
           options: { session: { type: 'string' }, command: { type: 'string' }, root: { type: 'string' }, tree: { type: 'string' }, check: { type: 'boolean' }, wait: { type: 'string' }, baseline: { type: 'string' }, max: { type: 'string' }, fast: { type: 'boolean' }, coverage: { type: 'boolean' }, nightly: { type: 'boolean' }, 'no-release': { type: 'boolean' }, concurrency: { type: 'string' }, 'task-baseline': { type: 'boolean' }, task: { type: 'string' }, plan: { type: 'string' }, n: { type: 'string' } },
   ```

   In `scripts/suite.js`, in `main`, before `if (values.nightly) return nightly(values);` (line 407), add:

   ```js
       if (values['task-baseline']) return taskBaseline(values);
       if (values.task !== undefined) return taskCheck(values);
   ```

   The exit at the bottom (`process.exit(r.code != null ? r.code : r.ok ? 0 : 1)`) already maps `code: 2`; leave it.

7. Run it and watch it pass:

   ```
   node --test tests/suite-task-cli.test.js tests/suite-task.test.js tests/suite-tiers.test.js tests/suite-baseline-run.test.js
   ```

   Expected: all pass; `tests/suite-tiers.test.js` unchanged.

8. Commit:

   ```
   git add scripts/suite.js tests/suite-task-cli.test.js
   git commit -m "feat: suite.js --task-baseline and --task run the task tier per range and record the verdict"
   ```

## Coverage

| promise | task |
|---|---|
| 在 `.fankeel/suite.json` 的 `daily`、`nightly` 旁邊加第三層 `task`，條目同樣只有 `{dir, run}`，第一版不加新鍵。 | Task 1（`TIERS`、`declared`） |
| **基準**：build 開始時、第一個任務記 BASE 之前（`skills/fankeel-build/SKILL.md:199`），把 `task` 層每一條跑一次，記下結束碼與輸出行數。 | Task 2（`--task-baseline`）；Task 1（`recordTaskBaseline`）；在 build 裡何時呼叫屬 D 組 |
| **每任務檢查**：parent 提交任務後、跑 `lenses.js <BASE>..<sha>` 的同一步（`SKILL.md:418`）、派 reviewer 之前，跑 `suite.js` 的新跑法，帶 `<BASE>..<sha>`： | Task 2（`--task <base>..<sha>`）；skill 那一步屬 D 組 |
| 只跑 `dir` 底下有檔案被 range 改到的條目；`dir` 是 `.` 的每次都跑。沒有一條適用時記一筆「沒有要跑的」。 | Task 1（`touches`、`skipped`）；Task 2（`task-check: nothing to run`） |
| 每一條都跑完，不像 daily 停在第一個紅。 | Task 1（`checkTask` 逐條 `map`） |
| 單項時限 180 秒；逾時就中止，記成 `timeout`，只列出不擋。 | Task 1（`TASK_TIMEOUT_MS`、`--task-run` 砍整棵程序樹、`timeout` 不算進 `ok`） |
| **不拿** suite 的全機鎖（`lib/suitelock.js:24`）。文件寫明 `task` 層不放測試。 | Task 2（不經 `withLock`）；文件那半句屬 E 組 |
| 寫一筆以 sha 為鍵的紀錄。 | Task 1（`recordTaskRun`）；Task 2（以完整 sha 呼叫） |
| 基準綠、任務後紅 → 擋。 | Task 1（`verdictOf` → `red`） |
| 基準紅、任務後輸出行數沒變多 → 過，gate 上列一行「起點就紅：<條目>、N 行」。 | Task 1（`held`）；Task 2（`起點就紅：` 行） |
| 基準紅、任務後行數變多 → 擋，退回時寫明「任務前 N 行、現在 M 行」。 | Task 1（`grew`、`baseLines`）；Task 2（`… M lines (base N)`） |
| 行數變少 → 過，新數字成為下一個任務的基準。 | Task 1（`fewer`、`recordTaskRun` 寫回） |
| 沒有基準的條目（build 中途才加）：紅了就算紅。 | Task 1（`verdictOf` 無 base → `red`） |
| 只改 `api/` 的 range 不跑 `dir: web` 的條目，紀錄寫明沒跑，`complete` 成功。 | Task 2（成功條件 2 測試；`complete` 讀紀錄屬 C 組） |
| 起點就紅：一條固定印 3 行並非零結束的檢查，任務後仍印 3 行 → 過，輸出含「起點就紅」；改成印 4 行 → 拒絕。 | Task 2（成功條件 3 測試） |
| 逾時：睡過時限的檢查被中止，記成 `timeout`，`complete` 成功，輸出有一行逾時。 | Task 1（`runTaskEntry` 逾時測試）；Task 2（成功條件 4 測試） |
