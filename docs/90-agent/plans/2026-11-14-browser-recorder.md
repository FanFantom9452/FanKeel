---
status: design-intent
task: task-20261113T140853
---

# 背景瀏覽器紀錄器 Implementation Plan

**Goal:** fankeel 每 60 秒讀一次本機程序表，記下每顆背景瀏覽器是哪個工具開的，寫到機器層的 `localDir('browsers')`，讓下次卡住時 `browsers.js show` 指得出元兇。
**Architecture:** `lib/localdir.js` 是機器層資料的唯一入口（預設 `<Claude 設定目錄>/fankeel/`，機器層 profile 的 `local.dir` 可覆寫）。`lib/browsers.js` 是純邏輯：歸根、分工具、寫 jsonl、刪 14 天前的檔、排表；它只吃 `lib/reap.js` 的 `processes()`，那裡多回 `ppid` 與 `ws` 兩欄。`scripts/browsers.js` 是 `record`／`show` 指令，`scripts/station.js` 的 serve 每 60 秒以子程序跑一次 `record`，所以 PowerShell 的列表不會擋住請求。
**Tech Stack:** Node `>=22.13`（`package.json` 的 `engines`），沒有任何 dependency；Windows 用 `Get-CimInstance Win32_Process`，其他平台用 `ps`；測試是 `node --test`。
**Spec:** [2026-11-14-browser-recorder-design.md](2026-11-14-browser-recorder-design.md)

## Global Constraints

- 不新增任何 npm dependency：`package.json` 沒有 `dependencies` 欄，`engines.node` 是 `>=22.13`（`package.json`）。
- `lib/` 不 require `scripts/` 或 `hooks/` 裡的任何檔（`.fankeel/map.md` 的 tree：`lib/ — the logic, as functions tested directly; nothing here reaches into scripts/ or hooks/`）。
- 每個被 export 的名字都要有人 import，測試也算（`tests/source.test.js:144`，`every exported name is imported by something`）。只為測試 export 的名字要有測試真的用到。
- 測試的暫存目錄一律從 `tests/tmp.js` 取（`tests/tmp.js:3`），不自己 `mkdtemp`。
- `docs/01-guide/profile.md` 的鍵表是產生的：改了 `lib/profile.js` 的 `KEYS` 之後跑 `node scripts/profile-table.js`，否則 `tests/profile-table.test.js:13` 會紅。
- 每個 `KEYS` 項目的 `desc` 是一行字（`tests/profile.test.js:291`）。
- 檔案第一行是 `'use strict';`，縮排 4 個空白（`lib/reap.js`、`lib/profile.js`、`scripts/station.js` 皆如此）。
- 紀錄器的輸出不得寫進任何專案的 `.fankeel/`：NAS 同步 703 個事件裡有 698 個是 `.fankeel` 暫存檔（`docs/90-agent/todo/stall-1.md:4`）。
- 只讀本機程序表：不連瀏覽器除錯埠、不打網路、不靠外部服務（spec 開頭段落）。
- `scripts/station.js` 有 1708 行，超過 `READ_CAP` 1500（`lib/plantasks.js`），只能在 Files 寫明的行段內修改。
- implementer 只跑自己的測試檔，不跑整套；session 在 commit 一組前跑 `suite.js --fast`。
- commit 訊息用 `feat:`／`fix:`／`docs:` 前綴（`git log` 最近八筆）。

## Risks

- 新增 `local.dir` 鍵後，若監控站設定頁或某個測試列舉 `KEYS` 並要求每個無 `values` 的鍵都有專屬處理，套件會紅 — Task 1 — 動手前先跑 `grep -rn "station.configDirs" tests/ assets/ lib/station.js`，凡是列舉它的地方都要看是否也需要 `local.dir`。
- Playwright MCP 與 agent-browser 實際的 profile 目錄名沒有親眼核對過（design 的 unverified） — Task 2 — 規則照 spec 的表寫；判錯時那些根會落在 `headless-other`，`show` 的根程序清單仍印出 `dir` 與父程序，下一輪可據此補規則。
- 測試套件負載重時，station 子程序取樣可能慢於測試等待 — Task 3 — 測試等最多 15 秒，間隔設 200 毫秒，並用 `FANKEEL_BROWSERS_FIXTURE` 避開真的 PowerShell。

## Task 1: `localDir` 與機器層 `local.dir`

**Files:**
- Modify: `lib/localdir.js` — 新檔：`localDir(...sub)` 與 `localWhere(env)`
- Modify: `lib/profile.js` — 加 `local.dir` 鍵、`parseLocalDir`、只讀機器層
- Modify: `docs/01-guide/profile.md` — 跑 `node scripts/profile-table.js` 重新產生鍵表
- Read: `scripts/profile-table.js` — 產生鍵表的指令，不改
- Test: `tests/localdir.test.js`

**Interfaces:**
- Consumes: `profile.configDirOf(env) → string | null`、`profile.read(projectRoot, configDir) → { values, sources, unreadable }`（皆在 `lib/profile.js`）
- Produces: `localWhere(env?: object) → { dir: string, from: 'local.dir' | 'config' }`；`localDir(...sub: string[]) → string`（讀 `process.env`）；profile 鍵 `local.dir`（字串，絕對路徑，只讀機器層，寫專案層被拒）

**Dispatch:** implementer, sonnet — 程式碼全在計畫裡，照抄加測試。

1. Write the failing test. 在 `tests/localdir.test.js` 寫入：

   ```js
   'use strict';
   // lib/localdir.js: where fankeel keeps what belongs to this machine and no
   // project (docs/90-agent/plans/2026-11-14-browser-recorder-design.md §3).
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const profile = require('../lib/profile.js');
   const { localDir, localWhere } = require('../lib/localdir.js');
   const tmp = require('./tmp.js');

   test('with no local.dir the place is <config dir>/fankeel, named as coming from the config dir', () => {
       const cfg = tmp('fankeel-localdir-cfg-');
       assert.deepEqual(localWhere({ CLAUDE_CONFIG_DIR: cfg }), { dir: path.join(cfg, 'fankeel'), from: 'config' });
   });

   test('local.dir in the machine profile moves the place, and localDir joins under it', () => {
       const cfg = tmp('fankeel-localdir-cfg-');
       const elsewhere = tmp('fankeel-localdir-to-');
       assert.equal(profile.write(profile.machineFile(cfg), 'local.dir', elsewhere).ok, true);
       assert.deepEqual(localWhere({ CLAUDE_CONFIG_DIR: cfg }), { dir: elsewhere, from: 'local.dir' });
       const saved = process.env.CLAUDE_CONFIG_DIR;
       process.env.CLAUDE_CONFIG_DIR = cfg;
       try {
           assert.equal(localDir('browsers'), path.join(elsewhere, 'browsers'));
       } finally {
           if (saved === undefined) delete process.env.CLAUDE_CONFIG_DIR; else process.env.CLAUDE_CONFIG_DIR = saved;
       }
   });

   test('a project profile cannot set local.dir, and one written there by hand is not read', () => {
       const cfg = tmp('fankeel-localdir-cfg-');
       const proj = tmp('fankeel-localdir-proj-');
       const res = profile.write(profile.projectFile(proj), 'local.dir', 'D:/x');
       assert.equal(res.ok, false);
       assert.match(res.reason, /machine-wide/);
       fs.mkdirSync(path.dirname(profile.projectFile(proj)), { recursive: true });
       fs.writeFileSync(profile.projectFile(proj), JSON.stringify({ 'local.dir': 'D:/x' }));
       assert.equal(profile.read(proj, cfg).values['local.dir'], undefined);
   });

   test('local.dir takes one absolute directory and refuses the rest', () => {
       assert.deepEqual(profile.parseValue('local.dir', ' D:/fankeel-local '), { value: 'D:/fankeel-local' });
       assert.deepEqual(profile.parseValue('local.dir', '/home/me/fk'), { value: '/home/me/fk' });
       for (const raw of ['', 'relative', 'C:/a;D:/b', 'C:/a\nb']) {
           assert.ok(profile.parseValue('local.dir', raw).error, JSON.stringify(raw));
       }
   });

   test('local.dir is free text, off the wizard, unset by default, with a row in the guide', () => {
       const spec = profile.KEYS['local.dir'];
       assert.ok(spec && spec.free && spec.desc && !spec.desc.includes('\n'));
       assert.equal(spec.builtin, null);
       assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'local.dir'), false);
       const page = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
       assert.ok(page.includes('| `local.dir` |'), 'no row on docs/01-guide/profile.md');
   });
   ```

2. Run it and watch it fail: `node --test tests/localdir.test.js` — 預期 `Cannot find module '../lib/localdir.js'`。

3. Write the minimal implementation.

   在 `lib/profile.js` 的 `KEYS` 裡，`'station.configDirs'` 那一行（第 62 行）之後加：

   ```js
       // docs/90-agent/plans/2026-11-14-browser-recorder-design.md §3: where
       // lib/localdir.js keeps what belongs to this machine and no project.
       // Machine profile only, like ui.lang; free text, checked by parseLocalDir.
       'local.dir': { values: [], builtin: null, free: '一個絕對路徑，例如 D:/fankeel-local', desc: 'fankeel 放只屬於這台機器的資料（例如背景瀏覽器紀錄）的資料夾；不設時是 Claude 設定目錄下的 fankeel/；只讀機器層 profile' },
   ```

   在 `lib/profile.js` 的 `parseConfigDirs` 函式結束之後（第 407 行之後）加：

   ```js
   // `local.dir`: one absolute directory, kept as written less its outer spaces.
   function parseLocalDir(raw) {
       const s = String(raw).trim();
       const absolute = path.isAbsolute(s) || /^[A-Za-z]:[\\/]/.test(s);
       if (!s || !absolute || /[\r\n;]/.test(s)) return { error: 'local.dir is one absolute directory, such as D:/fankeel-local' };
       return { value: s };
   }
   ```

   在 `lib/profile.js` 的 `parseValue` 裡，`if (key === 'station.configDirs') return parseConfigDirs(raw);` 之後加：

   ```js
       if (key === 'local.dir') return parseLocalDir(raw);
   ```

   在 `lib/profile.js` 的 `read` 裡，把

   ```js
           if (p && !p.error && key !== 'ui.lang') { values[key] = p.value; sources[key] = 'project'; continue; }
   ```

   在 `lib/profile.js` 換成（`local.dir` 和 `ui.lang` 一樣，專案層的值不讀）：

   ```js
           if (p && !p.error && key !== 'ui.lang' && key !== 'local.dir') { values[key] = p.value; sources[key] = 'project'; continue; }
   ```

   在 `lib/profile.js` 的 `write` 裡，把

   ```js
       if (key === 'ui.lang' && !(path.sep + path.normalize(file)).endsWith(path.sep + path.join(...MACHINE_FILE))) {
           return { ok: false, reason: 'ui.lang is machine-wide; write it with --default (the machine profile)' };
       }
   ```

   在 `lib/profile.js` 換成（`ui.lang` 的錯誤字串不變）：

   ```js
       if ((key === 'ui.lang' || key === 'local.dir') && !(path.sep + path.normalize(file)).endsWith(path.sep + path.join(...MACHINE_FILE))) {
           return { ok: false, reason: key + ' is machine-wide; write it with --default (the machine profile)' };
       }
   ```

   新建 `lib/localdir.js`：

   ```js
   'use strict';
   // The one place fankeel writes what belongs to this machine and to no
   // project: docs/90-agent/plans/2026-11-14-browser-recorder-design.md §3.
   // It sits with Claude, `<config dir>/fankeel/`, so it moves when
   // CLAUDE_CONFIG_DIR does; the machine profile's `local.dir` points it
   // anywhere else. Nothing here writes: each caller makes the directory it uses.
   const os = require('node:os');
   const path = require('node:path');
   const profile = require('./profile.js');

   // env: where CLAUDE_CONFIG_DIR and the home directory are read (process.env
   // when omitted). from: 'local.dir' when the machine profile names the place,
   // 'config' when it is the config dir's own fankeel/.
   function localWhere(env) {
       const configDir = profile.configDirOf(env || process.env) || path.join(os.homedir(), '.claude');
       const set = profile.read(null, configDir).values['local.dir'];
       if (set) return { dir: set, from: 'local.dir' };
       return { dir: path.join(configDir, 'fankeel'), from: 'config' };
   }

   function localDir(...sub) {
       return path.join(localWhere().dir, ...sub);
   }

   module.exports = { localDir, localWhere };
   ```

   然後重新產生鍵表：

   ```
   node scripts/profile-table.js
   ```

4. Run it and watch it pass: `node --test tests/localdir.test.js tests/profile-table.test.js tests/profile.test.js` — 三個檔全綠（後兩個是 `KEYS` 改動直接碰到的既有測試，只跑不改）。

5. 交回：列出改動的四個檔與測試的 pass／fail 行；commit 由 session 做。

## Task 2: 取樣、歸根、分工具與寫紀錄

**Files:**
- Modify: `lib/reap.js` — `processes()` 多回 `ppid`、`ws`；reap 其餘行為不變
- Modify: `lib/browsers.js` — 新檔：`toolOf`、`summarize`、`write`、`record`、`read`、`table`
- Test: `tests/browsers.test.js`

**Interfaces:**
- Consumes: `reap.processes(list?: string[], fail?: (why: string) => void) → Array<{ pid, ppid, name, started, cmd, ws }>`（本任務加上 `ppid`、`ws`）
- Produces（`lib/browsers.js`）：
  - `toolOf(cmd: string) → 'fankeel-render' | 'playwright-test' | 'playwright-mcp' | 'agent-browser' | 'headless-other' | 'windowed'`
  - `summarize(procs, parents: Array<{ pid, name, cmd }>, now: number) → { ts: string, total: number, byTool: { [tool]: { roots, procs, mb } }, roots?: Array<{ tool, pid, ageMin, procs, mb, dir, parent: { name, cmd } | null }> }`
  - `write(dir: string, rec: object, now: number) → void`（附加到 `<dir>/<YYYY-MM-DD>.jsonl`，刪超過 14 天的檔）
  - `record(dir: string, now?: number) → object`（取樣一次並寫入；失敗寫 `{ ts, error }`，不拋例外）
  - `read(dir: string, since: number) → object[]`
  - `table(records: object[]) → string[]`
  - 環境變數 `FANKEEL_BROWSERS_FIXTURE`：指向 `{ procs, parents }` 形狀的 JSON 檔時，`record` 讀它而不讀作業系統

**Dispatch:** implementer, sonnet — 程式碼全在計畫裡，照抄加測試。

1. Write the failing test. 在 `tests/browsers.test.js` 寫入：

   ```js
   'use strict';
   // lib/browsers.js: the background-browser recorder
   // (docs/90-agent/plans/2026-11-14-browser-recorder-design.md §1-§3, §5),
   // and the ppid and ws columns lib/reap.js processes() now returns.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const browsers = require('../lib/browsers.js');
   const reap = require('../lib/reap.js');
   const tmp = require('./tmp.js');

   const NOW = Date.parse('2026-11-14T12:00:00Z');
   const MIB = 1048576;
   const P = (pid, ppid, cmd, mb, ageMin = 5) => ({ pid, ppid, name: 'msedge.exe', started: NOW - ageMin * 60000, cmd, ws: mb * MIB });
   const dayOf = (ms) => {
       const d = new Date(ms);
       return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
   };

   test('processes() carries ppid and ws, read off the machine itself', () => {
       const name = process.platform === 'win32' ? 'node.exe' : 'node';
       const me = reap.processes([name]).find((p) => p.pid === process.pid);
       assert.ok(me, 'this test process is listed');
       assert.equal(me.ppid, process.ppid);
       assert.ok(me.ws > 0, 'ws is the working set in bytes');
   });

   test('each --user-data-dir rule names its tool, first match wins', () => {
       const cases = [
           ['msedge.exe --headless=new --user-data-dir=C:\\T\\fankeel-render-AbC123', 'fankeel-render'],
           ['chrome.exe --user-data-dir=C:\\T\\playwright_chromiumdev_profile-x1', 'playwright-test'],
           ['chrome.exe --user-data-dir="C:\\Users\\u\\AppData\\Local\\ms-playwright\\mcp-chrome-abc"', 'playwright-mcp'],
           ['chrome.exe --headless --user-data-dir=C:\\T\\ms-playwright-mcp\\p', 'playwright-mcp'],
           ['chrome.exe --user-data-dir=/tmp/agent-browser/x --headless', 'agent-browser'],
           ['chrome.exe --headless=new --user-data-dir=C:\\T\\something', 'headless-other'],
           ['msedge.exe --profile-directory=Default', 'windowed'],
       ];
       for (const [cmd, tool] of cases) assert.equal(browsers.toolOf(cmd), tool, cmd);
   });

   test('children go to their root up the ppid chain, a child with no root is orphan, and total is the sum', () => {
       const procs = [
           P(10, 1, 'msedge.exe --headless=new --user-data-dir=C:\\T\\fankeel-render-AbC123', 100),
           P(11, 10, 'msedge.exe --type=renderer', 50),
           P(12, 11, 'msedge.exe --type=utility', 25),
           P(20, 2, 'msedge.exe --profile-directory=Default', 300),
           P(21, 20, 'msedge.exe --type=gpu-process', 30),
           P(30, 999, 'msedge.exe --type=renderer', 10),
       ];
       const rec = browsers.summarize(procs, [], NOW);
       assert.deepEqual(rec.byTool, {
           'fankeel-render': { roots: 1, procs: 3, mb: 175 },
           windowed: { roots: 1, procs: 2, mb: 330 },
           orphan: { roots: 0, procs: 1, mb: 10 },
       });
       assert.equal(rec.ts, new Date(NOW).toISOString());
       assert.equal(rec.total, 6);
       assert.equal(rec.total, Object.values(rec.byTool).reduce((n, t) => n + t.procs, 0));
       assert.equal(rec.roots, undefined);
   });

   test('40 headless processes or more and the record lists its roots with their parent; 39 and it does not', () => {
       const procs = [P(100, 7, 'chrome.exe --headless --user-data-dir=C:\\T\\agent-browser\\a', 10, 30)];
       for (let i = 0; i < 39; i++) procs.push(P(200 + i, 100, 'chrome.exe --type=renderer', 1));
       procs.push(P(50, 2, 'msedge.exe --profile-directory=Default', 5));
       const long = 'node ' + 'x'.repeat(300);
       const parents = [{ pid: 7, name: 'node.exe', cmd: long }];
       const rec = browsers.summarize(procs, parents, NOW);
       assert.deepEqual(rec.roots, [{
           tool: 'agent-browser', pid: 100, ageMin: 30, procs: 40, mb: 49,
           dir: 'C:\\T\\agent-browser\\a', parent: { name: 'node.exe', cmd: long.slice(0, 200) },
       }]);
       const fewer = browsers.summarize(procs.slice(0, 39).concat(procs.slice(40)), parents, NOW);
       assert.equal(fewer.roots, undefined);
   });

   test('write appends to the day file and deletes files more than 14 days old', () => {
       const dir = path.join(tmp('fankeel-browsers-'), 'browsers');
       fs.mkdirSync(dir, { recursive: true });
       const old = path.join(dir, dayOf(NOW - 15 * 86400e3) + '.jsonl');
       const kept = path.join(dir, dayOf(NOW - 14 * 86400e3) + '.jsonl');
       fs.writeFileSync(old, '{}\n');
       fs.writeFileSync(kept, '{}\n');
       const rec = { ts: new Date(NOW).toISOString(), total: 0, byTool: {} };
       browsers.write(dir, rec, NOW);
       browsers.write(dir, rec, NOW);
       const lines = fs.readFileSync(path.join(dir, dayOf(NOW) + '.jsonl'), 'utf8').trim().split('\n');
       assert.deepEqual(lines.map((l) => JSON.parse(l)), [rec, rec]);
       assert.equal(fs.existsSync(old), false);
       assert.equal(fs.existsSync(kept), true);
       assert.deepEqual(browsers.read(dir, NOW - 1000), [rec, rec]);
   });

   test('a listing that fails is written as { ts, error } and nothing is thrown', () => {
       const dir = path.join(tmp('fankeel-browsers-'), 'browsers');
       const saved = { bin: process.env.FANKEEL_REAP_BIN, fix: process.env.FANKEEL_BROWSERS_FIXTURE };
       process.env.FANKEEL_REAP_BIN = path.join(dir, 'no-such-program.exe');
       delete process.env.FANKEEL_BROWSERS_FIXTURE;
       let rec;
       try {
           rec = browsers.record(dir, NOW);
       } finally {
           if (saved.bin === undefined) delete process.env.FANKEEL_REAP_BIN; else process.env.FANKEEL_REAP_BIN = saved.bin;
           if (saved.fix !== undefined) process.env.FANKEEL_BROWSERS_FIXTURE = saved.fix;
       }
       assert.equal(rec.ts, new Date(NOW).toISOString());
       assert.ok(rec.error, 'the record names why');
       const line = JSON.parse(fs.readFileSync(path.join(dir, dayOf(NOW) + '.jsonl'), 'utf8').trim());
       assert.deepEqual(line, rec);
   });

   test('table keeps the busiest record of each ten minutes, then the peak roots and the failures', () => {
       const at = (min, total, roots) => Object.assign({ ts: new Date(NOW + min * 60000).toISOString(), total,
           byTool: { 'fankeel-render': { roots: 1, procs: total, mb: total * 10 } } }, roots ? { roots } : {});
       const peakRoots = [{ tool: 'fankeel-render', pid: 7, ageMin: 3, procs: 44, mb: 440,
           dir: 'C:\\T\\fankeel-render-AbC123', parent: { name: 'node.exe', cmd: 'node render.js' } }];
       const lines = browsers.table([at(0, 5), at(1, 9), at(12, 44, peakRoots), { ts: new Date(NOW).toISOString(), error: 'powershell exited 1' }]);
       assert.match(lines[0], /^時間\s+fankeel-render\s+total$/);
       assert.match(lines[1], /9\/90MB\s+9$/);
       assert.match(lines[2], /44\/440MB\s+44$/);
       assert.ok(lines.some((l) => l.includes('pid 7') && l.includes('node.exe')), lines.join('\n'));
       assert.ok(lines.some((l) => l.includes('取樣失敗 1 次')), lines.join('\n'));
       assert.deepEqual(browsers.table([]), []);
   });
   ```

2. Run it and watch it fail: `node --test tests/browsers.test.js` — 預期 `Cannot find module '../lib/browsers.js'`。

3. Write the minimal implementation.

   在 `lib/reap.js` 的 `processes()` 裡，PowerShell 投影從

   ```js
           const ps = 'Get-CimInstance Win32_Process -Filter "' + filter + '" | ForEach-Object { [pscustomobject]@{ pid = $_.ProcessId; name = $_.Name;'
   ```

   在 `lib/reap.js` 改成（多投影 `ParentProcessId` 與 `WorkingSetSize`）：

   ```js
           const ps = 'Get-CimInstance Win32_Process -Filter "' + filter + '" | ForEach-Object { [pscustomobject]@{ pid = $_.ProcessId; ppid = $_.ParentProcessId; ws = [int64]$_.WorkingSetSize; name = $_.Name;'
   ```

   在 `lib/reap.js` 的 `processes()` 裡，非 Windows 的 `ps` 分支從

   ```js
       const r = spawnSync(process.env.FANKEEL_REAP_BIN || 'ps', ['-eo', 'pid=,etimes=,args='], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
       if (r.error || r.status !== 0) return bad('ps ' + (r.error ? r.error.message : 'exited ' + r.status));
       const now = Date.now();
       return r.stdout.split('\n').map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
           .map((m) => ({ pid: Number(m[1]), name: path.basename(m[3].split(/\s/)[0]), started: now - Number(m[2]) * 1000, cmd: m[3] }))
           .filter((p) => want.includes(p.name));
   ```

   在 `lib/reap.js` 改成（`rss` 是 KiB，乘 1024 成位元組）：

   ```js
       const r = spawnSync(process.env.FANKEEL_REAP_BIN || 'ps', ['-eo', 'pid=,ppid=,rss=,etimes=,args='], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
       if (r.error || r.status !== 0) return bad('ps ' + (r.error ? r.error.message : 'exited ' + r.status));
       const now = Date.now();
       return r.stdout.split('\n').map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
           .map((m) => ({ pid: Number(m[1]), ppid: Number(m[2]), ws: Number(m[3]) * 1024, name: path.basename(m[5].split(/\s/)[0]), started: now - Number(m[4]) * 1000, cmd: m[5] }))
           .filter((p) => want.includes(p.name));
   ```

   新建 `lib/browsers.js`：

   ```js
   'use strict';
   // The background-browser recorder: docs/90-agent/plans/2026-11-14-browser-recorder-design.md.
   // One sample reads this machine's own process table (lib/reap.js processes),
   // files every browser process under the root it descends from, and names the
   // tool that started each root from its --user-data-dir, never from its
   // parent: Edge relaunches itself under Claude Desktop (lib/reap.js:2-6).
   // Nothing here opens a debug port or a network connection.
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');
   const reap = require('./reap.js');

   const NAMES = process.platform === 'win32'
       ? ['msedge.exe', 'chrome.exe', 'chrome-headless-shell.exe', 'obscura.exe']
       : ['msedge', 'chrome', 'chromium', 'chrome-headless-shell', 'obscura'];
   // In order; the first rule whose mark is in the --user-data-dir wins.
   const RULES = [
       [['fankeel-render-'], 'fankeel-render'],
       [['playwright_chromiumdev_profile-'], 'playwright-test'],
       [['mcp-chrome', 'ms-playwright-mcp', 'playwright-mcp'], 'playwright-mcp'],
       [['agent-browser'], 'agent-browser'],
   ];
   const CROWD = 40; // headless processes at which a record lists its roots
   const KEEP_DAYS = 14;
   const DAY = 86400e3;
   const MIB = 1048576;
   const TEN = 600e3;
   const FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/;

   const isRoot = (p) => !/--type=/.test(p.cmd || '');

   // The --user-data-dir value, quoted or bare; '' when there is none.
   function dirOf(cmd) {
       const m = /--user-data-dir=(?:"([^"]*)"|([^\s"]+))/i.exec(cmd || '');
       return m ? (m[1] !== undefined ? m[1] : m[2]) : '';
   }

   function toolOf(cmd) {
       const dir = dirOf(cmd).toLowerCase();
       for (const [marks, tool] of RULES) {
           if (dir && marks.some((mark) => dir.includes(mark))) return tool;
       }
       return /--headless/i.test(cmd || '') ? 'headless-other' : 'windowed';
   }

   // procs: processes() rows with ppid and ws; parents: { pid, name, cmd } of
   // the roots' parents that are not browsers themselves; now: milliseconds.
   function summarize(procs, parents, now) {
       const byPid = new Map(procs.map((p) => [p.pid, p]));
       const rootOf = (p) => {
           const seen = new Set();
           let cur = p;
           while (cur && !isRoot(cur)) {
               if (seen.has(cur.pid)) return null;
               seen.add(cur.pid);
               cur = byPid.get(cur.ppid);
           }
           return cur || null;
       };
       const groups = new Map();
       const sums = {};
       const add = (tool, roots, n, ws) => {
           const t = sums[tool] || (sums[tool] = { roots: 0, procs: 0, ws: 0 });
           t.roots += roots;
           t.procs += n;
           t.ws += ws;
       };
       for (const p of procs) {
           const r = rootOf(p);
           if (!r) { add('orphan', 0, 1, p.ws || 0); continue; }
           if (!groups.has(r.pid)) groups.set(r.pid, { tool: toolOf(r.cmd), root: r, procs: 0, ws: 0 });
           const g = groups.get(r.pid);
           g.procs++;
           g.ws += p.ws || 0;
       }
       for (const g of groups.values()) add(g.tool, 1, g.procs, g.ws);
       const byTool = {};
       for (const [tool, t] of Object.entries(sums)) byTool[tool] = { roots: t.roots, procs: t.procs, mb: Math.round(t.ws / MIB) };
       const rec = { ts: new Date(now).toISOString(), total: procs.length, byTool };
       const headless = procs.length - (sums.windowed ? sums.windowed.procs : 0);
       if (headless >= CROWD) {
           const parentBy = new Map((parents || []).map((p) => [p.pid, p]));
           rec.roots = [...groups.values()].filter((g) => g.tool !== 'windowed')
               .sort((a, b) => b.procs - a.procs)
               .map((g) => {
                   const par = parentBy.get(g.root.ppid) || byPid.get(g.root.ppid);
                   return {
                       tool: g.tool, pid: g.root.pid, ageMin: Math.round((now - g.root.started) / 60000),
                       procs: g.procs, mb: Math.round(g.ws / MIB), dir: dirOf(g.root.cmd),
                       parent: par ? { name: par.name, cmd: String(par.cmd || '').slice(0, 200) } : null,
                   };
               });
       }
       return rec;
   }

   // The local calendar day, the name of the file a record goes in.
   function day(ms) {
       const d = new Date(ms);
       return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
   }

   function write(dir, rec, now) {
       fs.mkdirSync(dir, { recursive: true });
       fs.appendFileSync(path.join(dir, day(now) + '.jsonl'), JSON.stringify(rec) + '\n');
       const today = Date.parse(day(now) + 'T00:00:00Z');
       for (const f of fs.readdirSync(dir)) {
           const m = FILE.exec(f);
           if (!m || (today - Date.parse(m[1] + 'T00:00:00Z')) / DAY <= KEEP_DAYS) continue;
           try { fs.unlinkSync(path.join(dir, f)); } catch (e) { /* another sample took it first */ }
       }
   }

   // The name and command line of each pid, for the roots' non-browser parents.
   function owners(pids) {
       const want = pids.filter((n) => Number.isInteger(n) && n > 0);
       if (!want.length) return [];
       if (process.platform === 'win32') {
           const filter = want.map((n) => 'ProcessId=' + n).join(' OR ');
           const ps = 'Get-CimInstance Win32_Process -Filter "' + filter + '" | ForEach-Object { [pscustomobject]@{ pid = $_.ProcessId; name = $_.Name; cmd = $_.CommandLine } } | ConvertTo-Json -Compress';
           const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
           if (r.error || r.status !== 0 || !r.stdout || !r.stdout.trim()) return [];
           try {
               const got = JSON.parse(r.stdout);
               return (Array.isArray(got) ? got : [got]).filter(Boolean);
           } catch (e) { return []; }
       }
       const r = spawnSync('ps', ['-o', 'pid=,comm=,args=', '-p', want.join(',')], { encoding: 'utf8', timeout: 30000 });
       if (r.error || r.status !== 0) return [];
       return r.stdout.split('\n').map((l) => l.trim().match(/^(\d+)\s+(\S+)\s+(.*)$/)).filter(Boolean)
           .map((m) => ({ pid: Number(m[1]), name: path.basename(m[2]), cmd: m[3] }));
   }

   // What runs now: { procs, parents } or { error }. FANKEEL_BROWSERS_FIXTURE
   // names a JSON file of that shape, so a test stands one in for the machine.
   function sample() {
       if (process.env.FANKEEL_BROWSERS_FIXTURE) {
           try { return JSON.parse(fs.readFileSync(process.env.FANKEEL_BROWSERS_FIXTURE, 'utf8')); } catch (e) { return { error: 'fixture: ' + e.message }; }
       }
       let error = null;
       const procs = reap.processes(NAMES, (why) => { error = why; });
       if (error) return { error };
       const browserPids = new Set(procs.map((p) => p.pid));
       const outside = [...new Set(procs.filter((p) => isRoot(p) && !browserPids.has(p.ppid)).map((p) => p.ppid))];
       return { procs, parents: owners(outside) };
   }

   // One sample, appended under dir. A listing that fails is a record too.
   function record(dir, now) {
       const at = now || Date.now();
       const got = sample();
       const rec = got.error
           ? { ts: new Date(at).toISOString(), error: String(got.error) }
           : summarize(got.procs || [], got.parents || [], at);
       write(dir, rec, at);
       return rec;
   }

   // Every record at or after `since` (milliseconds), oldest first.
   function read(dir, since) {
       let files;
       try { files = fs.readdirSync(dir).filter((f) => FILE.test(f)).sort(); } catch (e) { return []; }
       const out = [];
       for (const f of files) {
           for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
               if (!line.trim()) continue;
               let r;
               try { r = JSON.parse(line); } catch (e) { continue; }
               if (r && Date.parse(r.ts) >= since) out.push(r);
           }
       }
       return out;
   }

   // One row per ten minutes, the busiest record in it; then the peak's roots.
   function table(records) {
       const good = records.filter((r) => r && !r.error && r.byTool);
       const failed = records.length - good.length;
       if (!good.length) return failed ? ['取樣失敗 ' + failed + ' 次，沒有成功的紀錄'] : [];
       const tools = [...new Set(good.flatMap((r) => Object.keys(r.byTool)))].sort();
       const buckets = new Map();
       for (const r of good) {
           const k = Math.floor(Date.parse(r.ts) / TEN);
           const cur = buckets.get(k);
           if (!cur || r.total > cur.total) buckets.set(k, r);
       }
       const two = (n) => String(n).padStart(2, '0');
       const when = (ms) => { const d = new Date(ms); return two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()); };
       const rows = [['時間', ...tools, 'total']];
       for (const k of [...buckets.keys()].sort((a, b) => a - b)) {
           const r = buckets.get(k);
           rows.push([when(k * TEN), ...tools.map((t) => (r.byTool[t] ? r.byTool[t].procs + '/' + r.byTool[t].mb + 'MB' : '-')), String(r.total)]);
       }
       const widths = rows[0].map((_, i) => Math.max(...rows.map((row) => row[i].length)));
       const lines = rows.map((row) => row.map((c, i) => c.padEnd(widths[i])).join('  ').trimEnd());
       const peak = good.reduce((a, b) => (b.total > a.total ? b : a));
       lines.push('', '峰值 ' + peak.ts + '：total ' + peak.total);
       for (const g of peak.roots || []) {
           lines.push('  ' + g.tool + '  pid ' + g.pid + '  ' + g.ageMin + ' 分  ' + g.procs + ' procs  ' + g.mb + ' MB  '
               + (g.dir || '-') + '  <- ' + (g.parent ? g.parent.name : '?'));
       }
       if (!peak.roots) lines.push('  （headless 程序未達 ' + CROWD + ' 個，這筆沒有記根程序清單）');
       if (failed) lines.push('取樣失敗 ' + failed + ' 次');
       return lines;
   }

   module.exports = { toolOf, summarize, write, record, read, table };
   ```

4. Run it and watch it pass: `node --test tests/browsers.test.js tests/reap.test.js` — 兩個檔全綠（`tests/reap.test.js` 只跑不改，證明 reap 的既有行為沒變）。

5. 交回：列出改動的三個檔與測試的 pass／fail 行；commit 由 session 做。

## Task 3: `browsers.js` 指令與 station serve 的定時取樣

**Files:**
- Modify: `scripts/browsers.js` — 新檔：`record` 與 `show [--since]`
- Modify: `scripts/station.js:1500-1560` — serve 的 listen 回呼裡加 60 秒計時器，`close()` 清掉它
- Read: `lib/localdir.js` — `localDir`、`localWhere`（Task 1 產出），不改
- Read: `lib/browsers.js` — `record`、`read`、`table`（Task 2 產出），不改
- Read: `lib/cli.js` — `parseArgsOrExit`，不改
- Read: `lib/profile.js` — 測試用 `write`、`machineFile` 設 `local.dir`，不改
- Test: `tests/browsers-cli.test.js`
- Test: `tests/station-browsers.test.js`

**Interfaces:**
- Consumes: `localDir(...sub) → string`、`localWhere(env?) → { dir, from }`（Task 1）；`record(dir, now?)`、`read(dir, since)`、`table(records) → string[]`（Task 2）；環境變數 `FANKEEL_BROWSERS_FIXTURE`（Task 2）
- Produces: 指令 `node scripts/browsers.js record`（印 `total <n> — <dir>` 或 `error: <why>`，結束碼 0）與 `node scripts/browsers.js show [--since <n>m|<n>h|<n>d]`（第一行 `紀錄位置：<dir>（來自 local.dir | Claude 設定目錄）`，預設看 24 小時，`--since` 不合格式時結束碼 2）；`serve(opts)` 多吃 `opts.browsersMs`（預設 `60e3`，`0` 關掉）

**Dispatch:** implementer, sonnet — 程式碼全在計畫裡，照抄加測試。

1. Write the failing tests. 在 `tests/browsers-cli.test.js` 寫入：

   ```js
   'use strict';
   // scripts/browsers.js: record and show, against a stand-in process table
   // (FANKEEL_BROWSERS_FIXTURE) and a scratch Claude config dir
   // (docs/90-agent/plans/2026-11-14-browser-recorder-design.md §3-§5).
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');
   const profile = require('../lib/profile.js');
   const tmp = require('./tmp.js');

   const CLI = path.join(__dirname, '..', 'scripts', 'browsers.js');
   const run = (cfg, args, fixture) => spawnSync(process.execPath, [CLI, ...args], {
       encoding: 'utf8',
       env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg, FANKEEL_BROWSERS_FIXTURE: fixture }),
   });
   const files = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.jsonl')) : []);

   function fixture(base) {
       const now = Date.now();
       const file = path.join(base, 'procs.json');
       fs.writeFileSync(file, JSON.stringify({ procs: [
           { pid: 10, ppid: 1, name: 'msedge.exe', started: now - 60000, ws: 100 * 1048576, cmd: 'msedge.exe --headless=new --user-data-dir=C:\\T\\fankeel-render-AbC123' },
           { pid: 11, ppid: 10, name: 'msedge.exe', started: now - 60000, ws: 50 * 1048576, cmd: 'msedge.exe --type=renderer' },
       ], parents: [] }));
       return file;
   }

   test('record with no local.dir writes under <config dir>/fankeel/browsers', () => {
       const base = tmp('fankeel-browsers-cli-');
       const cfg = path.join(base, 'cfg');
       const r = run(cfg, ['record'], fixture(base));
       assert.equal(r.status, 0, r.stderr);
       const dir = path.join(cfg, 'fankeel', 'browsers');
       const got = files(dir);
       assert.equal(got.length, 1);
       const rec = JSON.parse(fs.readFileSync(path.join(dir, got[0]), 'utf8').trim());
       assert.deepEqual(rec.byTool, { 'fankeel-render': { roots: 1, procs: 2, mb: 150 } });
       assert.equal(rec.total, 2);
   });

   test('record with local.dir set writes there and nothing under the config dir', () => {
       const base = tmp('fankeel-browsers-cli-');
       const cfg = path.join(base, 'cfg');
       const elsewhere = path.join(base, 'elsewhere');
       assert.equal(profile.write(profile.machineFile(cfg), 'local.dir', elsewhere).ok, true);
       const r = run(cfg, ['record'], fixture(base));
       assert.equal(r.status, 0, r.stderr);
       assert.equal(files(path.join(elsewhere, 'browsers')).length, 1);
       assert.equal(files(path.join(cfg, 'fankeel', 'browsers')).length, 0);
   });

   test('show names the place and where it came from, then the table; with no records it says why', () => {
       const base = tmp('fankeel-browsers-cli-');
       const cfg = path.join(base, 'cfg');
       const fx = fixture(base);
       const empty = run(cfg, ['show'], fx);
       assert.equal(empty.status, 0, empty.stderr);
       assert.match(empty.stdout.split('\n')[0], /紀錄位置：.*Claude 設定目錄/);
       assert.ok(empty.stdout.includes(path.join(cfg, 'fankeel', 'browsers')), empty.stdout);
       assert.match(empty.stdout, /station serve 沒在跑/);
       assert.equal(run(cfg, ['record'], fx).status, 0);
       const shown = run(cfg, ['show', '--since', '2h'], fx);
       assert.equal(shown.status, 0, shown.stderr);
       assert.match(shown.stdout, /fankeel-render/);
       assert.match(shown.stdout, /2\/150MB/);
       assert.equal(run(cfg, ['show', '--since', 'soon'], fx).status, 2);
   });
   ```

   在 `tests/station-browsers.test.js` 寫入：

   ```js
   'use strict';
   // scripts/station.js serve: one background-browser sample per timer tick, in
   // a child process, under the station's own config dir
   // (docs/90-agent/plans/2026-11-14-browser-recorder-design.md §4).
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const tmp = require('./tmp.js');
   const { serve } = require('../scripts/station.js');

   const has = (dir) => fs.existsSync(dir) && fs.readdirSync(dir).some((f) => f.endsWith('.jsonl'));

   test('serve writes a browser record under its config dir on its timer, and close() stops the timer', async () => {
       const base = tmp('fankeel-station-browsers-');
       const cfg = path.join(base, 'cfg');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       const fixture = path.join(base, 'procs.json');
       fs.writeFileSync(fixture, JSON.stringify({ procs: [], parents: [] }));
       const saved = process.env.FANKEEL_BROWSERS_FIXTURE;
       process.env.FANKEEL_BROWSERS_FIXTURE = fixture;
       const dir = path.join(cfg, 'fankeel', 'browsers');
       const s = await serve({ configDir: cfg, port: 0, idleMs: 60e3, open: false, browsersMs: 200 });
       try {
           const until = Date.now() + 15000;
           while (Date.now() < until && !has(dir)) await new Promise((r) => setTimeout(r, 100));
           assert.ok(has(dir), 'no record under ' + dir);
       } finally {
           s.close();
           if (saved === undefined) delete process.env.FANKEEL_BROWSERS_FIXTURE; else process.env.FANKEEL_BROWSERS_FIXTURE = saved;
       }
   });
   ```

2. Run them and watch them fail: `node --test tests/browsers-cli.test.js tests/station-browsers.test.js` — 前者因 `scripts/browsers.js` 不存在而非 0 結束，後者等滿 15 秒沒有紀錄。

3. Write the minimal implementation.

   新建 `scripts/browsers.js`：

   ```js
   'use strict';
   // The background-browser recorder's command line
   // (docs/90-agent/plans/2026-11-14-browser-recorder-design.md §4-§5):
   //   record              one sample, appended under localDir('browsers')
   //   show [--since 2h]   a row per ten minutes, then the peak record's roots
   // scripts/station.js serve runs `record` every 60 seconds.
   const { parseArgsOrExit } = require('../lib/cli.js');
   const { localDir, localWhere } = require('../lib/localdir.js');
   const browsers = require('../lib/browsers.js');

   const OPTIONS = { since: { type: 'string' } };
   const UNIT = { m: 60e3, h: 3600e3, d: 86400e3 };

   // `<n>m`, `<n>h` or `<n>d` in milliseconds; null for anything else.
   function sinceMs(s) {
       const m = /^(\d+)([mhd])$/.exec(String(s).trim());
       return m ? Number(m[1]) * UNIT[m[2]] : null;
   }

   function main(argv) {
       const { values, positionals } = parseArgsOrExit('browsers', argv, OPTIONS);
       const dir = localDir('browsers');
       if (positionals[0] === 'record') {
           const rec = browsers.record(dir, Date.now());
           process.stdout.write(rec.error ? 'error: ' + rec.error + '\n' : 'total ' + rec.total + ' — ' + dir + '\n');
           return 0;
       }
       if (positionals[0] === 'show') {
           const span = values.since === undefined ? UNIT.d : sinceMs(values.since);
           if (span === null) {
               process.stderr.write('browsers: --since is <n>m, <n>h or <n>d, such as 2h\n');
               return 2;
           }
           const from = localWhere().from === 'local.dir' ? 'local.dir' : 'Claude 設定目錄';
           process.stdout.write('紀錄位置：' + dir + '（來自 ' + from + '）\n');
           const lines = browsers.table(browsers.read(dir, Date.now() - span));
           if (!lines.length) {
               process.stdout.write('沒有紀錄。station serve 沒在跑就不會取樣；要手動記一筆，跑 node scripts/browsers.js record\n');
               return 0;
           }
           process.stdout.write(lines.join('\n') + '\n');
           return 0;
       }
       process.stderr.write('usage: browsers.js record | show [--since 2h]\n');
       return 2;
   }

   if (require.main === module) process.exitCode = main(process.argv.slice(2));
   ```

   在 `scripts/station.js` 的 `serve()` 裡，listen 回呼的 `if (opts.open) openInBrowser(url);`（第 1511 行）之後加：

   ```js
               // docs/90-agent/plans/2026-11-14-browser-recorder-design.md §4:
               // one background-browser sample a minute, in a child process so
               // the PowerShell listing never holds a request up, one at a time,
               // and `.unref()` for the same reason as the retry timer below.
               let sampling = false;
               const sampleBrowsers = () => {
                   if (sampling) return;
                   sampling = true;
                   const child = spawn(process.execPath, [path.join(__dirname, 'browsers.js'), 'record'],
                       { windowsHide: true, stdio: 'ignore', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: configDir }) });
                   child.on('error', () => { sampling = false; });
                   child.on('exit', () => { sampling = false; });
               };
               const browsersMs = opts.browsersMs === undefined ? 60e3 : opts.browsersMs;
               const browsersTimer = browsersMs > 0 ? setInterval(sampleBrowsers, browsersMs) : null;
               if (browsersTimer) browsersTimer.unref();
   ```

   在 `scripts/station.js` 同一個回呼裡 `close()` 的 `if (retryTimer) clearInterval(retryTimer);`（原第 1542 行）之後加：

   ```js
                       if (browsersTimer) clearInterval(browsersTimer);
   ```

4. Run them and watch them pass: `node --test tests/browsers-cli.test.js tests/station-browsers.test.js tests/station-serve.test.js` — 三個檔全綠（`tests/station-serve.test.js` 只跑不改，證明 serve 原本的開關沒變）。

5. 交回：列出改動的四個檔與測試的 pass／fail 行；commit 由 session 做。

## Coverage

| promise | task |
|---|---|
| `lib/reap.js` 的 `processes()` 多回 `ppid` 與 `ws`（working set，位元組）兩欄：PowerShell 投影加上 `ParentProcessId`、`WorkingSetSize`；非 Windows 的 `ps` 加上 `ppid=,rss=`。reap 的既有行為與預設名單不變。 | Task 2 |
| 紀錄器自己帶名單：`msedge.exe`、`chrome.exe`、`chrome-headless-shell.exe`、`obscura.exe`。 | Task 2 |
| 根程序是命令列沒有 `--type=` 的那一顆。子程序沿 `ppid` 往上找，歸到它的根；找不到根的子程序歸到 `orphan`。 | Task 2 |
| 每個根依命令列裡的 `--user-data-dir` 分類，規則照下表的順序比對，第一條吻合的算數。原因是 Edge 會自我重啟、父程序不可靠（`lib/reap.js`:2-6），所以只看命令列： | Task 2 |
| 每個根同時記下父程序的名稱與命令列前 200 字，當作 `headless-other` 歸屬的旁證。 | Task 2（記在 `roots` 清單裡，該清單只在 headless 達 40 個時寫入，照 §3 的紀錄內容） |
| 每筆紀錄是一行 JSON，寫到 `localDir('browsers')/<YYYY-MM-DD>.jsonl`，不寫進任何專案資料夾，避免觸發 NAS 同步（`docs/90-agent/todo/stall-1.md`:4）。 | Task 2（寫檔）、Task 3（位置走 `localDir`） |
| **統一位置。** 新增 `lib/localdir.js` 的 `localDir(...sub)`，它是 fankeel 寫「只屬於這台機器的資料」的唯一入口： | Task 1；`show` 第一行印位置與來源在 Task 3 |
| 每筆紀錄的內容是 `{ts, total, byTool: {<tool>: {roots, procs, mb}}}`。headless 程序總數達 40 個以上時，再加一欄 `roots: [{tool, pid, ageMin, procs, mb, dir, parent}]`，用來找元兇。 | Task 2 |
| 超過 14 天的檔案在寫入時順手刪掉。 | Task 2 |
| 取樣失敗（PowerShell 逾時或結束碼非 0）時寫一筆 `{ts, error}`，不拋例外。 | Task 2 |
| `scripts/station.js` 的 serve 每 60 秒呼叫一次取樣。取樣用非同步子程序，不擋住 serve 的請求。 | Task 3 |
| 取樣也可以手動跑一次：`node scripts/browsers.js record`。 | Task 3 |
| `node scripts/browsers.js show [--since 2h]` 印出每 10 分鐘一列的表，欄位是時間、各工具的 procs／MB、總數，最後印峰值那一筆的 `roots` 清單。 | Task 2（`table`）、Task 3（指令） |
| 沒有任何紀錄時，印出紀錄目錄的路徑，並說明 station serve 沒在跑就不會有紀錄。 | Task 3 |
| 之後若照 stall-1 的設計把計時檔、pane 檔搬出專案，也要走同一個 `localDir`，不另開位置。這一版不搬它們。 | struck — spec 自己說這一版不搬，只約束日後 |
