---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點（第三輪）— H2 station data Implementation Plan

**Goal:** `lib/station.js` 給新首頁與各頁四樣資料：每個帳號的 5h 用完時刻 `out5`、最近 14 天的走勢 `series`、每個專案全部的關卡 `projects[].gates`，以及進行中與停止的 session 都取登記表 `accounts` 最新一筆的帳號（entry-8）。
**Architecture:** 全在 `lib/station.js` 一檔：`gather()` 的帳號改由新的 `latestAccount(data)` 讀登記表 `accounts` 最後一對，`serialize()` 用新的 `accountKeyOf(q, uuid)` 把 uuid 對到額度帳號；`accountQuota()` 對每個帳號多算 `out5`（H1 的 `forecast5h`），`serialize()` 頂層多 `series`（新的 `seriesOf`），每個 `projects[]` 多 `gates`（新的 `gatesOf`）。不加匯出名，欄位只增不改名。
**Tech Stack:** Node.js `>=22.13`（package.json `engines`），`node:test` + `node:assert/strict`，無任何 npm 依賴。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

索引：[2026-11-18-station-rework-index.md](2026-11-18-station-rework-index.md)，本組是 `H2 station data`，等 H1 做完 `forecast5h` 再動（build order）；L、M、N、O、P、T 等本組。

## Global Constraints

- 來源：`node F:/ymlab/fankeel/scripts/map.js` 印 `2906 markdown files, 11 planned, not built, 707 retired, 919 undeclared`，map 是 HEAD `d33c7abd4` 的快照；本計畫的行號全部在 `d33c7abd4` 讀過。專案根沒有 CLAUDE.md（`CONTRIBUTING.md:8`），慣例取自 `CONTRIBUTING.md` 與既有程式。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 reach 進 `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）。
- 每個匯出名都要有 importer（`CONTRIBUTING.md:24`）。本組不加匯出名：`latestAccount`、`accountKeyOf`、`seriesOf`、`gatesOf`、`SERIES_DAYS` 都是 `lib/station.js` 內部名字；`module.exports`（`lib/station.js:1528`）一字不改。
- 新測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`，`tests/source.test.js`）。
- 不加依賴（`CONTRIBUTING.md:41`）。
- 4 格空白縮排、`'use strict';`、單引號、分號，照 `lib/station.js` 現狀。
- `lib/station.js` 有 1528 行，超過 `READ_CAP` 1500（`lib/plantasks.js`），所以 `Modify:` 一律帶行段。
- 產出的 station 檔不得手改（`CONTRIBUTING.md:26`）；本組只改產生它的 `serialize()`。
- `serialize()` 的既有欄位名與意義不改：`sessions[].accountId` 仍是 uuid、`sessions[].account` 仍是額度帳號鍵（7d reset 的 `resetKey`，`lib/quota.js:145-155`），`quota.accounts` 仍是 `quotaOf` 的帳號列只多欄位。`tests/station-quota-data.test.js:35-48` 與 `tests/station-accounts.test.js:63-145` 釘住這些，必須維持綠。
- 介面形狀照索引 `## 共用介面` 逐字：`forecast5h(rows, steps) → { last: number, out: number | null }`（H1 產出）；`quota[].out5: number | null`；`series: { days: string[], landed: number[], usd: number[], sessions: number[] }`，14 天、`YYYY-MM-DD`、舊到新、三陣列與 `days` 等長；`projects[].gates: { session: string, stage: string, waitMs: number }[]` 等最久在前；`sessions[].account` 欄位名不變。
- 暫存目錄只用 `require('./tmp.js')`（`tests/station-quota-data.test.js:11`）。
- 測試指令：`package.json` 的 `"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`；implementer 只跑自己的測試檔：`node --test --require ./tests/subprocess-timeout.js tests/<file>.test.js`，不跑全套。
- Commit 訊息照 `git log`：`feat: …`／`fix: …`／`test: …`，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。升版不在本組（land 時在 main 統一跑 `scripts/version.js`）。

## Risks

- H1 的 `forecast5h` 讀 row 的哪些欄位，本計畫寫時還沒有程式 — Task 2 — Step 3 前先讀 `lib/quota.js` 的 `forecast5h` 本體：本組照 `forecast`（`lib/quota.js:248-260`）的呼叫法傳 `quotaOf` 同一份 `accountsOf(...).accounts[i].rows`（每列 `{ at, session, account, five, fiveResets, seven, sevenResets }`，`lib/quota.js:132-136`）與 `stepsOf(rows, 'five', now)`；若 H1 回 `null` 而不是物件，Step 3 的 `f && Number.isFinite(f.out)` 已接住。
- 索引寫 `quota[].out5`，但 `serialize()` 輸出的額度是 `quota: { accounts: [...] }`（`lib/station.js:1188`）— Task 2 — 欄位落在 `STATION.quota.accounts[].out5`，測試照這個路徑斷言；L、P、T 讀同一處（見 notes 檔）。
- `projects[]` 一列是一個 registry root（`lib/station.js:1166-1171`），不是 `Projects.tsx:52` `rowsOf` 的 pkey — Task 2 — `gates` 照索引放在每個 `projects[]` 上；O 要按 pkey 分時以 `gates[].session` 對 `sessions[].id` 取 `pkey`（見 notes 檔）。
- 第二次讀 limits 會不會加磁碟成本：`limitsRows` 以檔案 stamp 快取解析結果（`lib/quota.js:109-113`）— Task 2 — 同一次 `accountQuota` 內第二次呼叫只走 `statSync` 與快取。
- entry-8 改了帳號來源，`tests/station-accounts.test.js:97-145` 的 Desktop 與設定目錄情境會不會變 — Task 1 — 那些夾具都沒有 `accounts` 陣列，`latestAccount` 回落 `data.account` 再回落 `accountFor`，與現在同順序；Step 4 跑那一檔確認。
- 本地日界：`series` 用本地日（`detail.dayOf`，`lib/detail.js:524-527`），測試若用 `Date.now()` 在午夜附近會跨日 — Task 2 — 測試把 `m.generatedAt` 設成固定的本地 15:00，所有時間相對它寫。

## Task 1: entry-8 — 帳號取登記表 `accounts` 最新一筆

**Files:**
- Modify: `lib/station.js:575-1262` — 新增 `latestAccount(data)`（放在 `gather` 之前）；`gather()` :679-684 的 `account` 改讀它；新增 `accountKeyOf(q, uuid)`（放在 `accountQuota` 之前）；`serialize()` :1239 的 `account` 先取 `accountKeyOf`
- Read: `lib/registry.js` — `touch`（:530-564）寫 `account` 與 `accounts`（`[ISO 時間, uuid]` 對，最多 `ACCOUNTS_CAP` 10）；測試用 `ensureLayout`、`writeSession`
- Read: `lib/quota.js` — 測試用 `resetKey(ms)`；`accountsOf`（:164-205）的 `uuids` 是每個帳號鍵讀到過的 uuid，多的在前
- Read: `tests/station-quota-data.test.js` — 夾具寫法（:15-33）照抄
- Read: `tests/station-accounts.test.js` — Step 4 跑它，本任務不改
- Read: `lib/profile.js` — Dispatch 行引用的 `dispatchFor`（:522-526），不改
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/station-account-latest.test.js`

**Interfaces:**
- Consumes: `registry.touch` 已寫好的 `data.accounts: [string, string][]`（`lib/registry.js:549-564`）；`q.accounts[].uuids: string[]`、`q.bySession: { [sessionId]: string }`（`lib/quota.js:198-204`）
- Produces: `sessions[].account` — 進行中與停止的 session 都取登記表 `accounts` 最新一筆的帳號（entry-8）；欄位名不變。具體：`sessions[].accountId` = 最新一對的 uuid（沒有 `accounts` 時取 `data.account`，都沒有且進行中時取 `accountFor`），`sessions[].account` = 該 uuid 對到的額度帳號鍵，對不到時照舊取 `q.bySession[id]`

**Flows:** none — 資料層，不畫畫面

**Dispatch:** implementer, opus, high — class architectural floor（`dispatchFor`，`lib/profile.js:522-526`：architectural 類抬到 opus、effort high）

1. **Write the failing test.** 新檔，整檔如下。

   Create `tests/station-account-latest.test.js`:

   ```js
   'use strict';
   // entry-8 (docs/90-agent/todo/entry-8.md), plan 2026-11-18-station-rework-h2-data Task 1:
   // a session's account is the newest pair the hook appended to `accounts`, running or
   // stopped, and the quota account the page files it under is the one that uuid reads with.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const registry = require('../lib/registry.js');
   const station = require('../lib/station.js');
   const quota = require('../lib/quota.js');
   const tmp = require('./tmp.js');

   const SID = 'dddddddd-2222-4222-8222-222222222222';
   const parse = (js) => JSON.parse(js.replace(/^window\.STATION = /, '').replace(/;\n$/, ''));

   // One registry entry, its limits readings — three on the old account and one on the
   // new, so `bySession` alone would file the session under the old one — and, unless
   // `live` is false, a liveness file that makes it running.
   function setup(entry, live) {
       const base = tmp('fankeel-account-latest-');
       const cfg = path.join(base, 'cfg');
       const r = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       registry.ensureLayout(r);
       const now = Date.now();
       registry.writeSession(r, SID, Object.assign({ task: 't', project: 'ws', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
           started: new Date(now - 3600e3).toISOString(), updated: new Date(now - 60e3).toISOString(), configDir: cfg }, entry));
       if (live !== false) {
           fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({
               pid: process.pid, sessionId: SID, cwd: r, startedAt: new Date(now - 3600e3).toISOString(),
               procStart: 0, version: '2.0.0', kind: 'interactive', entrypoint: 'cli', status: 'idle' }));
       }
       const resetsOld = now + 3 * 864e5;
       const resetsNew = now + 3 * 864e5 + 2 * 3600e3;
       const row = (minsAgo, account, resets) => JSON.stringify({ at: new Date(now - minsAgo * 60e3).toISOString(), task: 't', stage: 'build',
           five: 10, fiveResets: new Date(now + 3600e3).toISOString(), seven: 20, sevenResets: new Date(resets).toISOString(), account });
       const rows = [row(40, 'uuid-old', resetsOld), row(30, 'uuid-old', resetsOld), row(20, 'uuid-old', resetsOld), row(5, 'uuid-new', resetsNew)];
       fs.mkdirSync(path.join(r, '.fankeel', 'build', 'limits'), { recursive: true });
       fs.writeFileSync(path.join(r, '.fankeel', 'build', 'limits', SID + '.jsonl'), rows.join('\n') + '\n');
       const m = station.gather({ configDir: cfg, roots: [r], details: false, desktopRoots: [] });
       const page = parse(station.serialize(m, {}));
       return { s: page.sessions.find((x) => x.id === SID), oldKey: quota.resetKey(resetsOld), newKey: quota.resetKey(resetsNew) };
   }

   const PAIRS = [['2026-11-17T01:00:00.000Z', 'uuid-old'], ['2026-11-18T01:00:00.000Z', 'uuid-new']];

   test('a running session takes the newest pair in accounts, not the first account recorded', () => {
       const { s, newKey } = setup({ account: 'uuid-old', accounts: PAIRS });
       assert.equal(s.state, 'live');
       assert.equal(s.accountId, 'uuid-new');
       assert.equal(s.account, newKey, 'the quota account the newest uuid reads with, not the one most readings carry');
   });

   test('a stopped session takes the newest pair too', () => {
       const { s, newKey } = setup({ active: false, account: 'uuid-old', accounts: PAIRS }, false);
       assert.equal(s.state, 'down');
       assert.equal(s.accountId, 'uuid-new');
       assert.equal(s.account, newKey);
   });

   test('an entry from before accounts existed keeps the account it recorded', () => {
       const { s, oldKey } = setup({ active: false, account: 'uuid-old' }, false);
       assert.equal(s.accountId, 'uuid-old');
       assert.equal(s.account, oldKey);
   });

   test('a uuid no reading carries falls back to the account most of the session\'s readings name', () => {
       const { s, oldKey } = setup({ accounts: [['2026-11-18T01:00:00.000Z', 'uuid-gone']] });
       assert.equal(s.accountId, 'uuid-gone');
       assert.equal(s.account, oldKey);
   });

   test('malformed pairs are skipped and the last good one wins', () => {
       const { s, newKey } = setup({ accounts: [PAIRS[1], ['2026-11-18T02:00:00.000Z', ''], 'uuid-x', null] });
       assert.equal(s.accountId, 'uuid-new');
       assert.equal(s.account, newKey);
   });

   test('a stopped session with neither field is not labelled', () => {
       const { s, oldKey } = setup({ active: false }, false);
       assert.equal(s.accountId, null);
       assert.equal(s.account, oldKey, 'the quota account still comes from its own readings');
   });
   ```

2. **Run it and watch it fail.**

   ```
   node --test --require ./tests/subprocess-timeout.js tests/station-account-latest.test.js
   ```

   預期：前兩條與「malformed」那條紅（`accountId` 是 `uuid-old`、`account` 是 `oldKey`）；其餘綠。

3. **Write the minimal implementation.**

   In `lib/station.js`, directly above `function gather(opts) {` (:583), add:

   ```js
   // entry-8: the account the hook last saw this session on. `touch`
   // (lib/registry.js:549-564) appends a [time, uuid] pair to `accounts` each
   // time the lookup names another account, and keeps `account` as the first
   // one seen. The newest well-formed pair wins, running or stopped; an entry
   // from before `accounts` existed falls back to `account`; null with neither.
   function latestAccount(data) {
       const pairs = data && Array.isArray(data.accounts) ? data.accounts : [];
       for (let i = pairs.length - 1; i >= 0; i--) {
           const p = pairs[i];
           if (Array.isArray(p) && p.length === 2 && typeof p[1] === 'string' && p[1]) return p[1];
       }
       return data && typeof data.account === 'string' && data.account ? data.account : null;
   }
   ```

   In `lib/station.js`, in `gather()`, replace the comment and `const account = …` at :679-684 with:

   ```js
               // entry-8: the newest account the session's own hook recorded
               // (latestAccount). Without one, only a running session can be
               // placed (its liveness file names its host); a stopped one is not
               // labelled — its config dir may have signed in to another account since.
               const account = latestAccount(data)
                   || (running ? accountFor(theirs, ids ? rowsIn.get(theirs).find((r) => r.sessionId === sessionId) : null) : null);
   ```

   In `lib/station.js`, directly above the comment block that opens `function accountQuota(model) {` (:1125), add:

   ```js
   // entry-8: the quota account (a 7d reset key, lib/quota.js resetKey) a uuid
   // belongs to — the one whose readings carry that uuid most, else any that
   // carries it at all; null for a uuid no reading names.
   function accountKeyOf(q, uuid) {
       if (typeof uuid !== 'string' || !uuid) return null;
       const has = (a) => Array.isArray(a.uuids) && a.uuids.includes(uuid);
       const hit = q.accounts.find((a) => has(a) && a.uuids[0] === uuid) || q.accounts.find(has);
       return hit ? hit.key : null;
   }
   ```

   In `lib/station.js`, in `serialize()`, replace the two lines at :1237-1239:

   ```js
               // The quota tabs' rows (spend-quota design §0, §1): the account most of
               // this session's limits readings carry, its task segments and its spend bins.
               account: q.bySession[s.sessionId] || null,
   ```

   In `lib/station.js`, put this in their place:

   ```js
               // The quota tabs' rows (spend-quota design §0, §1) and every account badge
               // (entry-8): the quota account the session's newest uuid reads with, so the
               // card, the phone badge and the 花費 page agree; with no reading under that
               // uuid, the account most of this session's limits readings carry.
               account: accountKeyOf(q, s.account) || q.bySession[s.sessionId] || null,
   ```

4. **Run it and watch it pass**, then the two files that pin the old behaviour:

   ```
   node --test --require ./tests/subprocess-timeout.js tests/station-account-latest.test.js
   node --test --require ./tests/subprocess-timeout.js tests/station-accounts.test.js tests/station-quota-data.test.js
   ```

   預期：三檔全綠。

5. **Commit.**

   ```
   git add tests/station-account-latest.test.js lib/station.js
   git commit -m "fix: station account reads the newest pair in accounts (entry-8)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Task 2: 首頁走勢 `series`、5h 用完時刻 `out5`、每專案全部關卡 `projects[].gates`

**Files:**
- Modify: `lib/station.js:1110-1290` — `accountQuota()` 每個帳號加 `out5`；新增 `SERIES_DAYS`、`seriesOf(sessions, nowMs)`、`gatesOf(sessions, root, nowMs)`（放在 `serialize` 之前）；`serialize()` 把 `flatten(model)` 提成一個 `flat`，每個 `projects[]` 加 `gates`，頂層加 `series`
- Read: `lib/quota.js` — H1 的 `forecast5h(rows, steps)`；`accountsOf`、`limitsRows`、`stepsOf`（:93-143、:164-227）
- Read: `lib/detail.js` — `dayOf(ms) → 'YYYY-MM-DD'` 本地日（:524-527）
- Read: `station-ui/src/components/Projects.tsx` — 落地的算法（:66：`stage === 'land' && state === 'down'`，以 `updated` 的日子算）照抄
- Read: `tests/station-quota-data.test.js` — 夾具寫法（:15-33）照抄
- Read: `tests/tmp.js` — 暫存目錄
- Read: `lib/profile.js` — Dispatch 行引用的 `dispatchFor`（:522-526），不改
- Test: `tests/station-series.test.js`
- Test: `tests/station-project-gates.test.js`

**Interfaces:**
- Consumes: `forecast5h(rows, steps) → { last: number, out: number | null }`（`lib/quota.js`，H1 產出，見索引 `## 共用介面`）；`entry-8` 的 `account` 行由 Task 1 改過，本任務不碰
- Produces: `quota[].out5` — `serialize()` 輸出的每個帳號額度列多一個欄位 `out5: number | null`（`forecast5h(...).out`），落在 `STATION.quota.accounts[].out5`；`series` — `serialize()` 頂層 `series: { days: string[], landed: number[], usd: number[], sessions: number[] }`，最近 14 天（`YYYY-MM-DD`，舊到新），三個陣列與 `days` 等長；`projects[].gates` — 每個專案列的 `gates: { session: string, stage: string, waitMs: number }[]`，等最久在前

**Flows:** none — 資料層，不畫畫面

**Dispatch:** implementer, opus, high — class architectural floor（`dispatchFor`，`lib/profile.js:522-526`：architectural 類抬到 opus、effort high）

1. **Write the failing tests.** 兩個新檔，整檔如下。

   Create `tests/station-series.test.js`:

   ```js
   'use strict';
   // Plan 2026-11-18-station-rework-h2-data Task 2, design §0: the KPI tiles' sparklines
   // (`series`, the last 14 local days) and each account's 5h run-out time (`out5`).
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const registry = require('../lib/registry.js');
   const station = require('../lib/station.js');
   const quota = require('../lib/quota.js');
   const tmp = require('./tmp.js');

   const IDS = ['eeeeeeee-0001-4000-8000-000000000001', 'eeeeeeee-0002-4000-8000-000000000002', 'eeeeeeee-0003-4000-8000-000000000003'];
   const parse = (js) => JSON.parse(js.replace(/^window\.STATION = /, '').replace(/;\n$/, ''));
   const local = (d, h) => new Date(2026, 10, d, h, 0, 0).getTime();
   const NOW = local(18, 15);

   // Three registry entries; each test then sets the rows' times, stages and spend on
   // the gathered model, so the days are fixed whatever the clock says.
   function model() {
       const base = tmp('fankeel-series-');
       const cfg = path.join(base, 'cfg');
       const r = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       registry.ensureLayout(r);
       const iso = new Date(Date.now() - 60e3).toISOString();
       for (const id of IDS) {
           registry.writeSession(r, id, { task: 't', project: 'ws', stage: 'build', route: ['survey', 'build', 'land'], active: false, claims: [],
               started: iso, updated: iso, configDir: cfg });
       }
       const m = station.gather({ configDir: cfg, roots: [r], details: false, desktopRoots: [] });
       m.generatedAt = new Date(NOW).toISOString();
       const row = (id) => m.registries[0].sessions.find((s) => s.sessionId === id);
       Object.assign(row(IDS[0]), { stage: 'land', state: 'down', started: new Date(local(17, 9)).toISOString(), updated: local(18, 10),
           detail: { days: [{ day: '2026-11-18', usd: 0.5, who: 'main' }] } });
       Object.assign(row(IDS[1]), { stage: 'build', state: 'live', started: new Date(local(18, 8)).toISOString(), updated: local(18, 14),
           detail: { days: [{ day: '2026-11-18', usd: 1.25, who: 'main' }, { day: '2026-11-17', usd: 2.5, who: 'agent' }, { day: '2026-11-01', usd: 9, who: 'main' }] } });
       Object.assign(row(IDS[2]), { stage: 'land', state: 'down', started: new Date(local(4, 9)).toISOString(), updated: local(4, 12), detail: null });
       return { m, root: r };
   }

   test('series is the last 14 local days, oldest first, every array as long as days', () => {
       const { m } = model();
       const s = parse(station.serialize(m, {})).series;
       assert.equal(s.days.length, 14);
       assert.equal(s.days[0], '2026-11-05');
       assert.equal(s.days[13], '2026-11-18');
       for (const k of ['landed', 'usd', 'sessions']) assert.equal(s[k].length, 14, k);
   });

   test('landed counts a session ended at land on the day it last updated; one outside the 14 days is out', () => {
       const { m } = model();
       const s = parse(station.serialize(m, {})).series;
       assert.equal(s.landed[13], 1);
       assert.equal(s.landed.reduce((a, b) => a + b, 0), 1);
   });

   test('usd adds every session\'s spend rows by day and drops days outside the window', () => {
       const { m } = model();
       const s = parse(station.serialize(m, {})).series;
       assert.equal(s.usd[13], 1.75);
       assert.equal(s.usd[12], 2.5);
       assert.equal(s.usd.reduce((a, b) => a + b, 0), 4.25);
   });

   test('sessions counts the sessions started each day', () => {
       const { m } = model();
       const s = parse(station.serialize(m, {})).series;
       assert.equal(s.sessions[13], 1);
       assert.equal(s.sessions[12], 1);
       assert.equal(s.sessions.reduce((a, b) => a + b, 0), 2);
   });

   test('a project station.hide hides is left out of the series', () => {
       const { m } = model();
       const r = m.registries[0];
       r.profiles = Object.assign({}, r.profiles, { [r.root]: { values: { 'station.hide': true }, sources: {}, unreadable: [] } });
       const s = parse(station.serialize(m, {})).series;
       assert.deepEqual([s.landed, s.usd, s.sessions].map((a) => a.reduce((x, y) => x + y, 0)), [0, 0, 0]);
       assert.equal(s.days.length, 14);
   });

   // One account's limits readings, five-hour line as given, relative to the real clock:
   // quotaOf and forecast5h read the readings' own times.
   function limits(fives, fiveResetsIn) {
       const base = tmp('fankeel-out5-');
       const cfg = path.join(base, 'cfg');
       const r = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       registry.ensureLayout(r);
       const now = Date.now();
       registry.writeSession(r, IDS[0], { task: 't', project: 'ws', stage: 'build', route: ['build'], active: false, claims: [],
           started: new Date(now - 3600e3).toISOString(), updated: new Date(now - 60e3).toISOString(), configDir: cfg });
       const mins = [50, 20, 2];
       const rows = fives.map((five, i) => JSON.stringify({ at: new Date(now - mins[i] * 60e3).toISOString(), task: 't', stage: 'build',
           five, fiveResets: new Date(now + fiveResetsIn).toISOString(), seven: 20, sevenResets: new Date(now + 3 * 864e5).toISOString(), account: 'uuid-1' }));
       fs.mkdirSync(path.join(r, '.fankeel', 'build', 'limits'), { recursive: true });
       fs.writeFileSync(path.join(r, '.fankeel', 'build', 'limits', IDS[0] + '.jsonl'), rows.join('\n') + '\n');
       const m = station.gather({ configDir: cfg, roots: [r], details: false, desktopRoots: [] });
       return { m, root: r, fiveResets: now + fiveResetsIn };
   }

   test('out5 is forecast5h\'s run-out time for the account\'s own readings', () => {
       const { m, root, fiveResets } = limits([40, 55, 70], 3 * 3600e3);
       const a = parse(station.serialize(m, {})).quota.accounts[0];
       const nowMs = Date.parse(m.generatedAt);
       const rows = quota.accountsOf(quota.limitsRows([root])).accounts[0].rows;
       assert.equal(typeof a.out5, 'number');
       assert.equal(a.out5, quota.forecast5h(rows, quota.stepsOf(rows, 'five', nowMs)).out);
       assert.ok(a.out5 > nowMs && a.out5 < fiveResets, 'climbing 30 points an hour from 70 runs out before the reset');
   });

   test('a flat 5h line has no out5', () => {
       const { m } = limits([40, 40, 40], 3 * 3600e3);
       assert.equal(parse(station.serialize(m, {})).quota.accounts[0].out5, null);
   });

   test('a 5h line that resets before it reaches 100 has no out5', () => {
       const { m } = limits([40, 55, 70], 5 * 60e3);
       assert.equal(parse(station.serialize(m, {})).quota.accounts[0].out5, null);
   });

   test('accountQuota carries out5 too, for scripts/weekly.js', () => {
       const { m } = limits([40, 55, 70], 3 * 3600e3);
       assert.equal(typeof station.accountQuota(m).accounts[0].out5, 'number');
   });
   ```

   Create `tests/station-project-gates.test.js`:

   ```js
   'use strict';
   // Plan 2026-11-18-station-rework-h2-data Task 2, mockup-projects.html proj-gates: each
   // project row carries every gate still open in it, longest wait first.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const registry = require('../lib/registry.js');
   const station = require('../lib/station.js');
   const tmp = require('./tmp.js');

   const A = 'ffffffff-0001-4000-8000-000000000001';
   const B = 'ffffffff-0002-4000-8000-000000000002';
   const C = 'ffffffff-0003-4000-8000-000000000003';
   const D = 'ffffffff-0004-4000-8000-000000000004';
   const parse = (js) => JSON.parse(js.replace(/^window\.STATION = /, '').replace(/;\n$/, ''));
   const NOW = Date.parse('2026-11-18T07:00:00.000Z');

   function model() {
       const base = tmp('fankeel-project-gates-');
       const cfg = path.join(base, 'cfg');
       const r = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       registry.ensureLayout(r);
       const iso = new Date(Date.now() - 60e3).toISOString();
       for (const id of [A, B, C, D]) {
           registry.writeSession(r, id, { task: 't', project: 'ws', stage: 'plan', route: ['survey', 'plan', 'build'], active: true, claims: [],
               started: iso, updated: iso, configDir: cfg });
       }
       const m = station.gather({ configDir: cfg, roots: [r], details: false, desktopRoots: [] });
       m.generatedAt = new Date(NOW).toISOString();
       const row = (id) => m.registries[0].sessions.find((s) => s.sessionId === id);
       Object.assign(row(A), { state: 'live', stage: 'plan', gateAt: NOW - 600e3 });
       Object.assign(row(B), { state: 'stale', stage: 'survey', gateAt: NOW - 3600e3 });
       Object.assign(row(C), { state: 'down', stage: 'design', gateAt: NOW - 7200e3 });
       Object.assign(row(D), { state: 'live', stage: 'build', gateAt: null });
       return m;
   }

   test('a project lists every open gate, longest wait first', () => {
       const page = parse(station.serialize(model(), {}));
       assert.deepEqual(page.projects[0].gates, [
           { session: B, stage: 'survey', waitMs: 3600e3 },
           { session: A, stage: 'plan', waitMs: 600e3 },
       ]);
   });

   test('a down session\'s leftover gateAt and a session with none are not gates', () => {
       const ids = parse(station.serialize(model(), {})).projects[0].gates.map((g) => g.session);
       assert.ok(!ids.includes(C));
       assert.ok(!ids.includes(D));
   });

   test('a gate stamped after the page was read waits 0, not a negative time', () => {
       const m = model();
       m.registries[0].sessions.find((s) => s.sessionId === A).gateAt = NOW + 5000;
       const g = parse(station.serialize(m, {})).projects[0].gates.find((x) => x.session === A);
       assert.equal(g.waitMs, 0);
   });

   test('a project station.hide hides has no gates', () => {
       const m = model();
       const r = m.registries[0];
       r.profiles = Object.assign({}, r.profiles, { [r.root]: { values: { 'station.hide': true }, sources: {}, unreadable: [] } });
       assert.deepEqual(parse(station.serialize(m, {})).projects[0].gates, []);
   });

   test('a registry marked gone has no gates', () => {
       const m = model();
       m.registries[0].gone = true;
       m.registries[0].sessions = [];
       assert.deepEqual(parse(station.serialize(m, {})).projects[0].gates, []);
   });
   ```

2. **Run them and watch them fail.**

   ```
   node --test --require ./tests/subprocess-timeout.js tests/station-series.test.js tests/station-project-gates.test.js
   ```

   預期：`series`、`gates`、`out5` 都是 `undefined`，每條紅（`a gone registry` 那條以 `undefined` 對 `[]` 紅）。

3. **Write the minimal implementation.** 先讀 `lib/quota.js` 裡 H1 寫好的 `forecast5h`，確認它收 `quotaOf` 同樣的 rows 與 `stepsOf(rows, 'five', now)`（見 Risks 第一條）。

   In `lib/station.js`, replace the whole `function accountQuota(model) { … }` (:1131-1144) with:

   ```js
   function accountQuota(model) {
       const hidden = hiddenPkeys(model);
       const nowMs = Number.isFinite(Date.parse(model.generatedAt)) ? Date.parse(model.generatedAt) : Date.now();
       const quota = require('./quota.js');
       const roots = model.registries.filter((r) => !r.gone && !hidden.has(r.root)).map((r) => r.root);
       const q = quota.quotaOf(roots, nowMs);
       const share = require('../assets/station/quota-share.js');
       const sessions = flatten(model);
       // design §0, the home page's 5h tile: when each account's 5h line reaches 100 at
       // the last hour's pace (lib/quota.js forecast5h). quotaOf does not hand its
       // rows out; limitsRows keeps every file parsed by its stamp, so reading them
       // again here opens nothing.
       const rowsByKey = new Map(quota.accountsOf(quota.limitsRows(roots)).accounts.map((a) => [a.key, a.rows]));
       for (const a of q.accounts) {
           const bins = sessions.filter((s) => q.bySession[s.sessionId] === a.key)
               .map((s) => (s.detail && Array.isArray(s.detail.bins) ? s.detail.bins : []));
           a.pp7 = share.perPoint(a.span, bins);
           a.pp5 = share.perPoint(share.span5(a.windows), bins);
           const rows = rowsByKey.get(a.key) || [];
           const f = rows.length ? quota.forecast5h(rows, quota.stepsOf(rows, 'five', nowMs)) : null;
           a.out5 = f && Number.isFinite(f.out) ? f.out : null;
       }
       return q;
   }
   ```

   In `lib/station.js`, directly above the comment block that opens `function serialize(model, opts) {` (:1146), add:

   ```js
   // design §0, the KPI tiles' sparklines: the last SERIES_DAYS local days, oldest
   // first. `landed` counts a session ended at land on the day it last updated (as
   // station-ui Projects.tsx rowsOf counts a landing), `usd` adds every session's
   // spend rows (`detail.days`, or keptDays for an older cache) by their own day,
   // `sessions` counts the sessions started that day. `sessions` is flatten's, so
   // a hidden project is already out.
   const SERIES_DAYS = 14;
   function seriesOf(sessions, nowMs) {
       const at = new Date(nowMs);
       const days = [];
       for (let n = SERIES_DAYS - 1; n >= 0; n--) {
           days.push(detail.dayOf(new Date(at.getFullYear(), at.getMonth(), at.getDate() - n, 12).getTime()));
       }
       const index = new Map(days.map((d, i) => [d, i]));
       const landed = days.map(() => 0);
       const usd = days.map(() => 0);
       const started = days.map(() => 0);
       const slot = (t) => {
           const ms = typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN;
           return Number.isFinite(ms) ? index.get(detail.dayOf(ms)) : undefined;
       };
       for (const s of sessions) {
           const up = slot(s.updated);
           if (s.stage === 'land' && s.state === 'down' && up !== undefined) landed[up]++;
           const st = slot(s.started);
           if (st !== undefined) started[st]++;
           const rows = !s.detail ? [] : Array.isArray(s.detail.days) ? s.detail.days : keptDays(s);
           for (const x of rows) {
               const i = x && typeof x.usd === 'number' ? index.get(x.day) : undefined;
               if (i !== undefined) usd[i] += x.usd;
           }
       }
       return { days, landed, usd: usd.map((v) => Math.round(v * 100) / 100), sessions: started };
   }

   // mockup-projects proj-gates: every gate still open in one registry, longest
   // wait first — the projects page lists them all, not the first it meets. A
   // question out is `gateAt` (hooks/gate.js stamps it); a down session's is a
   // leftover, as segmentsFor says. `sessions` is flatten's, so a hidden project is out.
   function gatesOf(sessions, root, nowMs) {
       return sessions.filter((s) => s.root === root && Number.isFinite(s.gateAt) && s.state !== 'down')
           .map((s) => ({ session: s.sessionId, stage: s.stage, waitMs: Math.max(0, nowMs - s.gateAt) }))
           .sort((a, b) => b.waitMs - a.waitMs || (a.session < b.session ? -1 : 1));
   }
   ```

   In `lib/station.js`, in `serialize()`, replace the line `const q = accountQuota(model);` (:1155) with:

   ```js
       const q = accountQuota(model);
       // One flatten for the session rows, the per-project gates and the series.
       const flat = flatten(model);
   ```

   In `lib/station.js`, in `serialize()`, replace the `projects:` entry (:1166-1171) with:

   ```js
           projects: model.registries.map((r) => ({
               root: r.root, gone: Boolean(r.gone), unreadable: r.unreadable,
               build: r.build, mapAt: r.mapAt, board: Boolean(r.board),
               docs: (r.docs || []).filter((d) => !hidden.has(d.pkey)),
               todos: (r.todos || []).filter((t) => !hidden.has(t.pkey)),
               gates: gatesOf(flat, r.root, nowMs),
           })),
   ```

   In `lib/station.js`, in `serialize()`, change `sessions: flatten(model).map((s) => ({` (:1190) to:

   ```js
           sessions: flat.map((s) => ({
   ```

   In `lib/station.js`, in `serialize()`, directly after `out.classes = …` (:1250), add:

   ```js
       // design §0: the KPI tiles' sparklines (seriesOf).
       out.series = seriesOf(flat, nowMs);
   ```

4. **Run them and watch them pass**, then the files that pin the shape around them:

   ```
   node --test --require ./tests/subprocess-timeout.js tests/station-series.test.js tests/station-project-gates.test.js
   node --test --require ./tests/subprocess-timeout.js tests/station-quota-data.test.js tests/station-account-latest.test.js tests/station-v2-model.test.js
   ```

   預期：五檔全綠。

5. **Commit.**

   ```
   git add tests/station-series.test.js tests/station-project-gates.test.js lib/station.js
   git commit -m "feat: station data carries series, out5 and every gate per project" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Coverage

| promise | task |
|---|---|
| §0 assumed：5h「約幾點用完」的預估（目前沒有人在算） | Task 2 — `quota.accounts[].out5`（H1 `forecast5h` 算，本組接進 `accountQuota`） |
| §0 assumed：KPI 走勢線的歷史計數 | Task 2 — `series`（14 天的落地、花費、session 數） |
| §0 首頁 KPI 四磚：等你 · 5h 剩 %（約幾點用完）· 7d 剩 % · 今日落地（件數 · 每件 $） — 資料面 | Task 2 — `out5` 與 `series.landed`／`series.usd`；畫磚是 L 組 |
| survey entry-8 進行中帳號｜與花費頁不同 — `accountFor` 改讀登記表最新帳號 | Task 1 |
| mockup-projects.html proj-gates：一個專案列出全部關卡（取代只留第一個關卡的 `rowsOf`） | Task 2 — `projects[].gates`；畫表是 O 組 |
