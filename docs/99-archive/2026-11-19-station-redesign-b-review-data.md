---
status: current
task: task-20261119T031644
---

# station 回顧資料（B review-data）Implementation Plan

**Goal:** 新增 `lib/review.js` 的 `reviewData(roots, opts)`，把各 registry 的 session 以任務為單位合成 `ReviewTask`，附上發版日期、每個指標唯一的算法與「未收集」清單，給 C 的 `GET /station/review.json` 回傳。
**Architecture:** 一個純讀的 lib 模組：`registry.readAll(root, { shelf: true })` 讀全部 session，依 `root + started + task` 分組（`adopt` 保留 `started` 與 `task`，`task.js task` 改名會換 `task`）；花費逐 session 相加（各 session 的 `spend` 來自自己的 transcript），組內任一 session 有計得到價的 spend 桶時 `priced: true`，否則 `usd` 為 0、`priced: false`；牆鐘欄位（`clock`、`waited`、`moves`）只取組內最新那筆（`adopt` 已把來源的距離搬過去，相加會重算），最新那筆沒有 `waited` 時 `gateWaitMs` 是 `null`。版本日期用 `git log` 抓外掛自己 repo 的 `chore: 0.x.0 - ` commit。
**Tech Stack:** Node >=22.13（`package.json` `engines`），只用內建模組（`node:child_process`、`node:path`），`node --test`；計價用 `lib/prices.js` 的 `costOf`。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

## Global Constraints

- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`（CONTRIBUTING.md「Scope and ownership」Core logic 列）。
- 測試用 `node --test`，一個模組或行為一個檔；暫存目錄一律由 `tests/tmp.js` 的 `tmp(prefix)` 給，不碰本機真的 registry（`tests/spend.test.js:12-13` 的同一規則）。
- 每個 export 都要有 importer；新檔要先 `git add`，`tests/source.test.js` 才看得到（CONTRIBUTING.md Tests 列）。因此 `lib/review.js` 只 export `reviewData`（C 用）與 `versionsFrom`（本組測試用）。
- 不加依賴：`package.json` 沒有 `dependencies`，`engines.node` 是 `>=22.13`。
- 呼叫 git 照 `lib/tracked.js:34` 的寫法：`cp.execFileSync('git', args, { windowsHide: true, cwd, encoding: 'utf8', maxBuffer, stdio: ['ignore', 'pipe', 'ignore'] })`，不是 repo 時回空而不是拋錯。
- 4 個空白縮排、單引號、`'use strict';` 開頭（`lib/spend.js` 的樣子）。
- implementer 只跑自己的測試檔：`node --test tests/review-data.test.js`；整套 `suite.js --fast` 由 parent 在 commit 一組前跑。
- 共用介面形狀照 index `## 共用介面` 的 `reviewData` 與 `ReviewTask` 列，一個欄位都不多不少：`priced: boolean`、`gateWaitMs: number|null`；`metrics[].key` 一律是 `ReviewTask` 上同名的數字欄位，件數是 `tasks.length` 不另設指標；`missing` 是畫面直接顯示的中文標籤。
- 指標的彙總（I 組 `review.ts`）跳過 `priced: false` 任務的 `usd` 與 `null` 的欄位值；本組不做彙總，只在 `METRICS` 的註解寫明這條規則，資料端如實給 `priced` 與 `null`。
- A 產出的 `spend[stage].subagents.types` 形狀是 `{ [agentType]: { usd, n, models: { [model]: { input, output, cacheRead, cacheWrite } } } }`，其中 `cacheWrite` 是 token 數（`cacheWrite5m + cacheWrite1h`），不是 `costOf` 讀得懂的五欄；本組只讀 `types[t].usd`，不把 `types[t].models` 交給 `costOf` 重算。`subagents.models` 照舊是五欄（`cacheWrite5m`、`cacheWrite1h`），`agentUsd` 由它計價。`subagents.dispatches`（依 usd 由大到小、最多 40 筆，一個 agent 在一個 stage 窗是一列）本組不讀，`ReviewTask` 沒有派工明細欄位。

## Risks

- `adopt` 把來源的 `clock`／`waited`／`moves` 搬進新 session（`scripts/task.js:1715` 起的註解；registry.md「The cost history is where that list stops being a copy」），若把組內每個 session 的 `clock` 相加，耗時會重算一次 — Task 2 — 測試先寫一組「來源＋接手」兩筆、斷言 `ms` 只等於接手那筆的 `clock`。
- `prices.costOf` 直接讀 `m.input` 等五欄，缺一欄就得到 `NaN`（`lib/prices.js:85`）— Task 1 的 `usdOf` — 先把每個 model 的五欄補成數字再交給 `costOf`，測試放一個只寫 `output` 的 model。
- A 的 `types[t].models` 用合併的 `cacheWrite`，誤交給 `usdOf` 會把快取寫入算成 0 — Task 2 — `sessionStage` 只取 `types[t].usd`；測試的 `types` 夾具故意把 `usd` 寫成與 models 算不出的值，斷言照抄 `usd`。
- A 尚未落地時，舊紀錄的 `spend[stage].subagents` 沒有 `types` — Task 2 — `types` 缺就給 `{}`，測試放一筆沒有 `types` 的 subagents。
- 「沒量到花費」與「花 0」要分得開：沒有 `spend` 的任務（還在跑、或 2026-09-07 前結束的），或只有價目表沒有的 model — Task 2 — `priced` 取 `costOf().priced` 是否非空，兩種情形各一個測試斷言 `priced: false, usd: 0`。
- 安裝版外掛目錄（fankeel-dist）也有同樣的 `chore: 0.x.0 - ` commit（規劃時以 `git log` 在 `F:/ymlab/fankeel-dist` 核對過前兩筆），但使用者若用非 git 的安裝 — Task 1 — `versionsFrom` 不是 repo 時回 `[]`，測試涵蓋。

## Task 1: 發版日期、指標定義與計價小工具

**Files:**
- Modify: `lib/review.js` — 新檔：`versionsFrom(repo)`、`METRICS`、`MISSING`、`usdOf(models)`
- Read: `lib/prices.js` — `costOf(models) → { usd, priced, unpriced, estimated }`（`priced` 是計得到價的 model id 陣列）
- Read: `lib/tracked.js` — `execFileSync` 呼叫 git 的參數寫法（:34）
- Read: `tests/tmp.js` — `tmp(prefix)` 給暫存目錄
- Read: `lib/registry.js` — `lib/review.js` 與測試 require 的 registry 讀取 helper
- Test: `tests/review-data.test.js`

**Interfaces:**
- Consumes: none
- Produces: `versionsFrom(repo: string) → Array<{ version: string, date: number }>`（依 `date` 由舊到新，`date` 為 ms）；模組內常數 `METRICS: Array<{ key, label, agg, unit }>`、`MISSING: string[]`；模組內函式 `usdOf(models) → { usd: number, priced: boolean }`

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test。在 `tests/review-data.test.js` 寫：

```js
'use strict';
// lib/review.js：回顧頁的任務彙總、發版日期與指標定義（station 版面重新設計 spec §5 後兩點、§6 第二點）。
// 每個 fixture 都在 tests/tmp.js 給的暫存目錄裡，不碰本機真的 registry。
const test = require('node:test');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const registry = require('../lib/registry.js');
const review = require('../lib/review.js');
const tmp = require('./tmp.js');

function git(dir, args, env) {
    return cp.execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false'].concat(args), {
        cwd: dir, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
        env: Object.assign({}, process.env, env || {}),
    });
}

function commitAt(dir, subject, sec) {
    const when = sec + ' +0000';
    git(dir, ['commit', '--allow-empty', '-q', '-m', subject], { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when });
}

test('versionsFrom keeps only chore: 0.x.0 - commits, oldest first, dated by committer time', () => {
    const dir = tmp('fankeel-review-git-');
    git(dir, ['init', '-q']);
    commitAt(dir, 'chore: 0.1.0 - first', 1700001000);
    commitAt(dir, 'fix: something', 1700002000);
    commitAt(dir, 'chore: 0.1.1 - a patch is not a version date', 1700003000);
    commitAt(dir, 'chore: 0.2.0 - second', 1700004000);
    commitAt(dir, 'docs: chore: 0.3.0 - not at the start', 1700005000);
    assert.deepEqual(review.versionsFrom(dir), [
        { version: '0.1.0', date: 1700001000 * 1000 },
        { version: '0.2.0', date: 1700004000 * 1000 },
    ]);
});

test('versionsFrom takes the earliest commit when one version was released twice', () => {
    const dir = tmp('fankeel-review-git-');
    git(dir, ['init', '-q']);
    commitAt(dir, 'chore: 0.5.0 - first try', 1700001000);
    commitAt(dir, 'chore: 0.5.0 - again', 1700002000);
    assert.deepEqual(review.versionsFrom(dir), [{ version: '0.5.0', date: 1700001000 * 1000 }]);
});

test('versionsFrom returns an empty list outside a repository', () => {
    assert.deepEqual(review.versionsFrom(tmp('fankeel-review-nogit-')), []);
});
```

2. Run it and watch it fail：

```
node --test tests/review-data.test.js
```

預期：`Cannot find module '../lib/review.js'`。

3. Write the minimal implementation。新建 `lib/review.js`：

```js
'use strict';
// 回顧頁的資料（station 版面重新設計 spec §5 後兩點、§6 第二點）：以任務為單位
// 的彙總、發版日期、每個指標唯一的算法，以及畫面上要標「未收集」的指標。
//
// 一件任務可能跨好幾個 session（`task.js adopt` 接手），它們保留同一個
// `started` 與 `task`，在這裡合成一筆。花費逐 session 相加：每個 session 的
// `spend` 是從它自己的 transcript 分出來的。牆鐘（`clock`、`waited`、`moves`）
// 只看組內最新的那筆：`adopt` 已經把來源的距離換到新原點搬過來
// （docs/90-agent/reference/registry.md），相加會把同一段時間算兩次。
const cp = require('node:child_process');
const path = require('node:path');
const registry = require('./registry.js');
const prices = require('./prices.js');

// 外掛自己的 repo：原始 repo 與安裝版（fankeel-dist）都有同樣的發版 commit。
const PLUGIN_ROOT = path.join(__dirname, '..');

// 發版 commit 的主旨：`chore: 0.<minor>.0 - …`。patch 版不是版本段的分界。
const RELEASE = /^chore: (0\.\d+\.0) - /;

// 每個指標全頁只有一種算法，寫在 label 裡讓畫面直接顯示。`key` 是
// `ReviewTask` 上同名的數字欄位；件數是 `tasks.length`，不是指標。退回次數
// 用平均而不是中位數：多數任務是 0 次，中位數幾乎永遠是 0，看不出版本之間
// 的差別。彙總時跳過沒量到的值：`priced: false` 任務的 `usd`（那是 0，不是
// 花 0），以及是 `null` 的欄位（`gateWaitMs` 沒量到時）。
const METRICS = [
    { key: 'usd', label: '每件花費（中位數）', agg: 'median', unit: 'usd' },
    { key: 'ms', label: '每件耗時（中位數）', agg: 'median', unit: 'ms' },
    { key: 'gateWaitMs', label: '每件等你（中位數）', agg: 'median', unit: 'ms' },
    { key: 'backs', label: '每件退回（平均）', agg: 'mean', unit: 'n' },
];

// 還沒有任何紀錄收集的指標（spec §6 第二點），畫面直接顯示這幾個標籤並標
// 「未收集」。任務類別（`measure.tier`）、gate 退回理由（`gates[].reason`）、
// 改檔數（`measure.files`）已由「補派工量測」在 0.246.0 補上，不在這裡。
const MISSING = ['verify 失敗', '審查退回重做', '改了幾行'];

// 每個發版版號與它第一個 commit 的時間（ms），由舊到新。不是 git repo、
// git 不在或沒有任何發版 commit 時回 []。
function versionsFrom(repo) {
    let out;
    try {
        out = cp.execFileSync('git', ['log', '-E', '--grep=^chore: 0\\.[0-9]+\\.0 - ', '--format=%ct%x09%s'], {
            windowsHide: true,
            cwd: repo,
            encoding: 'utf8',
            maxBuffer: 8 * 1024 * 1024,
            stdio: ['ignore', 'pipe', 'ignore'],
        });
    } catch (e) {
        return [];
    }
    const first = new Map();
    for (const line of out.split('\n')) {
        const tab = line.indexOf('\t');
        if (tab < 0) continue;
        const m = RELEASE.exec(line.slice(tab + 1));
        const at = Number(line.slice(0, tab)) * 1000;
        if (!m || !Number.isFinite(at)) continue;
        const had = first.get(m[1]);
        if (had === undefined || at < had) first.set(m[1], at);
    }
    return [...first]
        .map(([version, date]) => ({ version, date }))
        .sort((a, b) => a.date - b.date || (a.version < b.version ? -1 : 1));
}

// 一個 registry 五欄 `models` 表（`spend[stage].models`、`subagents.models`）的
// 美元數，與是否至少有一個 model 計得到價。`prices.costOf` 直接讀五個 token
// 欄位，缺一個就成了 NaN，所以先把每欄補成數字；沒有價目的 model 照 `costOf`
// 的規則不計。A 組 `types[t].models` 的合併 `cacheWrite` 不交給這裡。
const TOKEN_KINDS = ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];
function usdOf(models) {
    const clean = {};
    const table = models && typeof models === 'object' && !Array.isArray(models) ? models : {};
    for (const [id, t] of Object.entries(table)) {
        const row = {};
        for (const k of TOKEN_KINDS) row[k] = t && Number.isFinite(t[k]) ? t[k] : 0;
        clean[id] = row;
    }
    const cost = prices.costOf(clean);
    return { usd: cost.usd, priced: cost.priced.length > 0 };
}

module.exports = { versionsFrom };
```

4. Run it and watch it pass：

```
node --test tests/review-data.test.js
```

預期：3 個 test 全過。

5. Commit：`git add lib/review.js tests/review-data.test.js`，訊息 `feat: lib/review.js version dates from release commits`。

## Task 2: 任務彙總與 reviewData

**Files:**
- Modify: `lib/review.js` — 加 `sessionStage`、`backsOf`、`taskOf`、`reviewData`，`module.exports` 加 `reviewData`
- Read: `lib/registry.js` — `readAll(root, { shelf: true })`（:234）、`spendOf`（:700）、`clockOf`（:676）、`waitedOf`（:684，0 或缺回 `null`）、`seriesOf`（:727）、`projectOf`（:1150）、`updatedAt`（:1212）、`writeSession`（測試寫 fixture）
- Read: `docs/90-agent/reference/registry.md` — `spend`、`measure`、`adopt` 搬 `clock` 的規則
- Read: `docs/90-agent/plans/2026-11-19-station-redesign-a-data.md` — `types`、`dispatches` 的形狀與 `cacheWrite` 合併規則（Global Constraints）
- Test: `tests/review-data.test.js`

**Interfaces:**
- Consumes: `versionsFrom(repo: string) → Array<{ version: string, date: number }>`、`METRICS`、`MISSING`、`usdOf(models) → { usd: number, priced: boolean }`（Task 1）；A 的 `spend[stage].subagents.types`：`{ [agentType: string]: { usd: number, n: number, models: { [model: string]: { input, output, cacheRead, cacheWrite } } } }`（只讀 `usd`）
- Produces: `reviewData(roots: string[], opts?: { now?: number }) → { tasks: ReviewTask[], versions: Array<{ version: string, date: number }>, metrics: Array<{ key: string, label: string, agg: 'median'|'mean'|'sum', unit: 'usd'|'ms'|'n' }>, missing: string[] }`；`ReviewTask = { task: string, project: string, tier: string|null, route: string[], version: string|null, started: number, ended: number|null, usd: number, priced: boolean, ms: number, gateWaitMs: number|null, backs: number, sessions: string[], stages: Array<{ stage: string, ms: number, usd: number, mainUsd: number, agentUsd: number, types: { [agentType: string]: number } }> }`

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test。在 `tests/review-data.test.js` 檔尾加：

```js
const S = Date.parse('2026-11-01T00:00:00.000Z');
const iso = (ms) => new Date(ms).toISOString();
const A = 'bbbbbbbb-1111-1111-1111-111111111111';
const B = 'bbbbbbbb-2222-1111-1111-111111111111';
const C = 'bbbbbbbb-3333-1111-1111-111111111111';
const D = 'bbbbbbbb-4444-1111-1111-111111111111';
const SONNET_1M_IN = { 'claude-sonnet-5': { input: 1_000_000, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } };
const SONNET_100K_OUT = { 'claude-sonnet-5': { output: 100_000 } };
// A 組 `types[t].models` 的形狀：快取寫入合成一欄 `cacheWrite`（token 數）。
// 故意放一筆大的 cacheWrite：照 models 重算會和 `usd: 1` 對不上，證明只抄 `usd`。
const TYPE_MODELS = { 'claude-sonnet-5': { input: 0, output: 100_000, cacheRead: 0, cacheWrite: 400_000 } };

// A 是原本的 session，B 接手（adopt）：同一 started、同一 task；B 的 clock 已含 A 的 build 距離。
function adoptedPair(r) {
    registry.writeSession(r, A, {
        task: 't1', project: 'Waypoint', stage: 'build', route: ['design', 'build', 'verify'],
        active: false, started: iso(S), updated: iso(S + 100_000), ended: { at: iso(S + 110_000), reason: 'clear' },
        version: '0.245.0', measure: { tier: 'bounded', tierFrom: 'route' },
        clock: { build: [S, S + 60_000] },
        spend: { build: { requests: 1, models: SONNET_1M_IN } },
    });
    registry.writeSession(r, B, {
        task: 't1', project: 'Waypoint', stage: 'verify', route: ['design', 'build', 'verify'],
        active: true, started: iso(S), updated: iso(S + 500_000),
        version: '0.246.0', measure: { tier: 'bounded', tierFrom: 'route' },
        clock: { build: [S + 240_000, S + 300_000], verify: [S + 300_000, S + 400_000] },
        waited: { build: 1000, verify: 500 },
        moves: [['design', S], ['build', S + 1], ['verify', S + 2], ['build', S + 3], ['verify', S + 4]],
        spend: { verify: { requests: 0, models: {}, subagents: { requests: 1, models: SONNET_100K_OUT,
            types: { reader: { usd: 1, n: 1, models: TYPE_MODELS } },
            dispatches: [{ type: 'reader', model: 'claude-sonnet-5', usd: 1, ms: 5000 }] } } },
    });
}

test('sessions of one task (same started and task) become one ReviewTask', () => {
    const r = tmp('fankeel-review-');
    adoptedPair(r);
    const { tasks } = review.reviewData([r], { now: S + 600_000 });
    assert.equal(tasks.length, 1);
    const t = tasks[0];
    assert.equal(t.task, 't1');
    assert.equal(t.project, 'Waypoint');
    assert.equal(t.tier, 'bounded');
    assert.deepEqual(t.route, ['design', 'build', 'verify']);
    assert.equal(t.version, '0.246.0');
    assert.equal(t.started, S);
    assert.deepEqual(t.sessions, [A, B]);
});

test('spend adds across sessions; clock, waited and moves come from the newest session only', () => {
    const r = tmp('fankeel-review-');
    adoptedPair(r);
    const t = review.reviewData([r], { now: S + 600_000 }).tasks[0];
    // sonnet：input 每百萬 $2、output 每百萬 $10。
    assert.equal(t.usd, 3);
    assert.equal(t.priced, true);
    // B 的 build 60s + verify 100s；A 的 build 不再加一次。
    assert.equal(t.ms, 160_000);
    assert.equal(t.gateWaitMs, 1500);
    // verify → build 一次。
    assert.equal(t.backs, 1);
    // types 照抄 A 組算好的 usd，不拿合併 cacheWrite 的 models 重算；dispatches 不進 ReviewTask。
    assert.deepEqual(t.stages, [
        { stage: 'build', ms: 60_000, usd: 2, mainUsd: 2, agentUsd: 0, types: {} },
        { stage: 'verify', ms: 100_000, usd: 1, mainUsd: 0, agentUsd: 1, types: { reader: 1 } },
    ]);
    assert.equal('dispatches' in t, false);
});

test('ended is null while the newest session is active and not ended, else its ended.at', () => {
    const r = tmp('fankeel-review-');
    adoptedPair(r);
    assert.equal(review.reviewData([r], { now: S + 600_000 }).tasks[0].ended, null);
    const r2 = tmp('fankeel-review-');
    registry.writeSession(r2, C, {
        task: 't2', stage: 'land', route: ['build'], active: false,
        started: iso(S), updated: iso(S + 9000), ended: { at: iso(S + 8000), reason: 'clear' },
    });
    assert.equal(review.reviewData([r2], { now: S + 600_000 }).tasks[0].ended, S + 8000);
});

test('a renamed task (same started, another task) is its own row; an entry with no task is skipped', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, C, { task: 'old name', stage: 'build', route: ['build'], active: false, started: iso(S), updated: iso(S + 10) });
    registry.writeSession(r, D, { task: 'new name', stage: 'build', route: ['build'], active: true, started: iso(S), updated: iso(S + 20) });
    registry.writeSession(r, A, { active: true, stage: 'init', updated: iso(S) });
    const names = review.reviewData([r], { now: S + 600_000 }).tasks.map((t) => t.task).sort();
    assert.deepEqual(names, ['new name', 'old name']);
});

test('missing fields read as defaults: no project falls back to the root name, no measure is a null tier', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, C, {
        task: 't3', stage: 'build', active: true, started: iso(S), updated: iso(S),
        spend: { build: { requests: 1, models: {}, subagents: { requests: 1, models: SONNET_100K_OUT } } },
    });
    const t = review.reviewData([r], { now: S + 600_000 }).tasks[0];
    assert.equal(t.project, require('node:path').basename(r));
    assert.equal(t.tier, null);
    assert.equal(t.version, null);
    assert.deepEqual(t.route, []);
    assert.equal(t.priced, true);
    assert.deepEqual(t.stages, [{ stage: 'build', ms: 0, usd: 1, mainUsd: 0, agentUsd: 1, types: {} }]);
});

test('a task with no spend, or only models with no price, is unpriced: usd 0 and priced false', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, C, { task: 'no spend', stage: 'build', route: ['build'], active: true, started: iso(S), updated: iso(S) });
    registry.writeSession(r, D, {
        task: 'no price', stage: 'build', route: ['build'], active: false, started: iso(S), updated: iso(S),
        spend: { build: { requests: 1, models: { 'mystery-model': { input: 1_000_000 } } } },
    });
    const byName = new Map(review.reviewData([r], { now: S + 600_000 }).tasks.map((t) => [t.task, t]));
    for (const name of ['no spend', 'no price']) {
        assert.equal(byName.get(name).usd, 0, name);
        assert.equal(byName.get(name).priced, false, name);
    }
});

test('gateWaitMs is null when the newest session has no waited record, 0 when it has one with no wait', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, C, { task: 'never measured', stage: 'build', active: false, started: iso(S), updated: iso(S) });
    registry.writeSession(r, D, { task: 'no wait', stage: 'build', active: false, started: iso(S), updated: iso(S), waited: { build: 0 } });
    const byName = new Map(review.reviewData([r], { now: S + 600_000 }).tasks.map((t) => [t.task, t]));
    assert.equal(byName.get('never measured').gateWaitMs, null);
    assert.equal(byName.get('no wait').gateWaitMs, 0);
});

test('opts.now leaves out a task that started after it', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, C, { task: 'early', stage: 'build', active: false, started: iso(S), updated: iso(S) });
    registry.writeSession(r, D, { task: 'late', stage: 'build', active: false, started: iso(S + 10_000), updated: iso(S + 10_000) });
    assert.deepEqual(review.reviewData([r], { now: S + 5000 }).tasks.map((t) => t.task), ['early']);
});

test('metrics name a numeric ReviewTask field each, one agg each; missing lists the uncollected three', () => {
    const r = tmp('fankeel-review-');
    adoptedPair(r);
    registry.writeSession(r, C, { task: 'bare', stage: 'build', active: false, started: iso(S), updated: iso(S) });
    const data = review.reviewData([r], { now: S + 600_000 });
    const keys = data.metrics.map((m) => m.key);
    assert.equal(new Set(keys).size, keys.length);
    assert.equal(keys.includes('count'), false, 'the task count is tasks.length, not a metric');
    for (const m of data.metrics) {
        for (const t of data.tasks) {
            // 數字欄位；沒量到的只會是 null（gateWaitMs），不是缺欄或別的型別。
            assert.ok(typeof t[m.key] === 'number' || t[m.key] === null, m.key + ' on ' + t.task);
        }
        assert.ok(['median', 'mean', 'sum'].includes(m.agg), m.key);
        assert.ok(['usd', 'ms', 'n'].includes(m.unit), m.key);
        assert.ok(m.label.length > 0, m.key);
    }
    assert.deepEqual(data.missing, ['verify 失敗', '審查退回重做', '改了幾行']);
    assert.ok(Array.isArray(data.versions));
});

test('a root that does not exist yields no tasks rather than an error', () => {
    const data = review.reviewData([require('node:path').join(tmp('fankeel-review-'), 'nope')], { now: S });
    assert.deepEqual(data.tasks, []);
});
```

2. Run it and watch it fail：

```
node --test tests/review-data.test.js
```

預期：新加的 10 個 test 以 `review.reviewData is not a function` 失敗，Task 1 的 3 個照過。

3. Write the minimal implementation。在 `lib/review.js` 的 `usdOf` 之後、`module.exports` 之前加：

```js
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// 一個 session 在一站的花費：主 session 與 agent 分開，agent 再依類型分。
// `types` 是 A 組寫進 `spend[stage].subagents.types` 的；那之前的紀錄沒有，給 {}。
// 只取 `types[t].usd`：它的 `models` 把快取寫入合成一欄 `cacheWrite`，`costOf`
// 讀不懂。`dispatches` 不讀。
function sessionStage(data, stage) {
    const seen = registry.spendOf(data, stage);
    if (!seen) return null;
    const sub = isRecord(seen.subagents) ? seen.subagents : null;
    const types = {};
    if (sub && isRecord(sub.types)) {
        for (const [type, v] of Object.entries(sub.types)) {
            if (isRecord(v) && Number.isFinite(v.usd)) types[type] = v.usd;
        }
    }
    const main = usdOf(seen.models);
    const agent = sub ? usdOf(sub.models) : { usd: 0, priced: false };
    return { mainUsd: main.usd, agentUsd: agent.usd, priced: main.priced || agent.priced, types };
}

// 往回走的次數：`moves` 相鄰兩筆在 route 上的位置往前退，就算一次。
function backsOf(data) {
    const route = Array.isArray(data.route) ? data.route : [];
    const moves = Array.isArray(data.moves) ? data.moves : [];
    const at = (m) => route.indexOf(Array.isArray(m) ? m[0] : null);
    let n = 0;
    for (let i = 1; i < moves.length; i++) {
        const a = at(moves[i - 1]);
        const b = at(moves[i]);
        if (a >= 0 && b >= 0 && b < a) n += 1;
    }
    return n;
}

const timeOf = (iso) => {
    const t = Date.parse(typeof iso === 'string' ? iso : '');
    return Number.isFinite(t) ? t : null;
};

// 等 gate 的總時間：最新那筆有 `waited` 就加總（全是 0 時是 0，等過但沒量到
// 可測的時間）；沒有 `waited`（舊紀錄、或 gate.js 沒載入的 process）是 null，
// 不進中位數。
function gateWaitOf(newest) {
    if (!isRecord(newest.waited)) return null;
    return Object.keys(newest.waited).reduce((n, stage) => n + (registry.waitedOf(newest, stage) || 0), 0);
}

// 同一任務的一組 session（`{ sessionId, data }`）合成一筆 ReviewTask。
function taskOf(root, list) {
    const byUpdated = list.slice().sort((x, y) =>
        (registry.updatedAt(x.data) || 0) - (registry.updatedAt(y.data) || 0)
        || (x.sessionId < y.sessionId ? -1 : 1));
    const newest = byUpdated[byUpdated.length - 1].data;

    // 站的順序照最新那筆的 clock 進站時間；只在 spend 裡出現的站接在後面。
    const order = registry.seriesOf(newest).map((s) => s.stage);
    const cost = new Map();
    let priced = false;
    for (const { data } of list) {
        for (const stage of Object.keys(isRecord(data.spend) ? data.spend : {})) {
            const one = sessionStage(data, stage);
            if (!one) continue;
            if (one.priced) priced = true;
            const into = cost.get(stage) || { mainUsd: 0, agentUsd: 0, types: {} };
            into.mainUsd += one.mainUsd;
            into.agentUsd += one.agentUsd;
            for (const [type, usd] of Object.entries(one.types)) into.types[type] = (into.types[type] || 0) + usd;
            cost.set(stage, into);
            if (!order.includes(stage)) order.push(stage);
        }
    }
    const stages = order.map((stage) => {
        const c = cost.get(stage) || { mainUsd: 0, agentUsd: 0, types: {} };
        return {
            stage,
            ms: registry.clockOf(newest, stage) || 0,
            usd: c.mainUsd + c.agentUsd,
            mainUsd: c.mainUsd,
            agentUsd: c.agentUsd,
            types: c.types,
        };
    });

    const open = newest.active === true && !isRecord(newest.ended);
    const ended = open ? null
        : (timeOf(isRecord(newest.ended) ? newest.ended.at : null) ?? registry.updatedAt(newest));
    const started = Math.min(...list.map(({ data }) => timeOf(data.started)));

    return {
        task: newest.task.trim(),
        project: registry.projectOf(newest) || path.basename(root),
        tier: isRecord(newest.measure) && typeof newest.measure.tier === 'string' ? newest.measure.tier : null,
        route: Array.isArray(newest.route) ? newest.route.filter((s) => typeof s === 'string') : [],
        // 接手的 session 各記自己的外掛版號（`adopt` 不複製 `version`）；把任務帶到
        // 最後的那個版號是這件任務算在哪一版的答案。
        version: typeof newest.version === 'string' && newest.version ? newest.version : null,
        started,
        ended,
        // 沒量到（`priced: false`）時是 0，消費端不把它當「花 0」放進中位數。
        usd: priced ? stages.reduce((n, s) => n + s.usd, 0) : 0,
        priced,
        ms: stages.reduce((n, s) => n + s.ms, 0),
        gateWaitMs: gateWaitOf(newest),
        backs: backsOf(newest),
        sessions: list.map((e) => e.sessionId).sort(),
        stages,
    };
}

// 回顧頁的全部資料。`roots` 是各個 registry 根目錄（站台 `discover()` 給的那份）；
// `opts.now` 是「讀到這一刻為止」，之後才開始的任務與之後的發版都不算。
function reviewData(roots, opts) {
    const now = opts && Number.isFinite(opts.now) ? opts.now : Date.now();
    const groups = new Map();
    for (const root of roots || []) {
        const { entries } = registry.readAll(root, { shelf: true });
        for (const e of entries) {
            const d = e.data;
            if (!d || typeof d.task !== 'string' || !d.task.trim() || timeOf(d.started) === null) continue;
            const key = [root, d.started, d.task.trim()].join('\0');
            if (!groups.has(key)) groups.set(key, { root, list: [] });
            groups.get(key).list.push(e);
        }
    }
    const tasks = [...groups.values()]
        .map(({ root, list }) => taskOf(root, list))
        .filter((t) => t.started <= now)
        .sort((a, b) => a.started - b.started || (a.task < b.task ? -1 : a.task > b.task ? 1 : 0));
    return {
        tasks,
        versions: versionsFrom(PLUGIN_ROOT).filter((v) => v.date <= now),
        metrics: METRICS.map((m) => Object.assign({}, m)),
        missing: MISSING.slice(),
    };
}
```

並把 `lib/review.js` 檔尾的 `module.exports` 改成：

```js
module.exports = { reviewData, versionsFrom };
```

4. Run it and watch it pass：

```
node --test tests/review-data.test.js
```

預期：13 個 test 全過。

5. Commit：`git add lib/review.js tests/review-data.test.js`，訊息 `feat: reviewData rolls sessions up into tasks for the review page`。

## Coverage

| promise | task |
|---|---|
| 一頁四個子分頁，共用期間與版本段篩選：總覽（大數字＋主曲線＋自動結論，每句附 n、連到證據） | struck — 屬 H、I 組（index 的 §5 總覽、儀表板、探索、花費）；本組只給 `versions` 供版本段篩選，`priced`／`null` 讓 n 只數量到的任務 |
| 同一指標全頁一種算法（中位數或平均擇一，寫在指標說明）。 | Task 1（`METRICS` 每個指標一個 `agg`，寫在 `label`，註明跳過沒量到的值）、Task 2（`reviewData().metrics`、`priced`、`gateWaitMs: null`） |
| 以任務為單位彙總（同任務多個 session 合為一筆）；版本日期取 `chore: 0.x.0 -` commit。 | Task 2（任務彙總）、Task 1（`versionsFrom`） |
| registry `spend` 補 agent 類型與每次派工的花費（今天只在 transcript 裡，`lib/usage.js:510`、`:539`）；transcript 不在就算不出，跨版本比較要靠它。 | struck — 屬 A 組（§6 第一點）；本組只讀 `spend[stage].subagents.types[t].usd` |
| 未收集的指標（verify 失敗、審查退回重做、改了幾行）先在畫面上標「未收集」；任務類別、gate 退回理由、改檔數由「補派工量測」任務補，plan 時對齊不重做。 | Task 1（`MISSING`）、Task 2（`reviewData().missing`）；任務類別讀 `measure.tier`、不重做 |
