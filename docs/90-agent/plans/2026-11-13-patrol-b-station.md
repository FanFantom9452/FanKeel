---
status: design-intent
last_verified: 2026-11-13
---

# TODO 全表盤點 B 組 station Implementation Plan

**Goal:** 只開 `/v2` 的瀏覽器也會遇到陳舊程式碼重啟（station-97），且 station 的 session 頁看得到 Pane 的完整內容，含 away 時代答過的關卡與停下的指令（pane-20）。
**Architecture:** station-97 只把 `/v2` 加進 `scripts/station.js` 既有的 stale 判斷，重啟頁沿用 `restartPage()`，v2 的 React 原始碼不動。pane-20 由 `hooks/pane.ts` 在 Pane 內容變動時把 `statusRows` 的全寬版本與 away 紀錄寫成 `.fankeel/build/pane/<session>.json`；`lib/panestate.js` 讀回並驗形狀，`scripts/station.js` 以 `GET /station/pane/<id>.json` 供出，`assets/station/session-page.js` 在「經過」分頁、攔截卡正上方畫 Pane 卡。
**Tech Stack:** Node `>=22.13`（`package.json`），零依賴；`hooks/*.ts` 由 node 直接 `import()`（`tests/pane.test.js:10`），只 import `.ts`；station 頁是 ES5 的 vanilla script，在 `tests/station-module.js` 的 vm 內測。
**Spec:** [../records/task-20261112T194201/survey.md](../records/task-20261112T194201/survey.md)

索引：[2026-11-13-patrol-index.md](2026-11-13-patrol-index.md)，本組 B，依賴 G（G 先完成；本組不寫 `assets/station/i18n.js`，見 Risks）。

## Global Constraints

- 零依賴：只用 `node:` 內建模組（`scripts/station.js:28`「Zero dependencies, as everywhere in this repository」）；`package.json` 沒有 dependencies，不得新增。
- Node `>=22.13`（`package.json` `engines.node`）。測試以 `node --test tests/<file>` 跑單檔；整套是 `npm test`，快套是 `node scripts/suite.js --fast`，只由 parent 跑。
- JS 檔：`'use strict';`、CommonJS `require`、4 空白縮排、單引號、分號。
- `hooks/*.ts`：2 空白縮排、無分號；只 import 同目錄的 `.ts`。引擎只跟著 `$` 進本檔的函式、不跨 import（`hooks/pane.ts:94-95`），且拒絕把 `$` 交給 closure 的模組（`hooks/pane.ts:644`）：新函式以 `async function name($: EngineInterface, …)` 宣告在頂層。
- `hooks/pane.ts` 寫檔只用 `$.fs.write(path, text)`，失敗以 `logOnce` 說一次、tick 照走（`recordLimits`，`hooks/pane.ts:135-148`）。
- `assets/station/session-page.js`：ES5（`var`、`function`），每個中文字串走 `loc('<key>', '<中文>')` 且同一行，key 有英文進同檔 `EN` 表、英文不含 CJK、EN 每條都被用到 —— `stringsLeft('session-page.js', EN)` 必須是 `[]`（`tests/station-module.js:37-60`；`tests/station-intercepts-page.test.js:114` 等四處斷言）。本組新字串都進 `session-page.js` 自己的 `EN` 表，不寫 `assets/station/i18n.js`。
- HTML 一律經 `kit().esc`（`FK_KIT.esc`，`assets/station/station.js:241`）。
- `scripts/station.js` 的路由：GET 讀檔類一律 `noStore`；session id 只收 `[0-9A-Za-z-]+`（`scripts/station.js:819`）；tailnet 上未列名的 GET 是 `device`（`lib/remote.js:58-63`），新路由不必動 `lib/remote.js`。
- `scripts/station.js` 共 1699 行，超過 `READ_CAP` 1500：`Modify:` 一律帶行號範圍。
- 測試暫存目錄用 `tests/tmp.js`（`tmp(prefix)`），不得用系統 temp。
- 提交訊息照 repo 慣例 `fix: …` / `feat: …`，結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 關條目：`node scripts/todo.js done <id>`，只動那條的 `docs/90-agent/todo/<id>.md`。

## Risks

- Pane 檔的位置與條目原文不同 — Task 2 — 條目與索引寫 `.fankeel/pane/<session>.json`，但 `.fankeel/.gitignore` 只忽略 `build/`，不忽略 `pane/`（該檔不在本組 owns），寫在 `.fankeel/pane/` 會在每個專案留下未追蹤檔；本計畫改寫在 `.fankeel/build/pane/<session>.json`。形狀與路徑只在本組內流通（索引「不跨組」），Task 2 先確認 `.fankeel/.gitignore` 仍列 `build/`。
- 「Pane 分頁」做成「經過」分頁裡的 Pane 卡 — Task 3 — 分頁清單 `SESSION_TABS` 與 `TABS` 在 `assets/station/station.js:216`、`:968`，不在本組 owns；Pane 底部「This session on station」連到 `#/s/<id>`（`hooks/pane-status.ts:340`），即「經過」分頁，所以 Pane 卡放在那裡、攔截卡正上方，兩者併在一起。真要獨立分頁需另一組改 `assets/station/station.js`。
- 既有 Pane 測試可能斷言 store 的寫入或 Seen 的形狀 — Task 2 — `Seen` 多一個 `root` 欄位、tick 多一次 `$.fs.write`；Task 2 跑完自己的測試後再跑 `node --test tests/pane.test.js tests/pane-limits.test.js tests/limits-account.test.js`，有斷言寫入數或 deepEqual Seen 的就在該任務內看清楚再回報，不改別人的測試檔。
- 既有 session 頁測試可能斷言「經過」分頁的完整區塊序 — Task 3 — Pane 卡插在 `landed(x)` 的 `</div>` 與 `icCard` 之間；`tests/station-intercepts-page.test.js:43-47` 只要求 run < 攔截 < 每輪成本，仍成立。Task 3 先跑 `node --test tests/station-intercepts-page.test.js tests/station-session-redesign.test.js tests/station-turn-cost.test.js tests/session-card-tab.test.js`。
- v2 的建置檔變了不算陳舊 — Task 1 — `diskFingerprint`（`lib/serve.js:61-76`，不在 owns）只算 `assets/station/` 與 `lib/station.js`；本組只讓 `/v2` 的請求也問同一個問題，`assets/station-v2/app.js` 單獨變動不會觸發重啟。條目的完成條件不要求這點，不擴大。
- `assets/station/i18n.js` 屬 G — Task 3 — `session-page.js` 用自己的 `EN` 表（`assets/station/session-page.js:156-163` 的 `loc`），本組不需要 i18n.js 新鍵。

## Task 1: `/v2` 納入陳舊程式碼偵測（station-97）

**Files:**
- Modify: `scripts/station.js:604-613` — stale 判斷的路徑條件加上 `url.pathname === '/v2'`，並改寫上方註解
- Modify: `docs/90-agent/todo/station-97.md` — 由步驟 5 的 `node scripts/todo.js done station-97` 關掉
- Read: `tests/station-stale.test.js` — 複製 `copyPlugin`、`get`、`recordFrom` 與 spawn 寫法
- Read: `lib/serve.js` — `diskFingerprint`、`readServeRecord` 的行為
- Read: `tests/station-v2-serve.test.js` — 步驟 4 一起跑，確認 `/v2` 的 shell 未陳舊時照常供出
- Test: `tests/station-v2-stale.test.js`

**Interfaces:**
- Consumes: `restartPage(pid)`（`scripts/station.js:236`）印出含 `data-fankeel-restart` 的 HTML；`serve.readServeRecord(cfg)` → `{ url, pid, port } | null`；`station.MODULES`（`lib/station.js`）
- Produces: none

**Dispatch:** implementer, sonnet — 計畫帶著程式碼；一行條件加一支測試。

1. 寫失敗的測試。新建 `tests/station-v2-stale.test.js`：

In `tests/station-v2-stale.test.js`, the whole file:

```js
'use strict';
// station-97: station-55's stale-code restart, asked by a browser that has only /v2 open.
// A /v2 load from this machine after a module changed on disk is the restart page, and the
// fresh station on the same port serves /v2's shell. Run against a copy of the plugin, as
// tests/station-stale.test.js does, so the edit below never touches this checkout.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const serve = require('../lib/serve.js');
const station = require('../lib/station.js');
const tmp = require('./tmp.js');

const PLUGIN = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

function copyPlugin() {
    const dir = tmp('fankeel-v2-stale-plugin-');
    for (const name of ['lib', 'scripts', 'assets', 'hooks', 'skills', 'agents', '.claude-plugin']) {
        fs.cpSync(path.join(PLUGIN, name), path.join(dir, name), { recursive: true });
    }
    fs.copyFileSync(path.join(PLUGIN, 'package.json'), path.join(dir, 'package.json'));
    return dir;
}

function get(url) {
    return new Promise((resolve, reject) => {
        http.get(url, { agent: false }, (res) => {
            let body = '';
            res.setEncoding('utf8');
            res.on('data', (c) => { body += c; });
            res.on('end', () => resolve({ status: res.statusCode, body }));
        }).on('error', reject);
    });
}

async function recordFrom(cfg, notPid, ms) {
    const until = Date.now() + ms;
    for (;;) {
        const rec = serve.readServeRecord(cfg);
        if (rec && typeof rec.url === 'string' && rec.pid !== notPid) return rec;
        if (Date.now() >= until) return null;
        await sleep(50);
    }
}

test('a /v2 load after a module changed is the restart page, and the fresh station on the same port serves /v2', async () => {
    const plugin = copyPlugin();
    const cfg = tmp('fankeel-v2-stale-cfg-');
    const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg });
    const first = spawn(process.execPath, [path.join(plugin, 'scripts', 'station.js'), 'serve', '--port', '0', '--idle', '2'],
        { cwd: cfg, env, stdio: 'ignore', windowsHide: true });
    const pids = [first.pid];
    try {
        const one = await recordFrom(cfg, null, 10000);
        assert.ok(one, 'no serve.json ten seconds after serve started');
        pids.push(one.pid);
        const unchanged = await get(one.url + 'v2');
        assert.equal(unchanged.status, 200);
        assert.match(unchanged.body, /\/station-v2\/app\.js/);
        assert.doesNotMatch(unchanged.body, /data-fankeel-restart/, 'a station nobody changed restarted on /v2');

        fs.appendFileSync(path.join(plugin, 'assets', 'station', station.MODULES.find((n) => n.endsWith('.css'))), '\n/* station-97 */\n');
        const asked = await get(one.url + 'v2');
        assert.equal(asked.status, 200);
        assert.match(asked.body, /data-fankeel-restart/, '/v2 was served by the old station as if nothing had changed');
        const two = await recordFrom(cfg, one.pid, 15000);
        assert.ok(two, 'no fresh station took over after /v2 asked');
        pids.push(two.pid);
        assert.equal(two.port, one.port, 'the fresh station is on another port');
        const fresh = await get(two.url + 'v2');
        assert.equal(fresh.status, 200);
        assert.doesNotMatch(fresh.body, /data-fankeel-restart/);
        assert.match(fresh.body, /\/station-v2\/app\.js/);
    } finally {
        for (const pid of pids) {
            try { process.kill(pid); } catch (e) { /* already gone */ }
        }
    }
});
```

2. 跑它，看它紅：

```
node --test tests/station-v2-stale.test.js
```

預期失敗在 `/v2 was served by the old station as if nothing had changed`。

3. 寫實作。In `scripts/station.js`, replace lines 606-610 (the station-55 comment and the `if` condition up to `(restarting || stale())) {`) with:

```js
        // station-55, station-97: a page load from this machine is where a station finds
        // out its code moved under it — `/`, a focus page, and `/v2`, which a browser may
        // be the only one to have open. Through the tailnet `/` and `/v2` are the phone's
        // and the health route is closed, so only loopback asks.
        if (req.method === 'GET' && kind === 'loopback' && typeof opts.onStale === 'function' && closeAll
            && (url.pathname === '/' || url.pathname === '/v2' || url.pathname.startsWith('/f/')) && (restarting || stale())) {
```

緊接著的 `res.on('finish', restart);`、`return send(…restartPage(process.pid)…)` 與 `}` 不動。

4. 跑它，看它綠：

```
node --test tests/station-v2-stale.test.js tests/station-stale.test.js tests/station-v2-serve.test.js
```

再確認「移除該分支即轉紅」：暫時把 `url.pathname === '/v2' || ` 拿掉，跑 `node --test tests/station-v2-stale.test.js` 應紅，放回後綠。

5. 關條目並提交：

```
node scripts/todo.js done station-97
git add scripts/station.js tests/station-v2-stale.test.js docs/90-agent/todo/station-97.md
git commit -m "fix: station /v2 restarts on stale code like / and /f/ (station-97)"
```

## Task 2: Pane 落盤與讀回（pane-20 前半）

**Files:**
- Modify: `hooks/pane.ts` — `Seen` 加 `root`；新增 `PANE_COLS`、`PaneRecord`、`paneFile`、`paneRecord`、`writePane`；`tick` 在畫面鍵變動時呼叫 `writePane`；`Logged` 加 `paneFile`
- Modify: `lib/panestate.js` — 新檔：`paneFile`、`isPane`、`readPane`
- Read: `hooks/pane-status.ts` — `statusRows`、`StatusInput`、`Row` 的形狀（`awayBlock` 在 `:455`）
- Read: `hooks/pane-band.ts` — `lastStopped` 對 `stopped` 的寬容讀法（`:107`），`paneRecord` 照抄同樣的陣列／單一物件規則
- Read: `tests/pane.test.js` — 複製 `fake()` 引擎替身（`:18-65`）
- Read: `tests/tmp.js` — `tmp(prefix)`
- Read: `.fankeel/.gitignore` — 確認仍列 `build/`
- Test: `tests/pane-state.test.js`

**Interfaces:**
- Consumes: `statusRows(input: StatusInput): Row[]`、`StatusInput`（`hooks/pane-status.ts`）
- Produces:
  - `hooks/pane.ts`：`export const PANE_COLS = 60`；`export function paneFile(root: string, id: string): string` → `` `${root}/.fankeel/build/pane/${id}.json` ``；`export function paneRecord(input: StatusInput, at: number): PaneRecord`
  - `PaneRecord` = `{ v: 1, id: string, at: number, cols: 60, rows: Array<{ block: string, text: string }>, away: null | { since: number, passed: string[], stopped: Array<{ kind: string, command: string }> } }`，檔案內容是 `JSON.stringify(record) + '\n'`
  - `lib/panestate.js`：`paneFile(root, id) → string`（`path.join(root, '.fankeel', 'build', 'pane', id + '.json')`）；`isPane(o) → boolean`；`readPane(root, id) → { ok: true, pane: PaneRecord } | { ok: false, reason: 'bad id' | 'missing' | 'unreadable' | string }`

**Dispatch:** implementer, sonnet — 計畫帶著程式碼；TS 轉錄加一支測試檔。

1. 寫失敗的測試。新建 `tests/pane-state.test.js`：

In `tests/pane-state.test.js`, the whole file for now (Task 3 appends below it):

```js
'use strict';
// pane-20: hooks/pane.ts writes what the Pane draws to .fankeel/build/pane/<session>.json —
// statusRows at 60 columns, every block open, nothing dropped, and the away record whole —
// and lib/panestate.js reads it back for the station's session page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const panestate = require('../lib/panestate.js');
const tmp = require('./tmp.js');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);

const ID = 'abcdef12-0000-4000-8000-000000000001';
const ROOT = 'F:/proj';
const T0 = Date.parse('2026-11-13T09:00:00.000Z');
const AWAY = { task: 'pane task', stage: 'build', class: 'bounded', active: true, guard: 'deny', route: ['plan', 'build', 'land'],
    started: '2026-11-13T08:00:00.000Z', claims: ['a.js'], leavingAt: T0 - 25 * 60e3,
    preanswered: { 'plan→build': { label: 'Go (Recommended)' }, 'build→verify': { label: 'Go (Recommended)' } },
    stopped: [{ kind: 'delete', command: 'rm -rf dist' }, { kind: 'push', command: 'git push origin main' }] };
const PANE_PATH = ROOT + '/.fankeel/build/pane/' + ID + '.json';
const textOf = (rows) => rows.map((r) => ({ block: r.block, text: r.segs.map((s) => s.text).join('') }));

// tests/pane.test.js fake(), cut to what a tick reads; `writes` counts every $.fs.write by path.
function fake(entry) {
    const store = { [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(entry) };
    const writes = {};
    const log = { ticks: [], now: T0 };
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: {
            id: async () => ID,
            root: async () => ROOT + '/sub',
            usage: async () => ({ startedAt: 0, context: { tokens: 1000, window: 1000000, percent: 0 }, rateLimits: [] }),
            surfaces: async () => ['terminal'],
            surface: async () => 'terminal',
            model: async () => null,
        },
        env: { get: async () => undefined },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => store[p],
            write: async (p, text) => { store[p] = text; writes[p] = (writes[p] || 0) + 1; },
            stat: async (p) => {
                if (!(p in store)) throw new Error('ENOENT ' + p);
                return stat(p);
            },
            list: async (dir) => {
                const below = Object.keys(store).filter((p) => p.startsWith(dir + '/')).map((p) => p.slice(dir.length + 1));
                const dirs = [...new Set(below.filter((n) => n.includes('/')).map((n) => n.split('/')[0]))]
                    .map((name) => ({ name, kind: 'directory', size: 0, mtimeMs: 1, isLink: false }));
                return [...below.filter((n) => !n.includes('/')).map((n) => Object.assign({ name: n }, stat(dir + '/' + n))), ...dirs];
            },
        },
        clock: { now: async () => log.now, every: (ms, fn) => { log.ticks.push({ ms, fn }); return { cancel() {} }; } },
        command: { register: async (c) => ({ command: c.name }) },
        ui: {
            open: async () => ({ isPlaced: true }),
            close: async () => {},
            panes: async () => [],
            toast: () => {},
            invalidate: () => {},
            log: () => {},
            resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button' }),
        },
    };
    return { $, log, store, writes };
}

// One tick of hooks/pane.ts on `entry`: the store after it, and the write counts.
async function ticked(entry, times) {
    const { register } = await hook('pane.ts');
    const hooks = {};
    register((event, a, b) => { if (!hooks[event]) hooks[event] = typeof a === 'function' ? a : b; });
    const f = fake(entry);
    await hooks['session.start'](f.$, {}, async () => ({}));
    for (let i = 0; i < (times || 1); i++) await f.log.ticks[0].fn();
    return f;
}

const INPUT = { id: ID, entry: AWAY, others: [], plan: null, cols: 30, room: 3, now: T0, folded: { route: true }, station: 'http://127.0.0.1:28888/' };

test('paneRecord is statusRows at 60 columns, every block open, nothing dropped, and the away record whole', async () => {
    const { paneRecord, PANE_COLS } = await hook('pane.ts');
    const { statusRows } = await hook('pane-status.ts');
    assert.equal(PANE_COLS, 60);
    const rec = paneRecord(INPUT, T0);
    assert.equal(rec.v, 1);
    assert.equal(rec.id, ID);
    assert.equal(rec.at, T0);
    assert.equal(rec.cols, 60);
    assert.deepEqual(rec.rows, textOf(statusRows(Object.assign({}, INPUT, { cols: 60, room: Number.MAX_SAFE_INTEGER, folded: {} }))));
    assert.ok(rec.rows.filter((r) => r.block === 'away').length >= 3, 'the away block is not in the record');
    assert.ok(!rec.rows.some((r) => /▸/.test(r.text)), 'a block was written folded');
    assert.deepEqual(rec.away, { since: AWAY.leavingAt, passed: ['plan→build', 'build→verify'],
        stopped: [{ kind: 'delete', command: 'rm -rf dist' }, { kind: 'push', command: 'git push origin main' }] });
});

test('paneRecord: no leavingAt is away null; an older single stopped object is a list of one', async () => {
    const { paneRecord } = await hook('pane.ts');
    const here = Object.assign({}, AWAY);
    delete here.leavingAt;
    assert.equal(paneRecord(Object.assign({}, INPUT, { entry: here }), T0).away, null);
    const old = Object.assign({}, AWAY, { stopped: { kind: 'delete', command: 'rm x' }, preanswered: undefined });
    assert.deepEqual(paneRecord(Object.assign({}, INPUT, { entry: old }), T0).away, { since: AWAY.leavingAt, passed: [], stopped: [{ kind: 'delete', command: 'rm x' }] });
});

test('a tick writes the record to .fankeel/build/pane/<session>.json, and a tick that draws nothing new writes nothing', async () => {
    const f = await ticked(AWAY, 3);
    assert.ok(PANE_PATH in f.store, 'no Pane file after a tick; written: ' + Object.keys(f.writes).join(', '));
    assert.equal(f.writes[PANE_PATH], 1, 'the Pane file was written again with nothing changed');
    assert.ok(f.store[PANE_PATH].endsWith('\n'));
    const rec = JSON.parse(f.store[PANE_PATH]);
    assert.equal(panestate.isPane(rec), true);
    assert.equal(rec.id, ID);
    assert.equal(rec.at, T0);
    assert.deepEqual(rec.away.passed, ['plan→build', 'build→verify']);
    assert.ok(rec.rows.some((r) => r.text.includes('pane task')));
});

test('a session with no task writes no Pane file', async () => {
    const f = await ticked(Object.assign({}, AWAY, { active: false }));
    assert.equal(PANE_PATH in f.store, false);
});

test('readPane reads back what a tick wrote, and says missing, unreadable and bad id apart', async () => {
    const f = await ticked(AWAY);
    const root = tmp('fankeel-pane-state-');
    const file = panestate.paneFile(root, ID);
    assert.equal(file, path.join(root, '.fankeel', 'build', 'pane', ID + '.json'));
    assert.deepEqual(panestate.readPane(root, ID), { ok: false, reason: 'missing' });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, f.store[PANE_PATH]);
    assert.deepEqual(panestate.readPane(root, ID), { ok: true, pane: JSON.parse(f.store[PANE_PATH]) });
    fs.writeFileSync(file, '{not json');
    assert.deepEqual(panestate.readPane(root, ID), { ok: false, reason: 'unreadable' });
    fs.writeFileSync(file, JSON.stringify({ v: 1, id: ID, at: 1, cols: 60, rows: [{ block: 'task' }], away: null }));
    assert.deepEqual(panestate.readPane(root, ID), { ok: false, reason: 'unreadable' });
    fs.writeFileSync(file, JSON.stringify({ v: 1, id: 'someone-else', at: 1, cols: 60, rows: [], away: null }));
    assert.deepEqual(panestate.readPane(root, ID), { ok: false, reason: 'unreadable' });
    assert.deepEqual(panestate.readPane(root, '../x'), { ok: false, reason: 'bad id' });
});
```

2. 跑它，看它紅：

```
node --test tests/pane-state.test.js
```

預期 `Cannot find module '../lib/panestate.js'`。

3. 寫 `lib/panestate.js`。

In `lib/panestate.js`, the whole new file:

```js
'use strict';

// pane-20: what the fankeel Pane draws, as hooks/pane.ts writePane leaves it at
// `<root>/.fankeel/build/pane/<session>.json` (ignored with the rest of `build/`) —
// paneRecord's shape: { v: 1, id, at, cols, rows: [{ block, text }], away }. Read by
// scripts/station.js for `/station/pane/<id>.json`. The mod cannot require this file, so
// the shape is written twice; tests/pane-state.test.js holds the two together.

const fs = require('node:fs');
const path = require('node:path');

const ID = /^[0-9A-Za-z-]+$/;

function paneFile(root, id) {
    return path.join(root, '.fankeel', 'build', 'pane', id + '.json');
}

const isStr = (v) => typeof v === 'string';

function isAway(a) {
    if (a === null) return true;
    return Boolean(a) && typeof a === 'object' && Number.isFinite(a.since)
        && Array.isArray(a.passed) && a.passed.every(isStr)
        && Array.isArray(a.stopped) && a.stopped.every((s) => s && typeof s === 'object' && isStr(s.kind) && isStr(s.command));
}

function isPane(o) {
    return Boolean(o) && typeof o === 'object' && o.v === 1 && isStr(o.id) && Number.isFinite(o.at) && Number.isFinite(o.cols)
        && Array.isArray(o.rows) && o.rows.every((r) => r && typeof r === 'object' && isStr(r.block) && isStr(r.text))
        && isAway(o.away);
}

// ENOENT is "no Pane file yet"; any other read failure is its message, never thrown.
function readPane(root, id) {
    if (!ID.test(String(id))) return { ok: false, reason: 'bad id' };
    let text;
    try {
        text = fs.readFileSync(paneFile(root, id), 'utf8');
    } catch (e) {
        return { ok: false, reason: e && e.code === 'ENOENT' ? 'missing' : String((e && e.message) || e) };
    }
    let o;
    try {
        o = JSON.parse(text);
    } catch (e) {
        return { ok: false, reason: 'unreadable' };
    }
    return isPane(o) && o.id === id ? { ok: true, pane: o } : { ok: false, reason: 'unreadable' };
}

module.exports = { paneFile, isPane, readPane };
```

4. 寫 `hooks/pane.ts` 的改動，五處：

(a) In `hooks/pane.ts`, in `type Seen` after the `lang: Lang` field (line 59), add:

```ts
  // The registry root the entry was found under (findEntry), '' with none: where writePane puts the Pane's file.
  root: string
```

(b) In `hooks/pane.ts`, replace the `blank` line (line 68) with:

```ts
const blank = (id: string): Seen => ({ id, entry: null, init: false, others: [], pending: null, context: null, limits: [], plan: null, remote: false, probe: null, agents: [], shells: [], station: null, pkey: '', todos: [], model: null, effort: null, lang: 'zh', root: '' })
```

and in the `Logged` type (line 71) add `; paneFile: string` after `limits: string`, and in `register`'s `logged:` initialiser (line 698) add `, paneFile: ''` after `limits: ''`.

(c) In `hooks/pane.ts`, in `look`, replace the final `return { id, entry, init: false, … lang: 'zh' }` (line 569) with:

```ts
  return { id, entry, init: false, others, pending, context, limits, plan, remote, probe, agents, shells: [], station, pkey, todos, model, effort: null, lang: 'zh', root: found.root }
```

(d) In `hooks/pane.ts`, right after `recordLimits` (after line 148), add:

```ts
// pane-20: the Pane as the station's session page shows it (lib/panestate.js reads it back). statusRows at
// PANE_COLS with every block open and nothing dropped, each row its segments' text joined, and the away
// record whole: every gate that passed on a pre-answer and every stopped command, not the newest alone.
// Under build/, which .fankeel/.gitignore already leaves out.
export const PANE_COLS = 60
export type PaneRecord = {
  v: 1
  id: string
  at: number
  cols: number
  rows: { block: string; text: string }[]
  away: { since: number; passed: string[]; stopped: { kind: string; command: string }[] } | null
}

export function paneFile(root: string, id: string): string {
  return `${root}/.fankeel/build/pane/${id}.json`
}

export function paneRecord(input: StatusInput, at: number): PaneRecord {
  const rows = statusRows({ ...input, cols: PANE_COLS, room: Number.MAX_SAFE_INTEGER, folded: {} })
  const entry = input.entry
  const since = entry ? entry.leavingAt : undefined
  let away: PaneRecord['away'] = null
  if (entry && typeof since === 'number' && Number.isFinite(since)) {
    const pre = entry.preanswered
    const passed = pre && typeof pre === 'object' && !Array.isArray(pre) ? Object.keys(pre as Record<string, unknown>) : []
    // hooks/pane-band.ts lastStopped's reading: a list now, an older record one object.
    const raw: unknown[] = Array.isArray(entry.stopped) ? entry.stopped : entry.stopped && typeof entry.stopped === 'object' ? [entry.stopped] : []
    const stopped = raw
      .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
      .map((s) => ({ kind: String(s.kind ?? ''), command: String(s.command ?? '') }))
    away = { since, passed, stopped }
  }
  return { v: 1, id: input.id, at, cols: PANE_COLS, rows: rows.map((r) => ({ block: r.block, text: r.segs.map((s) => s.text).join('') })), away }
}

// Called by tick when what the Pane draws moved, so not four times a second. Only while the session owns a
// task; a write that fails is said once and the tick goes on, as recordLimits does.
async function writePane($: EngineInterface, seen: Seen, at: number, logged: Logged): Promise<void> {
  if (!seen.entry || !seen.root) return
  try {
    const input: StatusInput = {
      id: seen.id, entry: seen.entry, others: seen.others, plan: seen.plan, cols: PANE_COLS, room: 0, now: at, probe: seen.probe,
      gateAt: seen.pending ? (seen.pending.at ?? at) : null, agents: seen.agents, shells: seen.shells, station: seen.station,
      todos: seen.todos, pkey: seen.pkey, lang: seen.lang,
    }
    await $.fs.write(paneFile(seen.root, seen.id), JSON.stringify(paneRecord(input, at)) + '\n')
    logged.paneFile = ''
  } catch (err) {
    logOnce($, logged, 'paneFile', `fankeel pane: Pane file not written, ${String(err)}`)
  }
}
```

`Seen` 與 `Logged` 的 type 宣告在檔案上方（`:32`、`:71`），`statusRows` 與 `StatusInput` 已由第 3-4 行 import，不必再加 import。

(e) In `hooks/pane.ts`, in `tick`, replace the block

```
    if (now !== state.print) {
      state.print = now
      $.ui.invalidate('ui.render')
    }
```

with, in `hooks/pane.ts`:

```ts
    if (now !== state.print) {
      state.print = now
      $.ui.invalidate('ui.render')
      await writePane($, next, clock, state.logged)
    }
```

5. 跑它，看它綠，再跑既有的 Pane 測試：

```
node --test tests/pane-state.test.js
node --test tests/pane.test.js tests/pane-limits.test.js tests/limits-account.test.js tests/pane-status.test.js
```

6. 提交：

```
git add hooks/pane.ts lib/panestate.js tests/pane-state.test.js
git commit -m "feat: the Pane writes what it draws to .fankeel/build/pane/<session>.json (pane-20)"
```

## Task 3: station 供出 Pane 並畫在 session 頁（pane-20 後半）

**Files:**
- Modify: `scripts/station.js:819-825` — 在 `/station/focus/<id>.js` 路由之後加 `GET /station/pane/<id>.json`
- Modify: `assets/station/session-page.js` — Pane 卡（`paneFeed`、`paneLoad`、`paneCard`），在「經過」分頁攔截卡正上方；`EN` 表加九條；`api` 匯出 `paneCard`、`paneFeed`
- Modify: `docs/90-agent/todo/pane-20.md` — 由步驟 6 的 `node scripts/todo.js done pane-20` 關掉
- Read: `lib/panestate.js` — `readPane(root, id)`（Task 2 產出）
- Read: `lib/registry.js` — 測試的 `fixture()` 呼叫 `ensureLayout(ws)`、`writeSession(ws, id, entry)`
- Read: `hooks/pane.ts` — `paneFile`、tick 寫檔（Task 2 產出），兩邊比對測試要跑它
- Read: `tests/station-v2-serve.test.js` — 複製 `fixture()`、`request()`、`served()`
- Read: `tests/station-module.js` — `page()`、`stringsLeft()`
- Read: `tests/station-intercepts-page.test.js` — `session()`、`block()` 的寫法
- Read: `assets/station/station.js` — `modOpts` 給 `redraw: draw`、`serve`（`:957-959`）
- Read: `lib/intercepts.js` — 攔截卡資料的 `summary()` 形狀，Pane 卡與它並排不改它
- Test: `tests/pane-state.test.js`

**Interfaces:**
- Consumes: `panestate.readPane(root, id)` → `{ ok: true, pane: PaneRecord } | { ok: false, reason }`；`paneFile(root, id)` 與 tick 寫檔（`hooks/pane.ts`，Task 2）；`focusRoot(id)` → root | null（`scripts/station.js:432`）
- Produces:
  - `GET /station/pane/<id>.json` → 200 `application/json` 內容為 `PaneRecord`；否則 404 `{ "error": "<reason>" }`（`no session`、`missing`、`unreadable`）
  - `FK_SESSION.paneFeed(id: string, got: { ok: true, pane } | { ok: false, reason: string }, at?: number)`、`FK_SESSION.paneCard(s, o) → string`，卡片是 `<section class="dcard pn" data-block="pane" data-state="static|loading|none|list">`

**Dispatch:** implementer, sonnet — 計畫帶著程式碼；一條路由、一張卡、四支測試。

1. 寫失敗的測試。把下面接在 `tests/pane-state.test.js` 檔尾（沿用 Task 2 的 `ID`、`AWAY`、`PANE_PATH`、`ticked`、`tmp`）：

In `tests/pane-state.test.js`, append at the end of the file:

```js
// ---- Task 3: the station serves the file and the session page draws it ----
const http = require('node:http');
const registry = require('../lib/registry.js');
const { page, stringsLeft } = require('./station-module.js');

// tests/station-v2-serve.test.js fixture(), served() and request(), on this file's ID.
function fixture() {
    const base = tmp('fankeel-pane-station-');
    const cfg = path.join(base, 'cfg');
    const ws = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(ws);
    const at = new Date().toISOString();
    registry.writeSession(ws, ID, { task: 'pane task', stage: 'build', route: ['plan', 'build'], active: true, claims: [], started: at, updated: at, configDir: cfg });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(ws)]: at }, null, 2) + '\n');
    return { cfg, ws };
}
const request = (url) => new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'GET', agent: false }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end();
});
async function served(f, fn) {
    const { serve } = require('../scripts/station.js');
    const prev = process.cwd();
    let s = null;
    try {
        process.chdir(f.ws);
        s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false });
        await fn((p) => request(s.url + p));
    } finally {
        if (s) s.close();
        process.chdir(prev);
    }
}

const T1 = Date.parse('2026-11-13T09:00:00.000Z');
const sessionOf = () => ({ id: ID, root: 'F:\\ws', project: 'fankeel', pkey: 'F:\\ws/fankeel', task: 'pane task', state: 'live', stage: 'build',
    route: ['build'], started: new Date(T1).toISOString(), usd: 1, agentUsd: 0, hasDetail: true, intercepts: { total: 0, byRule: [], recent: [] },
    stages: [{ stage: 'build', from: T1, to: T1 + 40 * 60e3, burn: null, usd: 1, waited: null }] });
const DETAIL = { rows: [], dispatches: [], events: [], tasks: [], compacts: [], points: [{ n: 1, t: T1, y: 1000, model: 'claude-opus-5-5', usd: 0.1 }] };
function sessionPage(o) {
    const p = page(['session-page.js'], { sessions: [sessionOf()] });
    if (o && o.lang) p.win.FK_I18N = { lang: o.lang };
    return { S: p.M['session-page.js'], esc: p.win.FK_KIT.esc };
}
const cardOf = (html) => {
    const i = html.indexOf('data-block="pane"');
    return i < 0 ? null : html.slice(i, html.indexOf('</section>', i));
};

test('GET /station/pane/<id>.json answers the file the Pane wrote, and a 404 with the reason otherwise', async () => {
    const f = fixture();
    await served(f, async (get) => {
        const none = await get('station/pane/' + ID + '.json');
        assert.equal(none.status, 404);
        assert.deepEqual(JSON.parse(none.text), { error: 'missing' });
        assert.equal((await get('station/pane/ffffffff-0000-4000-8000-000000000009.json')).status, 404);
        const t = await ticked(AWAY);
        fs.mkdirSync(path.join(f.ws, '.fankeel', 'build', 'pane'), { recursive: true });
        fs.writeFileSync(path.join(f.ws, '.fankeel', 'build', 'pane', ID + '.json'), t.store[PANE_PATH]);
        const got = await get('station/pane/' + ID + '.json');
        assert.equal(got.status, 200);
        assert.match(got.headers['content-type'], /^application\/json/);
        assert.equal(got.headers['cache-control'], 'no-store');
        assert.deepEqual(JSON.parse(got.text), JSON.parse(t.store[PANE_PATH]));
    });
});

test('every row and every away line the Pane wrote is on the station session page, above the intercept card', async () => {
    const f = fixture();
    const t = await ticked(AWAY);
    fs.mkdirSync(path.join(f.ws, '.fankeel', 'build', 'pane'), { recursive: true });
    fs.writeFileSync(path.join(f.ws, '.fankeel', 'build', 'pane', ID + '.json'), t.store[PANE_PATH]);
    let body = null;
    await served(f, async (get) => { body = JSON.parse((await get('station/pane/' + ID + '.json')).text); });
    const written = JSON.parse(t.store[PANE_PATH]);
    const { S, esc } = sessionPage();
    S.paneFeed(ID, { ok: true, pane: body });
    const html = S.page(sessionOf(), DETAIL, { tab: 'timeline', names: {}, serve: true });
    const card = cardOf(html);
    assert.ok(card, 'no Pane card on 經過');
    assert.match(card, /data-state="list"/);
    for (const r of written.rows) assert.ok(card.includes(esc(r.text)), 'row missing on the station: ' + r.text);
    for (const m of written.away.passed) assert.ok(card.includes(esc(m)), 'passed gate missing: ' + m);
    for (const s of written.away.stopped) assert.ok(card.includes(esc(s.command)) && card.includes(esc(s.kind)), 'stopped command missing: ' + s.command);
    assert.ok(html.indexOf('data-block="pane"') < html.indexOf('data-block="intercepts"'), 'the Pane card is not above the intercept card');
});

test('a static page says the Pane needs a served station; no file says so with its reason', () => {
    const { S } = sessionPage();
    const stat = cardOf(S.page(sessionOf(), DETAIL, { tab: 'timeline', names: {}, serve: false }));
    assert.match(stat, /data-state="static"/);
    S.paneFeed(ID, { ok: false, reason: 'missing' });
    const none = cardOf(S.page(sessionOf(), DETAIL, { tab: 'timeline', names: {}, serve: true }));
    assert.match(none, /data-state="none"/);
    assert.match(none, /<code>missing<\/code>/);
});

test('the Pane card speaks English under ui.lang en, and session-page.js has no string left over', () => {
    const { S } = sessionPage({ lang: 'en' });
    S.paneFeed(ID, { ok: false, reason: 'missing' });
    assert.match(cardOf(S.page(sessionOf(), DETAIL, { tab: 'timeline', names: {}, serve: true })), /No Pane file yet/);
    assert.deepEqual(stringsLeft('session-page.js', S.EN), []);
});
```

2. 跑它，看它紅：

```
node --test tests/pane-state.test.js
```

預期新四支紅：路由 404 不是 JSON、`S.paneFeed is not a function`。

3. 寫路由。In `scripts/station.js`, right after the `/station/focus/<id>.js` block (the `}` that closes it, line 825) and before `const wanted = …`, add:

```js
        // pane-20: what this session's fankeel Pane draws, as hooks/pane.ts writePane left it
        // (lib/panestate.js). The session page's Pane card reads it every three seconds.
        const paneOf = /^\/station\/pane\/([0-9A-Za-z-]+)\.json$/.exec(url.pathname);
        if (req.method === 'GET' && paneOf) {
            const root = focusRoot(paneOf[1]);
            const got = root ? require('../lib/panestate.js').readPane(root, paneOf[1]) : { ok: false, reason: 'no session' };
            return send(got.ok ? 200 : 404, 'application/json; charset=utf-8', JSON.stringify(got.ok ? got.pane : { error: got.reason }), noStore);
        }
```

4. 寫 Pane 卡。三處，都在 `assets/station/session-page.js`：

(a) In `assets/station/session-page.js`, in the `EN` table, after `'spage.icLoading': 'Reading the intercept log…',` (line 154), add:

```js
        'spage.pane': 'Pane',
        'spage.pnStatic': 'The Pane is read only on a served station: it writes a file on each update, and a static page does not read it again.',
        'spage.pnLoading': 'Reading the Pane…',
        'spage.pnNone': 'No Pane file yet',
        'spage.pnNoneWhy': 'It is written each time the Pane redraws while this session has a task.',
        'spage.pnAway': 'Away · since {at}',
        'spage.pnPassed': 'Gates passed on a pre-answer',
        'spage.pnStopped': 'Commands stopped for you',
        'spage.pnAt': 'Updated {at}',
```

(b) In `assets/station/session-page.js`, right above the `// ---- 攔截 (plan-handover design §1; …` comment (line 596), add:

```js
    // ---- Pane (pane-20) ----
    // hooks/pane.ts writes `.fankeel/build/pane/<session>.json` (paneRecord) each time what the Pane
    // draws moves. Served, the card reads it from /station/pane/<id>.json at most every PANE_MS and
    // redraws when it lands; a static page cannot read again and says so. Beside the intercept card,
    // so what the Pane lists and what the hooks stopped are read together.
    var PANE = {}, PANE_MS = 3000;
    var PN_ICON = '<svg class="ico g24" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'
        + '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg>';
    function paneFeed(id, got, at) {
        PANE[id] = { got: got, at: num(at) ? at : Date.now(), busy: false };
    }
    function paneLoad(id, o) {
        var held = PANE[id];
        if (held && (held.busy || Date.now() - held.at < PANE_MS)) return;
        var f = w && typeof w.fetch === 'function' ? w.fetch : null;
        if (!f) return;
        PANE[id] = { got: held ? held.got : null, at: held ? held.at : 0, busy: true };
        var p = f.call(w, 'station/pane/' + encodeURIComponent(id) + '.json', { cache: 'no-store' });
        if (!p || typeof p.then !== 'function') { PANE[id].busy = false; return; }
        p.then(function (r) {
            return r.json().then(function (b) { return r.status === 200 ? { ok: true, pane: b } : { ok: false, reason: String((b && b.error) || r.status) }; });
        }).then(function (got) { paneFeed(id, got); }, function (e) { paneFeed(id, { ok: false, reason: String((e && e.message) || e) }); })
            .then(function () { if (typeof o.redraw === 'function') o.redraw(); });
    }
    function paneHead(right) {
        return '<div class="dcard-h">' + PN_ICON + '<b>' + loc('spage.pane', 'Pane') + '</b>' + (right ? '<span class="gt-hr ic-meta">' + right + '</span>' : '') + '</div>';
    }
    function paneList(items, one) {
        return '<ul class="pn-list">' + (items.length ? items.map(function (x) { return '<li>' + one(x) + '</li>'; }).join('') : '<li>—</li>') + '</ul>';
    }
    function paneCard(s, o) {
        o = o || {};
        var top = '<section class="dcard pn" data-block="pane"';
        if (!o.serve) return top + ' data-state="static">' + paneHead() + '<p class="ic-none">' + loc('spage.pnStatic', 'Pane 只在 serve 的監控站讀得到：它每次更新寫一個檔，靜態頁不會再讀。') + '</p></section>';
        paneLoad(s.id, o);
        var held = PANE[s.id], got = held && held.got;
        if (!got) return top + ' data-state="loading">' + paneHead(loc('spage.pnLoading', '讀取 Pane…')) + '</section>';
        if (!got.ok) {
            return top + ' data-state="none">' + paneHead() + '<p class="ic-none"><b>' + loc('spage.pnNone', '還沒有 Pane 檔') + '</b>'
                + loc('spage.pnNoneWhy', '這個 session 有任務時，Pane 每次重畫就寫一次。') + ' <code>' + esc(got.reason) + '</code></p></section>';
        }
        var pn = got.pane, a = pn.away;
        var away = a ? '<div class="pn-away" data-block="pane-away"><h3 class="ic-sub">' + esc(loc('spage.pnAway', '離開中 · 自 {at}', { at: hm(a.since) })) + '</h3>'
            + '<p>' + loc('spage.pnPassed', '代答過的關卡') + '</p>' + paneList(a.passed, function (m) { return esc(m); })
            + '<p>' + loc('spage.pnStopped', '停下等你的指令') + '</p>' + paneList(a.stopped, function (x) { return '<b>' + esc(x.kind) + '</b> <code>' + esc(x.command) + '</code>'; })
            + '</div>' : '';
        var rows = pn.rows.map(function (r) { return '<span class="pn-r" data-pane-block="' + esc(r.block) + '">' + esc(r.text) + '</span>'; }).join('\n');
        return top + ' data-state="list">' + paneHead(esc(loc('spage.pnAt', '更新於 {at}', { at: hm(pn.at) }))) + away + '<pre class="pn-rows">' + rows + '</pre></section>';
    }
```

(c) In `assets/station/session-page.js`, in `page()`, replace the timeline line (line 904)

```
        else body = (o.card || '') + '<div class="ss-grid' + (planOf(x) ? ' with-landed' : '') + '">' + runCard(s, x) + landed(x) + '</div>' + icCard(s, o) + turnCard(x);
```

with, in `assets/station/session-page.js`:

```js
        else body = (o.card || '') + '<div class="ss-grid' + (planOf(x) ? ' with-landed' : '') + '">' + runCard(s, x) + landed(x) + '</div>' + paneCard(s, o) + icCard(s, o) + turnCard(x);
```

and in the `var api = { … }` line (line 911) add `paneCard: paneCard, paneFeed: paneFeed, ` before `EN: EN`.

5. 跑它，看它綠，再跑既有的 session 頁與 serve 測試：

```
node --test tests/pane-state.test.js
node --test tests/station-intercepts-page.test.js tests/station-session-redesign.test.js tests/station-turn-cost.test.js tests/session-card-tab.test.js tests/station-v2-serve.test.js tests/station-routes-only.test.js
```

6. 關條目並提交：

```
node scripts/todo.js done pane-20
git add scripts/station.js assets/station/session-page.js tests/pane-state.test.js docs/90-agent/todo/pane-20.md
git commit -m "feat: station session page shows the Pane, away passes and stops beside the intercepts (pane-20)"
```

## Coverage

| promise | task |
|---|---|
| station-97 v2 補陳舊程式碼偵測 — `scripts/station.js:610` 只檢查 `/` 與 `/f/`，`:631` 的 `/v2` 沒有 — do now | Task 1 |
| station-97 完成條件：測試以只開 /v2 的請求觸發重啟提示，移除該分支即轉紅。 | Task 1（步驟 4 的反證） |
| station-97「在 station-ui 顯示與舊頁同義的提示」 | Task 1 — `/v2` 收到與 `/` 相同的 `restartPage()`；station-ui 原始碼不在 owns，也不需要改 |
| pane-20 station 看得到 Pane 完整資訊 — grep `assets/station/session-page.js` 沒有任何東西寫 `.fankeel/pane/<session>.json` — do now | Task 2、Task 3 |
| pane-20 要做：Pane 每次更新時把畫面資料寫到 .fankeel/pane/<session>.json | Task 2 — 寫在 `.fankeel/build/pane/<session>.json`，理由見 Risks |
| pane-20 要做：station session 頁加 Pane 分頁讀它，把授權／放行清單與攔截卡併在一起 | Task 3 — 做成「經過」分頁攔截卡上方的 Pane 卡，理由見 Risks |
| pane-20 完成條件：away 期間 Pane 列出的每條授權指令，在 station 該 session 的 Pane 分頁都看得到且內容一致，並有一條測試比對兩邊資料。 | Task 3（`every row and every away line the Pane wrote is on the station session page…`） |
