---
status: design-intent
last_verified: 2026-11-15
---

# 看門狗排程（group B）Implementation Plan

**Goal:** `lib/stall-watch.js` 的 `watch('install'|'uninstall'|'status', opts)` 把 `stall.js snap` 裝上、拿掉、查詢目前使用者自己的排程器（Windows schtasks、macOS launchd、Linux systemd 或 crontab），`--dry-run` 只印不動系統。
**Architecture:** 每個排程器是一個物件 `{ name, install(c), uninstall(c), installed(c) }`，`install`／`uninstall` 回傳一串「步驟」，每步自帶 dry-run 要印的行（`lines`）和真的執行時要做的事（`exec(run)`）；`watch()` 依序印出每步的行，非 dry-run 才呼叫 `exec`。所有系統呼叫都經過 `c.run`（預設 `spawnSync`，測試注入假的），檔案寫在 `c.home`／`c.dir` 底下，所以測試可以在這台 Windows 上把三個平台的真實流程也跑一遍。Task 1 立骨架、Windows 與 `status`；Task 2 加 launchd、systemd、crontab。
**Tech Stack:** Node >=22.13 內建模組（`node:fs`、`node:os`、`node:path`、`node:child_process`），沒有任何依賴；測試用 `node --test`。
**Spec:** [2026-11-15-stall-watch-design.md](2026-11-15-stall-watch-design.md)
**Planned at:** b1d84cc

索引：[2026-11-15-stall-watch-index.md](2026-11-15-stall-watch-index.md)，本組是 B 列，只擁有 `lib/stall-watch.js`、`tests/stall-watch.test.js`。

## Global Constraints

- `package.json:7-9` `"engines": { "node": ">=22.13" }`，沒有 `dependencies` 欄位：只能用 `node:` 內建模組，不得新增依賴。
- 檔頭 `'use strict';`，4 個空白縮排，`require('node:…')` 寫法，和 `lib/localdir.js`、`tests/browsers.test.js` 一致。
- `tests/source.test.js:144` 「every exported name is imported by something」：`lib/stall-watch.js` 只匯出 `watch`、`installHint` 兩個名字，`tests/stall-watch.test.js` 用 `const { watch, installHint } = require('../lib/stall-watch.js')` 兩個都匯入（E 組的 `scripts/stall.js` 之後也會匯入）。不可多匯出任何輔助函式。
- 暫存目錄一律用 `tests/tmp.js` 的 `tmp(prefix)`（`tests/tmp.js:27`），不自己 `mkdtemp`。
- 測試在 `require('../lib/stall-watch.js')` 之前把 `process.env.CLAUDE_CONFIG_DIR` 設成 `tmp(...)`：`localDir`（`lib/localdir.js:21`）在呼叫時經 `profile.configDirOf(process.env)` 決定位置，沒設就會落到使用者真正的 `~/.claude/fankeel/stall`。
- 快照檔位置與紀錄只照 `## 共用介面` 讀：`localDir('stall')/<YYYY-MM-DD>.jsonl`，檔名比對 `/^(\d{4}-\d{2}-\d{2})\.jsonl$/`，一行一筆 JSON，只讀 `at`（ms epoch）。不讀、不 require A 組的 `lib/stall.js`。
- `watch()` 的回傳與輸出行照 `## 共用介面`：`{ code: 0|1|2, text }`；dry-run 每條指令 `run: <指令>`、每個檔案 `write: <路徑>` 後接完整內容、最後一行 `(dry run — nothing changed)`；`status` 第一行 `watch: installed (<schtasks|launchd|systemd|crontab>)` 或 `watch: not installed`，第二行 `last snapshot: <ISO>` 或 `last snapshot: none`，超過 30 分鐘第三行 `stale: no snapshot for <n>m`。
- 排程的指令固定是 `"<node>" "<plugin>/scripts/stall.js" snap --repo "<repo>"`：`<node>` 是 `process.execPath`，`<plugin>` 是 `path.join(__dirname, '..')`，`<repo>` 是 `opts.repo`，沒給用 `process.cwd()`。
- 平台依序取 `opts.platform`、`FANKEEL_STALL_PLATFORM`、`process.platform`；home 取 `opts.home`、`FANKEEL_STALL_HOME`、`os.homedir()`；uid 取 `opts.uid`、`FANKEEL_STALL_UID`、`process.getuid()`；systemd 取 `opts.systemd`、`FANKEEL_STALL_SYSTEMD`（`'0'` 為沒有）、`/run/systemd/system` 是否存在。環境變數從 `opts.env`（測試用）或 `process.env` 讀。
- 不自動安裝（設計 §2 最後一點）：本組不碰任何 hook、init 或 `scripts/`；只有 E 組的 `stall.js watch install` 會呼叫 `watch('install')`。
- 測試永遠不碰真的系統：dry-run 測試傳一個一被呼叫就 throw 的 runner；非 dry-run 測試一律注入假 runner，檔案寫在 `tmp()` 底下。
- 被派出去的 implementer 只跑自己的測試：`node --test tests/stall-watch.test.js`，不跑整套。

## Risks

- `conhost.exe --headless` 沒有正式文件，Windows 10 1809 之前沒有這個旗標 — Task 1 — 先在本機跑一次 `conhost.exe --headless cmd.exe /d /c echo ok` 確認存在；選它不選 `.vbs` 包裝，是因為 VBScript 在 Windows 11 已列為逐步移除的選用功能，而 conhost 在 System32 一定在。`.cmd` 包裝本身不能藏視窗，所以兩者並用：`.cmd` 解決長度、conhost 解決視窗。
- schtasks `/TR` 上限 261 字元，`<node>`、`<plugin>`、`<repo>` 三段絕對路徑加起來常常超過 — Task 1 — 長指令寫進 `<快照目錄>\watch.cmd`，`/TR` 只剩 `conhost.exe --headless cmd.exe /d /c "<watch.cmd>"`；這段仍超過 261 時 `install` 回 `code 1` 並印字數，不硬裝。測試用一個 240 字元的目錄驗這條。
- `/TR` 的值本身含引號，交給 `spawnSync` 時 Node 會把內層引號轉成 `\"`；schtasks 官方範例就是 `/tr "\"c:\program files\…\" …"`，同一套規則 — Task 1 — `show()` 依同一規則印出 dry-run 行，測試逐字比對。
- `launchctl bootstrap` 在同一個 label 已載入時會失敗（error 5） — Task 2 — 先跑 `launchctl bootout gui/<uid>/dev.fankeel.stall` 並允許它失敗，再 bootstrap。
- systemd 的 `ExecStart=` 會展開 `%` 與 `$`，cron 會把 `%` 當換行 — Task 2 — systemd 那行把 `%` 換成 `%%`、`$` 換成 `$$`；crontab 那行把 `%` 換成 `\%`。
- `crontab -l` 在「沒有 crontab」以外的原因失敗時，照寫會蓋掉使用者原有的排程 — Task 2 — 只有 stderr 符合 `/no crontab/i` 才當成空的；其他失敗回 `code 1`，不寫入。
- 只有 `OnUnitActiveSec=` 的 timer 啟用後永遠不會第一次觸發（服務從沒啟動過，沒有基準點） — Task 2 — timer 同時寫 `OnActiveSec=1min`。
- macOS launchd 與 Linux systemd／crontab 只能在這台 Windows 上用 dry-run 與假 runner 驗內容（設計 `## 沒驗過`） — Task 2 — 測試逐字比對產出的 plist、unit 檔與 crontab 內容；實機安裝留給說明頁（E 組）提醒。

## Task 1: 骨架、Windows 排程與 status

**Files:**
- Modify: `lib/stall-watch.js` — 新檔：`watch`、`installHint`、步驟建構、context、schtasks 排程器、`status` 與最後一筆快照的讀取
- Read: `lib/localdir.js` — `localDir('stall')` 是快照目錄的預設值，也是 `watch.cmd` 放的位置
- Read: `tests/tmp.js` — `tmp(prefix)` 取暫存目錄
- Read: `docs/90-agent/plans/2026-11-15-stall-watch-index.md` — `## 共用介面` 的 `watch(action, opts)`、`watch` 的輸出行、`installHint(platform)`、快照檔位置與快照紀錄
- Test: `tests/stall-watch.test.js`

**Interfaces:**
- Consumes: `require('./localdir.js').localDir(...sub) → string`（`lib/localdir.js:21`）；快照檔位置與快照紀錄的 `at` 欄（`## 共用介面`，A 組產出，本組只讀檔案格式）。
- Produces: `watch(action, opts) → { code: 0|1|2, text: string }`，`opts` 是 `## 共用介面` 的 `{ dryRun?, platform?, repo?, dir? }`，再加只給測試用的 `env?`（取代 `process.env`）、`run?`（`(cmd, args, input?) → { status, stdout, stderr }`）、`home?`、`uid?`、`systemd?`、`now?`（ms epoch）；`installHint(platform) → 'node <plugin>/scripts/stall.js watch install'`。檔內給 Task 2 用的名字：`context(opts)` 回傳的 `c` 有 `platform, native, home, uid, systemd, dir, repo, node, script, command, run, now`；步驟建構 `write(file, body)`、`remove(file)`、`cmd(argv, { input?, mayFail? })`，每個回 `{ lines: string[], exec(run) → null | string }`；常數 `TASK = 'fankeel-stall'`；`function pick(c)` 回排程器物件或 `null`。
- 輸出行照 `## 共用介面` 的「`watch` 的輸出行」一列，一行不多：dry-run 每條指令 `run: <指令>`、每個檔案 `write: <路徑>` 後接完整內容（crontab 是例外：`write: crontab -` 不是檔案路徑，下一行起是要交給 `crontab -` 的全文，Task 2），最後一行 `(dry run — nothing changed)`；`status` 第一行 `watch: installed (<schtasks|launchd|systemd|crontab>)` 或 `watch: not installed`，第二行 `last snapshot: <ISO>` 或 `last snapshot: none`，超過 30 分鐘第三行 `stale: no snapshot for <n>m`；install／uninstall 成功時最後一行 `watch: installed (<名字>)` 或 `watch: uninstalled (<名字>)`；另有 `remove: <path>`（uninstall 刪的排程檔）、`failed: <原因>`（非 dry-run 某步失敗時的最後一行）、`error: <原因>`（沒有排程器、`/TR` 過長、不是本機平台、沒有 uid）、`usage: <用法>`（未知 action）四種行。E 組原樣印出全部 `text`，不解析。
- 只以字串點名、不讀也不建立 `scripts/stall.js`（E 組擁有）：排程指令、`installHint` 與 `usage:` 行裡的 `stall.js` 都只是路徑字串，本組不 require 它。

**Dispatch:** implementer, opus, high — architectural class: its floor is opus at high effort; three schedulers' formats have to be reasoned about.

1. Write the failing test. 建立 `tests/stall-watch.test.js`：

   In `tests/stall-watch.test.js`, write the whole file:

   ```js
   'use strict';
   // lib/stall-watch.js: install, uninstall and status of the stall watchdog
   // (docs/90-agent/plans/2026-11-15-stall-watch-design.md §2). Nothing here
   // touches the real scheduler: dry-run gets a runner that throws, and every
   // real-path test gets a fake runner and a scratch home and snapshot dir.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const tmp = require('./tmp.js');

   process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-stall-watch-cfg-');
   const { watch, installHint } = require('../lib/stall-watch.js');

   const PLUGIN = path.join(__dirname, '..');
   const NODE = process.execPath;
   const NOW = Date.UTC(2026, 10, 15, 12, 0, 0);
   const MIN = 60 * 1000;

   const never = () => { throw new Error('dry run reached the runner'); };

   // A fake runner: answers keyed by the joined command line, status 0 and no
   // output for anything not named; every call is kept in order.
   function fakeRun(answers = {}) {
       const calls = [];
       const run = (cmd, args, input) => {
           calls.push({ cmd, args, input });
           const a = answers[[cmd, ...args].join(' ')] || {};
           return { status: 0, stdout: '', stderr: '', ...a };
       };
       run.calls = calls;
       return run;
   }

   const snapLine = (at) => JSON.stringify({ at, platform: 'win32', cpu: 3.1 }) + '\n';

   test('install --dry-run under FANKEEL_STALL_PLATFORM=win32 prints the wrapper and the schtasks line, runs nothing', () => {
       const dir = tmp('fankeel-stall-watch-');
       const repo = 'C:\\work\\my repo';
       const r = watch('install', { dryRun: true, env: { FANKEEL_STALL_PLATFORM: 'win32' }, repo, dir, run: never });
       const wrapper = path.win32.join(dir, 'watch.cmd');
       const script = path.win32.join(PLUGIN, 'scripts', 'stall.js');
       assert.equal(r.code, 0);
       assert.deepEqual(r.text.split('\n'), [
           'write: ' + wrapper,
           '@echo off',
           `"${NODE}" "${script}" snap --repo "${repo}"`,
           `run: schtasks /Create /F /SC MINUTE /MO 10 /TN fankeel-stall /TR "conhost.exe --headless cmd.exe /d /c \\"${wrapper}\\""`,
           '(dry run — nothing changed)',
       ]);
       assert.equal(fs.existsSync(wrapper), false, 'dry run wrote nothing');
       // No /RU and no /RP: the task is the current user's and runs only while that user is logged on.
       assert.doesNotMatch(r.text, /\s\/R[UP]\s/i);
   });

   test('opts.platform wins over FANKEEL_STALL_PLATFORM', () => {
       const r = watch('install', { dryRun: true, platform: 'win32', env: { FANKEEL_STALL_PLATFORM: 'aix' }, dir: tmp('fankeel-stall-watch-'), run: never });
       assert.equal(r.code, 0);
       assert.match(r.text, /^run: schtasks \/Create /m);
   });

   test('a /TR over 261 characters is refused, not installed', () => {
       const dir = path.join(tmp('fankeel-stall-watch-'), 'x'.repeat(240));
       const r = watch('install', { dryRun: true, platform: 'win32', dir, run: never });
       assert.equal(r.code, 1);
       assert.match(r.text, /^error: \/TR is \d+ characters, schtasks allows 261/);
   });

   // The wrapper path is a win32 path, so the two tests that write it run on Windows only.
   const onWindows = { skip: process.platform !== 'win32' };

   test('install on win32 writes the wrapper and calls schtasks through the runner', onWindows, () => {
       const dir = tmp('fankeel-stall-watch-');
       const run = fakeRun();
       const repo = 'C:\\work\\r';
       const r = watch('install', { platform: 'win32', repo, dir, run });
       const wrapper = path.win32.join(dir, 'watch.cmd');
       const script = path.win32.join(PLUGIN, 'scripts', 'stall.js');
       assert.equal(r.code, 0, r.text);
       assert.equal(r.text.split('\n').pop(), 'watch: installed (schtasks)');
       assert.equal(fs.readFileSync(wrapper, 'utf8'), `@echo off\r\n"${NODE}" "${script}" snap --repo "${repo}"\r\n`);
       assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [
           ['schtasks', '/Create', '/F', '/SC', 'MINUTE', '/MO', '10', '/TN', 'fankeel-stall', '/TR', `conhost.exe --headless cmd.exe /d /c "${wrapper}"`],
       ]);
   });

   test('a failing schtasks ends the text with failed: and code 1', () => {
       const failing = () => ({ status: 1, stdout: '', stderr: 'ERROR: Access is denied.\n' });
       const r = watch('install', { platform: 'win32', dir: tmp('fankeel-stall-watch-'), run: failing });
       assert.equal(r.code, 1);
       assert.match(r.text.split('\n').pop(), /^failed: schtasks \/Create .* exited 1: ERROR: Access is denied\.$/);
   });

   test('uninstall on win32 deletes the task and the wrapper and keeps the snapshots', onWindows, () => {
       const dir = tmp('fankeel-stall-watch-');
       fs.writeFileSync(path.join(dir, 'watch.cmd'), '@echo off\r\n');
       fs.writeFileSync(path.join(dir, '2026-11-15.jsonl'), snapLine(NOW));
       const run = fakeRun();
       const r = watch('uninstall', { platform: 'win32', dir, run });
       assert.equal(r.code, 0, r.text);
       assert.deepEqual(r.text.split('\n'), [
           'run: schtasks /Delete /F /TN fankeel-stall',
           'remove: ' + path.win32.join(dir, 'watch.cmd'),
           'watch: uninstalled (schtasks)',
       ]);
       assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [['schtasks', '/Delete', '/F', '/TN', 'fankeel-stall']]);
       assert.equal(fs.existsSync(path.join(dir, 'watch.cmd')), false);
       assert.equal(fs.existsSync(path.join(dir, '2026-11-15.jsonl')), true);
   });

   test('uninstall when no task exists still succeeds', () => {
       const r = watch('uninstall', { platform: 'win32', dir: tmp('fankeel-stall-watch-'), run: () => ({ status: 1, stdout: '', stderr: 'ERROR: not found' }) });
       assert.equal(r.code, 0, r.text);
   });

   test('status: installed and fresh reads the newest file\'s last line', () => {
       const dir = tmp('fankeel-stall-watch-');
       fs.writeFileSync(path.join(dir, '2026-11-14.jsonl'), snapLine(NOW - 20 * 60 * MIN));
       fs.writeFileSync(path.join(dir, '2026-11-15.jsonl'), snapLine(NOW - 15 * MIN) + snapLine(NOW - 5 * MIN));
       fs.writeFileSync(path.join(dir, 'report-20261115T120000Z.md'), '# not a snapshot\n');
       const run = fakeRun();
       const r = watch('status', { platform: 'win32', dir, run, now: NOW });
       assert.deepEqual(r.text.split('\n'), [
           'watch: installed (schtasks)',
           'last snapshot: ' + new Date(NOW - 5 * MIN).toISOString(),
       ]);
       assert.equal(r.code, 0);
       assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [['schtasks', '/Query', '/TN', 'fankeel-stall']]);
   });

   test('status: a last snapshot older than 30 minutes prints stale', () => {
       const dir = tmp('fankeel-stall-watch-');
       fs.writeFileSync(path.join(dir, '2026-11-15.jsonl'), snapLine(NOW - 45 * MIN));
       const r = watch('status', { platform: 'win32', dir, run: fakeRun(), now: NOW });
       assert.deepEqual(r.text.split('\n'), [
           'watch: installed (schtasks)',
           'last snapshot: ' + new Date(NOW - 45 * MIN).toISOString(),
           'stale: no snapshot for 45m',
       ]);
       assert.equal(r.code, 1);
   });

   test('status: a torn last line falls back to the line before it', () => {
       const dir = tmp('fankeel-stall-watch-');
       fs.writeFileSync(path.join(dir, '2026-11-15.jsonl'), snapLine(NOW - 3 * MIN) + '{"at":17');
       const r = watch('status', { platform: 'win32', dir, run: fakeRun(), now: NOW });
       assert.equal(r.text.split('\n')[1], 'last snapshot: ' + new Date(NOW - 3 * MIN).toISOString());
   });

   test('status: not installed and no snapshots', () => {
       const r = watch('status', { platform: 'win32', dir: tmp('fankeel-stall-watch-'), run: () => ({ status: 1, stdout: '', stderr: '' }), now: NOW });
       assert.deepEqual(r.text.split('\n'), ['watch: not installed', 'last snapshot: none']);
       assert.equal(r.code, 1);
   });

   test('an unknown action or platform is a usage error', () => {
       assert.equal(watch('restart', { platform: 'win32', run: never }).code, 2);
       const r = watch('install', { dryRun: true, platform: 'aix', run: never });
       assert.equal(r.code, 2);
       assert.equal(r.text, 'error: no scheduler for platform aix');
   });

   test('installHint names the plugin\'s own stall.js', () => {
       const q = (s) => (/\s/.test(s) ? '"' + s + '"' : s);
       assert.equal(installHint('win32'), 'node ' + q(path.win32.join(PLUGIN, 'scripts', 'stall.js')) + ' watch install');
       assert.equal(installHint('linux'), 'node ' + q(path.posix.join(PLUGIN, 'scripts', 'stall.js')) + ' watch install');
   });
   ```

2. Run it and watch it fail:

   ```sh
   node --test tests/stall-watch.test.js
   ```

   預期：`Cannot find module '../lib/stall-watch.js'`，整個檔紅。

3. Write the minimal implementation.

   In `lib/stall-watch.js`, write the whole file:

   ```js
   'use strict';
   // The stall watchdog: puts `stall.js snap` on this user's own scheduler every
   // ten minutes, takes it off again, and says whether it is on and still fresh
   // (docs/90-agent/plans/2026-11-15-stall-watch-design.md §2). Only the user's
   // own `stall.js watch install` reaches here; no hook or init does. Every
   // system call goes through `c.run`, which a test replaces, and --dry-run
   // never reaches it.
   const fs = require('node:fs');
   const os = require('node:os');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');
   const { localDir } = require('./localdir.js');

   const PLUGIN = path.join(__dirname, '..');
   const TASK = 'fankeel-stall';
   const STALE_MS = 30 * 60 * 1000;
   // schtasks refuses a /TR longer than this, so the long command lives in a
   // wrapper file under the snapshot dir and /TR only names that file.
   const TR_MAX = 261;
   // The snapshot file name, as the index's 共用介面 gives it.
   const SNAP_FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/;
   const ACTIONS = ['install', 'uninstall', 'status'];

   function defaultRun(cmd, args, input) {
       const r = spawnSync(cmd, args, { encoding: 'utf8', input, timeout: 30000, windowsHide: true });
       return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || (r.error ? r.error.message : '') };
   }

   // A command line as dry-run shows it: an argument with a space or a quote is
   // wrapped in quotes with its inner quotes escaped, the rule Node itself uses
   // to build the Windows command line, so the printed line is the one that runs.
   function show(argv) {
       return argv.map((a) => (a === '' || /[\s"]/.test(a) ? '"' + a.replace(/"/g, '\\"') + '"' : a)).join(' ');
   }

   const quote = (s) => (/\s/.test(s) ? '"' + s + '"' : s);

   // Steps: what dry-run prints (`lines`) and what a real run does (`exec`,
   // null on success, the reason otherwise).
   function write(file, body) {
       return {
           lines: ['write: ' + file, ...body.replace(/\r?\n$/, '').split(/\r?\n/)],
           exec() {
               fs.mkdirSync(path.dirname(file), { recursive: true });
               fs.writeFileSync(file, body);
               return null;
           },
       };
   }

   function remove(file) {
       return {
           lines: ['remove: ' + file],
           exec() {
               fs.rmSync(file, { force: true });
               return null;
           },
       };
   }

   // mayFail: a step whose failure means "already so" (deleting a task that is
   // not there), which uninstall and reinstall must get past.
   function cmd(argv, o = {}) {
       return {
           lines: ['run: ' + show(argv)],
           exec(run) {
               const r = run(argv[0], argv.slice(1), o.input);
               if (r.status === 0 || o.mayFail) return null;
               return `${show(argv)} exited ${r.status}: ${String(r.stderr || '').trim().split(/\r?\n/)[0]}`;
           },
       };
   }

   function context(opts) {
       const env = opts.env || process.env;
       const platform = opts.platform || env.FANKEEL_STALL_PLATFORM || process.platform;
       const p = platform === 'win32' ? path.win32 : path.posix;
       const script = p.join(PLUGIN, 'scripts', 'stall.js');
       const repo = opts.repo || process.cwd();
       const uid = opts.uid ?? env.FANKEEL_STALL_UID ?? (typeof process.getuid === 'function' ? process.getuid() : null);
       const systemd = opts.systemd ?? (env.FANKEEL_STALL_SYSTEMD !== undefined
           ? env.FANKEEL_STALL_SYSTEMD !== '0'
           : fs.existsSync('/run/systemd/system'));
       return {
           platform,
           native: platform === process.platform,
           home: opts.home || env.FANKEEL_STALL_HOME || os.homedir(),
           uid: uid === null ? null : String(uid),
           systemd,
           dir: opts.dir || localDir('stall'),
           repo,
           node: process.execPath,
           script,
           command: `"${process.execPath}" "${script}" snap --repo "${repo}"`,
           run: opts.run || defaultRun,
           now: opts.now ?? Date.now(),
       };
   }

   // Windows: node.exe started by the scheduler opens a console window every
   // ten minutes. conhost.exe --headless (System32, Windows 10 1809 on) runs it
   // with no window; a .vbs wrapper would too, but VBScript is on its way out
   // of Windows 11. The .cmd wrapper keeps /TR short whatever the paths are.
   const schtasks = {
       name: 'schtasks',
       wrapper: (c) => path.win32.join(c.dir, 'watch.cmd'),
       install(c) {
           const wrapper = schtasks.wrapper(c);
           const tr = `conhost.exe --headless cmd.exe /d /c "${wrapper}"`;
           if (tr.length > TR_MAX) {
               return { error: `/TR is ${tr.length} characters, schtasks allows ${TR_MAX}: ${c.dir} is too long` };
           }
           return {
               steps: [
                   write(wrapper, '@echo off\r\n' + c.command.replace(/%/g, '%%') + '\r\n'),
                   cmd(['schtasks', '/Create', '/F', '/SC', 'MINUTE', '/MO', '10', '/TN', TASK, '/TR', tr]),
               ],
           };
       },
       uninstall(c) {
           return { steps: [cmd(['schtasks', '/Delete', '/F', '/TN', TASK], { mayFail: true }), remove(schtasks.wrapper(c))] };
       },
       installed(c) {
           return c.run('schtasks', ['/Query', '/TN', TASK]).status === 0;
       },
   };

   function pick(c) {
       if (c.platform === 'win32') return schtasks;
       return null;
   }

   // The newest snapshot's `at`: the newest <YYYY-MM-DD>.jsonl by name, its
   // last line that parses (a snap killed mid-write leaves a torn one), then
   // the file before it if none does.
   function lastSnapshot(dir) {
       let names;
       try {
           names = fs.readdirSync(dir).filter((f) => SNAP_FILE.test(f)).sort().reverse();
       } catch (e) {
           return null;
       }
       for (const name of names) {
           let lines;
           try {
               lines = fs.readFileSync(path.join(dir, name), 'utf8').split('\n');
           } catch (e) {
               continue;
           }
           for (let i = lines.length - 1; i >= 0; i--) {
               if (!lines[i].trim()) continue;
               try {
                   const at = JSON.parse(lines[i]).at;
                   if (Number.isFinite(at)) return at;
               } catch (e) {
                   // torn line: read the one before it
               }
           }
       }
       return null;
   }

   function status(c, sched) {
       const on = sched.installed(c);
       const at = lastSnapshot(c.dir);
       const lines = [
           on ? `watch: installed (${sched.name})` : 'watch: not installed',
           at === null ? 'last snapshot: none' : 'last snapshot: ' + new Date(at).toISOString(),
       ];
       const stale = at !== null && c.now - at > STALE_MS;
       if (stale) lines.push(`stale: no snapshot for ${Math.floor((c.now - at) / 60000)}m`);
       return { code: on && at !== null && !stale ? 0 : 1, text: lines.join('\n') };
   }

   // action: 'install' | 'uninstall' | 'status'. A platform that is not this
   // machine's may only be dry-run, or run against an injected runner (a test);
   // otherwise it would call a scheduler this machine does not have.
   function watch(action, opts = {}) {
       if (!ACTIONS.includes(action)) {
           return { code: 2, text: 'usage: stall.js watch install|uninstall|status [--dry-run]' };
       }
       const c = context(opts);
       const sched = pick(c);
       if (!sched) return { code: 2, text: `error: no scheduler for platform ${c.platform}` };
       if (action === 'status') return status(c, sched);
       if (!opts.dryRun && !c.native && !opts.run) {
           return { code: 2, text: `error: platform ${c.platform} is not this machine (${process.platform}); add --dry-run` };
       }
       const plan = sched[action](c);
       if (plan.error) return { code: 1, text: 'error: ' + plan.error };
       const lines = [];
       for (const step of plan.steps) {
           lines.push(...step.lines);
           if (opts.dryRun) continue;
           const err = step.exec(c.run);
           if (err) return { code: 1, text: [...lines, 'failed: ' + err].join('\n') };
       }
       lines.push(opts.dryRun
           ? '(dry run — nothing changed)'
           : `watch: ${action === 'install' ? 'installed' : 'uninstalled'} (${sched.name})`);
       return { code: 0, text: lines.join('\n') };
   }

   // The line to give someone who has no watchdog yet.
   function installHint(platform) {
       const p = (platform || process.platform) === 'win32' ? path.win32 : path.posix;
       return 'node ' + quote(p.join(PLUGIN, 'scripts', 'stall.js')) + ' watch install';
   }

   module.exports = { watch, installHint };
   ```

4. Run it and watch it pass:

   ```sh
   node --test tests/stall-watch.test.js
   ```

   預期全部綠。再在本機手動確認 conhost 旗標存在（只是讀，不裝任何東西）：

   ```sh
   conhost.exe --headless cmd.exe /d /c echo ok
   ```

   沒有輸出錯誤即可；若回 `--headless` 不認得，停下來回報，不要換方案。

5. Commit:

   ```sh
   git add lib/stall-watch.js tests/stall-watch.test.js
   git commit -m "feat: stall watchdog — schtasks install/uninstall/status"
   ```

## Task 2: macOS launchd、Linux systemd 與 crontab

**Files:**
- Modify: `lib/stall-watch.js` — 在 `function pick` 之上加 `launchd`、`systemd`、`crontab` 三個排程器與 crontab 步驟，並把 `pick` 換成依平台與 systemd 選
- Read: `tests/tmp.js` — `tmp(prefix)` 取暫存 home
- Test: `tests/stall-watch.test.js`

**Interfaces:**
- Consumes: Task 1 在 `lib/stall-watch.js` 裡的 `context(opts)` 回傳的 `c`（`platform, native, home, uid, systemd, dir, repo, node, script, command, run, now`）、`write(file, body)`、`remove(file)`、`cmd(argv, { input?, mayFail? })`（各回 `{ lines, exec(run) }`）、`TASK`；Task 1 測試檔裡的 `never`、`fakeRun(answers)`、`PLUGIN`、`NODE`、`NOW`、`MIN`。
- Produces: `watch()` 在 `platform` 為 `'darwin'`、`'linux'` 時可用，排程器名字 `launchd`、`systemd`、`crontab`（出現在 `watch: installed (<名字>)`）；crontab 項目以 ` # fankeel-stall` 結尾作為辨識標記。crontab 的 dry-run 印 `run: crontab -l`、`write: crontab -`，後接一行 `<entries from crontab -l, minus lines ending "# fankeel-stall">` 與新的那一行（`crontab -` 是寫進 stdin，不是檔案路徑）。

**Dispatch:** implementer, opus, high — architectural class: its floor is opus at high effort; three schedulers' formats have to be reasoned about.

1. Write the failing test.

   In `tests/stall-watch.test.js`, append at the end of the file:

   ```js
   test('install --dry-run under FANKEEL_STALL_PLATFORM=darwin prints the plist and launchctl lines', () => {
       const repo = '/Users/u/my repo';
       const r = watch('install', {
           dryRun: true,
           env: { FANKEEL_STALL_PLATFORM: 'darwin', FANKEEL_STALL_HOME: '/Users/u', FANKEEL_STALL_UID: '501' },
           repo,
           dir: tmp('fankeel-stall-watch-'),
           run: never,
       });
       const plist = '/Users/u/Library/LaunchAgents/dev.fankeel.stall.plist';
       const script = path.posix.join(PLUGIN, 'scripts', 'stall.js');
       assert.equal(r.code, 0, r.text);
       assert.deepEqual(r.text.split('\n'), [
           'run: launchctl bootout gui/501/dev.fankeel.stall',
           'write: ' + plist,
           '<?xml version="1.0" encoding="UTF-8"?>',
           '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
           '<plist version="1.0">',
           '<dict>',
           '    <key>Label</key>',
           '    <string>dev.fankeel.stall</string>',
           '    <key>ProgramArguments</key>',
           '    <array>',
           `        <string>${NODE}</string>`,
           `        <string>${script}</string>`,
           '        <string>snap</string>',
           '        <string>--repo</string>',
           `        <string>${repo}</string>`,
           '    </array>',
           '    <key>StartInterval</key>',
           '    <integer>600</integer>',
           '    <key>RunAtLoad</key>',
           '    <true/>',
           '    <key>StandardOutPath</key>',
           '    <string>/dev/null</string>',
           '    <key>StandardErrorPath</key>',
           '    <string>/dev/null</string>',
           '</dict>',
           '</plist>',
           'run: launchctl bootstrap gui/501 ' + plist,
           '(dry run — nothing changed)',
       ]);
   });

   test('the plist escapes & and < in a repo path', () => {
       const r = watch('install', { dryRun: true, platform: 'darwin', home: '/Users/u', uid: 501, repo: '/w/a&b<c', dir: tmp('fankeel-stall-watch-'), run: never });
       assert.ok(r.text.includes('        <string>/w/a&amp;b&lt;c</string>'), r.text);
   });

   test('darwin with no uid anywhere is refused', { skip: typeof process.getuid === 'function' }, () => {
       const r = watch('install', { dryRun: true, platform: 'darwin', home: '/Users/u', env: {}, dir: tmp('fankeel-stall-watch-'), run: never });
       assert.equal(r.code, 1);
       assert.match(r.text, /^error: no uid for launchctl/);
   });

   test('install --dry-run under FANKEEL_STALL_PLATFORM=linux with systemd prints the .service, the .timer and systemctl', () => {
       const repo = '/home/u/r';
       const r = watch('install', {
           dryRun: true,
           env: { FANKEEL_STALL_PLATFORM: 'linux', FANKEEL_STALL_HOME: '/home/u', FANKEEL_STALL_SYSTEMD: '1' },
           repo,
           dir: tmp('fankeel-stall-watch-'),
           run: never,
       });
       const unit = '/home/u/.config/systemd/user/fankeel-stall';
       const script = path.posix.join(PLUGIN, 'scripts', 'stall.js');
       assert.equal(r.code, 0, r.text);
       assert.deepEqual(r.text.split('\n'), [
           'write: ' + unit + '.service',
           '[Unit]',
           'Description=fankeel stall snapshot',
           '',
           '[Service]',
           'Type=oneshot',
           `ExecStart="${NODE}" "${script}" snap --repo "${repo}"`,
           'write: ' + unit + '.timer',
           '[Unit]',
           'Description=fankeel stall snapshot every 10 minutes',
           '',
           '[Timer]',
           'OnActiveSec=1min',
           'OnUnitActiveSec=10min',
           '',
           '[Install]',
           'WantedBy=timers.target',
           'run: systemctl --user daemon-reload',
           'run: systemctl --user enable --now fankeel-stall.timer',
           '(dry run — nothing changed)',
       ]);
   });

   test('ExecStart doubles % and $ so systemd does not expand them', () => {
       const r = watch('install', { dryRun: true, platform: 'linux', systemd: true, home: '/home/u', repo: '/w/50%$x', dir: tmp('fankeel-stall-watch-'), run: never });
       assert.ok(r.text.includes('snap --repo "/w/50%%$$x"'), r.text);
   });

   test('install --dry-run on linux without systemd (FANKEEL_STALL_SYSTEMD=0) prints the crontab line', () => {
       const repo = '/home/u/r';
       const r = watch('install', {
           dryRun: true,
           env: { FANKEEL_STALL_PLATFORM: 'linux', FANKEEL_STALL_HOME: '/home/u', FANKEEL_STALL_SYSTEMD: '0' },
           repo,
           dir: tmp('fankeel-stall-watch-'),
           run: never,
       });
       const script = path.posix.join(PLUGIN, 'scripts', 'stall.js');
       assert.equal(r.code, 0, r.text);
       assert.deepEqual(r.text.split('\n'), [
           'run: crontab -l',
           'write: crontab -',
           '<entries from crontab -l, minus lines ending "# fankeel-stall">',
           `*/10 * * * * "${NODE}" "${script}" snap --repo "${repo}" # fankeel-stall`,
           '(dry run — nothing changed)',
       ]);
   });

   test('crontab install keeps other entries and replaces an old fankeel-stall line', () => {
       const run = fakeRun({ 'crontab -l': { stdout: 'MAILTO=x\n0 * * * * other\n*/10 * * * * old # fankeel-stall\n' } });
       const r = watch('install', { platform: 'linux', systemd: false, home: tmp('fankeel-stall-home-'), repo: '/r', dir: tmp('fankeel-stall-watch-'), run });
       const script = path.posix.join(PLUGIN, 'scripts', 'stall.js');
       assert.equal(r.code, 0, r.text);
       assert.equal(r.text.split('\n').pop(), 'watch: installed (crontab)');
       assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [['crontab', '-l'], ['crontab', '-']]);
       assert.equal(run.calls[1].input, `MAILTO=x\n0 * * * * other\n*/10 * * * * "${NODE}" "${script}" snap --repo "/r" # fankeel-stall\n`);
   });

   test('crontab uninstall drops only the fankeel-stall line', () => {
       const run = fakeRun({ 'crontab -l': { stdout: '0 * * * * other\n*/10 * * * * x # fankeel-stall\n' } });
       const r = watch('uninstall', { platform: 'linux', systemd: false, home: tmp('fankeel-stall-home-'), dir: tmp('fankeel-stall-watch-'), run });
       assert.equal(r.code, 0, r.text);
       assert.equal(run.calls[1].input, '0 * * * * other\n');
   });

   test('crontab install with no crontab yet starts one; another crontab -l failure writes nothing', () => {
       const fresh = fakeRun({ 'crontab -l': { status: 1, stderr: 'no crontab for u\n' } });
       const ok = watch('install', { platform: 'linux', systemd: false, home: tmp('fankeel-stall-home-'), repo: '/r', dir: tmp('fankeel-stall-watch-'), run: fresh });
       assert.equal(ok.code, 0, ok.text);
       assert.match(fresh.calls[1].input, /^\*\/10 \* \* \* \* .* # fankeel-stall\n$/);

       const denied = fakeRun({ 'crontab -l': { status: 1, stderr: 'crontab: Permission denied\n' } });
       const bad = watch('install', { platform: 'linux', systemd: false, home: tmp('fankeel-stall-home-'), repo: '/r', dir: tmp('fankeel-stall-watch-'), run: denied });
       assert.equal(bad.code, 1);
       assert.match(bad.text.split('\n').pop(), /^failed: crontab -l exited 1: crontab: Permission denied$/);
       assert.equal(denied.calls.length, 1, 'crontab - never ran');
   });

   test('systemd install writes both units under home and enables the timer; uninstall removes them', () => {
       const home = tmp('fankeel-stall-home-');
       const unit = path.posix.join(home, '.config', 'systemd', 'user', 'fankeel-stall');
       const run = fakeRun();
       const r = watch('install', { platform: 'linux', systemd: true, home, repo: '/r', dir: tmp('fankeel-stall-watch-'), run });
       assert.equal(r.code, 0, r.text);
       assert.equal(r.text.split('\n').pop(), 'watch: installed (systemd)');
       assert.match(fs.readFileSync(unit + '.timer', 'utf8'), /^OnUnitActiveSec=10min$/m);
       assert.match(fs.readFileSync(unit + '.service', 'utf8'), /^ExecStart=".*" snap --repo "\/r"$/m);
       assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [
           ['systemctl', '--user', 'daemon-reload'],
           ['systemctl', '--user', 'enable', '--now', 'fankeel-stall.timer'],
       ]);

       const off = fakeRun();
       const u = watch('uninstall', { platform: 'linux', systemd: true, home, dir: tmp('fankeel-stall-watch-'), run: off });
       assert.equal(u.code, 0, u.text);
       assert.equal(fs.existsSync(unit + '.service'), false);
       assert.equal(fs.existsSync(unit + '.timer'), false);
       assert.deepEqual(off.calls.map((c) => [c.cmd, ...c.args]), [
           ['systemctl', '--user', 'disable', '--now', 'fankeel-stall.timer'],
           ['systemctl', '--user', 'daemon-reload'],
       ]);
   });

   test('launchd install writes the plist under home, boots out then bootstraps', () => {
       const home = tmp('fankeel-stall-home-');
       const plist = path.posix.join(home, 'Library', 'LaunchAgents', 'dev.fankeel.stall.plist');
       const run = fakeRun({ 'launchctl bootout gui/501/dev.fankeel.stall': { status: 5 } });
       const r = watch('install', { platform: 'darwin', home, uid: 501, repo: '/r', dir: tmp('fankeel-stall-watch-'), run });
       assert.equal(r.code, 0, r.text);
       assert.match(fs.readFileSync(plist, 'utf8'), /<integer>600<\/integer>/);
       assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [
           ['launchctl', 'bootout', 'gui/501/dev.fankeel.stall'],
           ['launchctl', 'bootstrap', 'gui/501', plist],
       ]);
   });

   test('status names the linux and macOS schedulers', () => {
       const dir = tmp('fankeel-stall-watch-');
       const cron = fakeRun({ 'crontab -l': { stdout: '*/10 * * * * x # fankeel-stall\n' } });
       assert.equal(watch('status', { platform: 'linux', systemd: false, dir, run: cron, now: NOW }).text.split('\n')[0], 'watch: installed (crontab)');
       const noCron = fakeRun({ 'crontab -l': { stdout: '0 * * * * other\n' } });
       assert.equal(watch('status', { platform: 'linux', systemd: false, dir, run: noCron, now: NOW }).text.split('\n')[0], 'watch: not installed');
       const sd = fakeRun();
       assert.equal(watch('status', { platform: 'linux', systemd: true, dir, run: sd, now: NOW }).text.split('\n')[0], 'watch: installed (systemd)');
       assert.deepEqual([sd.calls[0].cmd, ...sd.calls[0].args], ['systemctl', '--user', 'is-enabled', 'fankeel-stall.timer']);
       const ld = fakeRun();
       assert.equal(watch('status', { platform: 'darwin', uid: 501, dir, run: ld, now: NOW }).text.split('\n')[0], 'watch: installed (launchd)');
       assert.deepEqual([ld.calls[0].cmd, ...ld.calls[0].args], ['launchctl', 'print', 'gui/501/dev.fankeel.stall']);
   });

   test('another machine\'s platform without --dry-run or a runner is refused', () => {
       const other = process.platform === 'darwin' ? 'linux' : 'darwin';
       const r = watch('install', { platform: other, home: tmp('fankeel-stall-home-'), uid: 501, systemd: true, dir: tmp('fankeel-stall-watch-') });
       assert.equal(r.code, 2);
       assert.match(r.text, /add --dry-run$/);
   });
   ```

2. Run it and watch it fail:

   ```sh
   node --test tests/stall-watch.test.js
   ```

   預期：Task 1 的測試仍綠，新加的 darwin／linux 測試因 `error: no scheduler for platform darwin`（或 `linux`）而紅。

3. Write the minimal implementation.

   In `lib/stall-watch.js`, directly above `function pick(c) {`, add:

   ```js
   const LABEL = 'dev.fankeel.stall';
   // Ends every crontab line this file writes, so install can replace it and
   // uninstall can find it among the user's own entries.
   const MARK = '# fankeel-stall';

   const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

   // macOS: a LaunchAgent in the user's own domain. bootout first, allowed to
   // fail, because bootstrap of a label already loaded fails with error 5.
   const launchd = {
       name: 'launchd',
       file: (c) => path.posix.join(c.home, 'Library', 'LaunchAgents', LABEL + '.plist'),
       install(c) {
           if (c.uid === null) return { error: 'no uid for launchctl: set FANKEEL_STALL_UID' };
           const args = [c.node, c.script, 'snap', '--repo', c.repo];
           const body = [
               '<?xml version="1.0" encoding="UTF-8"?>',
               '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
               '<plist version="1.0">',
               '<dict>',
               '    <key>Label</key>',
               `    <string>${LABEL}</string>`,
               '    <key>ProgramArguments</key>',
               '    <array>',
               ...args.map((a) => `        <string>${xml(a)}</string>`),
               '    </array>',
               '    <key>StartInterval</key>',
               '    <integer>600</integer>',
               '    <key>RunAtLoad</key>',
               '    <true/>',
               '    <key>StandardOutPath</key>',
               '    <string>/dev/null</string>',
               '    <key>StandardErrorPath</key>',
               '    <string>/dev/null</string>',
               '</dict>',
               '</plist>',
               '',
           ].join('\n');
           const file = launchd.file(c);
           return {
               steps: [
                   cmd(['launchctl', 'bootout', `gui/${c.uid}/${LABEL}`], { mayFail: true }),
                   write(file, body),
                   cmd(['launchctl', 'bootstrap', `gui/${c.uid}`, file]),
               ],
           };
       },
       uninstall(c) {
           if (c.uid === null) return { error: 'no uid for launchctl: set FANKEEL_STALL_UID' };
           return { steps: [cmd(['launchctl', 'bootout', `gui/${c.uid}/${LABEL}`], { mayFail: true }), remove(launchd.file(c))] };
       },
       installed(c) {
           return c.uid !== null && c.run('launchctl', ['print', `gui/${c.uid}/${LABEL}`]).status === 0;
       },
   };

   // Linux with a user systemd: a oneshot service and a timer. OnActiveSec
   // gives the timer its first run; OnUnitActiveSec alone never fires, since
   // the service has never been active to count from.
   const systemd = {
       name: 'systemd',
       unit: (c, ext) => path.posix.join(c.home, '.config', 'systemd', 'user', TASK + ext),
       install(c) {
           const service = [
               '[Unit]',
               'Description=fankeel stall snapshot',
               '',
               '[Service]',
               'Type=oneshot',
               // systemd expands % specifiers and $ variables in ExecStart.
               'ExecStart=' + c.command.replace(/%/g, '%%').replace(/\$/g, '$$$$'),
               '',
           ].join('\n');
           const timer = [
               '[Unit]',
               'Description=fankeel stall snapshot every 10 minutes',
               '',
               '[Timer]',
               'OnActiveSec=1min',
               'OnUnitActiveSec=10min',
               '',
               '[Install]',
               'WantedBy=timers.target',
               '',
           ].join('\n');
           return {
               steps: [
                   write(systemd.unit(c, '.service'), service),
                   write(systemd.unit(c, '.timer'), timer),
                   cmd(['systemctl', '--user', 'daemon-reload']),
                   cmd(['systemctl', '--user', 'enable', '--now', TASK + '.timer']),
               ],
           };
       },
       uninstall(c) {
           return {
               steps: [
                   cmd(['systemctl', '--user', 'disable', '--now', TASK + '.timer'], { mayFail: true }),
                   remove(systemd.unit(c, '.service')),
                   remove(systemd.unit(c, '.timer')),
                   cmd(['systemctl', '--user', 'daemon-reload'], { mayFail: true }),
               ],
           };
       },
       installed(c) {
           return c.run('systemctl', ['--user', 'is-enabled', TASK + '.timer']).status === 0;
       },
   };

   // The user's crontab, read and written back whole through `crontab -l` and
   // `crontab -`. line: the entry to add, or null to only remove ours. A
   // `crontab -l` failure other than "no crontab" stops before writing, so a
   // crontab that could not be read is never overwritten.
   function crontabStep(line) {
       return {
           lines: [
               'run: crontab -l',
               'write: crontab -',
               `<entries from crontab -l, minus lines ending "${MARK}">`,
               ...(line ? [line] : []),
           ],
           exec(run) {
               const cur = run('crontab', ['-l']);
               if (cur.status !== 0 && !/no crontab/i.test(cur.stderr || '')) {
                   return `crontab -l exited ${cur.status}: ${String(cur.stderr || '').trim().split(/\r?\n/)[0]}`;
               }
               const text = cur.status === 0 ? String(cur.stdout || '').replace(/\n+$/, '') : '';
               const kept = text ? text.split('\n').filter((l) => !l.trimEnd().endsWith(MARK)) : [];
               const body = [...kept, ...(line ? [line] : [])].join('\n') + '\n';
               const r = run('crontab', ['-'], body);
               if (r.status === 0) return null;
               return `crontab - exited ${r.status}: ${String(r.stderr || '').trim().split(/\r?\n/)[0]}`;
           },
       };
   }

   // Linux with no systemd. cron reads a bare % as a newline.
   const crontab = {
       name: 'crontab',
       line: (c) => `*/10 * * * * ${c.command.replace(/%/g, '\\%')} ${MARK}`,
       install(c) {
           return { steps: [crontabStep(crontab.line(c))] };
       },
       uninstall() {
           return { steps: [crontabStep(null)] };
       },
       installed(c) {
           const r = c.run('crontab', ['-l']);
           return r.status === 0 && String(r.stdout || '').split('\n').some((l) => l.trimEnd().endsWith(MARK));
       },
   };

   ```

   Then in `lib/stall-watch.js`, replace the whole of `function pick(c) { … }` with:

   ```js
   function pick(c) {
       if (c.platform === 'win32') return schtasks;
       if (c.platform === 'darwin') return launchd;
       if (c.platform === 'linux') return c.systemd ? systemd : crontab;
       return null;
   }
   ```

   注意 `'$$$$'`：`String.prototype.replace` 的替換字串裡 `$$` 代表一個 `$`，所以四個才產出 `$$`；測試 `ExecStart doubles % and $` 就是驗這點。

4. Run it and watch it pass:

   ```sh
   node --test tests/stall-watch.test.js
   ```

   預期全部綠（`darwin with no uid anywhere is refused` 在有 `process.getuid` 的機器上顯示 skipped）。

5. Commit:

   ```sh
   git add lib/stall-watch.js tests/stall-watch.test.js
   git commit -m "feat: stall watchdog — launchd, systemd and crontab"
   ```

## Coverage

| promise | task |
|---|---|
| 只裝在目前使用者底下，不需要管理員，也不需要 Claude 或 station 開著。 | Task 1（schtasks 不帶 `/RU`、`/RP`，以目前使用者建立，dry-run 測試斷言兩者都不在）、Task 2（`gui/<uid>` 網域、`systemctl --user`、使用者自己的 crontab） |
| Windows：`schtasks /Create /SC MINUTE /MO 10 /TN fankeel-stall /TR "<node> <plugin>/scripts/stall.js snap"`，以目前使用者、登入時執行，視窗隱藏。 | Task 1（每 10 分鐘由 `/SC MINUTE /MO 10`；以目前使用者、登入時執行由 `/Create` 不帶 `/RU` 也不帶 `/RP` 達成——沒有帳號密碼的工作就是 Task Scheduler 的「只在使用者登入時執行」（Run only when user is logged on），dry-run 測試以 `assert.doesNotMatch(r.text, /\s\/R[UP]\s/i)` 斷言兩個旗標都不在，非 dry-run 測試逐字比對 argv；視窗隱藏由 `/TR` 指向 `watch.cmd`、以 `conhost.exe --headless` 執行，見 Risks） |
| macOS：寫 `~/Library/LaunchAgents/dev.fankeel.stall.plist`，`StartInterval 600`，再 `launchctl bootstrap gui/<uid>`。 | Task 2 |
| Linux：寫 `~/.config/systemd/user/fankeel-stall.service` 和 `.timer`（`OnUnitActiveSec=10min`），`systemctl --user enable --now`；沒有 systemd 的機器改加一行 crontab（`*/10 * * * *`）。 | Task 2 |
| `--dry-run` 只印出要執行的指令與要寫的檔案內容，不動系統；測試用它驗三個平台。 | Task 1（`watch()` 的 dry-run 分支、win32 測試）、Task 2（darwin、linux 測試） |
| `status` 印出：裝了沒、用哪個排程器、最後一筆快照的時間；超過 30 分鐘沒有新快照就印 `stale`。 | Task 1（`status`、`lastSnapshot`）、Task 2（各排程器的 `installed`） |
| `uninstall` 移除排程與排程檔，快照紀錄留著。 | Task 1（schtasks 與 `watch.cmd`，測試確認 `.jsonl` 還在）、Task 2（plist、unit 檔、crontab 行） |
| 裝與移除都由使用者自己下指令；fankeel 不在任何 hook 或 init 裡自動安裝。 | Task 1（本組不碰 hook、init 或 `scripts/`；只匯出 `watch`，由 E 組的 `stall.js watch install` 呼叫） |
| `tests/stall-watch.test.js`：`watch install --dry-run` 在 `FANKEEL_STALL_PLATFORM=win32|darwin|linux` 下各印出第 2 節的指令與檔案內容；沒有 systemd 時印 crontab 行。 | Task 1（win32）、Task 2（darwin、linux systemd、linux crontab） |
