---
status: design-intent
last_verified: 2026-11-16
---

# 站頁顯示誰在等誰 Implementation Plan

**Goal:** 站頁總覽與手機首頁的 session 列畫出「等 <對方任務>（<why>，<HH:MM> 起）」與「有 N 個 session 在等你」，點了跳到對方那列；`waitingFor` 清掉後兩邊標示都消失（待辦 station-102）。
**Architecture:** `lib/station.js` 的 `gather()` 在每個 registry 讀完後，只對某個條目 `waitingFor.session` 點名的 session 呼叫一次 `registry.waitersOn`，把結果寫成每列的 `waiting: { session, task, why, since } | null` 與 `waitedBy: n`，`serialize()` 原樣交給頁面。桌面 `assets/station/live-page.js` 在 `.sx-wsubs` 裡、`live-subagents` 旁多畫一行 `.sx-wl`；手機由 `lib/mobile.js` 的 `rowOf()` 把兩欄帶進 `/station/mobile.json` 的 task 列，`assets/station/mobile.js` 在卡片的 `.cr-2` 加 `.st.away` chip，在 `.cr-more` 頂加 `.sm-away.sm-wait` 行。被等者那邊的等待者名單由頁面從同一份 sessions 反查，資料只帶數字。
**Tech Stack:** Node `>=22.13`（`package.json` 的 `engines`），只用 `node:` 內建模組；站頁 assets 是瀏覽器 ES5 IIFE（`var`、`function`），不經打包。
**Spec:** [2026-11-16-neighbour-notify-design.md](2026-11-16-neighbour-notify-design.md)
**Planned at:** c513917a9

## Global Constraints

- 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`。`lib/*.js` 是純函式、直接測（`CONTRIBUTING.md:20`）；`lib/` 不碰 `scripts/`、`hooks/`。
- 不加相依套件（`CONTRIBUTING.md:41`）；`package.json` 沒有 `dependencies`。
- 每個 export 都要有 importer（`CONTRIBUTING.md:24`）：Task 3 新 export 的 `jumpTo` 由 `tests/station-waiting-mobile.test.js` 引用。新測試檔要先 `git add`，`tests/source.test.js` 才看得到。
- 縮排照檔案現狀：`lib/station.js`、`lib/mobile.js`、`assets/station/*.js` 與站頁測試（`tests/station-live-subs.test.js`）都是四格空白、`'use strict';`。
- 測試用 `node --test`；暫存目錄由 `tests/tmp.js` 的 `tmp(prefix)` 給，不自己 `os.tmpdir()`。
- `assets/station/live-page.js` 的字串一律 `loc('lv.<key>', '<中文>', vars)`，英文進同檔 `EN` 表；`tests/station-module.js` 的 `stringsLeft` 要回 `[]`（`tests/station-live-subs.test.js:61`）：CJK 字面只能是 `loc()` 的第二個參數，`EN` 每個鍵都要被用到、不含 CJK。
- `assets/station/mobile.js` 的字串放 `STR.zh`（第 19 行起）與 `STR.en`（第 107 行起）兩表，同一鍵各一次（`tests/mobile-away.test.js:34` 的數法）；`t()` 不跳脫變數，呼叫端自己 `esc()`。
- `assets/station/mobile.css` 的 margin、padding、gap 一律是 4px 的倍數（`tests/mobile-spacing.test.js:13`）。
- `lib/station.js`（1535 行）與 `assets/station/mobile.js`（2420 行）超過 `READ_CAP` 1500，`Modify:` 只寫行段。
- `assets/station/i18n.js` 不動：桌面總覽用 `live-page.js` 自己的 `EN` 表，手機用 `mobile.js` 的 `STR`，兩者都不經 i18n.js。
- commit 訊息符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- 版本號不在這組動：`scripts/version.js` 由 rules 組最後跑（索引 build order）。
- 讀 `registry.waitersOn(projectRoot, sessionId, liveState, now)` 的現狀四欄（`lib/registry.js:1216`），`host` 這組不用；`waitingFor` 形狀 `{ session, why, since, pid }` 照索引 `## 共用介面`，不寫它。

## Risks

- `waitersOn` 要的 liveState：站頁不是 session，`live.readLive(dir, null)` 會回 `known: false`，同目錄的等待者全被當活的 — Task 1 — 改用 gather 已掃過的 `idsIn(configDir)` 組成 `lib/live.js:135-136` 同形狀的 `{ known, ids, configDir, others }`；Task 1 先讀 `lib/live.js:127-181` 確認 `isLive`／`presumedGone` 只讀這四欄。
- 一個 pid 欄位轉不成數字的 `waitingFor` 會讓 `waitersOn` 丟例外（`tests/task-waiters.test.js:103`）— Task 1 — `waitMarks()` 對每個被點名者各自 `try`，一筆壞資料不會讓整頁不畫。
- 桌面列外框：既有測試釘住 `<div class="sx-wsubs"><a class="hm-lv sxr"`（`tests/station-live-subs.test.js:54`）— Task 2 — 只有帶等待標示的列才加 `id="row-<id8>"`；Task 2 寫完先跑 `node --test tests/station-live-subs.test.js tests/station-live*.test.js` 確認沒動到。
- 被等者在「可能停了」卡（`kind === 'stop'`）時 `row()` 不包 `.sx-wsubs`，等待者的連結找不到目標 — Task 2 — `jump()` 找不到元素就什麼都不做，不改 hash；等待者本身必是活的（`waitersOn` 已過濾），所以等待者那列一定在。
- 手機兩個 `.st` chip：`.cr-2 .st` 是 `margin-left:auto`（`assets/station/mobile.css:722`），第二個 chip 也吃 auto 會把空間對分 — Task 3 — 照 mockup 加 `.cr-2 .st+.st{margin-left:0}`，這也會讓既有的「離開中」chip 緊貼狀態 chip；render 審查對 mockup 看。
- 雜湊路由：站頁與手機頁都用 `#/…` 路由，`href="#row-…"`／`#m-…` 若不攔會改 hash 觸發重畫 — Task 2、Task 3 — 點擊處理一律 `preventDefault()` 後 `scrollIntoView` 加 focus，測試驗 `location.hash` 不變。

## Task 1: gather 與 serialize 帶出 waiting 與 waitedBy

**Files:**
- Modify: `lib/station.js:470-1200` — 在 `clipAway()` 之後加 `waitMarks()`；`gather()` 組 `waitState` 並在 `sessions.sort` 前呼叫；`serialize()` 的 session 物件多兩欄
- Modify: `lib/mobile.js:93-103` — `rowOf()` 的 `Object.assign` 多帶 `waiting`、`waitedBy`，手機首頁的 task 列才拿得到
- Read: `lib/registry.js` — `waitersOn(projectRoot, sessionId, liveState, now)`（第 1216 行），不改
- Read: `lib/live.js` — `readLive` 回傳的形狀（第 127-137 行）與 `isLive`、`presumedGone`（第 149-181 行），不改
- Read: `tests/waiters.test.js` — `seed()` 的條目寫法照抄，不改
- Read: `tests/tmp.js` — `tmp(prefix)`，不改
- Test: `tests/station-waiting-data.test.js`

**Interfaces:**
- Consumes: `registry.waitersOn(projectRoot, sessionId, liveState, now) → Array<{ sessionId, task, why, since, host }>`（group reg；本任務只讀 `sessionId`、`why`、`since`，`host` 有沒有都一樣）。
- Produces: `gather()` 每列（`model.registries[i].sessions[j]`）多 `waiting: { session: string, task: string, why: string, since: string } | null` 與 `waitedBy: number`；`serialize()` 的 `window.STATION.sessions[k]` 同樣兩欄，`session` 是被等者完整 id、`task` 是被等者條目的 `task`（不在這個 registry 時是 `''`）、`since` 是 `waitingFor.since` 的 ISO 字串；`lib/mobile.js` `mobileModel(...).tasks[k]`（與 `.stopped[k]`）同樣兩欄，條目沒有時是 `null` 與 `0`。

**Flows:** none

1. 寫失敗的測試。新增 `tests/station-waiting-data.test.js`：

   In `tests/station-waiting-data.test.js`, the whole file:

   ```js
   'use strict';
   // station-102 (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §D):
   // the overview's rows carry who waits on whom — `waiting` on the waiter,
   // `waitedBy` on the one waited on — read through registry.waitersOn, and
   // both are gone once the waiter's waitingFor is cleared.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const station = require('../lib/station.js');
   const mobile = require('../lib/mobile.js');
   const tmp = require('./tmp.js');

   const HOLDER = 'aaaaaaaa-0000-4000-8000-000000000001';
   const WAITER = 'bbbbbbbb-0000-4000-8000-000000000002';
   const OTHER = 'cccccccc-0000-4000-8000-000000000003';
   const ELSEWHERE = 'dddddddd-0000-4000-8000-000000000004';
   // A pid no operating system hands out: signalling it is ESRCH.
   const GONE_PID = 2147483646;
   const ago = (ms) => new Date(Date.now() - ms).toISOString();
   const SINCE = ago(30e3);
   const HOLDER_TASK = '參照 Lauren Tan〈All Code Is Slop〉演講';
   const WHY = '修 suite 紅燈 tests/x.test.js';

   function seed(root, id, over) {
       const dir = path.join(root, '.fankeel', 'sessions');
       fs.mkdirSync(dir, { recursive: true });
       const data = Object.assign({ task: 'task ' + id.slice(0, 8), claims: [], stage: 'land', active: true, started: ago(2 * 3600e3), updated: ago(60e3) }, over);
       fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(data, null, 2) + '\n');
   }
   const waitingFor = (over) => ({ waitingFor: Object.assign({ session: HOLDER, why: WHY, since: SINCE, pid: process.pid }, over) });
   const opts = (root) => ({ configDir: tmp('fankeel-waiting-cfg-'), roots: [root], details: false, desktopRoots: [] });
   function rows(root) {
       const reg = station.gather(opts(root)).registries.find((r) => !r.gone);
       return Object.fromEntries(reg.sessions.map((s) => [s.sessionId, s]));
   }
   function three() {
       const root = tmp('fankeel-waiting-');
       seed(root, HOLDER, { task: HOLDER_TASK });
       seed(root, WAITER, waitingFor());
       seed(root, OTHER, {});
       return root;
   }

   test('the waiter row carries waiting, the row waited on carries waitedBy', () => {
       const got = rows(three());
       assert.deepEqual(got[WAITER].waiting, { session: HOLDER, task: HOLDER_TASK, why: WHY, since: SINCE });
       assert.equal(got[WAITER].waitedBy, 0);
       assert.equal(got[HOLDER].waiting, null);
       assert.equal(got[HOLDER].waitedBy, 1);
       assert.equal(got[OTHER].waiting, null);
       assert.equal(got[OTHER].waitedBy, 0);
   });

   test('once waitingFor is cleared both marks are gone', () => {
       const root = three();
       assert.equal(rows(root)[HOLDER].waitedBy, 1);
       seed(root, WAITER, {});
       const got = rows(root);
       assert.equal(got[WAITER].waiting, null);
       assert.equal(got[HOLDER].waitedBy, 0);
   });

   test('a wait whose wait.js has gone draws no mark on either row', () => {
       const root = tmp('fankeel-waiting-');
       seed(root, HOLDER, { task: HOLDER_TASK });
       seed(root, WAITER, waitingFor({ pid: GONE_PID }));
       const got = rows(root);
       assert.equal(got[WAITER].waiting, null);
       assert.equal(got[HOLDER].waitedBy, 0);
   });

   test('a wait on a session this registry does not list keeps an empty task', () => {
       const root = tmp('fankeel-waiting-');
       seed(root, WAITER, waitingFor({ session: ELSEWHERE, why: '' }));
       assert.deepEqual(rows(root)[WAITER].waiting, { session: ELSEWHERE, task: '', why: '', since: SINCE });
   });

   test('a waitingFor whose pid is no number does not stop the page', () => {
       const root = tmp('fankeel-waiting-');
       seed(root, HOLDER, {});
       seed(root, WAITER, waitingFor({ pid: { not: 'a number' } }));
       const got = rows(root);
       assert.equal(got[HOLDER].waitedBy, 0);
       assert.equal(got[WAITER].waiting, null);
   });

   test('lib/mobile.js hands waiting and waitedBy from the gather row to the phone task row', () => {
       const w = { session: HOLDER, task: HOLDER_TASK, why: WHY, since: SINCE };
       const model = { registries: [{ root: '/w', sessions: [
           { sessionId: HOLDER, state: 'live', task: HOLDER_TASK, stage: 'land', waiting: null, waitedBy: 1 },
           { sessionId: WAITER, state: 'live', task: '鄰座等待', stage: 'design', waiting: w, waitedBy: 0 },
           // A row from before station-102 carries neither field.
           { sessionId: OTHER, state: 'live', task: 'old', stage: 'build' },
       ] }] };
       const by = Object.fromEntries(mobile.mobileModel(model, Date.now(), 'h').tasks.map((r) => [r.id, r]));
       assert.deepEqual(by[WAITER].waiting, w);
       assert.equal(by[WAITER].waitedBy, 0);
       assert.equal(by[HOLDER].waiting, null);
       assert.equal(by[HOLDER].waitedBy, 1);
       assert.equal(by[OTHER].waiting, null);
       assert.equal(by[OTHER].waitedBy, 0);
   });

   test('serialize hands waiting and waitedBy to the page', () => {
       const root = three();
       const text = station.serialize(station.gather(opts(root)), {});
       const S = JSON.parse(text.slice('window.STATION = '.length, text.lastIndexOf(';')));
       const by = Object.fromEntries(S.sessions.map((s) => [s.id, s]));
       assert.deepEqual(by[WAITER].waiting, { session: HOLDER, task: HOLDER_TASK, why: WHY, since: SINCE });
       assert.equal(by[HOLDER].waitedBy, 1);
       assert.equal(by[HOLDER].waiting, null);
       assert.equal(by[OTHER].waitedBy, 0);
   });
   ```

2. 跑它，看它失敗（`waiting` 是 `undefined`，gather 與 mobileModel 兩邊都是）：

   ```
   node --test tests/station-waiting-data.test.js
   ```

3. 寫 `waitMarks()`。

   In `lib/station.js`, right after `clipAway()` (it ends at line 493), add:

   ```js
   // station-102 (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §D):
   // each row's `waiting` — the session it waits on, that one's task, its why
   // and since — and `waitedBy`, how many wait on it. Both come from
   // registry.waitersOn, which drops a waiter whose wait.js pid has gone or
   // whose own session is not live, so a broken wait is not drawn at all (the
   // mockup's 等待已斷 state is struck). Only a session some entry names in its
   // waitingFor is asked, so a registry where nobody waits costs no read.
   function waitMarks(root, entries, rows, liveState, now) {
       for (const row of rows) { row.waiting = null; row.waitedBy = 0; }
       const targets = new Set();
       for (const e of entries) {
           const w = e.data && e.data.waitingFor;
           if (w && typeof w === 'object' && typeof w.session === 'string' && w.session) targets.add(w.session);
       }
       if (!targets.size) return;
       const byId = new Map(rows.map((r) => [r.sessionId, r]));
       const taskOf = new Map(entries.map((e) => [e.sessionId, e.data && typeof e.data.task === 'string' ? e.data.task : '']));
       for (const target of targets) {
           let list;
           // A pid no number converts to makes waitersOn throw (tests/task-waiters.test.js); one bad entry draws no mark rather than no page.
           try { list = registry.waitersOn(root, target, liveState, now); } catch (e) { continue; }
           const held = byId.get(target);
           if (held) held.waitedBy = list.length;
           for (const w of list) {
               const row = byId.get(w.sessionId);
               if (row) row.waiting = { session: target, task: taskOf.get(target) || '', why: w.why, since: w.since };
           }
       }
   }
   ```

4. 在 `gather()` 組 liveState 並呼叫它。

   In `lib/station.js`, in `gather()`, right after the `daysOf` arrow (it ends at line 629, before `const registries = [];`), add:

   ```js
       // The liveness registry.waitersOn reads, in lib/live.js readLive's
       // shape, from the scan above: the station is no session, and
       // readLive(dir, null) would answer `known: false` and count every
       // waiter in this config dir as live.
       const ownIds = idsIn(configDir);
       const waitState = { known: Boolean(ownIds), ids: ownIds || new Set(), configDir, others: new Map() };
   ```

   In `lib/station.js`, in `gather()`, right before `sessions.sort((a, b) => (b.updated || 0) - (a.updated || 0));` (line 780), add:

   ```js
           // station-102: who waits on whom in this registry (waitMarks above).
           waitMarks(root, all.entries, sessions, waitState, now);
   ```

5. 讓 `serialize()` 帶出去。

   In `lib/station.js`, in `serialize()`, right after the line `gateAt: s.gateAt, inflight: s.inflight, busy: Boolean(s.busy), subagents: s.subagents || [], shells: s.shells || [],` (line 1187), add:

   ```js
               // station-102: the overview's wait marks (waitMarks in gather).
               waiting: s.waiting || null, waitedBy: s.waitedBy || 0,
   ```

6. 讓 `lib/mobile.js` 把兩欄帶進手機首頁。

   In `lib/mobile.js`, in `rowOf()`, right after the line `away: awayOf(s, now),` (line 101), add:

   ```js
           // station-102: lib/station.js gather's wait marks, for the card's chip and .cr-more lines.
           waiting: s.waiting || null, waitedBy: s.waitedBy || 0,
   ```

7. 跑它，看它通過；再跑既有的 gather 與手機資料測試確認沒壞：

   ```
   node --test tests/station-waiting-data.test.js tests/waiters.test.js tests/projects.test.js tests/mobile-model.test.js tests/mobile-data.test.js
   ```

8. Commit：`git add tests/station-waiting-data.test.js lib/station.js lib/mobile.js`，訊息 `feat(station): rows carry waiting and waitedBy from waitersOn`。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

## Task 2: 桌面總覽畫等待標示

**Files:**
- Modify: `assets/station/live-page.js` — `EN` 表加七個鍵；加 `HOURGLASS`、`WUSER`、`waitMark()`、`waitedMark()`、`jump()`；`row()` 把標示放進 `.sx-wsubs`；`bind()` 攔 `jump-waited`；`page()` 的 `opt` 多 `all`
- Modify: `assets/station/live-page.css` — `.sx-wl` 一行的版面與跳到時的底色
- Read: `tests/station-module.js` — `page(names, station)`、`stringsLeft(name, EN)`，不改
- Read: `tests/station-live-subs.test.js` — `draw()`、`block()` 的寫法照抄，不改
- Test: `tests/station-waiting-desktop.test.js`

**Interfaces:**
- Consumes: `window.STATION.sessions[k].waiting: { session, task, why, since } | null` 與 `.waitedBy: number`（Task 1 產出；本任務的測試直接餵這兩欄，不依賴 Task 1 的程式）。
- Produces: 列外框 `<div class="sx-wsubs" id="row-<id8>">`（只在有標示時帶 id）；`data-block="wait-mark"` 與 `data-block="waited-mark"` 兩個區塊，連結 `<a class="sx-wl-to" href="#row-<id8>" data-action="jump-waited">`；`FK_LIVE.EN` 多七個鍵：`lv.waitOn`、`lv.waitWhyAt`、`lv.waitWhy`、`lv.waitAt`、`lv.waitedBy`、`lv.waitMore`、`lv.waitJump`。

**Flows:** F1

1. 寫失敗的測試。新增 `tests/station-waiting-desktop.test.js`：

   In `tests/station-waiting-desktop.test.js`, the whole file:

   ```js
   'use strict';
   // station-102 (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §D;
   // mockup .fankeel/build/2026-11-16-neighbour-notify/mockup.html, blocks
   // wait-mark and waited-mark): under a running row, 等 <task>（why，HH:MM 起）
   // on the waiter and 有 N 個 session 在等你 on the one waited on, each a link
   // to the other row; nothing once waiting is cleared.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { page, stringsLeft } = require('./station-module.js');

   const NOW = Date.parse('2026-11-16T10:40:00.000Z');
   const SINCE = '2026-11-16T10:31:00.000Z';
   const iso = (minAgo) => new Date(NOW - minAgo * 60000).toISOString();
   const HOLDER = '27982090-7aba-40a1-ac31-890e051253f3';
   const WAITER = '930c6db1-aaba-4641-ba88-02d4b5eaa784';
   const HOLDER_TASK = '參照 Lauren Tan〈All Code Is Slop〉演講';
   const base = (o) => Object.assign({ root: 'F:\\w', project: 'fankeel', pkey: 'F:\\w/fankeel', route: ['design', 'build', 'land'], stage: 'build', state: 'live',
       started: iso(60), updated: iso(1), usd: 0, agentUsd: 0, model: null, gateAt: null, stages: [], days: null, subagents: [], waiting: null, waitedBy: 0 }, o);
   const waiter = (id, task, why, over) => base(Object.assign({ id, task, updated: iso(2),
       waiting: { session: HOLDER, task: HOLDER_TASK, why: why === undefined ? '修 suite 紅燈 tests/x.test.js' : why, since: SINCE } }, over));
   const pair = (why) => [base({ id: HOLDER, task: HOLDER_TASK, waitedBy: 1 }), waiter(WAITER, '鄰座等待', why)];
   const draw = (sessions, lang) => {
       const { win } = page(['tip.js', 'live-page.js'], {});
       if (lang) win.FK_I18N = { lang };
       return win.FK_LIVE.page({ sessions }, { names: {}, now: NOW });
   };
   const block = (html, name) => {
       const i = html.indexOf('data-block="' + name + '"');
       return i < 0 ? null : html.slice(i, html.indexOf('</div></div>', i));
   };
   const hhmm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

   test('the waiter row says whom it waits on, why and since when, as a link to that row', () => {
       const html = draw(pair());
       const b = block(html, 'wait-mark');
       assert.ok(b, 'the wait-mark block is drawn');
       assert.match(b, /<b>等<\/b><a class="sx-wl-to" href="#row-27982090" data-action="jump-waited"/);
       assert.ok(b.includes('>' + HOLDER_TASK + '</a>'), b);
       assert.ok(b.includes('（修 suite 紅燈 tests/x.test.js，' + hhmm(Date.parse(SINCE)) + ' 起）'), b);
       assert.match(html, /<div class="sx-wsubs" id="row-930c6db1"><a class="hm-lv sxr"/);
   });

   test('the row waited on says how many wait and links back to each', () => {
       const html = draw(pair());
       const b = block(html, 'waited-mark');
       assert.ok(b, 'the waited-mark block is drawn');
       assert.match(b, /<b>有 1 個 session 在等你<\/b>/);
       assert.match(b, /<a class="sx-wl-to" href="#row-930c6db1" data-action="jump-waited" title="鄰座等待" aria-label="跳到 鄰座等待">鄰座等待<\/a>/);
       assert.match(html, /<div class="sx-wsubs" id="row-27982090"><a class="hm-lv sxr"/);
   });

   test('no why: only the time sits in the brackets', () => {
       const b = block(draw(pair('')), 'wait-mark');
       assert.ok(b.includes('（' + hhmm(Date.parse(SINCE)) + ' 起）'), b);
       assert.ok(!b.includes('，'), b);
   });

   test('waiting cleared: neither row has a mark, and the row keeps its old frame', () => {
       const html = draw([base({ id: HOLDER, task: HOLDER_TASK }), base({ id: WAITER, task: '鄰座等待' })]);
       assert.equal(block(html, 'wait-mark'), null);
       assert.equal(block(html, 'waited-mark'), null);
       assert.ok(!html.includes('id="row-'), 'no row id without a mark');
       assert.ok(!html.includes('sx-wsubs'), 'no subagents and no marks: the row is one link');
   });

   test('four waiting: two links, then +2', () => {
       const ids = ['11111111', '22222222', '33333333', '44444444'].map((p) => p + '-0000-4000-8000-000000000000');
       const html = draw([base({ id: HOLDER, task: HOLDER_TASK, waitedBy: 4 })].concat(ids.map((id, i) => waiter(id, 'task ' + i))));
       const b = block(html, 'waited-mark');
       assert.match(b, /有 4 個 session 在等你/);
       assert.equal((b.match(/class="sx-wl-to"/g) || []).length, 2);
       assert.match(b, /<span class="more">\+2<\/span>/);
   });

   test('the task and why are escaped', () => {
       const b = block(draw([base({ id: HOLDER, task: HOLDER_TASK, waitedBy: 1 }), waiter(WAITER, 'w', '<b>x</b>')]), 'wait-mark');
       assert.match(b, /&lt;b&gt;x&lt;\/b&gt;/);
       assert.doesNotMatch(b, /<b>x<\/b>/);
   });

   test('a mark\'s link scrolls to the other row and focuses it, and the hash stays', () => {
       const { win, doc } = page(['tip.js', 'live-page.js'], {});
       const on = {};
       doc.addEventListener = (type, fn) => { on[type] = fn; };
       win.FK_LIVE.page({ sessions: pair() }, { names: {}, now: NOW });
       const seen = { scrolled: 0, focused: 0, cls: [] };
       const link = { focus() { seen.focused += 1; } };
       const box = { offsetWidth: 0, scrollIntoView() { seen.scrolled += 1; }, querySelector: (q) => (q === 'a.sxr' ? link : null),
           classList: { add: (c) => seen.cls.push(c), remove() {} } };
       doc.getElementById = (id) => (id === 'row-27982090' ? box : null);
       let prevented = false;
       const a = { getAttribute: (k) => (k === 'href' ? '#row-27982090' : null), closest: (q) => (q === '[data-action="jump-waited"]' ? a : null) };
       on.click({ target: a, preventDefault() { prevented = true; } });
       assert.equal(prevented, true);
       assert.deepEqual([seen.scrolled, seen.focused, seen.cls], [1, 1, ['sx-land']]);
       assert.equal(win.location.hash, '#/');
       const lost = { getAttribute: () => '#row-ffffffff', closest: (q) => (q === '[data-action="jump-waited"]' ? lost : null) };
       on.click({ target: lost, preventDefault() {} });
       assert.equal(seen.scrolled, 1, 'no such row: nothing moves');
   });

   test('EN: the marks carry no CJK, and every string has an EN key', () => {
       const html = draw([base({ id: HOLDER, task: 'All Code Is Slop', waitedBy: 1 }),
           waiter(WAITER, 'neighbour wait', 'suite red', { waiting: { session: HOLDER, task: 'All Code Is Slop', why: 'suite red', since: SINCE } })], 'en');
       for (const name of ['wait-mark', 'waited-mark']) assert.ok(!/[\u3400-\u9fff\uff00-\uffef]/.test(block(html, name)), block(html, name));
       const { win } = page(['tip.js', 'live-page.js'], {});
       assert.deepEqual(stringsLeft('live-page.js', win.FK_LIVE.EN), []);
   });

   test('the stylesheet carries the mark line and the landing tint', () => {
       const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'live-page.css'), 'utf8');
       for (const sel of ['.sx-wl .sa-h{', '.sx-wl-to{', '.sx-wl-why{', '.sx-wl-list{', '.sx-wsubs.sx-land>.hm-lv{']) assert.ok(css.includes(sel), sel);
       assert.match(css, /prefers-reduced-motion:reduce\)\{\.sx-wsubs\.sx-land>\.hm-lv\{animation:none/);
   });
   ```

2. 跑它，看它失敗：

   ```
   node --test tests/station-waiting-desktop.test.js
   ```

3. 加英文字串。

   In `assets/station/live-page.js`, in the `EN` table, right after `'lv.icOff': 'serve has stopped; reconnect to read again',` (line 69), add:

   ```js
           'lv.waitOn': 'Waiting on',
           'lv.waitWhyAt': '({why}, since {t})',
           'lv.waitWhy': '({why})',
           'lv.waitAt': '(since {t})',
           'lv.waitedBy': '{n} session(s) waiting on you',
           'lv.waitMore': '{n} more waiting',
           'lv.waitJump': 'Go to {task}',
   ```

4. 加兩個標示與跳轉。

   In `assets/station/live-page.js`, right after `function subs(s, now) { … }` (it ends at line 275, before `function row(`), add:

   ```js
       // station-102 (neighbour-notify design §D; mockup blocks wait-mark and
       // waited-mark): one line under a running row, beside live-subagents. The
       // waiter says whom it waits on, why and since when; the one waited on says
       // how many, and names the first two from the same sessions. A broken wait
       // never reaches here: lib/station.js reads it through registry.waitersOn,
       // which drops a wait.js that has gone.
       var HOURGLASS = '<svg class="ico sx-wl-i" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"'
           + ' stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/>'
           + '<path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>';
       var WUSER = '<svg class="ico sx-wl-i" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"'
           + ' stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>';
       function id8(id) { return String(id || '').slice(0, 8); }
       function jumpLink(id, label) {
           return '<a class="sx-wl-to" href="#row-' + esc(id8(id)) + '" data-action="jump-waited" title="' + esc(label) + '"'
               + ' aria-label="' + esc(loc('lv.waitJump', '跳到 {task}', { task: label })) + '">' + esc(label) + '</a>';
       }
       function waitMark(s) {
           var w = s.waiting;
           if (!w || !w.session) return '';
           var to = w.task || id8(w.session), at = ms(w.since), t = isFinite(at) ? when(at).slice(6) : '';
           var why = w.why ? (t ? loc('lv.waitWhyAt', '（{why}，{t} 起）', { why: w.why, t: t }) : loc('lv.waitWhy', '（{why}）', { why: w.why }))
               : t ? loc('lv.waitAt', '（{t} 起）', { t: t }) : '';
           return '<div class="lane-subs sx-subs sx-wl" data-block="wait-mark"><div class="sa-h">' + HOURGLASS + '<b>' + esc(loc('lv.waitOn', '等')) + '</b>'
               + jumpLink(w.session, to) + (why ? '<span class="sx-wl-why" title="' + esc(why) + '">' + esc(why) + '</span>' : '') + '</div></div>';
       }
       function waitedMark(s, o) {
           var n = s.waitedBy || 0;
           if (!n) return '';
           var id = String(s.id), list = (o.all || []).filter(function (x) { return x.waiting && x.waiting.session === id; });
           var shown = list.slice(0, 2), rest = list.length - shown.length;
           return '<div class="lane-subs sx-subs sx-wl" data-block="waited-mark"><div class="sa-h">' + WUSER
               + '<b>' + esc(loc('lv.waitedBy', '有 {n} 個 session 在等你', { n: n })) + '</b>'
               + (shown.length ? '<span class="sx-wl-list">' + shown.map(function (x) { return jumpLink(x.id, x.task || id8(x.id)); }).join('')
                   + (rest > 0 ? '<span class="more" title="' + esc(loc('lv.waitMore', '另 {n} 個在等', { n: rest })) + '">+' + rest + '</span>' : '') + '</span>' : '')
               + '</div></div>';
       }
       // A mark's link: scroll to the other row and focus it without touching
       // location.hash — #row-… is no route, and the router would redraw. A row
       // not on the page (the one waited on may sit under 可能停了) moves nothing.
       function jump(a, e) {
           if (e && typeof e.preventDefault === 'function') e.preventDefault();
           var id = String(a.getAttribute('href') || '').replace(/^#/, '');
           var box = id && typeof doc.getElementById === 'function' ? doc.getElementById(id) : null;
           if (!box) return;
           var link = typeof box.querySelector === 'function' ? box.querySelector('a.sxr') : null;
           if (typeof box.scrollIntoView === 'function') box.scrollIntoView({ block: 'center' });
           if (link && typeof link.focus === 'function') link.focus({ preventScroll: true });
           if (box.classList) { box.classList.remove('sx-land'); void box.offsetWidth; box.classList.add('sx-land'); }
       }
   ```

5. 讓 `row()` 把標示放進外框。

   In `assets/station/live-page.js`, in `row()`, replace the last two lines

   ```text
           var sub = subs(s, o.now);
           return sub ? '<div class="sx-wsubs">' + a + sub + '</div>' : a;
   ```

   with, in `assets/station/live-page.js`:

   ```js
           var marks = waitMark(s) + waitedMark(s, o), sub = subs(s, o.now) + marks;
           // Only a row with a mark carries an id: it is what a mark on the other row jumps to.
           return sub ? '<div class="sx-wsubs"' + (marks ? ' id="row-' + id8 + '"' : '') + '>' + a + sub + '</div>' : a;
   ```

   （`row()` 裡的 `id8` 是第 277 行的區域變數，已經 `esc` 過，遮住了上面的 `id8()` 函式，照用即可。）

6. 攔點擊、交出 sessions。

   In `assets/station/live-page.js`, in `bind()`'s click listener, right after the line `if (sm && sm.parentNode) openUn[sm.getAttribute('data-lv-sum')] = !sm.parentNode.open;` (line 298), add:

   ```js
               var jw = t && typeof t.closest === 'function' ? t.closest('[data-action="jump-waited"]') : null;
               if (jw) { jump(jw, e); return; }
   ```

   In `assets/station/live-page.js`, in `page()`, replace the `opt` line pair

   ```text
           var opt = { names: o.names || {}, now: isFinite(o.now) ? o.now : Date.now(), clear: o.clear, acctNames: names, badges: known,
               gates: (S && S.gates) || {}, serve: Boolean(o.serve) };
   ```

   with, in `assets/station/live-page.js`:

   ```js
           var opt = { names: o.names || {}, now: isFinite(o.now) ? o.now : Date.now(), clear: o.clear, acctNames: names, badges: known,
               gates: (S && S.gates) || {}, serve: Boolean(o.serve), all: all };
   ```

7. 加樣式。

   In `assets/station/live-page.css`, right after `.dlist>.sx-wsubs:first-child>.hm-lv{border-top:0}` (line 128), add:

   ```css
   /* station-102 (mockup .fankeel/build/2026-11-16-neighbour-notify/mockup.html, blocks wait-mark and
      waited-mark): who waits on whom, one line under the row beside live-subagents; a jump lands with one short tint. */
   .sx-wl .sa-h{align-items:center;min-width:0;white-space:nowrap;font-size:12px;padding-bottom:0}
   .sx-wl .sa-h>.sx-wl-i{width:13px;height:13px;flex:none;color:var(--muted)}
   .sx-wl .sa-h>b{flex:none}
   .sx-wl-to{flex:0 1 auto;min-width:0;max-width:46%;overflow:hidden;text-overflow:ellipsis;color:var(--ink);text-decoration:underline;text-decoration-color:var(--rule2);text-underline-offset:3px;border-radius:4px}
   .sx-wl-to:hover{text-decoration-color:var(--keel-mid)}
   .sx-wl-to:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
   .sx-wl-why{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis}
   .sx-wl-list{display:flex;gap:10px;flex:1 1 0;min-width:0;overflow:hidden}
   .sx-wl-list .sx-wl-to{max-width:none}
   .sx-wl-list .more{flex:none;color:var(--muted)}
   .sx-wsubs.sx-land>.hm-lv{animation:sx-land .9s ease-out}
   @keyframes sx-land{from{background:color-mix(in srgb,var(--keel) 18%,transparent)}to{background:transparent}}
   @media (prefers-reduced-motion:reduce){.sx-wsubs.sx-land>.hm-lv{animation:none;background:color-mix(in srgb,var(--keel) 10%,transparent)}}
   ```

8. 跑它，看它通過；再跑既有的總覽測試：

   ```
   node --test tests/station-waiting-desktop.test.js tests/station-live-subs.test.js tests/station-live.test.js tests/station-live-redesign.test.js tests/station-live-fit.test.js tests/station-contrast-faint.test.js
   ```

9. Commit：`git add tests/station-waiting-desktop.test.js assets/station/live-page.js assets/station/live-page.css`，訊息 `feat(station): overview rows mark who waits on whom`。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests. A render reviewer then checks the drawn overview against the mockup's `wait-mark` and `waited-mark` blocks (typical and extreme), the 等待已斷 state excepted.

## Task 3: 手機首頁畫等待標示

**Files:**
- Modify: `assets/station/mobile.js:18-700` — `STR.zh`、`STR.en` 各加一行字串；加 `waitChip()`、`waitLines()`、`jumpTo()`；`card()` 的卡片 id、chip 與 `.cr-more` 行
- Modify: `assets/station/mobile.js:2212-2420` — 點擊處理攔 `jump-waited`；`api` 多 `jumpTo`
- Modify: `assets/station/mobile.css:700-760` — `.sm-wait` 行、`.sm-to` 連結、兩個 chip 並排、跳到時的底色
- Read: `lib/mobile.js` — `rowOf()`（第 93-103 行）由 Task 1 帶出兩欄，不改
- Read: `tests/mobile-away.test.js` — `task()`、`home()`、`P.screen` 的呼叫照抄，不改
- Test: `tests/station-waiting-mobile.test.js`

**Interfaces:**
- Consumes: `/station/mobile.json` 的 `tasks[k].waiting: { session, task, why, since } | null` 與 `.waitedBy: number`（Task 1 經 `lib/mobile.js` `rowOf()` 產出；本任務的測試直接放在首頁 task 上，不依賴 Task 1 的程式）。
- Produces: 卡片 `<div class="cr…" id="m-<id8>">`（只在有標示時帶 id）；`.cr-2` 裡 `<span class="st away" data-block="wait-mark">` 或 `data-block="waited-mark"`；`.cr-more` 頂 `<p class="sm-away sm-wait" data-block="wait-mark|waited-mark">`；連結 `<a class="sm-to" href="#m-<id8>" data-action="jump-waited">`；`FK_M.jumpTo(d, href) → boolean`。

**Flows:** F1

1. 寫失敗的測試。新增 `tests/station-waiting-mobile.test.js`：

   In `tests/station-waiting-mobile.test.js`, the whole file:

   ```js
   'use strict';
   // station-102 (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §D;
   // mockup .fankeel/build/2026-11-16-neighbour-notify/mockup.html, blocks
   // wait-mark and waited-mark): on /m a waiting card wears 等鄰座 and, expanded,
   // says whom it waits on; the card waited on wears N 在等 and names the waiter.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const P = require('../assets/station/mobile.js');

   const NOW = new Date(2026, 10, 16, 10, 40).getTime();
   const SINCE = new Date(2026, 10, 16, 10, 31).toISOString();
   const HOLDER = '27982090-7aba-40a1-ac31-890e051253f3';
   const WAITER = '930c6db1-aaba-4641-ba88-02d4b5eaa784';
   const HOLDER_TASK = '參照 Lauren Tan〈All Code Is Slop〉演講';
   const APP = { mode: 'app' };
   const task = (over) => Object.assign({
       id: HOLDER, root: '/w', task: HOLDER_TASK, project: 'fankeel', stage: 'land', route: ['build', 'verify', 'land'],
       state: 'running', attached: false, background: [], last: null, holdUntil: null, updated: NOW - 60e3, gate: false, machine: 'h',
       away: null, waiting: null, waitedBy: 0,
   }, over);
   const waiter = (id, name, why) => task({ id, task: name, stage: 'design', waiting: { session: HOLDER, task: HOLDER_TASK, why: why === undefined ? '修 suite 紅燈 tests/x.test.js' : why, since: SINCE } });
   const home = (tasks) => ({ host: 'h', at: NOW, gates: [], tasks, done: [] });
   const open = (...ids) => Object.assign({}, APP, { open: Object.fromEntries(ids.map((id) => ['sc:' + id, true])) });
   const draw = (tasks, ui) => P.screen(home(tasks), P.parseRoute('#/'), NOW, ui || APP);
   const pair = (why) => [task({ waitedBy: 1 }), waiter(WAITER, '鄰座等待', why)];

   test('the waiting card wears 等鄰座, the card waited on wears 1 在等', () => {
       const html = draw(pair());
       assert.match(html, /<span class="st away" data-block="wait-mark"><svg class="ic" aria-hidden="true"><use href="#i-hourglass"\/><\/svg>等鄰座<\/span>/);
       assert.match(html, /<span class="st away" data-block="waited-mark"><svg class="ic" aria-hidden="true"><use href="#i-user"\/><\/svg>1 在等<\/span>/);
       assert.match(html, /<div class="cr" id="m-930c6db1"/);
       assert.match(html, /<div class="cr" id="m-27982090"/);
   });

   test('expanded, the waiter says whom it waits on, why and since when, as a link to that card', () => {
       const html = draw(pair(), open(WAITER));
       assert.match(html, /<p class="sm-away sm-wait" data-block="wait-mark">/);
       assert.ok(html.includes('等 <a class="sm-to" href="#m-27982090" data-action="jump-waited">' + HOLDER_TASK + '</a>'), html);
       assert.ok(html.includes('<span class="sm-w2">（修 suite 紅燈 tests/x.test.js，10:31 起）</span>'), html);
   });

   test('expanded, the card waited on says how many and links to the waiter', () => {
       const html = draw(pair(), open(HOLDER));
       assert.match(html, /<p class="sm-away sm-wait" data-block="waited-mark">/);
       assert.match(html, /<span class="sm-w1">有 1 個 session 在等你<\/span>/);
       assert.match(html, /<a class="sm-to" href="#m-930c6db1" data-action="jump-waited">鄰座等待<\/a>/);
   });

   test('four waiting: the chip says 4, the line names one and +3', () => {
       const ids = ['11111111', '22222222', '33333333', '44444444'].map((p) => p + '-0000-4000-8000-000000000000');
       const html = draw([task({ waitedBy: 4 })].concat(ids.map((id, i) => waiter(id, 'task ' + i))), open(HOLDER));
       assert.match(html, /4 在等<\/span>/);
       const at = html.indexOf('<p class="sm-away sm-wait" data-block="waited-mark">');
       const line = html.slice(at, html.indexOf('</p>', at));
       assert.equal((line.match(/class="sm-to"/g) || []).length, 1);
       assert.match(line, /<span class="more">\+3<\/span>/);
   });

   test('no why: only the time sits in the brackets', () => {
       const html = draw(pair(''), open(WAITER));
       assert.ok(html.includes('<span class="sm-w2">（10:31 起）</span>'), html);
   });

   test('waiting cleared: no chip, no line, no card id', () => {
       const html = draw([task(), task({ id: WAITER, task: '鄰座等待' })], open(HOLDER, WAITER));
       assert.doesNotMatch(html, /wait-mark|waited-mark|sm-wait/);
       assert.doesNotMatch(html, /<div class="cr[^"]*" id="m-/);
   });

   test('the task and why are escaped', () => {
       const html = draw([task({ waitedBy: 1 }), waiter(WAITER, 'w', '<b>x</b>')], open(WAITER));
       assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
       assert.doesNotMatch(html, /<b>x<\/b>/);
   });

   test('jumpTo scrolls to the card and focuses its link; a card not on the page moves nothing', () => {
       const seen = { scrolled: 0, focused: 0, cls: [] };
       const link = { focus() { seen.focused += 1; } };
       const box = { offsetWidth: 0, scrollIntoView() { seen.scrolled += 1; }, querySelector: (q) => (q === '.cr-a' ? link : null),
           classList: { add: (c) => seen.cls.push(c), remove() {} } };
       const d = { getElementById: (id) => (id === 'm-27982090' ? box : null) };
       assert.equal(P.jumpTo(d, '#m-27982090'), true);
       assert.deepEqual([seen.scrolled, seen.focused, seen.cls], [1, 1, ['cr-land']]);
       assert.equal(P.jumpTo(d, '#m-ffffffff'), false);
       assert.equal(seen.scrolled, 1);
   });

   test('both languages carry the keys, and the stylesheet the classes', () => {
       const src = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.js'), 'utf8');
       for (const key of ['st.waiting', 'st.waited', 'sc.waitOn', 'sc.waitWhyAt', 'sc.waitWhy', 'sc.waitAt', 'sc.waitedBy']) {
           assert.equal((src.match(new RegExp("'" + key.replace('.', '\\.') + "':", 'g')) || []).length, 2, key);
       }
       P.setLang('en');
       try {
           const html = draw([task({ task: 'All Code Is Slop', waitedBy: 1 }),
               task({ id: WAITER, task: 'neighbour wait', waiting: { session: HOLDER, task: 'All Code Is Slop', why: 'suite red', since: SINCE } })], open(HOLDER, WAITER));
           const marks = (html.match(/<p class="sm-away sm-wait"[\s\S]*?<\/p>/g) || []).join('');
           assert.ok(marks.length > 0);
           assert.ok(!/[\u3400-\u9fff\uff00-\uffef]/.test(marks), marks);
       } finally {
           P.setLang('zh');
       }
       const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
       for (const sel of ['.sm-wait>.sm-w{', '.sm-w1{', '.sm-w2{', '.sm-to{', '.cr-2 .st+.st{', '.cr.cr-land{']) assert.ok(css.includes(sel), sel);
   });
   ```

2. 跑它，看它失敗：

   ```
   node --test tests/station-waiting-mobile.test.js
   ```

3. 加字串，兩種語言各一行。

   In `assets/station/mobile.js`, in `STR.zh`, right after the line holding `'sc.stuck': '卡住：{w} · {r}'` (line 33), add:

   ```js
               'st.waiting': '等鄰座', 'st.waited': '{n} 在等', 'sc.waitOn': '等', 'sc.waitWhyAt': '（{why}，{t} 起）', 'sc.waitWhy': '（{why}）', 'sc.waitAt': '（{t} 起）', 'sc.waitedBy': '有 {n} 個 session 在等你',
   ```

   In `assets/station/mobile.js`, in `STR.en`, right after the line holding `'sc.stuck': 'stuck: {w} · {r}'` (line 121), add:

   ```js
               'st.waiting': 'waiting', 'st.waited': '{n} waiting', 'sc.waitOn': 'Waiting on', 'sc.waitWhyAt': '({why}, since {t})', 'sc.waitWhy': '({why})', 'sc.waitAt': '(since {t})', 'sc.waitedBy': '{n} session(s) waiting on you',
   ```

4. 加 chip、行與跳轉。

   In `assets/station/mobile.js`, right after `function awayChip(x) { … }` (line 480), add:

   ```js
       // station-102 (neighbour-notify design §D; mockup blocks wait-mark and waited-mark): beside the state
       // chip, the card waits on a neighbour or has some waiting on it. A broken wait never reaches here:
       // lib/station.js reads it through registry.waitersOn, which drops a wait.js that has gone.
       function waitChip(x) {
           if (x.waiting && x.waiting.session) return '<span class="st away" data-block="wait-mark">' + ic('hourglass') + t('st.waiting') + '</span>';
           return x.waitedBy > 0 ? '<span class="st away" data-block="waited-mark">' + ic('user') + t('st.waited', { n: x.waitedBy }) + '</span>' : '';
       }
       function waitsOn(x) { return Boolean((x.waiting && x.waiting.session) || x.waitedBy > 0); }
       // The lines at the top of .cr-more: whom this card waits on, why and since when; or how many wait
       // on it, naming the first from the same list. Each name links to the other card.
       function waitLines(x, m) {
           var out = [], w = x.waiting, toLink = function (id, label) {
               return '<a class="sm-to" href="#m-' + esc(String(id).slice(0, 8)) + '" data-action="jump-waited">' + esc(label) + '</a>';
           };
           if (w && w.session) {
               var at = Date.parse(w.since), tm = num(at) ? hm(at) : '';
               var why = w.why ? (tm ? t('sc.waitWhyAt', { why: w.why, t: tm }) : t('sc.waitWhy', { why: w.why })) : tm ? t('sc.waitAt', { t: tm }) : '';
               out.push('<p class="sm-away sm-wait" data-block="wait-mark">' + ic('hourglass') + '<span class="sm-w"><span class="sm-w1">' + t('sc.waitOn') + ' '
                   + toLink(w.session, w.task || String(w.session).slice(0, 8)) + '</span>' + (why ? '<span class="sm-w2">' + esc(why) + '</span>' : '') + '</span></p>');
           }
           if (x.waitedBy > 0) {
               var id = String(x.id), list = ((m && m.tasks) || []).filter(function (y) { return y.waiting && y.waiting.session === id; });
               out.push('<p class="sm-away sm-wait" data-block="waited-mark">' + ic('user') + '<span class="sm-w"><span class="sm-w1">' + esc(t('sc.waitedBy', { n: x.waitedBy })) + '</span>'
                   + (list.length ? '<span class="sm-w1 sm-wl">' + toLink(list[0].id, list[0].task || String(list[0].id).slice(0, 8))
                       + (list.length > 1 ? '<span class="more">+' + (list.length - 1) + '</span>' : '') + '</span>' : '') + '</span></p>');
           }
           return out;
       }
       // A wait line's link: scroll to the other card and focus it without touching location.hash —
       // #m-… is no route, and the router would redraw. False when that card is not on the page.
       function jumpTo(d, href) {
           var box = d && d.getElementById ? d.getElementById(String(href || '').replace(/^#/, '')) : null;
           if (!box) return false;
           if (box.scrollIntoView) box.scrollIntoView({ block: 'center' });
           var go = box.querySelector ? box.querySelector('.cr-a') : null;
           if (go && go.focus) go.focus({ preventScroll: true });
           if (box.classList) { box.classList.remove('cr-land'); void box.offsetWidth; box.classList.add('cr-land'); }
           return true;
       }
   ```

5. 改 `card()`。

   In `assets/station/mobile.js`, in `card()`, replace `var more = [];` (line 671) with:

   ```js
           var more = waitLines(x, m);
   ```

   In `assets/station/mobile.js`, in `card()`'s `return` (line 689), replace its first line

   ```text
           return '<div class="cr' + (kind ? ' ' + kind : '') + (more.length ? '' : ' go') + '" data-row="' + rowKey(m, x) + '"><a class="cr-a" href="' + shash(m, x) + esc(x.id) + '"><span class="cr-b">'
   ```

   with, in `assets/station/mobile.js`:

   ```js
           return '<div class="cr' + (kind ? ' ' + kind : '') + (more.length ? '' : ' go') + '"' + (waitsOn(x) ? ' id="m-' + esc(String(x.id).slice(0, 8)) + '"' : '') + ' data-row="' + rowKey(m, x) + '"><a class="cr-a" href="' + shash(m, x) + esc(x.id) + '"><span class="cr-b">'
   ```

   and in the same `return`, replace `+ chip(x) + awayChip(x) + mtag(m, x, u) +` (line 691) with, in `assets/station/mobile.js`:

   ```js
               + chip(x) + awayChip(x) + waitChip(x) + mtag(m, x, u) +
   ```

6. 點擊處理與 export。

   In `assets/station/mobile.js`, in the click listener, right after `var action = el.getAttribute('data-action');` (line 2223), add:

   ```js
               if (action === 'jump-waited') { if (e.preventDefault) e.preventDefault(); jumpTo(d, el.getAttribute('href')); return; }
   ```

   In `assets/station/mobile.js`, in `var api = {` (line 2412), replace its last line `shrink: shrink, fitEdge: fitEdge, focusAt: focusAt, gateForm: gateForm, gateSync: gateSync,` with:

   ```js
           shrink: shrink, fitEdge: fitEdge, focusAt: focusAt, gateForm: gateForm, gateSync: gateSync, jumpTo: jumpTo,
   ```

7. 加樣式。

   In `assets/station/mobile.css`, right after `.cr-more .sm-last span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}` (line 737), add:

   ```css
   /* station-102 (mockup .fankeel/build/2026-11-16-neighbour-notify/mockup.html, blocks wait-mark and waited-mark):
      the wait lines at the top of .cr-more, a second chip beside the state, and one short tint where a jump lands. */
   .cr-2 .st+.st{margin-left:0}
   .sm-wait>.sm-w{display:grid;min-width:0}
   .sm-w1{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
   .sm-wl{display:flex;gap:8px}
   .sm-wl .sm-to{min-width:0;overflow:hidden;text-overflow:ellipsis}
   .sm-w1 .more{flex:none;color:var(--muted)}
   .sm-w2{min-width:0;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;color:var(--muted)}
   .sm-to{color:var(--ink);text-decoration:underline;text-decoration-color:var(--rule2);text-underline-offset:3px;border-radius:4px}
   .sm-to:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
   .cr.cr-land{animation:cr-land .9s ease-out}
   @keyframes cr-land{from{background:color-mix(in srgb,var(--keel) 18%,transparent)}to{background:transparent}}
   @media (prefers-reduced-motion:reduce){.cr.cr-land{animation:none;background:color-mix(in srgb,var(--keel) 10%,transparent)}}
   ```

8. 跑它，看它通過；再跑既有的手機卡片測試：

   ```
   node --test tests/station-waiting-mobile.test.js tests/mobile-away.test.js tests/mobile-spacing.test.js tests/station-mobile-cards.test.js tests/station-mobile-compact-lists.test.js tests/design-rules-mobile-web.test.js
   ```

9. Commit：`git add tests/station-waiting-mobile.test.js assets/station/mobile.js assets/station/mobile.css`，訊息 `feat(station): phone cards mark who waits on whom`。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests. A render reviewer then checks the drawn /m home against the mockup's phone `wait-mark` and `waited-mark` blocks (typical and extreme), the 等待已斷 state excepted.

## Coverage

| promise | task |
|---|---|
| When 一個 session 停下來等鄰座，使用者 wants to 在站頁總覽看出誰在等誰，so that 停著的 session 不被當成卡死。 | Task 2, Task 3 |
| F1 看哪個 session 在等誰：等待者列下顯示「等 <對方任務>（<why>，<HH:MM> 起）」，被等的一方顯示「有 N 個 session 在等你」；點等待標示跳到對方那列（`data-action="jump-waited"`） | Task 2（總覽）, Task 3（手機首頁） |
| why 空：不印括號裡的 why；等待者數 0：不畫標示 | Task 2, Task 3 |
| mockup 畫的「等待已斷」錯誤狀態不做：`waitersOn` 已經略過 wait.js pid 不在的等待者 | struck — 設計自己刪的；Task 1 的 `a wait whose wait.js has gone draws no mark on either row` 釘住「斷了就不畫」 |
| `lib/station.js` 的 session 資料多帶 `waiting: { session, task, why, since } \| null` 與 `waitedBy: n`（用 `waitersOn`）。 | Task 1 |
| 桌面總覽：照 mockup 在列下 `.sx-wsubs` 一行；手機首頁：`.st.away` chip 與 `.cr-more` 頂的 `.sm-away` 行。 | Task 2（桌面）, Task 3（手機） |
| D：待辦 station-102 的完成條件（兩列各帶標示，`waitingFor` 清掉後消失）＋ render 檢查對 mockup。 | Task 1（資料：`once waitingFor is cleared both marks are gone`；手機資料：`lib/mobile.js hands waiting and waitedBy from the gather row to the phone task row`）, Task 2、Task 3（畫面與 render 審查） |
