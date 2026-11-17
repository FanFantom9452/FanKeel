---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 — C plugin-profile Implementation Plan

**Goal:** 新增 `scripts/plugin-prune.js` 把 plugin cache 清到只剩安裝版與活 session 在用的版本，寫一頁 profile 鍵對規則對照表並用測試釘住它，並把 `stage.agents` 退回 `survey,build,verify`、把依據記在同一頁。
**Architecture:** `plugin-prune.js` 是薄腳本：安裝版讀 `<config>/plugins/installed_plugins.json`，活 session 的版本讀每個 registry root 的 `.fankeel/sessions/<id>.json` 的 `version`，活不活用 `lib/live.js` 的 `runningIds`，量不到才退回 `registry.isStale`；只刪名字是 `x.y.z` 的資料夾。對照表是 `docs/90-agent/reference/profile-keys.md`，`tests/hook-reads-profile.test.js` 檢查 `lib/profile.js` 的 `KEYS` 每個鍵都有一列、每列引用的檔真的讀那個鍵、每個「改」的判決都連到一條存在的 TODO。
**Tech Stack:** Node.js `>=22.13`（`package.json` 的 `engines`），`node:test` + `node:assert/strict`，`node:util` 的 `parseArgs`，無任何 npm 依賴。
**Spec:** [../../../.fankeel/build/task-20261117T162222/design.md](../../../.fankeel/build/task-20261117T162222/design.md)
**Planned at:** 20fa06391

索引：[2026-11-18-todo-sweep-index.md](2026-11-18-todo-sweep-index.md)，本組是 `C plugin-profile`，不等任何組（build order 第一批）。本組的規格不在 design.md 的編號段落，而在三條 TODO：`docs/90-agent/todo/plugin-1.md`、`docs/90-agent/todo/profile-5.md`、`docs/90-agent/todo/quota-4.md`。三條 TODO 都在 land 時關閉，本組不改它們。

## Global Constraints

- 來源：`.fankeel/map.md`（`generated at HEAD 20fa06391`）；專案根沒有 CLAUDE.md，慣例取自 `CONTRIBUTING.md` 與既有程式。本計畫的行號都在 `20fa06391` 讀過。
- `scripts/*.js` 是 `lib/` 之上的薄包裝；`lib/` 不得 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20-21`）。本組不改任何 `lib/` 檔。
- 每個匯出名都要有 importer，只被測試匯入也算；新檔要先 `git add`，`tests/source.test.js` 才看得到（`CONTRIBUTING.md:24`）。本組新匯出 `prune`、`installedVersions`、`liveVersions`，都由 `tests/plugin-prune.test.js` require。
- 不加依賴、不在 `hooks/` 加檔（`CONTRIBUTING.md:41`）。
- 新頁或改名的頁，`docs/README.md` 在同一個變更加索引列（`CONTRIBUTING.md:25`）；reference 頁的 frontmatter 是 `status`、`last_verified`、`source_of_truth`（照 `docs/90-agent/reference/away-stops.md:1-5`）。
- 4 格空白縮排、`'use strict';`、單引號、分號，照 `scripts/upgrade.js` 與 `tests/guard-preanswer.test.js` 現狀。
- 暫存目錄只用 `require('./tmp.js')`（`tests/tmp.js`，檔案結束時整批刪）。測試絕不碰真的 `~/.claude`：每個夾具自己造 config 目錄，腳本一律帶 `--config-dir`。
- 測試指令：implementer 只跑自己的測試檔，`node --test --require ./tests/subprocess-timeout.js tests/<file>.test.js`，不跑全套（`package.json` 的 `test` 腳本是全套，留給主對話）。
- TODO 只能用 `node scripts/todo.js new` 開（`CONTRIBUTING.md:27`）：`--title` 是 `對象｜狀態`、`--description` 是 `現在：… 缺什麼：… 不補會怎樣：…`、`ready`／`decision` 的 `--body` 要有 `完成條件：` 開頭的一行（`scripts/todo.js:91-101`）；title 與 description 裡的路徑或像檔名的鍵要包反引號（`scripts/todo.js:103-109`）。
- profile 只用 `node scripts/task.js profile set <key> <value>` 改（`scripts/task.js:1387-1400`）；`stage.agents` 的值是逗號分隔的站名，`profile.parseValue('stage.agents', 'survey,build,verify')` 回 `{ value: ['survey','build','verify'] }`（`lib/profile.js:245` `parseStageAgents`）。
- 索引的邊界段：profile-5 查出某個 hook 或規則沒讀 profile、而那個檔屬於別組（或不在任何組的 owns 裡）時，只在 `profile-keys.md` 記判決並開一條 TODO，不改那個檔。本組的 owns 沒有任何 hook 檔，所以每個「改 hook」都走這條。
- Commit 訊息照 `git log`：`feat: …`／`docs: …`／`test: …`／`chore: …`，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。升版不在本組。

## Risks

- `.fankeel/profile.json` 工作樹裡已經有兩行沒 commit 的改動（`"dispatch.workflow": true`、`"branch.limit": "3d,100"`，`git diff .fankeel/profile.json` 可見），不是本組的 — Task 2 — `profile.write`（`lib/profile.js:657-669`）讀整個檔、`Object.assign` 後整檔寫回，所以 `profile set` 不會弄丟它們；但 `git add .fankeel/profile.json`（或 `git add -u`、`git commit -a`）會把它們掃進本組的 commit。Task 2 第 3 步不用 `git add` 這個檔，而是從 `HEAD` 的版本只改 `stage.agents` 造一個 blob，用 `git update-index --cacheinfo` 放進 index；commit 前 `git diff --cached .fankeel/profile.json` 必須只有 `stage.agents` 那幾行，`git diff .fankeel/profile.json` 必須仍是那兩行。land 時的版本 commit 若用 `git add -u` 也會掃到，見 notes 檔。
- 改 `stage.agents` 時，本任務（task-20261117T162222）自己還在跑：改完之後 plan、audit 不再列在 `stage.agents`，`hooks/guard.js:336` 會擋這兩站的 fankeel-brain — Task 2 — 本組在 build 跑，plan 站已過；往後的 audit 站在主對話跑，不派 brain。第 2 步跑完 `profile show` 確認值，報告裡說這件事。
- 對照表引用的檔有一半屬別組，行號會在本次 build 裡位移（`lib/guard.js`、`scripts/commit.js` 屬 B，`lib/handoff.js` 屬 A，`scripts/task.js` 屬 D，`lib/stages.js` 屬 E，`hooks/pane-lang.ts` 屬 P1，`hooks/pane.ts` 屬 P2） — Task 3 — 頁面寫明行號讀於 `20fa06391`；測試只檢查被引用的檔仍以引號或反引號寫著那個鍵、行號不超過檔長，不釘行內容，所以別組改動不會讓它變紅，除非那個檔真的不再讀這個鍵。
- 不在 fankeel 任務裡的 Claude Code session 不寫 `.fankeel/sessions` 紀錄，它在用哪個版本 prune 看不到，那個版本的資料夾可能被刪，它的 hook 會讀不到檔 — Task 1 — 腳本把「在跑、卻沒有任何 registry 紀錄」的 session 數印成一行警告；跑之前先用 `--dry-run` 看。
- Windows 上被開著的檔讓 `fs.rmSync` 丟 `EBUSY`／`EPERM` — Task 1 — 每個資料夾各包一層 try，刪不掉的印在 `could not remove` 那行，其餘照刪，exit 仍是 0。
- 腳本自己就可能是從 cache 裡某一版跑的 — Task 1 — 自己所在的那個版本資料夾一律留下（`kept … (running this script)`）。
- 測試的「活」session 必須真的在跑，否則 `runningIds` 判它死 — Task 1 — 夾具的 `<cfg>/sessions/<n>.json` 寫 `pid: process.pid`（測試行程自己），`lib/live.js:41-49` 的 `running` 對它回 true。

## Task 1: `scripts/plugin-prune.js` 清 plugin cache 的舊版本

**Files:**
- Modify: `scripts/plugin-prune.js` — 新檔：`prune(opts)`、`installedVersions(configDir)`、`liveVersions(roots, configDir, now)` 與 CLI
- Read: `lib/live.js` — `runningIds(configDir) → Set<string> | null`（:72），以 `<configDir>/sessions/*.json` 的 `sessionId`、`pid` 判斷在跑
- Read: `lib/registry.js` — `isStale(data, now)`（:1219，讀 `data.updated`，超過 12 小時）、`readRoots(configDir)`（:165，`<config>/fankeel/roots.json` 裡記過的 registry root）、`findStateRoot(start)`（:108）、`configDirOf()`（:145）
- Read: `lib/json.js` — `readObject(file) → object | null`
- Read: `tests/tmp.js` — 測試的暫存目錄
- Test: `tests/plugin-prune.test.js`

**Interfaces:**
- Consumes: none（只用既有的 `runningIds`、`isStale`、`readRoots`、`findStateRoot`、`configDirOf`、`readObject`）
- Produces: `prune({ configDir: string, roots: string[], keep?: string, dryRun?: boolean, now?: number }) → { ok: boolean, kept: string[], removed: string[], busy: string[], text: string }`；`installedVersions(configDir: string) → string[]`；`liveVersions(roots: string[], configDir: string, now: number) → { live: Map<string, string[]>, seen: Set<string> }`（`live` 的鍵是版本、值是 session id 前 8 碼；`seen` 是所有帶版本的紀錄 id）。CLI：`node scripts/plugin-prune.js [--config-dir <dir>] [--root <dir>]... [--keep <x.y.z>] [--dry-run]`，exit 0 清了或沒得清、1 拒絕（不知道安裝版）、2 用法錯。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

誰跑它：發版流程（使用者記憶 `fankeel-release-every-change.md`）在 `claude plugin update fankeel@fankeel` 之後接著跑 `node F:/ymlab/fankeel/scripts/plugin-prune.js`。記憶檔不在 repo，由 land 的主對話補那一句（見 notes 檔）；腳本開頭的註解也寫明。

1. **Write the failing test.** 新建測試檔。

   In `tests/plugin-prune.test.js`, write:

   ```js
   'use strict';

   // plugin-1 (docs/90-agent/todo/plugin-1.md): the cache under
   // <config>/plugins/cache/fankeel/fankeel had grown to 172 version folders,
   // every one of them read by recursive greps and Defender scans. Pruning keeps
   // the installed version and every version a live session still runs from, and
   // nothing else. The live check is what these tests pin: take it away and the
   // gone session's 0.4.0 survives, or the live sessions' 0.2.0 and 0.3.0 go.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync, spawnSync } = require('node:child_process');
   const tmp = require('./tmp.js');
   const { prune, installedVersions, liveVersions } = require('../scripts/plugin-prune.js');

   const SCRIPT = path.join(__dirname, '..', 'scripts', 'plugin-prune.js');
   const LIVE_A = 'aaaaaaaa-0000-4000-8000-000000000001';
   const LIVE_B = 'bbbbbbbb-0000-4000-8000-000000000002';
   const GONE = 'cccccccc-0000-4000-8000-000000000003';
   const VERSIONS = ['0.1.0', '0.2.0', '0.3.0', '0.4.0', '0.5.0'];

   // Five version folders: 0.5.0 installed, 0.2.0 and 0.3.0 run by live
   // sessions, 0.4.0 by a session whose process is gone, 0.1.0 by nobody.
   function machine() {
       const cfg = tmp('fankeel-prune-cfg-');
       const root = tmp('fankeel-prune-root-');
       const cache = path.join(cfg, 'plugins', 'cache', 'fankeel', 'fankeel');
       for (const v of VERSIONS) {
           fs.mkdirSync(path.join(cache, v, 'hooks'), { recursive: true });
           fs.writeFileSync(path.join(cache, v, 'package.json'), JSON.stringify({ version: v }) + '\n');
       }
       fs.mkdirSync(path.join(cache, 'not-a-version'), { recursive: true });
       fs.writeFileSync(path.join(cfg, 'plugins', 'installed_plugins.json'), JSON.stringify({
           version: 2,
           plugins: { 'fankeel@fankeel': [{ scope: 'user', installPath: path.join(cache, '0.5.0'), version: '0.5.0' }] },
       }) + '\n');
       // Claude Code's own liveness files; this test's process is the running pid.
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       fs.writeFileSync(path.join(cfg, 'sessions', '101.json'), JSON.stringify({ sessionId: LIVE_A, pid: process.pid }) + '\n');
       fs.writeFileSync(path.join(cfg, 'sessions', '102.json'), JSON.stringify({ sessionId: LIVE_B, pid: process.pid }) + '\n');
       const sessions = path.join(root, '.fankeel', 'sessions');
       fs.mkdirSync(sessions, { recursive: true });
       const now = new Date().toISOString();
       for (const [id, version] of [[LIVE_A, '0.2.0'], [LIVE_B, '0.3.0'], [GONE, '0.4.0']]) {
           fs.writeFileSync(path.join(sessions, id + '.json'), JSON.stringify({
               task: 't', stage: 'build', active: true, version, configDir: cfg, started: now, updated: now,
           }) + '\n');
       }
       return { cfg, root, cache };
   }

   const left = (cache) => fs.readdirSync(cache).sort();

   test('keeps the installed version and the two live sessions\' versions, removes the rest', () => {
       const { cfg, root, cache } = machine();
       const out = prune({ configDir: cfg, roots: [root] });
       assert.equal(out.ok, true);
       assert.deepEqual(left(cache), ['0.2.0', '0.3.0', '0.5.0', 'not-a-version']);
       assert.deepEqual(out.removed, ['0.1.0', '0.4.0']);
       assert.deepEqual(out.kept, ['0.2.0', '0.3.0', '0.5.0']);
       assert.match(out.text, /0\.2\.0 \(live: aaaaaaaa\)/);
       assert.match(out.text, /0\.5\.0 \(installed\)/);
   });

   test('a session whose process is gone does not keep its version, however fresh its entry', () => {
       const { cfg, root } = machine();
       const { live, seen } = liveVersions([root], cfg, Date.now());
       assert.deepEqual([...live.keys()].sort(), ['0.2.0', '0.3.0']);
       assert.deepEqual(live.get('0.2.0'), ['aaaaaaaa']);
       assert.equal(seen.size, 3);
   });

   test('where the liveness scan cannot be read, an entry that is not stale keeps its version', () => {
       const { cfg, root, cache } = machine();
       const elsewhere = tmp('fankeel-prune-other-cfg-');
       const sessions = path.join(root, '.fankeel', 'sessions');
       const old = new Date(Date.now() - 13 * 60 * 60 * 1000).toISOString();
       fs.writeFileSync(path.join(sessions, 'dddddddd-0000-4000-8000-000000000004.json'), JSON.stringify({
           task: 't', active: true, version: '0.1.0', configDir: elsewhere, updated: new Date().toISOString(),
       }) + '\n');
       fs.writeFileSync(path.join(sessions, 'eeeeeeee-0000-4000-8000-000000000005.json'), JSON.stringify({
           task: 't', active: true, version: '0.4.0', configDir: elsewhere, updated: old,
       }) + '\n');
       prune({ configDir: cfg, roots: [root] });
       assert.deepEqual(left(cache), ['0.1.0', '0.2.0', '0.3.0', '0.5.0', 'not-a-version']);
   });

   test('--dry-run removes nothing and says what it would remove', () => {
       const { cfg, root, cache } = machine();
       const out = prune({ configDir: cfg, roots: [root], dryRun: true });
       assert.deepEqual(left(cache), VERSIONS.concat('not-a-version'));
       assert.match(out.text, /would remove 2 — 0\.1\.0, 0\.4\.0/);
   });

   test('with no installed version and no --keep it refuses and removes nothing', () => {
       const { cfg, root, cache } = machine();
       fs.rmSync(path.join(cfg, 'plugins', 'installed_plugins.json'));
       assert.deepEqual(installedVersions(cfg), []);
       const out = prune({ configDir: cfg, roots: [root] });
       assert.equal(out.ok, false);
       assert.deepEqual(left(cache), VERSIONS.concat('not-a-version'));
       const kept = prune({ configDir: cfg, roots: [root], keep: '0.1.0' });
       assert.equal(kept.ok, true);
       assert.deepEqual(left(cache), ['0.1.0', '0.2.0', '0.3.0', 'not-a-version']);
   });

   test('the CLI prunes with --config-dir and --root, and a bad flag exits 2', () => {
       const { cfg, root, cache } = machine();
       const out = execFileSync(process.execPath, [SCRIPT, '--config-dir', cfg, '--root', root], { encoding: 'utf8' });
       assert.match(out, /removed 2 — 0\.1\.0, 0\.4\.0/);
       assert.deepEqual(left(cache), ['0.2.0', '0.3.0', '0.5.0', 'not-a-version']);
       const bad = spawnSync(process.execPath, [SCRIPT, '--bogus'], { encoding: 'utf8' });
       assert.equal(bad.status, 2);
       assert.match(bad.stderr, /usage: plugin-prune\.js/);
   });
   ```

2. **Run it and watch it fail.**

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/plugin-prune.test.js
   ```

   預期：`Cannot find module '../scripts/plugin-prune.js'`。

3. **Write the minimal implementation.**

   In `scripts/plugin-prune.js`, write:

   ```js
   #!/usr/bin/env node
   'use strict';

   // plugin-1 (docs/90-agent/todo/plugin-1.md): Claude Code keeps every fankeel
   // version it ever installed under <config>/plugins/cache/fankeel/fankeel/<x.y.z>,
   // and 172 of them were read by every recursive grep and every Defender scan
   // (docs/90-agent/judgements/2026-11-17-suite-speed-runtime.md). This removes
   // every version folder but the installed one and the ones a live session still
   // runs from: a session loads its hooks from the version it started under, and
   // its .fankeel/sessions entry records that version as `version`.
   //
   //   node plugin-prune.js [--config-dir <dir>] [--root <registry root>]... [--keep <x.y.z>] [--dry-run]
   //
   // Run by the release flow right after `claude plugin update fankeel@fankeel`.
   // Without --root it reads every registry root <config>/fankeel/roots.json
   // remembers, and the one above the working directory.
   // Exit 0 when it pruned or had nothing to prune, 1 when it refused (no
   // installed version known and no --keep), 2 on a usage error.

   const fs = require('node:fs');
   const path = require('node:path');
   const { parseArgs } = require('node:util');

   const registry = require('../lib/registry.js');
   const { runningIds } = require('../lib/live.js');
   const { readObject } = require('../lib/json.js');

   const PLUGIN_KEY = 'fankeel@fankeel';
   const VERSION = /^\d+\.\d+\.\d+$/;
   const SELF = path.resolve(__dirname, '..');
   const USAGE = 'usage: plugin-prune.js [--config-dir <dir>] [--root <registry root>]... [--keep <x.y.z>] [--dry-run]';

   function cacheDir(configDir) {
       return path.join(configDir, 'plugins', 'cache', 'fankeel', 'fankeel');
   }

   function byVersion(a, b) {
       const x = a.split('.').map(Number);
       const y = b.split('.').map(Number);
       return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
   }

   // The versions Claude Code says are installed, from its own record.
   function installedVersions(configDir) {
       const file = readObject(path.join(configDir, 'plugins', 'installed_plugins.json'));
       const rows = file && file.plugins && Array.isArray(file.plugins[PLUGIN_KEY]) ? file.plugins[PLUGIN_KEY] : [];
       return rows.map((r) => (r && typeof r.version === 'string' ? r.version : '')).filter((v) => VERSION.test(v));
   }

   // A session is live when its id is in the running scan of the config dir it
   // runs under. Where that scan cannot be read at all, an entry that is not
   // stale counts as live: the doubt keeps the folder, the way lib/live.js
   // isLive keeps a claim.
   function liveVersions(roots, configDir, now) {
       const scans = new Map();
       const scan = (dir) => {
           if (!scans.has(dir)) scans.set(dir, runningIds(dir));
           return scans.get(dir);
       };
       const live = new Map();
       const seen = new Set();
       for (const root of roots) {
           const dir = path.join(root, '.fankeel', 'sessions');
           let names;
           try {
               names = fs.readdirSync(dir);
           } catch (e) {
               continue;
           }
           for (const name of names) {
               if (!name.endsWith('.json')) continue;
               const data = readObject(path.join(dir, name));
               if (!data || typeof data.version !== 'string' || !VERSION.test(data.version)) continue;
               const id = name.slice(0, -'.json'.length);
               seen.add(id);
               const theirs = typeof data.configDir === 'string' && data.configDir ? data.configDir : configDir;
               const ids = scan(theirs);
               const alive = ids ? ids.has(id) : !registry.isStale(data, now);
               if (!alive) continue;
               if (!live.has(data.version)) live.set(data.version, []);
               live.get(data.version).push(id.slice(0, 8));
           }
       }
       return { live, seen };
   }

   function prune(opts) {
       const configDir = opts.configDir;
       const now = opts.now === undefined ? Date.now() : opts.now;
       const installed = opts.keep ? [opts.keep] : installedVersions(configDir);
       if (!installed.length) {
           return {
               ok: false, kept: [], removed: [], busy: [],
               text: 'plugin-prune: no installed fankeel version in ' + path.join(configDir, 'plugins', 'installed_plugins.json')
                   + ' and no --keep — nothing removed',
           };
       }
       const dir = cacheDir(configDir);
       let names;
       try {
           names = fs.readdirSync(dir, { withFileTypes: true })
               .filter((d) => d.isDirectory() && VERSION.test(d.name)).map((d) => d.name).sort(byVersion);
       } catch (e) {
           return { ok: true, kept: [], removed: [], busy: [], text: 'plugin-prune: no cache at ' + dir + ' — nothing to remove' };
       }
       const { live, seen } = liveVersions(opts.roots, configDir, now);
       const kept = [];
       const why = [];
       const removed = [];
       const busy = [];
       for (const v of names) {
           const full = path.join(dir, v);
           let reason = null;
           if (installed.includes(v)) reason = 'installed';
           else if (live.has(v)) reason = 'live: ' + live.get(v).join(', ');
           else if (path.resolve(full) === SELF) reason = 'running this script';
           if (reason) {
               kept.push(v);
               why.push(v + ' (' + reason + ')');
               continue;
           }
           if (opts.dryRun) {
               removed.push(v);
               continue;
           }
           try {
               fs.rmSync(full, { recursive: true, force: true });
               removed.push(v);
           } catch (e) {
               busy.push(v + ' (' + ((e && e.code) || 'error') + ')');
           }
       }
       const lines = [
           'plugin-prune: kept ' + (why.join(', ') || 'none'),
           'plugin-prune: ' + (opts.dryRun ? 'would remove ' : 'removed ') + removed.length + (removed.length ? ' — ' + removed.join(', ') : ''),
       ];
       if (busy.length) lines.push('plugin-prune: could not remove ' + busy.join(', '));
       const running = runningIds(configDir);
       const unknown = running ? [...running].filter((id) => !seen.has(id)).length : 0;
       if (unknown) {
           lines.push('plugin-prune: ' + unknown + ' running session(s) have no fankeel entry; the version each runs is unknown, so run --dry-run first if one may be on a removed version');
       }
       return { ok: true, kept, removed, busy, text: lines.join('\n') };
   }

   function main(argv) {
       let parsed;
       try {
           parsed = parseArgs({
               args: argv,
               options: {
                   'config-dir': { type: 'string' },
                   root: { type: 'string', multiple: true },
                   keep: { type: 'string' },
                   'dry-run': { type: 'boolean' },
               },
               strict: true,
               allowPositionals: false,
           });
       } catch (e) {
           return { code: 2, text: USAGE };
       }
       const v = parsed.values;
       if (v.keep !== undefined && !VERSION.test(v.keep)) return { code: 2, text: USAGE };
       const configDir = v['config-dir'] || registry.configDirOf();
       if (!configDir) return { code: 2, text: 'plugin-prune: no config directory — pass --config-dir' };
       let roots = (v.root || []).map((r) => path.resolve(r));
       if (!roots.length) {
           const here = registry.findStateRoot(process.cwd());
           roots = [...new Set(Object.keys(registry.readRoots(configDir)).concat(here ? [here] : []))];
       }
       const out = prune({ configDir, roots, keep: v.keep, dryRun: Boolean(v['dry-run']) });
       return { code: out.ok ? 0 : 1, text: out.text };
   }

   if (require.main === module) {
       const r = main(process.argv.slice(2));
       (r.code === 0 ? process.stdout : process.stderr).write(r.text + '\n');
       process.exitCode = r.code;
   }

   module.exports = { prune, installedVersions, liveVersions };
   ```

4. **Run it and watch it pass.**

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/plugin-prune.test.js
   ```

   預期 6 個 test 全綠。再看一次真機器上會刪什麼（只看、不刪）：

   ```sh
   node scripts/plugin-prune.js --dry-run
   ```

   預期第一行列出 `(installed)` 的 `0.238.2` 與每個 `(live: …)` 版本；把輸出貼進報告，不要拿掉 `--dry-run`。

5. **Commit.**

   ```sh
   git add scripts/plugin-prune.js tests/plugin-prune.test.js
   git commit -m "feat(plugin): plugin-prune.js keeps the installed and live-session versions only" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Task 2: 開 profile-6、profile-7 兩條 TODO，`stage.agents` 退回 survey、build、verify

**Files:**
- Modify: `docs/90-agent/todo/profile-6.md` — 新 TODO entry，第 1 步用 `node scripts/todo.js new --id profile-6` 建，不手寫
- Modify: `docs/90-agent/todo/profile-7.md` — 新 TODO entry，第 1 步用 `node scripts/todo.js new --id profile-7` 建，不手寫
- Modify: `.fankeel/profile.json` — 只改 `stage.agents`，經 `task.js profile set`；工作樹另外兩行不動、不進 commit
- Read: `scripts/todo.js` — `new` 的旗標與檢查（:84-123）
- Read: `scripts/task.js` — `profile set`（:1387-1431）；屬 D 組，本組只以子行程跑它（索引 `## 共用介面` 的 `scripts/task.js` 列）
- Read: `lib/guard.js` — `landAllows`（:985-994）對 `push` 回空、`stopLayer` 的 push 分支（:1064-1068），profile-6 的證據；行號讀於 `20fa06391`，B 組先落地時以落地後的檔為準（索引 `## 共用介面` 的 `lib/guard.js` 列），第 1 步開頭重查
- Read: `skills/fankeel-design/SKILL.md` — :144 那句 the injected mockup rule names them all，profile-7 的證據
- Read: `lib/profile.js` — `parseStageAgents`（:245）、`write`（:657-669）

**Interfaces:**
- Consumes: none
- Produces: TODO `profile-6`（decision）與 `profile-7`（ready），在 `docs/90-agent/todo/<id>.md`；`todo.js` 改派別的號碼時報告裡寫出實際 id。`.fankeel/profile.json` 的 `stage.agents` 為 `["survey","build","verify"]`。

**Dispatch:** implementer, sonnet — the plan carries every command; no code to write, transcription only.

1. **先重查 `lib/guard.js` 的行號，再開兩條 TODO**（判決連結要指到它們）。B 組改 `lib/guard.js`（新增 `recursiveSearchReason`），它若比本組先落地，`land.integration`、`land.push`、`landAllows` 的行號會位移；索引說以落地後的檔為準。

   ```sh
   git log --oneline 20fa06391..HEAD -- lib/guard.js
   grep -n "values\['land.integration'\] !== 'merge'\|const push = values\['land.push'\]\|^function landAllows\|if (kind !== 'delete') return\|no profile key lets a push" lib/guard.js
   ```

   預期（B 未落地）：`git log` 沒有輸出，`grep` 印 `985:`、`987:`（`land.integration`）、`989:`、`1065:`（`land.push`）、`1067:`，照下面寫。`git log` 有輸出時，用 `grep` 印的號碼替換 profile-6 `--body` 的「約 989 行」「約 1067 行」（`if (kind !== 'delete') return []` 那行、`no profile key lets a push` 那行）；頁面的行號由 Task 3 第 3 步自己重查。

   接著開兩條 TODO。兩支 hook／規則檔都不在本組 owns 裡（`lib/guard.js` 屬 B，`skills/fankeel-design/SKILL.md` 不在任何組），照索引邊界段只記判決、開 TODO。兩個 id 用 `--id` 固定，頁面連結才對得上；若 `todo.js` 說 id 已存在，改用它印出的下一個號碼，並在報告裡寫出新 id，Task 3 頁面裡對應的 `profile-6`／`profile-7` 跟著換。

   ```sh
   node scripts/todo.js new --id profile-6 --label profile --state decision \
     --title "profile｜交棒後 \`land.push\` 為 true 仍擋 push" \
     --description "現在：交棒或 task.js away 之後，guard 對 push 一律擋下，profile 的 \`land.push\` 為 true 也一樣，deny 說 no profile key lets a push run after the handover。 缺什麼：使用者判定 \`land.push\` 為 true 時 land 站自己的 push 放不放行，放行就改 \`lib/guard.js\` 的 landAllows。 不補會怎樣：profile 說要 push，交棒後的 land 仍停下排隊，profile 被 hook 預設蓋掉，「profile 高於 hook 預設」守不住。" \
     --link lib/guard.js \
     --body "來源：profile-5 的鍵對規則對照表（docs/90-agent/reference/profile-keys.md 的 land.push 列，2026-11-18 TODO 全表盤點）。證據：lib/guard.js 的 landAllows 對 kind push 回空陣列（約 989 行），stopLayer 在 land.push 不是 false 時印 Stopped by the handover: no profile key lets a push run after the handover（約 1067 行）。lib/guard.js 這次屬 B 組，所以 profile-5 只記判決、不改檔。
   要做成：使用者決定 land.push 為 true 時，交棒後 land 站自己的 push 放不放行；放行就在 landAllows 加 push 一支，只認推目前分支到它的上游。
   完成條件：tests/hook-reads-profile.test.js 多一條測試：land.push 為 true、stage 為 land、交棒後，preanswerHit 對 git push 回 null，land.push 為 false 時仍回 push；或使用者判維持現況，profile-keys.md 的 land.push 列改成一致並寫明理由。"

   node scripts/todo.js new --id profile-7 --label profile --state ready \
     --title "design｜\`design.skill\` 沒有程式注入" \
     --description "現在：\`skills/fankeel-design/SKILL.md\` 說 mockup 規則會列出 \`design.skill\` 的每一項，但 lib、hooks、scripts 沒有任何程式讀 \`design.skill\`。 缺什麼：把那句改成照實說：design 站自己從 task.js profile show 讀 \`design.skill\`。 不補會怎樣：使用者設了 \`design.skill\`，design 站等一句永遠不會注入的規則，設定被默默忽略。" \
     --link skills/fankeel-design/SKILL.md \
     --body "來源：profile-5 的鍵對規則對照表（docs/90-agent/reference/profile-keys.md 的 design.skill 列，2026-11-18 TODO 全表盤點）。證據：以引號包住的 design.skill 在 lib、hooks、scripts 掃不到任何一行；lib/stages.js 的 design.mockup 規則（約 269、626 行）也沒提到它。判決是改規則：skill 文字照實說怎麼讀，而不是新增一條注入。
   要做成：skills/fankeel-design/SKILL.md 約 144 行 the injected mockup rule names them all 改成 read design.skill from task.js profile show and load every entry。
   完成條件：那句不再說 injected、改說從 task.js profile show 讀；profile-keys.md 的 design.skill 列判決改成一致，tests/hook-reads-profile.test.js 仍綠。"
   ```

   預期每支各印一行建好的 entry；`todo.js` 拒絕時照它印的理由修 title／description 再跑。

2. **改 profile，確認值。**

   ```sh
   git diff .fankeel/profile.json
   node scripts/task.js profile set stage.agents survey,build,verify
   node scripts/task.js profile show
   git diff .fankeel/profile.json
   ```

   預期：第一個 diff 只有 `dispatch.workflow`、`branch.limit` 兩行；`profile set` 印 `fankeel — profile: stage.agents = survey,build,verify  → …profile.json`；`profile show` 的 `stage.agents` 行是 `survey,build,verify` 與 `project`；第二個 diff 多了 `stage.agents` 的變更，那兩行還在。

3. **Commit — 不掃進工作樹裡別人的兩行。** `.fankeel/profile.json` 不用 `git add`：從 `HEAD` 的版本只改 `stage.agents`，造成 blob 放進 index。

   ```sh
   mkdir -p .fankeel/build/task-20261117T162222/scratch
   git show HEAD:.fankeel/profile.json | node -e "let s='';process.stdin.on('data',(d)=>{s+=d}).on('end',()=>{const j=JSON.parse(s);j['stage.agents']=['survey','build','verify'];process.stdout.write(JSON.stringify(j,null,2)+'\n')})" > .fankeel/build/task-20261117T162222/scratch/profile-staged.json
   git update-index --cacheinfo 100644,$(git hash-object -w .fankeel/build/task-20261117T162222/scratch/profile-staged.json),.fankeel/profile.json
   git diff --cached .fankeel/profile.json
   git diff .fankeel/profile.json
   git add docs/90-agent/todo/profile-6.md docs/90-agent/todo/profile-7.md
   git commit -m "docs(profile): open profile-6 and profile-7, stage.agents back to survey,build,verify" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

   這一步寫一個暫存檔 `.fankeel/build/task-20261117T162222/scratch/profile-staged.json`（`HEAD` 的 profile 只改 `stage.agents`），只給 `git hash-object` 用，不 commit，留在 scratch。

   預期：`git diff --cached` 只有 `stage.agents` 陣列那幾行；`git diff`（工作樹對 index）只剩 `dispatch.workflow`、`branch.limit` 兩行。任一不符就停下，不 commit，回報看到的 diff。

## Task 3: profile 鍵對規則對照表

**Files:**
- Modify: `docs/90-agent/reference/profile-keys.md` — 新頁：55 個鍵各一列（讀它的檔:行、影響、判決），加 `stage.agents` 改值一節
- Modify: `docs/README.md` — :43（`enforcement.md` 那列）之後加一列指向新頁
- Read: `lib/profile.js` — `KEYS`（:21-）的鍵名清單；`read(projectRoot, configDir)`（:618）
- Read: `lib/guard.js` — 頁面引用的 `:987`、`:1065`；B 組先落地時以落地後的檔為準，第 3 步開頭重查
- Read: `docs/90-agent/todo/quota-4.md` — :14 的 2026-11-17 量測，`stage.agents` 一節的依據
- Read: `docs/90-agent/todo/profile-6.md`、`docs/90-agent/todo/profile-7.md` — Task 2 建的，判決連結指向它們
- Read: `scripts/todo-check.js` — 第 5 步跑它，不改
- Read: `lib/*.js` — 頁面引用與測試讀的 lib 檔（`lib/stages.js`、`lib/render.js`、`lib/guard.js`、`lib/badge.js`、`lib/station.js`、`lib/mobile.js`、`lib/localdir.js`、`lib/onboard.js`、`lib/prose.js`、`lib/gatereport.js`、`lib/schema-redline.js`），不改
- Read: `hooks/*.js`、`hooks/*.ts` — 頁面引用的 hook（`hooks/gate.js`、`hooks/guard.js`、`hooks/dispatch-gate.js`、`hooks/stop.js`、`hooks/resume.js`、`hooks/compact.ts`、`hooks/pane-lang.ts`、`hooks/pane.ts`），不改
- Read: `scripts/*.js` — 頁面引用的腳本（`scripts/task.js`、`scripts/station.js`、`scripts/phone.js`、`scripts/commit.js`、`scripts/lenses.js`、`scripts/weekly.js`），不改
- Read: `skills/fankeel-build/SKILL.md`、`skills/fankeel-ask/SKILL.md`、`skills/fankeel-design/SKILL.md`、`agents/fankeel-reviewer.md` — 頁面引用的 skill 與 agent 文字，不改
- Read: `tests/guard-preanswer.test.js` — 頁面 `land.integration` 列引用 `:279`，不改
- Test: `tests/hook-reads-profile.test.js`

**Interfaces:**
- Consumes: Task 2 的 TODO id `profile-6`、`profile-7`（測試檢查判決連結的檔在磁碟上）
- Produces: `docs/90-agent/reference/profile-keys.md` 的表格格式：每列 `` | `<key>` | <引用> | <影響> | <判決> | ``，引用是一個以上的 `` `path:line` ``；判決以 `一致`、`改 hook` 或 `改規則` 開頭，後兩種帶 `[<id>](../todo/<id>.md)` 連結。本組之外沒有人讀它。

**Dispatch:** implementer, sonnet — the plan carries the page and the test; transcription plus tests.

1. **Write the failing test.**

   In `tests/hook-reads-profile.test.js`, write:

   ```js
   'use strict';

   // profile-5 (docs/90-agent/todo/profile-5.md): docs/90-agent/reference/profile-keys.md
   // is the table of every profile key, the files that read it, what it changes,
   // and a ruling where a hook or a rule does not follow it. These tests keep it
   // from rotting: a key added to KEYS without a row fails, a row whose cited file
   // no longer reads its key fails, and a ruling that is not 一致 has to name a
   // TODO entry that is still on disk.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { KEYS } = require('../lib/profile.js');

   const ROOT = path.join(__dirname, '..');
   const PAGE = path.join(ROOT, 'docs', '90-agent', 'reference', 'profile-keys.md');
   const TODO = path.join(ROOT, 'docs', '90-agent', 'todo');
   // Keys a reader builds from a prefix: lib/stages.js brainModel reads
   // 'stage.model.' + stage, lib/render.js reads 'prompt.' + name.
   const COMPUTED = ['stage.model.', 'prompt.'];
   const CITE = /`([\w./-]+\.(?:js|ts|md)):(\d+)`/g;

   const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

   function rows() {
       const out = new Map();
       for (const line of fs.readFileSync(PAGE, 'utf8').split(/\r?\n/)) {
           const m = /^\| `([^`]+)` \|(.*)\|\s*$/.exec(line);
           if (!m) continue;
           out.set(m[1], m[2].split('|').map((s) => s.trim()));
       }
       return out;
   }

   function needle(key) {
       const prefix = COMPUTED.find((p) => key.startsWith(p));
       return prefix
           ? new RegExp('[\'"`]' + esc(prefix) + '[\'"`]')
           : new RegExp('[\'"`]' + esc(key) + '[\'"`=]');
   }

   test('every key in lib/profile.js KEYS has one row, and every row is a key', () => {
       const table = rows();
       for (const key of Object.keys(KEYS)) assert.ok(table.has(key), key + ' has no row in profile-keys.md');
       for (const key of table.keys()) assert.ok(Object.prototype.hasOwnProperty.call(KEYS, key), key + ' is a row but not a key');
       assert.equal(table.size, Object.keys(KEYS).length);
   });

   test('every file a row cites still names its key, and the cited line is inside the file', () => {
       for (const [key, cells] of rows()) {
           const cites = [...cells[0].matchAll(CITE)];
           assert.ok(cites.length, key + ': no `path:line` in the reader cell');
           for (const [, rel, line] of cites) {
               const file = path.join(ROOT, rel);
               assert.ok(fs.existsSync(file), key + ': ' + rel + ' is gone');
               const text = fs.readFileSync(file, 'utf8');
               assert.ok(Number(line) <= text.split(/\r?\n/).length, key + ': ' + rel + ':' + line + ' is past the end of the file');
               assert.match(text, needle(key), key + ': ' + rel + ' no longer names the key');
           }
       }
   });

   test('a ruling that is not 一致 links a TODO entry that is on disk', () => {
       let open = 0;
       for (const [key, cells] of rows()) {
           const ruling = cells[2];
           assert.match(ruling, /^(一致|改 hook|改規則)/, key + ': ruling must open with 一致, 改 hook or 改規則');
           if (ruling.startsWith('一致')) continue;
           open += 1;
           const link = /\]\(\.\.\/todo\/([\w-]+)\.md\)/.exec(ruling);
           assert.ok(link, key + ': a 改 ruling links ../todo/<id>.md');
           assert.ok(fs.existsSync(path.join(TODO, link[1] + '.md')), key + ': ' + link[1] + ' is not on disk');
       }
       assert.ok(open >= 1, 'the 2026-11-18 survey found two; a page with none was rewritten without them');
   });

   test('the stage.agents section names the value it set and the measurement it rests on', () => {
       const text = fs.readFileSync(PAGE, 'utf8');
       const at = text.indexOf('## 2026-11-18：`stage.agents`');
       assert.ok(at >= 0, 'no stage.agents section');
       const section = text.slice(at);
       assert.match(section, /`survey,build,verify`/);
       assert.match(section, /\$6\.26/);
       assert.match(section, /quota-4/);
   });
   ```

2. **Run it and watch it fail.**

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/hook-reads-profile.test.js
   ```

   預期：`ENOENT` 讀不到 `profile-keys.md`。

3. **Write the page.**

   先對 `lib/guard.js` 的行號：B 組若已落地，行號以落地後的檔為準（索引 `## 共用介面` 的 `lib/guard.js` 列）。

   ```sh
   git log --oneline 20fa06391..HEAD -- lib/guard.js
   grep -n "values\['land.integration'\] !== 'merge'\|const push = values\['land.push'\]" lib/guard.js
   ```

   預期（B 未落地）：`git log` 沒有輸出，`grep` 印 `987:` 與 `1065:`，照下面寫。`git log` 有輸出時，把下面頁面的 `lib/guard.js:987`、`lib/guard.js:1065` 換成 `grep` 印的號碼，並把「行號讀於 `20fa06391`。」改成「行號讀於 `20fa06391`，`lib/guard.js` 的讀於 `<git log 第一行的 hash>`。」。

   In `docs/90-agent/reference/profile-keys.md`, write:

   ```md
   ---
   status: current
   last_verified: 2026-11-18
   source_of_truth: lib/profile.js
   ---

   # profile 鍵對規則對照表

   `lib/profile.js` 的 `KEYS` 每一個鍵一列：哪個檔讀它、它改變哪條 stage 規則、哪個 hook 的行為或哪段注入文字，以及 hook 或規則沒照它走的地方怎麼判。順序是「人當下的話 > profile > 交棒預答 > hook 預設」，判決就是看這個順序有沒有被打破。

   行號讀於 `20fa06391`。`tests/hook-reads-profile.test.js` 檢查每個鍵都有一列、每列引用的檔仍寫著那個鍵、每個「改」的判決連到一條還在的 TODO；行號隨程式位移不會讓它變紅，檔不再讀這個鍵才會。

   判決三種：**一致**，讀它的程式照值行事，或這個鍵只該由 skill 文字讀（`task.js profile show`），沒有 hook 該讀它；**改 hook**，hook 沒讀或蓋掉了 profile；**改規則**，規則文字說的和程式做的不同。兩種「改」都在別組或別處的檔，所以這頁只記判決，修法在連結的 TODO。

   | key | 讀它的檔:行 | 影響的規則、hook 或注入文字 | 判決 |
   |---|---|---|---|
   | `land.integration` | `lib/guard.js:987`、`lib/stages.js:678` | 交棒後 land 放行 `land.js merge`、`git merge main` 與自己的 `land.js clean`（`landAllows`）；land 規則的整合句 | 一致（`tests/guard-preanswer.test.js:279` 證明） |
   | `land.push` | `lib/guard.js:1065`、`scripts/task.js:1967` | 交棒後 push 的 deny 文字；land 的推送問題 | 改 hook：值為 true 時交棒後的 push 仍被擋（`landAllows` 對 push 回空），profile 被 hook 預設蓋掉；`lib/guard.js` 屬 B 組，見 [profile-6](../todo/profile-6.md) |
   | `land.archivePlan` | `lib/stages.js:418`、`lib/stages.js:420` | land 規則三選一的封存句 | 一致 |
   | `branch.limit` | `hooks/gate.js:540`、`lib/stages.js:162` | land gate 問要不要推所有遠端 | 一致 |
   | `branch.theme` | `hooks/gate.js:541`、`scripts/task.js:733` | 主題線起跑不問切回，land 到期才問推送 | 一致 |
   | `class.default` | `scripts/task.js:633` | `task.js start` 沒給類別時用的類別 | 一致 |
   | `guard` | `scripts/task.js:700`、`lib/badge.js:76` | 別的 session 佔檔時 ask、deny 或 off；`task.js start` 把值抄進紀錄，hook 經 `guardMode` 讀紀錄 | 一致：任務中途改 profile 要下個任務才生效，這是起跑時抄值的設計 |
   | `dispatch.floor` | `lib/stages.js:293` | plan 規則的 Dispatch 下限 | 一致 |
   | `dispatch.inflight` | `hooks/dispatch-gate.js:185`、`lib/render.js:747` | 同一回應派 Agent 超過上限先問；注入的上限句 | 一致 |
   | `dispatch.workflow` | `lib/render.js:686`、`lib/render.js:1007` | 站 agent 與判官的 brief 改寫 Workflow 扇出 | 一致：只影響注入文字，沒有 hook 該讀它 |
   | `judge.model` | `skills/fankeel-ask/SKILL.md:74` | 判官派工的模型 | 一致：skill 文字讀 `task.js profile show` |
   | `design.mockup` | `lib/stages.js:269`、`lib/stages.js:626` | design 規則的 mockup 句 | 一致 |
   | `design.skill` | `skills/fankeel-design/SKILL.md:144` | mockup 要載入的 design skill | 改規則：skill 說注入的 mockup 規則會列出它們，但 `lib/`、`hooks/`、`scripts/` 沒有程式讀這個鍵；見 [profile-7](../todo/profile-7.md) |
   | `station.hide` | `lib/station.js:922`、`scripts/station.js:1671` | 監控站與手機不列這個專案 | 一致 |
   | `gate.station` | `hooks/gate.js:148` | gate 發出後等監控站作答幾秒 | 一致 |
   | `phone.hold` | `hooks/stop.js:46` | Stop hook 等手機下一句的秒數 | 一致 |
   | `station.link` | `lib/stages.js:839` | 主控只印交接路徑與 `page:` 行 | 一致 |
   | `station.remote` | `scripts/station.js:1033`、`scripts/phone.js:37` | `tailscale serve` 開不開 | 一致（只讀機器層） |
   | `station.accounts` | `lib/mobile.js:227` | 每個帳號顯示的名稱 | 一致（只讀機器層） |
   | `station.configDirs` | `lib/station.js:589` | 監控站另外掃的設定目錄 | 一致（只讀機器層） |
   | `local.dir` | `lib/localdir.js:16` | 只屬於這台機器的資料夾 | 一致（只讀機器層） |
   | `gate.away` | `hooks/gate.js:445` | context 超過 200k 時 gate 的提示或多問一題 | 一致 |
   | `compact.at` | `hooks/compact.ts:79`、`lib/render.js:118` | 主對話自動壓縮的門檻 | 一致 |
   | `stage.agents` | `hooks/guard.js:336`、`hooks/gate.js:72`、`lib/stages.js:883` | 哪幾站派 fankeel-brain；沒列的站 guard 擋 brain | 一致；2026-11-18 改值見下節 |
   | `stage.model.survey` | `lib/stages.js:849` | survey 站 fankeel-brain 的模型（`brainModel`） | 一致 |
   | `stage.model.design` | `lib/stages.js:849` | design 站 fankeel-brain 的模型 | 一致 |
   | `stage.model.plan` | `lib/stages.js:849` | plan 站 fankeel-brain 的模型 | 一致 |
   | `stage.model.build` | `lib/stages.js:849` | build 站 fankeel-brain 的模型 | 一致 |
   | `stage.model.verify` | `lib/stages.js:849` | verify 站 fankeel-brain 的模型 | 一致 |
   | `stage.model.audit` | `lib/stages.js:849` | audit 站 fankeel-brain 的模型 | 一致 |
   | `stage.model.land` | `lib/stages.js:849` | land 站 fankeel-brain 的模型 | 一致 |
   | `security.local` | `lib/stages.js:349` | verify 的 security lens 先交本地 ollama 篩 | 一致 |
   | `prompt.all` | `lib/render.js:143` | 每站規則最後附的一句 | 一致 |
   | `prompt.survey` | `lib/render.js:143` | survey 站規則最後附的一句 | 一致 |
   | `prompt.design` | `lib/render.js:143` | design 站規則最後附的一句 | 一致 |
   | `prompt.plan` | `lib/render.js:143` | plan 站規則最後附的一句 | 一致 |
   | `prompt.build` | `lib/render.js:143` | build 站規則最後附的一句 | 一致 |
   | `prompt.verify` | `lib/render.js:143` | verify 站規則最後附的一句 | 一致 |
   | `prompt.audit` | `lib/render.js:143` | audit 站規則最後附的一句 | 一致 |
   | `prompt.land` | `lib/render.js:143` | land 站規則最後附的一句 | 一致 |
   | `model.lang` | `lib/render.js:737` | 站 agent 與 subagent brief 的語言句 | 一致（`hooks/brief.js` 把整份 profile 交給 `renderBrief`） |
   | `ui.lang` | `hooks/pane-lang.ts:266` | 面板語言沒設時的後備 | 一致（只讀機器層） |
   | `pane.lang` | `hooks/pane-lang.ts:264`、`hooks/pane.ts:628` | 桌面側欄面板的語言 | 一致（只讀機器層） |
   | `worktree` | `lib/stages.js:905`、`lib/render.js:778` | 起任務時開不開自己的 worktree | 一致 |
   | `init.skip` | `lib/onboard.js:107` | `task.js start` 印不印 `onboard:` 行 | 一致 |
   | `sensitive.mode` | `hooks/guard.js:99`、`scripts/commit.js:411` | commit 帶到敏感詞時 warn 或 block | 一致 |
   | `sensitive.review` | `skills/fankeel-build/SKILL.md:431`、`agents/fankeel-reviewer.md:223` | reviewer 多跑 Sensitive lens | 一致：skill 文字讀 `task.js profile show` |
   | `verify.blast` | `scripts/lenses.js:67` | verify 簡報的 Blast radius 段 | 一致 |
   | `commit.format` | `scripts/commit.js:247` | commit 第一行要符合的正規式 | 一致 |
   | `weekly.roots` | `scripts/weekly.js:72` | 週報掃描的根目錄 | 一致 |
   | `weekly.facets` | `scripts/weekly.js:83` | 週報卡片的面向詞表 | 一致 |
   | `prose.style` | `lib/prose.js:42` | writer 與站 agent 的文字風格 | 一致 |
   | `preanswer.rules` | `hooks/guard.js:191`、`hooks/resume.js:104` | 預答硬停的 allow 與 stop | 一致 |
   | `schema.snapshot` | `lib/gatereport.js:377`、`lib/schema-redline.js:99` | verify gate 列出改到的表與欄 | 一致 |
   | `schema.migrations` | `lib/schema-redline.js:115` | 紅線標「落後」 | 一致 |

   ## 2026-11-18：`stage.agents` 退回 survey、build、verify

   現值：`survey,build,verify`，用 `node scripts/task.js profile set stage.agents survey,build,verify` 寫進 `.fankeel/profile.json`；改之前是 2026-11-11 為了額度設的 `survey,plan,build,verify,audit`。

   依據是 TODO quota-4 在 2026-11-17 的量測（`.fankeel/sessions` 的 spend，plan 52 筆、audit 23 筆、survey 78 筆，美元用 `fankeel-dist/lib/prices.js` 的 `costOf`）：plan 站中位總花費 $6.26，門檻同比例調整後是 ≤ $2.70，沒過；plan 主對話花費 $0.73（≤ $0.69）、回合 15（≤ 11）也沒過；audit 總花費 $0.58（≤ $0.83）、回合 6（≤ 7）過。plan 站總花費超過門檻，依 quota-4 的驗收規則退回。使用者在 2026-11-17 的 survey gate 選了退回。

   改完之後 plan、audit 兩站在主對話跑，`hooks/guard.js:336` 會擋這兩站的 fankeel-brain。確認方式：`node scripts/task.js profile show` 的 `stage.agents` 那行印 `survey,build,verify`，來源是 `project`。
   ```

4. **Add the index row.**

   In `docs/README.md`, after the line `| Which injected rule a hook or a script enforces, and which are prose only | [enforcement.md](90-agent/reference/enforcement.md) |` (:43), insert:

   ```md
   | 每個 profile 鍵由哪個檔讀、改變哪條規則或 hook，hook 沒照 profile 走的地方怎麼判，以及 2026-11-18 `stage.agents` 為什麼退回 | [profile-keys.md](90-agent/reference/profile-keys.md) |
   ```

5. **Run it and watch it pass.**

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/hook-reads-profile.test.js
   node scripts/todo-check.js
   ```

   預期 4 個 test 全綠，`todo-check` 沒有新錯誤（profile-6、profile-7 兩條都合格）。

6. **Commit.**

   ```sh
   git add docs/90-agent/reference/profile-keys.md docs/README.md tests/hook-reads-profile.test.js
   git commit -m "docs(profile): profile-keys table of every profile key, its readers and rulings" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Coverage

| promise | task |
|---|---|
| plugin-1 要做成：plugin 更新流程把 cache 裡的版本清到只剩目前版加上活 session 在用的版本 | Task 1 |
| plugin-1：活 session 在用的版本從 .fankeel/sessions 讀 | Task 1 |
| plugin-1 完成條件：一個測試造出五個假版本資料夾、兩個被假的活 session 用，更新後只剩目前版與那兩個；把活 session 判斷拿掉就會失敗 | Task 1 |
| plugin-1：誰在更新時跑它 | Task 1（發版流程在 `claude plugin update` 之後跑；記憶檔的那一句由 land 補，見 notes） |
| profile-5 要做 (1)：列出 task.js profile show 印的每一個鍵 | Task 3 |
| profile-5 要做 (2)：每個鍵 grep lib/、hooks/、scripts/，記下讀它的檔:行，以及它影響的 stage 規則、hook 行為或注入文字 | Task 3 |
| profile-5 要做 (3)：標出 hook 或規則沒讀該鍵、或和它打架的地方，每處判「改 hook 讀 profile」或「改規則」 | Task 2、Task 3（`land.push` 判改 hook、`design.skill` 判改規則，各開 TODO） |
| profile-5 完成條件：表寫進 docs/90-agent/reference/ 下一頁（新頁在 docs/README.md 加一列） | Task 3 |
| profile-5 完成條件：判「改 hook」的各有一條測試證明 hook 依 profile 行事，測試檔名為 tests/hook-reads-profile.test.js | Task 3（測試檔建好並釘住對照表；改 hook 的那條測試寫進 profile-6 的完成條件，因為 `lib/guard.js` 屬 B 組，索引邊界段不許本組改） |
| quota-4：決定 stage.agents 留現值或退回 survey,build,verify | Task 2（退回，使用者在 survey gate 選定） |
| quota-4：一份量測結果寫進本條或新判決 | Task 3（量測與依據寫進 profile-keys.md 的 `stage.agents` 一節；quota-4 本身在 land 關閉，不在本組） |
