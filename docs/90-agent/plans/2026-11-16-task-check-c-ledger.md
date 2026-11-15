---
status: design-intent
last_verified: 2026-11-16
---

# 任務交件聯鎖 — C 組：ledger 拒絕與 brief Implementation Plan

**Goal:** 專案宣告了非空的 `task` 層時，`ledger.js complete` 沒有 `--range`、或 range 尾端 sha 沒有通過的檢查紀錄就拒絕，implementer 的 brief 尾端列出那幾條檢查；沒宣告的專案一個字都不變。
**Architecture:** 兩個 task，都只改 `scripts/ledger.js`，以函式名定位。Task 1 加 `taskTier(root, planOpt)`（計畫檔所在目錄的 git top，交給 A 組的 `declared(tree).task`）與 `taskCheckRefusal`，接在 `complete` 既有的 `renderRefusal` 之後；Task 2 加 `taskChecksLine`，接在 `writeBrief` 與 `prefix` 用的 `FOOTER` 後面，`FOOTER` 常數本身不動。紀錄的讀法全部來自 A 組的 `readTaskCheck`（`lib/suite.js`）與 `taskCheckPath`（`lib/ledger.js`），本組不自己開 `task-check.json` 的格式。
**Tech Stack:** Node >= 22.13（`package.json` `engines`），`node:test`、`node:assert/strict`，git CLI 經 `execFileSync`；不加任何依賴。
**Spec:** [2026-11-16-task-check-design.md](2026-11-16-task-check-design.md)
**Planned at:** fea1d00e9

索引：[2026-11-16-task-check-index.md](2026-11-16-task-check-index.md)，本組是 C 列，負責 spec 的做法 2、做法 8、做法 10 與做法 11 的 ledger 部分，成功條件 1、6。依賴 A 組完成才 build。

## Global Constraints

- 沒有 `CLAUDE.md`；約定取自 `CONTRIBUTING.md`、`docs/01-guide/development.md`、`.fankeel/map.md`（generated at HEAD a42cb16ee）與既有程式。
- 不新增依賴，不在 `hooks/` 下新增檔（`CONTRIBUTING.md:40-41` 的 Maintenance 一條：「no new dependency, no new file under `hooks/`, no new generated name」）。
- Node `>=22.13`（`package.json` `engines.node`）。
- `scripts/` 是 `lib/` 的薄殼（`CONTRIBUTING.md:21`）；`lib/` 不回頭 require `scripts/`。本組只改 `scripts/ledger.js`，讀 `lib/suite.js`、`lib/ledger.js`、`lib/shots.js`、`lib/tracked.js`。
- `scripts/ledger.js` 用 4 格縮排、`'use strict'`、單引號；拒絕一律走 `fail(message)`（`scripts/ledger.js:43-46`：寫 stdout、`exit 1`）。旗標在動詞之前（`scripts/ledger.js:16-21`）。
- 每個 export 都要有 importer（`CONTRIBUTING.md:24`）：本組不新增 export，`module.exports`（`scripts/ledger.js:1004`）不動。
- 新測試檔要先 `git add` 才看得到它的 `tests/source.test.js`（`CONTRIBUTING.md:24`）。
- 測試：`npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；快組 `npm run test:fast` 加 `--test-skip-pattern=@slow`（`package.json:11-12`）。一個 test 跑到 10 秒以上名字要帶 ` @slow`（`docs/01-guide/development.md:27`）。
- 測試暫存目錄一律 `require('./tmp.js')`（`tests/tmp.js:27-31`，`os.tmpdir()` 下、exit 時刪）；`CLAUDE_CONFIG_DIR` 指向一個 tmp 目錄、刪掉 `CLAUDE_PROJECT_DIR`（`tests/ledger-render.test.js:21-25`）。
- `tests/ledger-render.test.js` 與其他既有 ledger 測試一字不改（spec 成功條件 6）。
- implementer 只跑自己的測試檔，不跑整個 suite；父 session 在 commit 一組前跑 `node scripts/suite.js --session <id> --fast`。
- 每次改 fankeel 都要 release：feature 升 minor（`scripts/version.js` 從 source repo 跑），由 land 階段做，不在本計畫的 task 內。
- 拒絕訊息與 brief 那一行的字面形狀照索引 `## 共用介面` 表的 `ledger.js complete` 的拒絕、brief 尾端的檢查清單兩列；`—` 是全形破折號，兩個空格是兩個半形空格，原樣抄。

## Risks

- A 組形狀還不存在 — Task 1、Task 2 — `declared(tree).task`、`taskCheckPath`、`readTaskCheck` 在寫這份計畫時還沒有。兩個 task 第一步先跑 `node -e "const s=require('./lib/suite.js');const l=require('./lib/ledger.js');console.log(typeof s.readTaskCheck,typeof l.taskCheckPath,s.TIERS||'')"`，確認兩個都是 `function`；不是就停下回報 `blocked: group A not built`，不自己補。
- `task-check.json` 的落地格式 — Task 1 — 索引只給 `readTaskCheck` 的回傳形狀，沒給檔案內容。測試的 fixture 直接寫 `{ baseline: null, runs: { <sha>: Run } }` 到 `taskCheckPath(dir, 'p.md')`。Task 1 第 1 步在寫完測試檔後，用一個 tmp 目錄寫同樣的 JSON、呼叫 `readTaskCheck(dir, 'p.md')`，確認 `runs[<sha>]` 讀得回來；讀不回來就停下回報 A 組的實際格式，不改 A 的檔。
- `.fankeel/suite.json` 不 parse 或形狀錯（`declared` 回 `{ error }`）— Task 1、Task 2 — 依 spec 做法 11「沒宣告 `task` 層的專案：行為完全不變」，本組把它當沒宣告：不拒絕、brief 不加行。daily 層壞掉的 suite.json 今天也不影響 `complete`，在這裡開始拒絕會改到沒宣告 `task` 層的專案。
- `readTaskCheck` 回 `{ unreadable }` — Task 1 — 共用介面的第一行只有 `no run at` 與 `red at` 兩種，壞掉的紀錄印成 `no run at <sha 前 8 碼>`：拒絕成立，指令照印，重跑 `suite.js --task` 會重寫它。
- range 尾端是短 sha — Task 1 — `requireRange` 收 7 到 40 位 hex（`scripts/ledger.js:52-57`），A 組以完整 sha 為 `runs` 的鍵。比對用「鍵以尾端小寫開頭」，不另跑 git；測試有一條用 8 碼短 sha。
- git top 找不到 — Task 1、Task 2 — 計畫目錄不在任何 repo（例如大部分既有測試的 tmp fixture）時 `taskTier` 回 `null`，行為照舊。fankeel 自己的 `.fankeel/suite.json` 只有 `nightly`，所以在本 repo 裡跑的既有 ledger 測試也不受影響。
- 沒有計畫檔的任務 — Task 1 — `scripts/ledger.js:785-792`：`bounded`／`spike` 路線到 build 時沒有計畫檔，spec 做法 10 說 v1 不擋這種小任務。`taskCheckRefusal` 先看 `path.resolve(root, opts.plan)`（與 `scripts/ledger.js:780` 同一個解析）在不在磁碟上，不在就回 `null`，有沒有 `--range` 都一樣；測試有一條用不存在的 `--plan`。
- 行號會移動 — Task 2 — Task 1 在 `renderRefusal` 之後插入約 50 行，`writeBrief` 會往下移。Task 2 第 1 步用 Grep 找 `const FOOTER = [`、`function prefix(`、`function writeBrief(`，讀函式全文再改，不照行號貼。
- 端到端測試靠 A 組的 CLI — Task 1 — 成功條件 1 那條測試真的跑 `suite.js --task <range> --plan p.md --n 1 --root <dir>`（共用介面 `suite.js --task`）。它紅了而 fixture 版的測試綠，是 A 組的 CLI 與共用介面不符：回報 `partial: suite.js --task …` 與它的輸出，不改 `scripts/suite.js`。

## Task 1: `ledger.js complete` 擋住沒過檢查的任務

**Files:**
- Modify: `scripts/ledger.js:27-46` — require `lib/suite.js`；新增常數 `PLUGIN`
- Modify: `scripts/ledger.js:600-822` — `renderRefusal` 之後新增 `taskTier`、`taskCheckRefusal`；`complete` 在 `renderRefusal` 之後呼叫它
- Read: `lib/suite.js` — `declared(tree)` 回傳的 `task`、`readTaskCheck(root, planFile)`（A 組產出，形狀見索引 `## 共用介面`）
- Read: `lib/ledger.js` — `taskCheckPath(root, planFile)`（A 組產出）、`ledgerPath`、`completionLine`
- Read: `lib/shots.js` — `renderScope(root, cwd)` 回的 `top`、`realPath`（`renderRefusal` 已在用）
- Read: `lib/tracked.js` — `posix(p)`（已 import）
- Read: `scripts/suite.js` — `--task` 跑法（端到端那條測試呼叫它）
- Read: `tests/ledger-render.test.js` — fixture 與 `run()` 的寫法；不改
- Test: `tests/ledger-task-check.test.js`

**Interfaces:**
- Consumes: `declared(tree) → null | { error } | { daily, nightly, task: Array<{ dir, run }> }`、`readTaskCheck(root, planFile) → null | { unreadable: string } | { baseline, runs: { [sha]: Run } }`（`lib/suite.js`）；`taskCheckPath(root, planFile) → string`（`lib/ledger.js`）；`node <plugin>/scripts/suite.js --task <base>..<sha> --plan <f> --n <n> [--root <dir>]`，pass exit 0、red exit 1（索引 `## 共用介面`）。
- Produces: 索引 `ledger.js complete` 的拒絕：計畫檔在磁碟上、且 `declared(top).task` 非空時，沒有 `--range` → exit 1，stdout 恰一行 `fankeel ledger — this project declares a task tier in .fankeel/suite.json, and --range <base>..<head> is what the task check is recorded under.`；尾端 sha 沒有 `ok === true` 的 Run → exit 1，第一行 `fankeel ledger — task check: no run at <sha 前 8 碼>` 或 `fankeel ledger — task check: red at <sha 前 8 碼>`，接著每個 `red`／`grew` 條目 `  <verdict> <dir>: <run>`、每筆 `block` `  block <file>:<line> <kind>`，最後一行 `Run: node <plugin>/scripts/suite.js --task <range> --plan <f> --n <n>`，`<plugin>` 是 `posix(path.resolve(__dirname, '..'))`。給 Task 2：`taskTier(root: string, planOpt: string) → null | { top: string, task: Array<{ dir, run }> }`（`scripts/ledger.js` 內部，不 export）。

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡；轉寫加測試。

1. 先確認 A 組形狀（Risks 第一條的 `node -e`），再用 Grep 找 `function renderRefusal(`、`if (verb === 'complete')`，兩段讀全文。

2. Write the failing test.

In `tests/ledger-task-check.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-16-task-check-design.md 做法 8 and 11: where the
// project — the git top of the plan's directory — declares a non-empty `task`
// tier in .fankeel/suite.json, `ledger.js complete` wants --range and a run at
// the range's head sha whose `ok` is true. A project with no task tier
// completes exactly as before. Modelled on tests/ledger-render.test.js.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ledger = require('../lib/ledger.js');
const tmp = require('./tmp.js');

// rootFor and the profile read the config directory and CLAUDE_PROJECT_DIR.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-ledger-task-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const SUITE = path.join(__dirname, '..', 'scripts', 'suite.js');
const PLUGIN = path.resolve(__dirname, '..').replace(/\\/g, '/');
const RED = 'node -e "process.exit(1)"';
const GREEN = 'node -e "process.exit(0)"';

const PLAN = [
  '# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '',
  '## Task 1: one', '', '**Files:**', '- Modify: `src/a.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '**Dispatch:** implementer, sonnet', '',
].join('\n');

function git(dir, args) {
  return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

function writeSuite(dir, conf) {
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify(conf));
}

// A repository whose first commit holds p.md and, when given, the suite.json;
// its second commit changes src/a.js and is the task's range.
function repo(conf) {
  const dir = tmp('fankeel-ledger-task-');
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.invalid']);
  git(dir, ['config', 'user.name', 'test']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  fs.writeFileSync(path.join(dir, 'p.md'), PLAN);
  if (conf) writeSuite(dir, conf);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'base']);
  const base = git(dir, ['rev-parse', 'HEAD']);
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'module.exports = 1;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'task']);
  const head = git(dir, ['rev-parse', 'HEAD']);
  return { dir, base, head, range: base + '..' + head };
}

const run = (dir, ...args) => {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', 'p.md', ...args], { cwd: dir, encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};

const recorded = (dir) => {
  const file = ledger.ledgerPath(dir, 'p.md');
  return fs.existsSync(file) && /^Task 1: complete/m.test(fs.readFileSync(file, 'utf8'));
};

// task-check.json written directly, in readTaskCheck's shape (index 共用介面).
function writeCheck(dir, runs) {
  const file = ledger.taskCheckPath(dir, 'p.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ baseline: null, runs }));
}

const entry = (verdict, cmd, extra) => Object.assign({
  dir: '.', run: cmd, code: verdict === 'green' ? 0 : 1, lines: 1, ms: 5, timeout: false, verdict, baseLines: null,
}, extra);

const runAt = (range, ok, entries, block) => ({
  range, n: 1, at: '2026-11-16T00:00:00.000Z', ok, entries, suppressions: { block: block || [], list: [] }, tail: '',
});

const RUN_LINE = (range) => 'Run: node ' + PLUGIN + '/scripts/suite.js --task ' + range + ' --plan p.md --n 1';

test('a project with no suite.json, no task tier or an empty one completes with or without --range, as before', () => {
  for (const conf of [null, { daily: [{ dir: '.', run: RED }] }, { task: [] }]) {
    const { dir, range } = repo(conf);
    const bare = run(dir, 'complete', '1', 'no range');
    assert.equal(bare.code, 0, bare.out);
    const ranged = run(dir, '--range', range, 'complete', '2', 'a range');
    assert.equal(ranged.code, 0, ranged.out);
    assert.equal(fs.existsSync(ledger.taskCheckPath(dir, 'p.md')), false, 'nothing reads or writes a task check');
  }
});

// 做法 10: a bounded or spike route reaches build with no plan file
// (scripts/ledger.js:785-792); v1 does not hold that small task to the tier.
test('a declared task tier does not refuse complete when the plan file is not on disk, with or without --range', () => {
  const { dir, range } = repo({ task: [{ dir: '.', run: RED }] });
  const missing = (...args) => {
    try {
      return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', 'missing.md', ...args], { cwd: dir, encoding: 'utf8' }), code: 0 };
    } catch (e) {
      return { out: String(e.stdout || ''), code: e.status };
    }
  };
  assert.equal(fs.existsSync(path.join(dir, 'missing.md')), false);
  const bare = missing('complete', '1', 'no plan, no range');
  assert.equal(bare.code, 0, bare.out);
  const ranged = missing('--range', range, 'complete', '1', 'no plan, a range');
  assert.equal(ranged.code, 0, ranged.out);
  assert.match(fs.readFileSync(ledger.ledgerPath(dir, 'missing.md'), 'utf8'), /^Task 1: complete — no plan, no range$/m);
});

test('a declared task tier refuses complete with no --range, in one line, and records nothing', () => {
  const { dir } = repo({ task: [{ dir: '.', run: RED }] });
  const { out, code } = run(dir, 'complete', '1', 'no range');
  assert.equal(code, 1, out);
  assert.equal(out.trim(), 'fankeel ledger — this project declares a task tier in .fankeel/suite.json, and --range <base>..<head> is what the task check is recorded under.');
  assert.equal(recorded(dir), false);
});

test('no run at the head sha is refused naming the sha and the command to run; a run at another sha does not count', () => {
  const { dir, base, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  const none = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(none.code, 1, none.out);
  assert.deepEqual(none.out.trim().split(/\r?\n/), ['fankeel ledger — task check: no run at ' + head.slice(0, 8), RUN_LINE(range)]);
  assert.equal(recorded(dir), false);
  writeCheck(dir, { [base]: runAt('x..y', true, [entry('green', GREEN)]) });
  const elsewhere = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(elsewhere.code, 1, elsewhere.out);
  assert.equal(elsewhere.out.split(/\r?\n/)[0], 'fankeel ledger — task check: no run at ' + head.slice(0, 8));
});

test('a task-check.json that does not parse reads as no run', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  const file = ledger.taskCheckPath(dir, 'p.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '{');
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.equal(out.split(/\r?\n/)[0], 'fankeel ledger — task check: no run at ' + head.slice(0, 8));
});

test('a run that is not ok is refused listing its red and grew entries and its block hits, and only those', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  writeCheck(dir, {
    [head]: runAt(range, false, [
      entry('red', RED),
      entry('grew', 'npm run lint', { lines: 4, baseLines: 3 }),
      entry('held', 'npm run typecheck', { lines: 3, baseLines: 3 }),
      entry('green', GREEN),
      entry('timeout', 'npm run slow', { code: null, timeout: true }),
      entry('skipped', 'npm run web'),
    ], [{ file: 'src/a.js', line: 3, kind: 'whole', rule: null, reason: null }]),
  });
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.deepEqual(out.trim().split(/\r?\n/), [
    'fankeel ledger — task check: red at ' + head.slice(0, 8),
    '  red .: ' + RED,
    '  grew .: npm run lint',
    '  block src/a.js:3 whole',
    RUN_LINE(range),
  ]);
  assert.equal(recorded(dir), false);
});

test('a run whose ok is not exactly true is refused as red', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  writeCheck(dir, { [head]: runAt(range, 'true', [entry('green', GREEN)]) });
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.equal(out.split(/\r?\n/)[0], 'fankeel ledger — task check: red at ' + head.slice(0, 8));
});

test('an ok run at the head sha completes, found from a short-sha range too', () => {
  const { dir, base, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  writeCheck(dir, { [head]: runAt(range, true, [entry('held', RED, { lines: 3, baseLines: 3 })]) });
  const short = base.slice(0, 8) + '..' + head.slice(0, 8);
  const { out, code } = run(dir, '--range', short, 'complete', '1', 'checked');
  assert.equal(code, 0, out);
  assert.match(fs.readFileSync(ledger.ledgerPath(dir, 'p.md'), 'utf8'), /^Task 1: complete \[[0-9a-f]+\.\.[0-9a-f]+\] — checked$/m);
});

// Spec 成功條件 1, end to end through group A's `suite.js --task`.
test('a red check recorded by suite.js --task refuses complete; after it goes green and is rerun, complete succeeds', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  const check = () => {
    try {
      execFileSync(process.execPath, [SUITE, '--task', range, '--plan', 'p.md', '--n', '1', '--root', dir], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      return 0;
    } catch (e) {
      return e.status;
    }
  };
  assert.equal(check(), 1);
  const refused = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(refused.code, 1, refused.out);
  assert.equal(refused.out.split(/\r?\n/)[0], 'fankeel ledger — task check: red at ' + head.slice(0, 8));
  assert.ok(refused.out.includes('\n  red .: ' + RED + '\n'), refused.out);
  assert.ok(refused.out.includes(RUN_LINE(range)), refused.out);
  assert.equal(recorded(dir), false);
  writeSuite(dir, { task: [{ dir: '.', run: GREEN }] });
  assert.equal(check(), 0);
  const done = run(dir, '--range', range, 'complete', '1', 'green now');
  assert.equal(done.code, 0, done.out);
  assert.equal(recorded(dir), true);
});
```

3. 確認 fixture 的格式 A 組讀得回來（Risks 第二條）：

```
node -e "const fs=require('fs'),p=require('path'),os=require('os');const l=require('./lib/ledger.js'),s=require('./lib/suite.js');const d=fs.mkdtempSync(p.join(os.tmpdir(),'fk-c-'));const f=l.taskCheckPath(d,'p.md');fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,JSON.stringify({baseline:null,runs:{abc:{ok:true}}}));console.log(JSON.stringify(s.readTaskCheck(d,'p.md')));fs.rmSync(d,{recursive:true,force:true})"
```

Expected: 印出的物件有 `runs.abc.ok === true`。不是就停下回報（`blocked: task-check.json format`）。

4. Run it and watch it fail:

```
node --test tests/ledger-task-check.test.js
```

Expected: 第一、二條綠（沒宣告、沒有計畫檔就不擋，今天就是這樣）；其餘因為 `complete` 照舊 exit 0 而紅，端到端那條在 `refused.code` 紅。

5. Write the minimal implementation.

In `scripts/ledger.js`, in the top require block, directly after `const { posix } = require('../lib/tracked.js');`, add:

```js
const suite = require('../lib/suite.js');

// The repository this script belongs to, as the `<plugin>` a task-check
// refusal names in the command it prints (docs/90-agent/plans/2026-11-16-task-check-design.md 做法 8).
const PLUGIN = posix(path.resolve(__dirname, '..'));
```

In `scripts/ledger.js`, directly after the closing `}` of `function renderRefusal(root, range, opts)` and before the comment `// One task's brief file, written beside the ledger`, add:

```js
// The project's `task` tier: `.fankeel/suite.json` at the git top of the
// plan's directory (its nearest existing ancestor, as renderRefusal finds it).
// null — no repository, no suite.json, one that does not parse, or no `task`
// entries — is the project as it was before the tier existed: nothing is
// refused and no brief changes (2026-11-16-task-check-design.md 做法 11).
function taskTier(root, planOpt) {
    let cwd = path.dirname(path.resolve(realPath(root), planOpt));
    while (!fs.existsSync(cwd) && path.dirname(cwd) !== cwd) cwd = path.dirname(cwd);
    const { top } = renderScope(root, cwd);
    if (!top) return null;
    const found = suite.declared(top);
    if (!found || found.error || !Array.isArray(found.task) || !found.task.length) return null;
    return { top, task: found.task };
}

// 做法 8: where the project declares a task tier, `complete` wants --range,
// and a run recorded at the range's head sha whose `ok` is true. The refusal,
// or null. Runs are keyed by the full sha; a short head matches by prefix.
// A record that cannot be read is no run: the command that rewrites it is
// printed all the same. 做法 10: a task with no plan file on disk — a bounded
// or spike route, which reaches build with none (the `open` verb above) — is
// not held to the tier in v1, with or without --range.
function taskCheckRefusal(root, range, opts, n) {
    if (!fs.existsSync(path.resolve(root, opts.plan))) return null;
    if (!taskTier(root, opts.plan)) return null;
    if (range === undefined) {
        return 'fankeel ledger — this project declares a task tier in .fankeel/suite.json, and --range <base>..<head> is what the task check is recorded under.';
    }
    const head = range.split('..')[1].toLowerCase();
    const check = suite.readTaskCheck(root, opts.plan);
    const runs = check && check.runs && typeof check.runs === 'object' ? check.runs : {};
    const key = Object.keys(runs).find((sha) => sha.toLowerCase().startsWith(head));
    const found = key ? runs[key] : null;
    if (found && found.ok === true) return null;
    const lines = ['fankeel ledger — task check: ' + (found ? 'red at ' : 'no run at ') + head.slice(0, 8)];
    if (found) {
        for (const e of found.entries || []) {
            if (e.verdict === 'red' || e.verdict === 'grew') lines.push('  ' + e.verdict + ' ' + e.dir + ': ' + e.run);
        }
        for (const h of (found.suppressions && found.suppressions.block) || []) {
            lines.push('  block ' + h.file + ':' + h.line + ' ' + h.kind);
        }
    }
    lines.push('Run: node ' + PLUGIN + '/scripts/suite.js --task ' + range + ' --plan ' + opts.plan + ' --n ' + n);
    return lines.join('\n');
}
```

In `scripts/ledger.js`, in `if (verb === 'complete')`, replace the three lines

```js
        const refusal = renderRefusal(root, opts.range, opts);
        if (refusal) fail(refusal);
        ledger.append(root, opts.plan, ledger.completionLine(n, note + suffix, opts.range));
```

with, in `scripts/ledger.js`:

```js
        const refusal = renderRefusal(root, opts.range, opts);
        if (refusal) fail(refusal);
        // After the render check, so a page range still names its page first.
        const unchecked = taskCheckRefusal(root, opts.range, opts, n);
        if (unchecked) fail(unchecked);
        ledger.append(root, opts.plan, ledger.completionLine(n, note + suffix, opts.range));
```

`fix` is left as it is: the spec's 做法 8 names `complete` only.

6. Run them and watch them pass:

```
node --test tests/ledger-task-check.test.js tests/ledger-render.test.js tests/ledger.test.js
```

Expected: all pass. A red test in `tests/ledger-render.test.js` or `tests/ledger.test.js` is a regression of this task — fix it in `scripts/ledger.js`, never in those files. Only the end-to-end test red while the fixture tests are green: Risks 最後一條。

7. Commit (parent): `git add scripts/ledger.js tests/ledger-task-check.test.js` and `git commit -m "feat: ledger complete refuses a task whose declared task check did not pass"`.

## Task 2: brief 尾端列出 `task` 層的檢查

**Files:**
- Modify: `scripts/ledger.js:154-170` — `FOOTER` 之後新增 `taskChecksLine(root, planOpt)`；`FOOTER` 本身不動
- Modify: `scripts/ledger.js:539-699` — `prefix` 與 `writeBrief` 在 `FOOTER` 後面接 `taskChecksLine`
- Read: `lib/suite.js` — `declared(tree).task`（A 組產出；經 Task 1 的 `taskTier` 讀）
- Read: `tests/ledger-workflow.test.js` — 三個互不相干的 task 成一個 `workflow` 組的 fixture 寫法
- Read: `tests/ledger-brief-prefix.test.js` — 直接呼叫 `prefix(root, plan, 1)` 的寫法
- Read: `scripts/ledger.js` `writeBrief` — 確認 brief 內容只取決於檔案內容（沒有時間戳），第二條測試靠同一目錄寫兩次逐位元組相等；有時間戳就停下回報，不改測試去掉它
- Test: `tests/ledger-brief-task.test.js`

**Interfaces:**
- Consumes: `taskTier(root: string, planOpt: string) → null | { top: string, task: Array<{ dir, run }> }`，Task 1 在 `scripts/ledger.js` 裡定義。
- Produces: 索引 brief 尾端的檢查清單：`ledger.js brief <n>`、`ledger.js workflow --group <N>` 寫出的 brief 與 `brief --prefix` 的輸出，在 `## Rules you cannot infer` 清單最後一行（`- Return, and nothing else: …`）之後多一行 `- Before you return, run each check below from its directory and fix what it reports at the cause — never switch the check off: ` 後接 `` `<dir>`: `<run>` `` 以 `; ` 串起，只在 `taskTier` 非 `null` 時。

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡；轉寫加測試。

1. 先確認 A 組形狀（Risks 第一條的 `node -e`）與 Task 1 已在：Grep `function taskTier(` 在 `scripts/ledger.js` 有一處；沒有就回報 `blocked: Task 1 not landed`。再 Grep `const FOOTER = [`、`function prefix(`、`function writeBrief(`，三處讀全文。

2. Write the failing test.

In `tests/ledger-brief-task.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-16-task-check-design.md 做法 2 and 11: the brief
// an implementer gets ends, after the fixed rules, on the project's task-tier
// checks, so it runs them before it returns. A project with no task tier gets
// the brief it always got, byte for byte.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { prefix } = require('../scripts/ledger.js');

// `workflow` reads the profile; pinned to an empty config directory.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-ledger-brief-task-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const LEAD = '- Before you return, run each check below from its directory and fix what it reports at the cause — never switch the check off: ';
const RETURN = '- Return, and nothing else:';
const TIER = { task: [{ dir: '.', run: 'npm run lint' }, { dir: 'web', run: 'npm run typecheck' }] };
const LINE = LEAD + '`.`: `npm run lint`; `web`: `npm run typecheck`';

const task = (n, file) => [
  '## Task ' + n + ': task ' + n, '',
  '**Files:**', '- Modify: `' + file + '`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '**Dispatch:** implementer, sonnet', '',
].join('\n');

// Three disjoint tasks: group 1 is `workflow` (tests/ledger-workflow.test.js).
const PLAN = [
  '# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '',
  task(1, 'lib/a.js'), task(2, 'lib/b.js'), task(3, 'lib/c.js'),
].join('\n');

function project(conf, repo) {
  const dir = tmp('fankeel-ledger-brief-task-');
  if (repo !== false) execFileSync('git', ['init', '-q'], { cwd: dir, stdio: 'ignore' });
  fs.writeFileSync(path.join(dir, 'p.md'), PLAN);
  fs.mkdirSync(path.join(dir, 'web'));
  if (conf) {
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify(conf));
  }
  return dir;
}

const ledger = (dir, ...args) => execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', 'p.md', ...args], { cwd: dir, encoding: 'utf8' });
const briefFile = (dir, n) => fs.readFileSync(path.join(dir, '.fankeel', 'build', 'p', 'task-' + n + '-brief.md'), 'utf8');

// The non-blank lines after the fixed footer's last rule.
function after(text) {
  const lines = String(text).split(/\r?\n/);
  const at = lines.findIndex((l) => l.startsWith(RETURN));
  assert.notEqual(at, -1, 'the footer is there');
  return lines.slice(at + 1).filter((l) => l.trim());
}

test('brief <n> ends on the task tier\'s checks, after the fixed rules', () => {
  const dir = project(TIER);
  ledger(dir, 'brief', '1');
  assert.deepEqual(after(briefFile(dir, 1)), [LINE]);
});

// Byte for byte: the same directory's brief with no suite.json is the
// FOOTER-only form; writing each non-declaring suite.json must leave it equal.
test('no task tier, an empty one, or no repository: the whole brief equals the one written with no suite.json', () => {
  for (const [conf, repo] of [[{ daily: [{ dir: '.', run: 'npm test' }] }, true], [{ task: [] }, true], [TIER, false]]) {
    const dir = project(null, repo);
    ledger(dir, 'brief', '1');
    const plain = briefFile(dir, 1);
    assert.deepEqual(after(plain), [], 'with no suite.json the brief ends on the fixed rules');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify(conf));
    ledger(dir, 'brief', '1');
    assert.equal(briefFile(dir, 1), plain, JSON.stringify(conf) + (repo ? '' : ', no repository'));
    assert.equal(prefix(dir, 'p.md', 1).includes('Before you return'), false);
  }
});

test('workflow --group 1 writes every brief with the same closing line', () => {
  const dir = project(TIER);
  ledger(dir, 'workflow', '--group', '1');
  for (const n of [1, 2, 3]) assert.deepEqual(after(briefFile(dir, n)), [LINE], 'task ' + n);
});

test('brief --prefix carries the line too, and only where the tier is declared', () => {
  assert.deepEqual(after(prefix(project(TIER), 'p.md', 1)), [LINE]);
  assert.deepEqual(after(prefix(project(null), 'p.md', 1)), []);
});
```

3. Run it and watch it fail:

```
node --test tests/ledger-brief-task.test.js
```

Expected: 第二條綠（今天 brief 就停在 Return 那條，寫 suite.json 前後整份相同）；第一、三、四條紅在 `after(...)` 是 `[]`。

4. Write the minimal implementation.

In `scripts/ledger.js`, directly after the `].join('\n');` that closes `const FOOTER = [` and before the comment `// The paragraph opening with \`**Label:**\``, add:

```js
// 做法 2 of docs/90-agent/plans/2026-11-16-task-check-design.md: where the
// project declares a `task` tier, the brief's rules end on those checks, so
// the implementer runs them before it returns. Appended to FOOTER rather than
// written into it: a project with no tier keeps the bytes it always had, and
// the line depends on file content only, so a group's prefix stays identical.
function taskChecksLine(root, planOpt) {
    const tier = taskTier(root, planOpt);
    if (!tier) return '';
    return '\n- Before you return, run each check below from its directory and fix what it reports at the cause — never switch the check off: '
        + tier.task.map((e) => '`' + e.dir + '`: `' + e.run + '`').join('; ');
}
```

In `scripts/ledger.js`, in `function prefix(root, planOpt, group)`, in the returned array, replace the line

```js
        FOOTER, '',
```

with, in `scripts/ledger.js`:

```js
        FOOTER + taskChecksLine(root, planOpt), '',
```

In `scripts/ledger.js`, in `function writeBrief(root, planOpt, n)`, in the `out` array, replace the line

```js
        FOOTER,
```

with, in `scripts/ledger.js`:

```js
        FOOTER + taskChecksLine(root, planOpt),
```

`workflow --group <N>` writes each brief through `writeBrief`, so it needs no change of its own.

5. Run them and watch them pass:

```
node --test tests/ledger-brief-task.test.js tests/ledger-task-check.test.js tests/ledger-brief-prefix.test.js tests/ledger-workflow.test.js tests/ledger-lint.test.js tests/plan-stamp.test.js tests/context-slice-inject.test.js
```

Expected: all pass. A red one other than this task's own file is a regression of this task — fix it in `scripts/ledger.js`.

6. Commit (parent): `git add scripts/ledger.js tests/ledger-brief-task.test.js` and `git commit -m "feat: brief ends on the project's task-tier checks"`.

## Coverage

| promise | task |
|---|---|
| **implementer 的 brief** 尾端列出 `task` 層的指令，要它交件前自己先跑（`scripts/ledger.js` 寫 brief 尾端的地方）。 | Task 2 |
| **`ledger.js complete`**：專案宣告了非空的 `task` 層時，沒有 `--range` 直接拒絕。 | Task 1 |
| range 的 sha 沒有通過紀錄也拒絕，訊息印出紅的條目與該跑的指令。 | Task 1 |
| 拒絕的形狀與 render 的 `disposition: ship` 相同（`SKILL.md:440-448`、`lib/ledger.js:118-124`）。 | Task 1（同在 `complete`、`renderRefusal` 之後，exit 1、什麼都不記） |
| **沒宣告 `task` 層的專案**：行為完全不變。（ledger 部分：`complete` 與 brief；brief 由整份逐位元組比對測） | Task 1、Task 2 |
| 做法 10：v1 不擋沒有計畫檔的小任務（ledger 部分：計畫檔不在磁碟上時 `complete` 不因 `task` 層拒絕，有無 `--range` 皆然） | Task 1 |
| 暫存 repo 放一條 `node -e "process.exit(1)"` 與一個改了檔的 range：`ledger.js --plan <file> --range <BASE>..<sha> complete 1 "x"` 要非零結束，並印出那一條與該跑的指令。 | Task 1 |
| 換成 `process.exit(0)` 並跑過檢查後，`complete` 要成功。 | Task 1 |
| 沒宣告 `task` 層的專案：既有的 `tests/suite-tiers.test.js` 與 `tests/ledger-render.test.js` 一字不改仍綠。（本組：`tests/ledger-render.test.js`；`tests/suite-tiers.test.js` 是 A 組） | Task 1、Task 2 |
