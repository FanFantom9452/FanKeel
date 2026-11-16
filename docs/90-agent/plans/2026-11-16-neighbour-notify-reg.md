---
status: design-intent
last_verified: 2026-11-16
---

# 鄰座等待登記與通知（reg 組） Implementation Plan

**Goal:** `task.js next` 寫著 `等 <id8>` 而 id8 是活鄰座時印出背景要跑的 `wait:` 行，`hooks/stop.js` 在這種 `next` 下沒有 `waitingFor` 時擋一次，`task.js land` 與 `down --force` 對每個等待者印 `notify:` 行。
**Architecture:** 判斷與字串都放在 `lib/registry.js`（`neighbourIn`、`waitLine`、`notifyLines`，`waitersOn` 多帶 `host`），`scripts/task.js` 與 `hooks/stop.js`（經 `lib/stop.js` 的 `neighbourWait`）只呼叫它們，所以 `wait:` 行在 `next` 與 stop 擋下時是同一個字串。`task.js` 不自己 spawn wait.js：叫醒靠的是主控 Bash 背景工作結束的通知。
**Tech Stack:** Node >=22.13（`package.json` `engines`），CommonJS，`node:test`，沒有任何 npm 依賴。
**Spec:** [2026-11-16-neighbour-notify-design.md](2026-11-16-neighbour-notify-design.md)
**Planned at:** c513917a9

索引：[2026-11-16-neighbour-notify-index.md](2026-11-16-neighbour-notify-index.md)，本組是 `reg`。本組只寫 `lib/registry.js`、`scripts/task.js`、`hooks/stop.js`、`lib/stop.js`、三個新測試檔與 `tests/task-waiters.test.js`（land 輸出那條斷言）；規則文字（`lib/stages.js`、skills）是 rules 組的。

## Global Constraints

- Node `>=22.13`（`package.json` `engines.node`）；`package.json` 沒有 `dependencies`，不得新增任何依賴。
- 測試用 `node:test` 與 `node:assert/strict`；暫存目錄一律從 `tests/tmp.js` 取（`tmp(prefix)`，檔案結束時刪掉），不直接用 `os.tmpdir()`。
- 每個檔案開頭 `'use strict';`，CommonJS `require`；`lib/`、`scripts/`、`hooks/` 縮排 4 個空白（`lib/registry.js`、`scripts/task.js`、`hooks/stop.js` 現狀）。
- hook 每條路徑都 exit 0，registry 不認得的 session 什麼都不印（`hooks/stop.js:21-24`）；新增的檢查包在 `try` 裡，讀不到就放行。
- 每個 implementer 只跑自己的測試檔：`node --test tests/<file>.test.js`；不跑整套。
- 名字與行格式照索引 `## 共用介面` 一字不差：`neighbourIn(root, id, text, liveState) → string | null`、`notifyLines(waiters, holder, event) → string[]`、`waitersOn(...) → Array<{ sessionId, task, why, since, host }>`、`wait:` 行、`notify:` 行、stop 的 `{"decision":"block","reason":"<wait: 行>"}`。
- `lib/registry.js`（1505 行）與 `scripts/task.js`（2186 行）超過 `READ_CAP` 1500，`Modify:` 寫成範圍。
- 條目欄位 `host` 由 `task.js start` 寫入（`scripts/task.js:675`、`:1567`，`live.liveHostId()`，`local_` 開頭），本組只讀不寫。

## Risks

- wait-commit 組同時改 `scripts/wait.js`；Task 2 的完成測試真的起 `wait.js --for` — Task 2 — 只依賴 `--for` 寫 `waitingFor` 的形狀（索引 `## 共用介面`，`scripts/wait.js:187`），不依賴 moved 的判斷；暫存目錄不是 git repo，所以 moved 不會觸發。
- 行號在鄰座 commit 後會移動 — Task 1、Task 2 — 先 `grep -n "function waitersOn\|function waitersLine\|^module.exports" lib/registry.js` 與 `grep -n "function cmdNext\|function cmdDown\|neighbour-waiter: land is where" scripts/task.js` 對齊位置再改。
- stop 測試的「不擋」情況裡，舊的 `build is open` 擋下仍會出現 — Task 3 — 斷言寫成「輸出裡沒有 `wait.js --for`」，不是「輸出為空」。

## Task 1: registry 的 neighbourIn、waitLine、notifyLines 與 waitersOn 的 host

**Files:**
- Modify: `lib/registry.js:1210-1505` — `waitersOn` 每筆加 `host`；`waitersLine` 之後新增 `NEIGHBOUR_RE`、`neighbourIn`、`waitLine`、`notifyLines`；`module.exports` 加三個名字
- Read: `lib/live.js` — `isLive(state, sessionId, theirConfigDir)`、`presumedGone(state, sessionId, theirConfigDir, data, now)`、`running(pid)` 的行為
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/neighbour-notify-lib.test.js`

**Interfaces:**
- Consumes: `readActive(projectRoot) → Array<{ sessionId, data }>`（`lib/registry.js:264`）；`live.isLive`、`live.presumedGone`（`lib/live.js:149`、`:178`）
- Produces: `neighbourIn(projectRoot, sessionId, text, liveState) → string | null`；`waitLine(full, why, sessionId) → string`（`'wait: run in background, then end the turn — node <plugin 目錄，正斜線>/scripts/wait.js --for <full> --why "<why，\ " ` $ 前加反斜線>" --session <sessionId>'`）；`notifyLines(waiters, holder, event) → string[]`，`holder` 是 `{ sessionId, task }`，`event` 是 `'land'` 或 `'stand down'`；`waitersOn` 每筆多 `host: string | null`

**Dispatch:** implementer, sonnet

1. Write the failing test. 新建 `tests/neighbour-notify-lib.test.js`：

   In `tests/neighbour-notify-lib.test.js`, the whole file:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §A-B: the
   // registry half — which live neighbour a `next` line waits on, the wait.js
   // line to run for it, and the notify lines a holder prints for its waiters.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const tmp = require('./tmp.js');
   const registry = require('../lib/registry.js');

   const A = 'aaaaaaaa-0000-4000-8000-0000000000a1';
   const B = 'bbbbbbbb-0000-4000-8000-0000000000b2';
   const C = 'cccccccc-0000-4000-8000-0000000000c3';
   const PLUGIN = path.resolve(__dirname, '..').replace(/\\/g, '/');

   const ago = (ms) => new Date(Date.now() - ms).toISOString();

   function seed(root, id, over) {
       const dir = path.join(root, '.fankeel', 'sessions');
       fs.mkdirSync(dir, { recursive: true });
       const data = Object.assign({
           task: 'task of ' + id.slice(0, 8),
           claims: [],
           stage: 'build',
           active: true,
           started: ago(2 * 3600e3),
           updated: ago(60e3),
       }, over);
       fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(data, null, 2) + '\n');
   }

   const waiting = (session, why) => ({ waitingFor: { session, why, since: ago(30e3), pid: process.pid } });

   test('neighbourIn names the live other session the id8 after 等 points at', () => {
       const root = tmp('fankeel-nn-lib-');
       seed(root, A, {});
       seed(root, B, {});
       assert.equal(registry.neighbourIn(root, A, '等 bbbbbbbb：B land', undefined), B);
       assert.equal(registry.neighbourIn(root, A, '先等bbbbbbbb land 再跑 suite', undefined), B);
       assert.equal(registry.neighbourIn(root, A, '等 aaaaaaaa：myself', undefined), null);
       assert.equal(registry.neighbourIn(root, A, '等 cccccccc：nobody there', undefined), null);
       assert.equal(registry.neighbourIn(root, A, 'B land 之後再跑', undefined), null);
       assert.equal(registry.neighbourIn(root, A, null, undefined), null);
   });

   test('neighbourIn skips a neighbour that is stood down or not live', () => {
       const down = tmp('fankeel-nn-lib-');
       seed(down, A, {});
       seed(down, B, { active: false });
       assert.equal(registry.neighbourIn(down, A, '等 bbbbbbbb：B land', undefined), null);
       const gone = tmp('fankeel-nn-lib-');
       seed(gone, A, {});
       seed(gone, B, {});
       const state = { known: true, ids: new Set([A]), configDir: '', others: new Map() };
       assert.equal(registry.neighbourIn(gone, A, '等 bbbbbbbb：B land', state), null);
   });

   test('waitersOn carries each waiter\'s host, null when the entry has none', () => {
       const root = tmp('fankeel-nn-lib-');
       seed(root, A, {});
       seed(root, B, Object.assign({ host: 'local_bbbb-host' }, waiting(A, 'A land')));
       seed(root, C, waiting(A, 'red on main'));
       const got = registry.waitersOn(root, A, undefined, Date.now());
       assert.deepEqual(got.map((w) => [w.sessionId, w.host]), [[B, 'local_bbbb-host'], [C, null]]);
       assert.equal(got[0].why, 'A land');
   });

   test('notifyLines writes one line per waiter, SendMessage where there is a host', () => {
       const waiters = [
           { sessionId: B, task: 'B waits', why: 'A land', since: '', host: 'local_bbbb-host' },
           { sessionId: C, task: 'C waits', why: '', since: '', host: null },
       ];
       assert.deepEqual(registry.notifyLines(waiters, { sessionId: A, task: 'A fixes the red' }, 'land'), [
           'notify: SendMessage to=local_bbbb-host — "aaaaaaaa（A fixes the red）已 land，你等的「A land」可以重跑了"',
           'notify: cccccccc 沒有 host — 它的 wait.js 會自己醒',
       ]);
       assert.deepEqual(registry.notifyLines(waiters.slice(0, 1), { sessionId: A, task: '' }, 'stand down'), [
           'notify: SendMessage to=local_bbbb-host — "aaaaaaaa（untitled）已 stand down，你等的「A land」可以重跑了"',
       ]);
       assert.deepEqual(registry.notifyLines([], { sessionId: A, task: 'x' }, 'land'), []);
   });

   test('waitLine is the wait.js --for command, with the why quoted for a shell', () => {
       assert.equal(registry.waitLine(B, '等 bbbbbbbb：B land', A),
           'wait: run in background, then end the turn — node ' + PLUGIN + '/scripts/wait.js --for ' + B
           + ' --why "等 bbbbbbbb：B land" --session ' + A);
       assert.ok(registry.waitLine(B, 'say "hi" $HOME `x`', A).includes('--why "say \\"hi\\" \\$HOME \\`x\\`"'));
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/neighbour-notify-lib.test.js
   ```

   預期：`registry.neighbourIn is not a function` 一類的錯，`waitersOn` 那條因 `host` 為 `undefined` 而 deepEqual 不符。

3. Write the minimal implementation. 在 `waitersOn` 的 `out.push({...})` 裡 `since:` 之後加一欄：

   In `lib/registry.js`, inside `waitersOn`'s `out.push({ ... })`, after the `since:` line:

   ```js
               host: typeof e.data.host === 'string' && e.data.host ? e.data.host : null,
   ```

   在 `waitersLine` 函式結束（`}`）之後、`function ageText` 之前插入：

   In `lib/registry.js`, after `function waitersLine` and before `function ageText`, add:

   ```js
   // neighbour-notify (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §A):
   // a `next` that pauses on a neighbour names it as `等 <id8>`. The full id of
   // the first such id8 that is an active, live session other than this one;
   // null when the text names none.
   const NEIGHBOUR_RE = /等\s*([0-9a-f]{8})/g;

   function neighbourIn(projectRoot, sessionId, text, liveState) {
       if (typeof text !== 'string' || !text) return null;
       const live = require('./live.js');
       const t = Date.now();
       const active = readActive(projectRoot);
       for (const m of text.matchAll(NEIGHBOUR_RE)) {
           for (const e of active) {
               if (e.sessionId === sessionId || !e.sessionId.startsWith(m[1])) continue;
               const dir = e.data.configDir;
               if (!live.isLive(liveState, e.sessionId, dir) || live.presumedGone(liveState, e.sessionId, dir, e.data, t)) continue;
               return e.sessionId;
           }
       }
       return null;
   }

   // The one line `task.js next` prints and hooks/stop.js refuses with: the
   // controller runs it in the background, so the harness wakes the session
   // when wait.js exits. The why sits in double quotes; what a shell would
   // still expand there is escaped.
   const PLUGIN_DIR = path.resolve(__dirname, '..').replace(/\\/g, '/');

   function waitLine(full, why, sessionId) {
       const quoted = String(why == null ? '' : why).replace(/["\\`$]/g, (c) => '\\' + c);
       return 'wait: run in background, then end the turn — node ' + PLUGIN_DIR + '/scripts/wait.js --for ' + full
           + ' --why "' + quoted + '" --session ' + sessionId;
   }

   // §B: what a holder that lands or stands down prints for each waiter. A
   // waiter with a host gets a SendMessage line for the controller to send; one
   // without is left to its own wait.js, which wakes on the land or the down.
   function notifyLines(waiters, holder, event) {
       const who = String((holder && holder.sessionId) || '').slice(0, 8);
       const task = (holder && typeof holder.task === 'string' && holder.task.trim()) || 'untitled';
       return (Array.isArray(waiters) ? waiters : []).map((w) => (w.host
           ? 'notify: SendMessage to=' + w.host + ' — "' + who + '（' + task + '）已 ' + event + '，你等的「' + (w.why || '') + '」可以重跑了"'
           : 'notify: ' + String(w.sessionId).slice(0, 8) + ' 沒有 host — 它的 wait.js 會自己醒'));
   }
   ```

   在 `module.exports` 的 `waitersLine,` 之後加三個名字：

   In `lib/registry.js`, in `module.exports`, after `waitersLine,`:

   ```js
       neighbourIn,
       waitLine,
       notifyLines,
   ```

4. Run it and watch it pass:

   ```
   node --test tests/neighbour-notify-lib.test.js
   node --test tests/waiters.test.js
   ```

   第二條是 `waitersOn` 的既有測試，加一欄後要照舊綠。

5. Commit：`lib/registry.js`、`tests/neighbour-notify-lib.test.js`，訊息 `feat(registry): neighbourIn, waitLine, notifyLines; waitersOn carries host`。

## Task 2: task.js 的 wait: 行與 notify: 行，以及使用者的完成測試

**Files:**
- Modify: `scripts/task.js:1247-1934` — `cmdNext` 末尾印 `wait:` 行；`cmdDown` 加 `--force` 時讀等待者並印 `waitersLine` 與 `notify:` 行；`cmdLand` 的 `waiting` 在 `waitersLine` 下接 `notify:` 行
- Read: `lib/live.js` — `readLive(configDir, mySessionId)`、`liveConfigDir()`
- Read: `scripts/wait.js` — `--for`、`--why`、`--session`、`--root`、`--poll`、`--max` 的參數與 `waitingFor` 的寫入（`scripts/wait.js:187`）
- Test: `tests/task-waiters.test.js:94-101` — `land ends with who waits on it` 的結尾斷言改成 `waitersLine` 下接 `notify:` 行；檔裡 `seed`、`task` 是假活 session 與跑 `task.js` 的寫法
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/neighbour-notify.test.js`

**Interfaces:**
- Consumes: Task 1 的 `registry.neighbourIn(projectRoot, sessionId, text, liveState) → string | null`、`registry.waitLine(full, why, sessionId) → string`、`registry.notifyLines(waiters, holder, event) → string[]`、`registry.waitersOn(projectRoot, sessionId, liveState, now) → Array<{ sessionId, task, why, since, host }>`
- Produces: `task.js next "<text>" --session <id>`（含 `--from-gate`）在 `neighbourIn` 有值時於 `fankeel — next: …` 下多印一行 `waitLine(...)`；`task.js land` 在 `waitersLine` 下每個等待者一行 `notify:`（`'land'`）；`task.js down --force` 有等待者時在 `fankeel — stood down: …` 下印 `waitersLine` 與 `notify:` 行（`'stand down'`）

**Dispatch:** implementer, sonnet

1. Write the failing test. 新建 `tests/neighbour-notify.test.js`，第一條是設計「證明做完」的 A+B：

   In `tests/neighbour-notify.test.js`, the whole file:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-16-neighbour-notify-design.md 證明做完 A+B:
   // A pauses on B and `task.js next` prints the wait line; the wait.js that
   // line names marks A's waitingFor; B's land prints a notify line for A's host.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawn, execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');

   const ROOT = path.join(__dirname, '..');
   const TASK = path.join(ROOT, 'scripts', 'task.js');
   const WAIT = path.join(ROOT, 'scripts', 'wait.js');
   const A = 'aaaaaaaa-0000-4000-8000-0000000000a1';
   const B = 'bbbbbbbb-0000-4000-8000-0000000000b2';
   const C = 'cccccccc-0000-4000-8000-0000000000c3';
   const HOST = 'local_aaaa1111-2222-4333-8444-555566667777';
   const NEXT = '等 bbbbbbbb：B land';
   const WAIT_LINE = /^wait: run in background, then end the turn — node (.+)\/scripts\/wait\.js --for (\S+) --why "(.*)" --session (\S+)$/m;

   const ago = (ms) => new Date(Date.now() - ms).toISOString();
   const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

   function seed(dir, id, over) {
       const sessions = path.join(dir, '.fankeel', 'sessions');
       fs.mkdirSync(sessions, { recursive: true });
       const data = Object.assign({
           task: 'task of ' + id.slice(0, 8),
           claims: [],
           stage: 'build',
           active: true,
           started: ago(2 * 3600e3),
           updated: ago(60e3),
       }, over);
       fs.writeFileSync(path.join(sessions, id + '.json'), JSON.stringify(data, null, 2) + '\n');
   }

   // An empty config dir: liveness cannot be measured, so every fresh active
   // entry is live (tests/task-waiters.test.js does the same).
   const cfgOf = (dir) => path.join(dir, 'cfg');
   const envOf = (dir) => Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfgOf(dir) });

   function task(dir, args) {
       return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfgOf(dir)],
           { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: envOf(dir) });
   }
   const entry = (dir, id) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', id + '.json'), 'utf8'));

   test('A pauses on B: next prints the wait line, its wait.js marks waitingFor, B land notifies A\'s host', async () => {
       const dir = tmp('fankeel-nn-');
       seed(dir, A, { task: 'A waits on the red', host: HOST });
       seed(dir, B, { task: 'B fixes the red', stage: 'land' });
       const said = task(dir, ['next', NEXT, '--session', A]);
       const m = WAIT_LINE.exec(said);
       assert.ok(m, said);
       assert.equal(m[2], B);
       assert.equal(m[3], NEXT);
       assert.equal(m[4], A);
       const child = spawn(process.execPath,
           [WAIT, '--for', m[2], '--why', m[3], '--session', m[4], '--root', dir, '--poll', '200', '--max', '30'],
           { env: envOf(dir) });
       const exited = new Promise((resolve) => child.on('exit', resolve));
       try {
           let seen = null;
           for (let i = 0; i < 50 && !seen; i++) {
               await sleep(100);
               seen = entry(dir, A).waitingFor || null;
           }
           assert.ok(seen, 'waitingFor never appeared on A');
           assert.equal(seen.session, B);
           const out = task(dir, ['land', 'keep', '--session', B]);
           assert.match(out, /^fankeel — land: keep/);
           assert.ok(out.includes('notify: SendMessage to=' + HOST
               + ' — "bbbbbbbb（B fixes the red）已 land，你等的「' + NEXT + '」可以重跑了"'), out);
       } finally {
           child.kill();
           await exited;
       }
   });

   test('next names no wait line when the id8 is not a live neighbour', () => {
       const dir = tmp('fankeel-nn-');
       seed(dir, A, {});
       seed(dir, B, { active: false });
       assert.doesNotMatch(task(dir, ['next', NEXT, '--session', A]), /^wait:/m);
       assert.doesNotMatch(task(dir, ['next', '等 cccccccc：nobody', '--session', A]), /^wait:/m);
       assert.doesNotMatch(task(dir, ['next', 'B land 之後再跑', '--session', A]), /^wait:/m);
   });

   test('down --force says who waited and prints one notify line per waiter, host or not', () => {
       const dir = tmp('fankeel-nn-');
       seed(dir, B, { task: 'B fixes the red' });
       seed(dir, A, { task: 'A waits', host: HOST, waitingFor: { session: B, why: 'B land', since: ago(30e3), pid: process.pid } });
       seed(dir, C, { task: 'C waits', waitingFor: { session: B, why: 'red', since: ago(30e3), pid: process.pid } });
       const out = task(dir, ['down', '--session', B, '--force']);
       assert.match(out, /^fankeel — stood down: B fixes the red$/m);
       assert.match(out, /^有 2 個 session 在等你：aaaaaaaa B land、cccccccc red$/m);
       assert.ok(out.includes('notify: SendMessage to=' + HOST + ' — "bbbbbbbb（B fixes the red）已 stand down，你等的「B land」可以重跑了"'), out);
       assert.ok(out.includes('notify: cccccccc 沒有 host — 它的 wait.js 會自己醒'), out);
       assert.equal(entry(dir, B).active, false);
   });
   ```

   既有的 `tests/task-waiters.test.js` 裡，`land ends with who waits on it` 種的等待者 `WAITER`（`bbbbbbbb-…`，`waitingOnMine()`）沒有 `host`，所以 land 之後在 `waitersLine` 下多一行無 host 的 `notify:`。把第 100 行的斷言換掉：

   In `tests/task-waiters.test.js`, in `land ends with who waits on it`, replace `assert.match(out, /\n有 1 個 session 在等你：bbbbbbbb red on main\s*$/);` with:

   ```js
       assert.match(out, /\n有 1 個 session 在等你：bbbbbbbb red on main\nnotify: bbbbbbbb 沒有 host — 它的 wait\.js 會自己醒\s*$/);
   ```

2. Run it and watch it fail:

   ```
   node --test tests/neighbour-notify.test.js
   node --test tests/task-waiters.test.js
   ```

   預期：第一條在 `assert.ok(m, said)` 失敗（`next` 沒有 `wait:` 行）；第三條在 `有 2 個 session 在等你` 那行失敗；`tests/task-waiters.test.js` 只有 `land ends with who waits on it` 紅（輸出還沒有 `notify:` 行），其餘各條綠。

3. Write the minimal implementation. `cmdNext` 的最後三行（`if (!text.trim()) return …` 起到 `return handoff ? …`）換成：

   In `scripts/task.js`, in `cmdNext`, replace from `if (!text.trim()) return 'fankeel — next cleared.';` to the closing `return handoff ? …` with:

   ```js
       if (!text.trim()) return 'fankeel — next cleared.';
       const saved = registry.nextOf(registry.readSession(root, id));
       let out = 'fankeel — next: ' + saved;
       // neighbour-notify §A: a pause that waits on a live neighbour (`等 <id8>`)
       // names the wait.js line to run in the background. It is not spawned here:
       // the harness wakes the session when a background Bash job ends, and a
       // process task.js started would end with nobody woken.
       try {
           const full = registry.neighbourIn(root, id, saved, live.readLive(live.liveConfigDir(), id));
           if (full) out += NL + registry.waitLine(full, saved, id);
       } catch (e) { /* next is written; the wait line is a hint */ }
       return handoff ? out + NL + 'handed off: in a new terminal, /fankeel offers Adopt first.' : out;
   ```

   `cmdDown` 開頭讀等待者的那段（`const before = registry.readSession(root, id);` 到它的 `if` 區塊結束）換成：

   In `scripts/task.js`, in `cmdDown`, replace the `const before = …` line and the `if (before && before.active === true && opts.force !== true) { … }` block with:

   ```js
       const before = registry.readSession(root, id);
       let waiters = [];
       if (before && before.active === true) {
           if (opts.force !== true) {
               const found = registry.waitersOn(root, id, live.readLive(live.liveConfigDir(), id));
               if (found.length) {
                   fail('fankeel — not stood down. ' + registry.waitersLine(found) + NL
                       + 'Finish the fix they wait on, or pass --force to stand down anyway.');
               }
           } else {
               // neighbour-notify §B: forced past its waiters, it tells each one.
               try { waiters = registry.waitersOn(root, id, live.readLive(live.liveConfigDir(), id)); } catch (e) { waiters = []; }
           }
       }
   ```

   同一函式裡，`const lines = ['fankeel — stood down: ' + (data.task || 'untitled')];` 之後加：

   In `scripts/task.js`, in `cmdDown`, right after `const lines = ['fankeel — stood down: ' + (data.task || 'untitled')];`:

   ```js
       if (waiters.length) {
           lines.push(registry.waitersLine(waiters));
           for (const l of registry.notifyLines(waiters, { sessionId: id, task: data.task }, 'stand down')) lines.push(l);
       }
   ```

   `cmdLand` 裡 `if (waiters.length) waiting = NL + registry.waitersLine(waiters);` 那行換成：

   In `scripts/task.js`, in `cmdLand`, replace `if (waiters.length) waiting = NL + registry.waitersLine(waiters);` with:

   ```js
           if (waiters.length) {
               waiting = NL + registry.waitersLine(waiters)
                   + registry.notifyLines(waiters, { sessionId: id, task: current.task }, 'land').map((l) => NL + l).join('');
           }
   ```

   `--from-gate` 不另寫：它在 `cmdNext` 前段把 `text` 換成 gate 的 `next`，`setNext` 之後讀回的 `saved` 就是那一行，所以同一段程式也印它的 `wait:` 行。

4. Run it and watch it pass:

   ```
   node --test tests/neighbour-notify.test.js
   node --test tests/task-waiters.test.js
   ```

   兩個檔都要全綠，包括 `land ends with who waits on it` 的新斷言。

5. Commit：`scripts/task.js`、`tests/neighbour-notify.test.js`、`tests/task-waiters.test.js`，訊息 `feat(task): next prints the wait line; land and down --force print notify lines`。

## Task 3: hooks/stop.js 對等鄰座卻沒登記的暫停擋一次

**Files:**
- Modify: `lib/stop.js` — 新增 `neighbourWait(root, sessionId, data, liveState) → string | null` 並匯出
- Modify: `hooks/stop.js` — 在 phone 紀錄之後、`if (inHandover(mine))` 之前，`stop_hook_active` 不是 `true` 時用 `neighbourWait` 擋下
- Read: `lib/live.js` — `readLive(configDir, mySessionId)`、`liveConfigDir()`
- Read: `tests/stop-hook.test.js` — 餵 Stop payload 給 hook 的寫法（`fire`）
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/stop-neighbour.test.js`

**Interfaces:**
- Consumes: Task 1 的 `registry.neighbourIn(projectRoot, sessionId, text, liveState) → string | null`、`registry.waitLine(full, why, sessionId) → string`；`registry.nextOf(data) → string | null`（`lib/registry.js:1186`）
- Produces: `lib/stop.js` 的 `neighbourWait(root, sessionId, data, liveState) → string | null`；`hooks/stop.js` 輸出 `{"decision":"block","reason":"<waitLine 那一行>"}`，條件為條目 `active`、`neighbourIn(root, id, data.next, liveState)` 有值、條目沒有 `waitingFor`、`stop_hook_active` 不是 `true`

**Dispatch:** implementer, sonnet

1. Write the failing test. 新建 `tests/stop-neighbour.test.js`：

   In `tests/stop-neighbour.test.js`, the whole file:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-16-neighbour-notify-design.md 證明做完 stop:
   // a stop whose `next` waits on a live neighbour with no waitingFor is refused
   // once with the wait line; with waitingFor, or on the second try, it is not.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');

   const HOOK = path.join(__dirname, '..', 'hooks', 'stop.js');
   const PLUGIN = path.resolve(__dirname, '..').replace(/\\/g, '/');
   const A = 'aaaaaaaa-0000-4000-8000-0000000000a1';
   const B = 'bbbbbbbb-0000-4000-8000-0000000000b2';
   const NEXT = '等 bbbbbbbb：B land';
   const LINE = 'wait: run in background, then end the turn — node ' + PLUGIN + '/scripts/wait.js --for ' + B
       + ' --why "' + NEXT + '" --session ' + A;

   const ago = (ms) => new Date(Date.now() - ms).toISOString();

   function seed(root, id, over) {
       const dir = path.join(root, '.fankeel', 'sessions');
       fs.mkdirSync(dir, { recursive: true });
       const data = Object.assign({
           task: 'task of ' + id.slice(0, 8),
           claims: [],
           stage: 'build',
           active: true,
           started: ago(2 * 3600e3),
           updated: ago(60e3),
       }, over);
       fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(data, null, 2) + '\n');
   }

   function project(aOver, bOver) {
       const root = tmp('fankeel-stop-neighbour-');
       seed(root, A, Object.assign({ next: NEXT }, aOver));
       seed(root, B, bOver || {});
       const transcript = path.join(root, 'transcript.jsonl');
       fs.writeFileSync(transcript, JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: '暫停，等 B land' }] } }) + '\n');
       return { root, transcript };
   }

   function fire({ root, transcript }, extra) {
       return execFileSync(process.execPath, [HOOK], {
           input: JSON.stringify(Object.assign({ session_id: A, cwd: root, hook_event_name: 'Stop', stop_hook_active: false, transcript_path: transcript }, extra)),
           encoding: 'utf8',
           env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
       });
   }

   test('a stop whose next waits on a live neighbour, with no waitingFor, is refused with the wait line', () => {
       const out = JSON.parse(fire(project({})));
       assert.equal(out.decision, 'block');
       assert.equal(out.reason, LINE);
   });

   test('a stop already marked waitingFor is not refused for the neighbour', () => {
       const out = fire(project({ waitingFor: { session: B, why: NEXT, since: ago(30e3), pid: process.pid } }));
       assert.doesNotMatch(out, /wait\.js --for/);
   });

   test('the second try, after a refusal, goes through', () => {
       assert.equal(fire(project({}), { stop_hook_active: true }), '');
   });

   test('a next naming a stood-down neighbour, or this session itself, is not refused for it', () => {
       assert.doesNotMatch(fire(project({}, { active: false })), /wait\.js --for/);
       assert.doesNotMatch(fire(project({ next: '等 aaaaaaaa：myself' })), /wait\.js --for/);
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/stop-neighbour.test.js
   ```

   預期：第一條的 `reason` 是 `fankeel: build is open …` 而不是 wait 行。

3. Write the minimal implementation. `lib/stop.js` 第 13 行的 registry require 換成：

   In `lib/stop.js`, replace `const { unseenStuck } = require('./registry.js');` with:

   ```js
   const { unseenStuck, neighbourIn, waitLine, nextOf } = require('./registry.js');
   ```

   在 `function refusal` 之後、`module.exports` 之前加：

   In `lib/stop.js`, after `function refusal` and before `module.exports`, add:

   ```js
   // docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §A: a pause whose
   // `next` waits on a live neighbour (`等 <id8>`) with no wait.js --for marking
   // it (`waitingFor`) has nothing that will wake it. The wait line to run, or
   // null.
   function neighbourWait(root, sessionId, data, liveState) {
       if (!data || data.active !== true || data.waitingFor) return null;
       const next = nextOf(data);
       if (!next) return null;
       const full = neighbourIn(root, sessionId, next, liveState);
       return full ? waitLine(full, next, sessionId) : null;
   }
   ```

   並把 `module.exports` 換成：

   In `lib/stop.js`, replace the `module.exports` line with:

   ```js
   module.exports = { STALE_MS, NUDGE_LIMIT, NUDGE_WHY, pendingWork, refusal, inHandover, nudgeStep, neighbourWait };
   ```

   `hooks/stop.js` 的 require 區：`lib/stop.js` 那行與新的 `live` require：

   In `hooks/stop.js`, replace `const { refusal, inHandover, nudgeStep, NUDGE_WHY } = require('../lib/stop.js');` with:

   ```js
   const { refusal, inHandover, nudgeStep, NUDGE_WHY, neighbourWait } = require('../lib/stop.js');
   const live = require('../lib/live.js');
   ```

   在 `main` 裡 phone 紀錄的 `try { … } catch (e) { /* housekeeping */ }`（寫 `phone.writeBackground` 的那段）之後、`if (inHandover(mine)) {` 之前插入：

   In `hooks/stop.js`, in `main`, after the `phone.writeBackground` try block and before `if (inHandover(mine)) {`:

   ```js
       // neighbour-notify §A: next says it waits on a live neighbour and no
       // wait.js --for marks it — refused once, with the line to run in the
       // background. stop_hook_active bounds it to one block, handed over or not.
       if (payload.stop_hook_active !== true) {
           let wait = null;
           try { wait = neighbourWait(root, sid, mine, live.readLive(live.liveConfigDir(), sid)); } catch (e) { /* let it through */ }
           if (wait) {
               process.stdout.write(JSON.stringify({ decision: 'block', reason: wait }));
               intercept('neighbour-wait', 'block', { digest: wait });
               return;
           }
       }
   ```

   檔頭註解第 4-11 行那段之後補一句（同一個註解區塊內）：

   In `hooks/stop.js`, in the header comment, after the paragraph ending `§6).`, add:

   ```js
   //
   // Before either: a `next` that waits on a live neighbour (`等 <id8>`, lib/stop.js
   // neighbourWait) with no `waitingFor` is refused once with the wait.js line
   // (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §A).
   ```

4. Run it and watch it pass:

   ```
   node --test tests/stop-neighbour.test.js
   node --test tests/stop-hook.test.js
   node --test tests/stop.test.js
   ```

   後兩條是既有的 stop 測試，要照舊綠。

5. Commit：`lib/stop.js`、`hooks/stop.js`、`tests/stop-neighbour.test.js`，訊息 `feat(stop): refuse once a pause that waits on a neighbour with no waitingFor`。

## Coverage

| promise | task |
|---|---|
| `registry.neighbourIn(root, id, text, liveState)`：`text` 裡 `等\s*([0-9a-f]{8})` 對到一個活著的別的 session，就回傳它的完整 id，否則 null。 | Task 1 |
| `task.js next`（含 `--from-gate`）：`neighbourIn` 有值時多印一行 `wait: run in background, then end the turn — node <plugin>/scripts/wait.js --for <full> --why "<next>" --session <id>`。 | Task 2 |
| `hooks/stop.js`：條目 `active`、`next` 的 `neighbourIn` 有值、條目沒有 `waitingFor`、`stop_hook_active` 不是 true → `decision: block`，reason 是同一行 wait 指令。只擋一次。 | Task 3 |
| `waitersOn` 每筆多帶 `host`（條目的 `host`，沒有就 null）。 | Task 1 |
| `registry.notifyLines(waiters, holder, event)`：每個等待者一行 `notify: SendMessage to=<host> — "<holder id8>（<task>）已 <land\|stand down>，你等的「<why>」可以重跑了"`；沒有 `host` 的印 `notify: <id8> 沒有 host — 它的 wait.js 會自己醒`。 | Task 1 |
| `task.js land` 在 `waitersLine` 下印 `notifyLines(..., 'land')`；`task.js down --force` 有等待者時同樣印（`'stand down'`）。沒加 `--force` 的拒絕照舊。 | Task 2 |
| A+B（使用者給的完成條件）：測試在暫存 registry 放活 session A、B（A 帶 `host`），A 跑 `task.js next "等 <B8>：B land"` 印出 wait 行；照行起 `wait.js --for B --session A`，A 的條目出現 `waitingFor`；B 跑 `task.js land`，輸出含 `notify: SendMessage to=<A 的 host>`。 | Task 2 |
| stop：同樣狀態但沒有 `waitingFor`，`hooks/stop.js` 輸出 `decision: block` 帶 wait 行；有 `waitingFor` 時不擋。 | Task 3 |
