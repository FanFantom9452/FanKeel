---
status: design-intent
last_verified: 2026-11-12
---

# verify gate 紅線 Implementation Plan

**Goal:** verify 站的 gate 頁在 claims 與檢查行之間列出這次任務改了的表與欄，並畫出同一份快照的 ERD，一個 schema 一摺、改到的表高亮。
**Architecture:** `lib/gatereport.js` 的 `read()` 在 verify 時呼叫 F 組的 `redline(root, base, values)`，把結果整理成每表一列的 `parts.redline`；ERD 交給 G 組的 `renderErd`，它是 async 而 `read()` 不是，所以第一次讀回 `pending`，排好後寫進報告旁的 `schema-erd.json`（這會動到 handoff 目錄的 mtime，結束 station 的快取答案），下次讀就拿到 SVG。`assets/station/gate-tab.js` 的 `gateVerify` 把兩段畫在 claims 與 kv 之間，schema 切換器是每個 schema 一個帶 `data-gv` 的 `<details>`，靠 focus page 既有的 `keepOpen` 撐過 5 秒重畫。
**Tech Stack:** Node `>=22.13`，`node:test`，無依賴；瀏覽器端是 ES5 風格的 `gate-tab.js`（`var`、`function`）。
**Spec:** [2026-11-12-todo-batch-design.md](2026-11-12-todo-batch-design.md)

## Global Constraints

每份組 plan 照抄這一節，數值取自 `node scripts/map.js`、`CONTRIBUTING.md`、`package.json` 與測試：

- 執行環境 Node `>=22.13`（`package.json` 的 `engines`）；不加任何依賴。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`，只能反方向（`CONTRIBUTING.md:20`「Core logic」列）。
- 每支 hook 在每條路徑都 exit `0`，連自己的錯誤也是（`CONTRIBUTING.md:22`「Hooks」列）。
- 每個 export 出去的名字都要有東西 import 它，測試算數（`tests/source.test.js:144`）；新的測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。
- 每一站的規則區塊注入後要小於 `BLOCK_CAP = 2640` 字元（`lib/render.js:795`）。
- 新頁面在同一個變更裡補 `docs/README.md` 的索引列（`CONTRIBUTING.md:25`）；報告進 `docs/90-agent/reports`，參考頁進 `docs/90-agent/reference`（`.fankeel/map.md` filing）。
- 縮排：`lib/`、`hooks/`、`scripts/` 四個空白；測試檔沿用所在檔的縮排（新檔四個空白）。`lib/chartroom/` 沿用它自己的兩個空白。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；發版在 land，不在任何組的任務裡。
- Commit：`type: what changed`，60 字元以內（`lib/stages.js:219` `COMMIT`）。
- 被派出的 implementer 只跑自己任務的測試檔；整套由 parent 跑 `node scripts/suite.js --fast`。
- `READ_CAP = 1500`、`FILE_CAP = 3`（`lib/plantasks.js:387-388`）：`scripts/task.js` 有 2022 行，`Modify:` 一律帶行號範圍；每個任務最多三個 `Modify:`。
- CJK 字元直接寫進工具輸入，不轉義；暫存檔寫 brief 的 `scratch:` 目錄（`lib/render.js:677`），不寫系統暫存。

## Risks

- `lib/schema-redline.js` 與 `lib/erd.js` 還不存在，測試用 `require.cache` 換成替身前要先 `require.resolve` 到真檔 — Task 1 — 開工先確認 F、G 兩組已落地、兩個檔都在；不在就停，回報 index 的 build order 沒照走。
- `profile.read` 可能濾掉 `KEYS` 沒列的鍵，`schema.snapshot` 讀不到就整段靜默、測試誤判 — Task 1 — 先確認 `lib/profile.js` 的 `KEYS` 已有 `schema.snapshot` 與 `schema.migrations` 兩列（F 組）。
- station 的 focus 快取（`lib/station.js:1272` `focusKey`）只看檔案 mtime，ERD 一直停在 pending — Task 1 — 先讀 `lib/station.js:1239-1254` 確認 key 含 `handoff.dirFor` 的目錄；本計畫靠「寫 tmp 再 rename」在該目錄新增一筆來動 mtime。
- `renderErd` 回的 `svg` 原樣插進頁面，表名欄名的跳脫是 G 組的事 — Task 2 — 先讀 `lib/erd.js` 確認 `svg` 內的名字有跳脫；沒有就回報，不在 gate-tab.js 補。
- `gate-frame.css` 只在 `/f/<id>/gate` 載入，session 頁的關卡分頁只吃 `station.css`（不歸本組） — Task 2 — 那邊只得到 `.gv-sec` 的底樣式，不算缺陷。

## Task 1: gatereport 讀出紅線與 ERD

**Files:**
- Modify: `lib/gatereport.js` — 新增 `baseOf`、`rowsOf`、`redlineOf`、`erdOf`、`erdSettled`，`read()` 在 verify 時填 `parts.redline` 與 `parts.erd`
- Read: `lib/schema-redline.js` — `redline(root, base, values)` 的回傳形狀（F 組，共用介面表）
- Read: `lib/erd.js` — `schemasOf(tables)`、`renderErd(tables, { schema, highlight })`（G 組，共用介面表）
- Read: `lib/profile.js` — `read(projectRoot).values`、`projectFile(root)`
- Read: `lib/handoff.js` — `dirFor`、`handoffPath`：handoff 目錄是 `<checkout>/.fankeel/build/task-<stamp>`
- Read: `lib/station.js` — `focusKey`（1239-1254）與 `focusOf`（1259-1290）的快取條件
- Read: `tests/tmp.js` — 暫存目錄
- Read: `tests/gatereport-decisions.test.js` — `seeded()` 的寫法
- Read: `tests/gatereport.test.js` — 第 4 步一起跑的既有 gatereport 測試；verify 報告沒設 `schema.snapshot` 時不得變
- Test: `tests/gate-redline.test.js`

**Interfaces:**
- Consumes: `redline(root, base, values) → null | { path, base, added, removed, changed, stale: boolean, staleWhy: string | null, tables }`（`lib/schema-redline.js`）；`schemasOf(tables) → string[]`、`renderErd(tables, { schema: string, highlight: string[] }) → Promise<{ svg, schema, schemas, fallback, tables }>`（`lib/erd.js`）；`profile.read(root).values`
- Produces: `parts.redline = null | { error: 'unreadable' | 'nobase', path: string, message: string } | { path, base, stale: boolean, staleWhy: string | null, rows: Row[] }`，`Row = { key: '<schema>.<table>', schema, table, kind: 'add' | 'del' | 'mod', cols: [{ name, kind: 'add' | 'del' | 'mod', from: string | null, to: string | null }] }`，rows 依 `key` 排序；`parts.erd = null | { pending: true, schemas: string[] } | { error: string } | { open: string | null, schemas: [{ schema, svg, fallback: boolean, tables: number, changed: number }] }`；`erdSettled() → Promise<void>`（`lib/gatereport.js` export）

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test。在 `tests/gate-redline.test.js` 寫整個檔頭與五個測試：

In `tests/gate-redline.test.js`, the whole new file:

```js
'use strict';
// verify gate §5 (docs/90-agent/plans/2026-11-12-todo-batch-design.md): lib/gatereport.js adds
// `parts.redline` and `parts.erd` at verify, and assets/station/gate-tab.js draws them between the
// claims and the check lines. lib/schema-redline.js and lib/erd.js are stubbed through the shapes
// the plan index's 共用介面 table gives, so this file tests only the gate's half.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const profile = require('../lib/profile.js');

const LIB = path.join(__dirname, '..', 'lib');
const calls = { redline: [], erd: [] };
let REDLINE = null;
let THROW = null;
function stub(name, exports) {
    const file = require.resolve(path.join(LIB, name));
    require.cache[file] = { id: file, filename: file, loaded: true, exports, children: [], paths: [] };
}
stub('schema-redline.js', {
    redline(root, base, values) {
        calls.redline.push({ root, base, values });
        if (THROW) throw THROW;
        return REDLINE;
    },
});
stub('erd.js', {
    schemasOf: (tables) => [...new Set(Object.values(tables).map((t) => t.schema))].sort(),
    async renderErd(tables, opts) {
        calls.erd.push(opts);
        const mine = Object.values(tables).filter((t) => t.schema === opts.schema);
        return { svg: '<svg data-schema="' + opts.schema + '"></svg>', schema: opts.schema, schemas: ['public', 'rpg'], fallback: opts.schema === 'rpg', tables: mine.length };
    },
});
const { read, erdSettled } = require('../lib/gatereport.js');

const STARTED = '2026-09-11T10:00:00.000Z';
const TASK = '.fankeel/build/task-20260911T100000';
const DATA = { stage: 'verify', started: STARTED, moves: [['verify', 1]] };
const col = (type, nullable, def) => ({ type, nullable, default: def === undefined ? null : def });
const TABLES = {
    'public.users': { schema: 'public', table: 'users', columns: { id: col('bigint', false), email: col('varchar(320)', false) } },
    'public.reminders': { schema: 'public', table: 'reminders', columns: { id: col('uuid', false), user_id: col('bigint', false), remind_at: col('timestamptz', false) } },
    'rpg.items': { schema: 'rpg', table: 'items', columns: { id: col('uuid', false) } },
};
// §5's test bullet: one column changed, one table added.
const FIXTURE = {
    path: 'db/schema.jsonl', base: '', stale: false, staleWhy: null, tables: TABLES,
    added: [{ kind: 'table', schema: 'public', table: 'reminders' }],
    removed: [],
    changed: [{ kind: 'column', schema: 'public', table: 'users', column: 'email', from: col('text', true), to: col('varchar(320)', false) }],
};

// A git repo with one commit an hour before the task started, the profile naming the
// snapshot (or not), and a verify report in the task's handoff directory.
function seeded(snapshot, task) {
    const r = tmp('fankeel-gate-redline-');
    const env = Object.assign({}, process.env, {
        GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid',
        GIT_AUTHOR_DATE: '2026-09-11T09:00:00Z', GIT_COMMITTER_DATE: '2026-09-11T09:00:00Z',
    });
    const git = (...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd: r, env, windowsHide: true, encoding: 'utf8' }).trim();
    git('init', '-q');
    fs.writeFileSync(path.join(r, 'a.txt'), 'a\n');
    git('add', 'a.txt');
    git('commit', '-q', '-m', 'base');
    const base = git('rev-parse', 'HEAD');
    if (snapshot) {
        fs.mkdirSync(path.dirname(profile.projectFile(r)), { recursive: true });
        fs.writeFileSync(profile.projectFile(r), JSON.stringify({ 'schema.snapshot': snapshot }) + '\n');
    }
    const dir = path.join(r, task || TASK);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'verify.md'), '- the redline draws — held\nthen AskUserQuestion\n');
    return { r, base };
}
const reset = (red) => { calls.redline.length = 0; calls.erd.length = 0; THROW = null; REDLINE = red; };

test('with no schema.snapshot in the profile the verify gate has no redline, no ERD and calls nothing', () => {
    reset(FIXTURE);
    const { r } = seeded(null);
    const got = read(r, DATA);
    assert.equal(got.parts.redline, null);
    assert.equal(got.parts.erd, null);
    assert.equal(calls.redline.length, 0);
});

test('the fixture with one changed column and one added table lists two rows, sorted, from the task base', () => {
    reset(FIXTURE);
    const { r, base } = seeded('db/schema.jsonl');
    const red = read(r, DATA).parts.redline;
    assert.equal(calls.redline.length, 1);
    assert.equal(path.resolve(calls.redline[0].root), path.resolve(r));
    assert.equal(calls.redline[0].base, base);
    assert.equal(calls.redline[0].values['schema.snapshot'], 'db/schema.jsonl');
    assert.deepEqual(red.rows.map((x) => [x.key, x.kind]), [['public.reminders', 'add'], ['public.users', 'mod']]);
    assert.deepEqual(red.rows[0].cols.map((c) => [c.name, c.kind, c.to]), [['id', 'add', 'uuid not null'], ['user_id', 'add', 'bigint not null'], ['remind_at', 'add', 'timestamptz not null']]);
    assert.deepEqual(red.rows[1].cols, [{ name: 'email', kind: 'mod', from: 'text', to: 'varchar(320) not null' }]);
    assert.equal(red.stale, false);
    assert.equal('tables' in red, false);
});

test('a snapshot behind the newest migration keeps stale and its reason', () => {
    reset(Object.assign({}, FIXTURE, { stale: true, staleWhy: 'migrations/20261110_reminders.py is newer than db/schema.jsonl' }));
    const { r } = seeded('db/schema.jsonl');
    const red = read(r, DATA).parts.redline;
    assert.equal(red.stale, true);
    assert.equal(red.staleWhy, 'migrations/20261110_reminders.py is newer than db/schema.jsonl');
});

test('a snapshot that will not read is an error naming the path; a task older than every commit has no base', () => {
    reset(FIXTURE);
    THROW = new Error('ENOENT: db/schema.jsonl');
    const { r } = seeded('db/schema.jsonl');
    const got = read(r, DATA).parts;
    assert.deepEqual(got.redline, { error: 'unreadable', path: 'db/schema.jsonl', message: 'ENOENT: db/schema.jsonl' });
    assert.equal(got.erd, null);
    reset(FIXTURE);
    const early = seeded('db/schema.jsonl', '.fankeel/build/task-20260911T080000');
    const none = read(early.r, { stage: 'verify', started: '2026-09-11T08:00:00.000Z', moves: [['verify', 1]] }).parts;
    assert.equal(none.redline.error, 'nobase');
    assert.equal(calls.redline.length, 0);
});

test('the ERD answers pending first, then every schema laid out with the changed tables highlighted', async () => {
    reset(FIXTURE);
    const { r } = seeded('db/schema.jsonl');
    assert.deepEqual(read(r, DATA).parts.erd, { pending: true, schemas: ['public', 'rpg'] });
    await erdSettled();
    const lit = ['public.reminders', 'public.users'];
    assert.deepEqual(calls.erd, [{ schema: 'public', highlight: lit }, { schema: 'rpg', highlight: lit }]);
    assert.ok(fs.existsSync(path.join(r, TASK, 'schema-erd.json')));
    const erd = read(r, DATA).parts.erd;
    assert.equal(erd.open, 'public');
    assert.deepEqual(erd.schemas.map((s) => [s.schema, s.tables, s.changed, s.fallback]), [['public', 2, 2, false], ['rpg', 1, 0, true]]);
    assert.equal(erd.schemas[0].svg, '<svg data-schema="public"></svg>');
    assert.equal(calls.erd.length, 2);
});
```

2. Run it and watch it fail：

```
git add tests/gate-redline.test.js
node --test tests/gate-redline.test.js
```

預期：`erdSettled` 不是函式、`parts.redline` 是 `undefined`，五個測試失敗。

3. Write the minimal implementation。

In `lib/gatereport.js`, after `const registry = require('./registry.js');` (line 14), add:

```js
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const profile = require('./profile.js');
const schemaRedline = require('./schema-redline.js');
const erd = require('./erd.js');
```

In `lib/gatereport.js`, above `function read(root, data) {` (line 324), add:

```js
// verify §5 (docs/90-agent/plans/2026-11-12-todo-batch-design.md): the commit the task started
// from — the newest one in `tree` committed before `started` — or null when git has none.
function baseOf(tree, data) {
    const started = data && typeof data.started === 'string' ? data.started.replace(/\.\d+Z$/, 'Z') : '';
    if (!started) return null;
    const r = spawnSync('git', ['rev-list', '-1', '--before=' + started, 'HEAD'], { cwd: tree, encoding: 'utf8', windowsHide: true, timeout: 15000 });
    const sha = r.status === 0 ? String(r.stdout || '').trim() : '';
    return /^[0-9a-f]{7,40}$/.test(sha) ? sha : null;
}

// One snapshot column as the redline prints it: `varchar(320) not null default ''`.
const colText = (c) => (c && typeof c === 'object'
    ? String(c.type || '') + (c.nullable === false ? ' not null' : '') + (c.default !== null && c.default !== undefined ? ' default ' + c.default : '')
    : null);

// lib/schema-redline.js `redline`'s items as the gate draws them: one row per table, sorted by
// `<schema>.<table>`, its columns under it. An added table lists every column it has now; a
// dropped one lists none; a column item under an added or dropped table is that table's already.
function rowsOf(red) {
    const rows = new Map();
    const rowFor = (it) => {
        const key = it.schema + '.' + it.table;
        if (!rows.has(key)) rows.set(key, { key, schema: String(it.schema), table: String(it.table), kind: 'mod', cols: [] });
        return rows.get(key);
    };
    for (const [kind, list] of [['add', red.added], ['del', red.removed], ['mod', red.changed]]) {
        for (const it of Array.isArray(list) ? list : []) {
            const row = rowFor(it);
            if (it.kind === 'table') {
                row.kind = kind;
                const t = kind === 'add' && red.tables ? red.tables[row.key] : null;
                row.cols = Object.entries((t && t.columns) || {}).map(([name, c]) => ({ name, kind: 'add', from: null, to: colText(c) }));
                continue;
            }
            if (row.kind !== 'mod') continue;
            row.cols.push({ name: String(it.column || ''), kind, from: colText(it.from), to: colText(it.to) });
        }
    }
    return [...rows.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

// `parts.redline` and the after-tables the ERD is drawn from, or null when the profile sets no
// `schema.snapshot` — the feature is silent then, and no git runs. The profile is the project's
// (`root`); git runs in the task's checkout (`tree`), where the snapshot and migrations change.
function redlineOf(root, tree, data) {
    const values = profile.read(root).values || {};
    const snap = values['schema.snapshot'];
    if (!snap) return null;
    const base = baseOf(tree, data);
    if (!base) return { part: { error: 'nobase', path: String(snap), message: 'no commit before ' + String((data && data.started) || '') }, tables: null };
    let red;
    try { red = schemaRedline.redline(tree, base, values); } catch (e) {
        return { part: { error: 'unreadable', path: String(snap), message: String((e && e.message) || e) }, tables: null };
    }
    if (!red) return null;
    return {
        part: { path: red.path, base: red.base, stale: red.stale === true, staleWhy: red.staleWhy || null, rows: rowsOf(red) },
        tables: red.tables && typeof red.tables === 'object' ? red.tables : null,
    };
}

// `parts.erd`. lib/erd.js `renderErd` is async and `read` is not, so the first read starts the
// layout and answers pending. The result goes beside the report as schema-erd.json, written to a
// .tmp and renamed: the new entry moves the handoff directory's mtime, which lib/station.js
// `focusKey` stats, so the station's held answer ends and the next read carries the SVGs.
const ERD_FILE = 'schema-erd.json';
const inflight = new Map();
function erdOf(dir, tables, rows) {
    const highlight = rows.map((r) => r.key).filter((k) => Object.hasOwn(tables, k));
    const key = crypto.createHash('sha1').update(JSON.stringify([tables, highlight])).digest('hex');
    const file = path.join(dir, ERD_FILE);
    try {
        const held = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (held && held.key === key) return held.error ? { error: held.error } : { open: held.open, schemas: held.schemas };
    } catch (e) { /* none yet, or a torn write: lay it out again */ }
    let names;
    try { names = erd.schemasOf(tables); } catch (e) { return { error: String((e && e.message) || e) }; }
    if (!inflight.has(file)) {
        const job = Promise.all(names.map((schema) => erd.renderErd(tables, { schema, highlight })))
            .then((got) => {
                const schemas = got.map((g, i) => ({
                    schema: names[i], svg: String((g && g.svg) || ''), fallback: Boolean(g && g.fallback === true), tables: Number(g && g.tables) || 0,
                    changed: highlight.filter((k) => k.startsWith(names[i] + '.')).length,
                }));
                const open = (schemas.find((s) => s.changed) || schemas[0] || { schema: null }).schema;
                return { key, open, schemas };
            }, (e) => ({ key, error: String((e && e.message) || e) }))
            .then((out) => {
                const part = file + '.' + process.pid + '.tmp';
                try {
                    fs.writeFileSync(part, JSON.stringify(out));
                    fs.renameSync(part, file);
                } catch (e) { /* the next read lays it out again */ }
            })
            .finally(() => inflight.delete(file));
        inflight.set(file, job);
    }
    return { pending: true, schemas: names };
}
// Every layout `erdOf` has started, finished and written.
function erdSettled() { return Promise.all([...inflight.values()]).then(() => undefined); }
```

In `lib/gatereport.js`, in `read()`, after `if (stage === 'plan') parts.decisions = planDecisions(root, parts.planPath);` (line 354), add:

```js
    // verify §5: the schema redline and its ERD; the handoff directory is <checkout>/.fankeel/build/task-<stamp>.
    if (stage === 'verify') {
        const dir = path.dirname(plain);
        const red = redlineOf(root, path.resolve(dir, '..', '..', '..'), data);
        parts.redline = red ? red.part : null;
        parts.erd = red && red.tables ? erdOf(dir, red.tables, red.part.rows) : null;
    }
```

In `lib/gatereport.js`, replace the last line `module.exports = { read, parseReport, derive };` with:

```js
module.exports = { read, parseReport, derive, erdSettled };
```

4. Run it and watch it pass：

```
node --test tests/gate-redline.test.js
node --test tests/gatereport.test.js tests/gatereport-decisions.test.js
```

預期：五個測試全過；舊的兩個 gatereport 測試檔不受影響（它們沒設 `schema.snapshot`，verify 的 `parts.redline` 是 `null`）。

5. Commit：

```
git add lib/gatereport.js tests/gate-redline.test.js
git commit -m "feat: verify gate reads the schema redline and ERD"
```

## Task 2: gate 頁畫紅線表與 ERD 切換器

**Files:**
- Modify: `assets/station/gate-tab.js` — 新增 `srKind`、`srCol`、`gateRedline`、`gateErd`；`gateVerify` 在 claims 與 kv 之間插入兩段，head 加一個計數
- Modify: `assets/station/gate-frame.css` — 檔尾加 `.sr-*` 與 `.se-*` 規則（取自 mockup 的 redline 與 ERD 區塊）
- Modify: `assets/station/i18n.js:508-509` — 在 `'det.gateKClean': 'Clean',`（508 行）之後加入新 `det.*` 英文字串（`tests/station-i18n.test.js:111` 要每個 key 有英文）
- Read: `lib/gatereport.js` — 測試 require 它取 `parseReport`；Task 1 的 `erdSettled` 與 `parts.redline`、`parts.erd` 形狀
- Read: `assets/station/focus-page.js` — `keepOpen`（302-306）：`<details class="…" data-gv="[a-z0-9-]+"` 的寫法
- Read: `assets/station/station.js` — `gateTabHtml` 由 `V.gateTabHtml` 匯出（490、890）
- Read: `tests/station-gate-tab.test.js` — `global.window` 與 `report()` 的寫法
- Read: `tests/station-i18n.test.js` — 111-131：每個 `loc()` key 要有英文
- Read: `tests/station-mod-gate-tab.test.js` — 第 5 步一起跑的既有 gate-tab 模組測試
- Test: `tests/gate-redline.test.js`

**Interfaces:**
- Consumes: Task 1 的 `parts.redline`、`parts.erd` 形狀與 `erdSettled() → Promise<void>`（`lib/gatereport.js`，見 Task 1 Produces）；`parseReport(stage, text)`（`lib/gatereport.js`）
- Produces: none — 頁面上的 `data-block="schema-redline"`、`data-block="schema-erd"`、`data-block="schema-erd-pane"` 與 `data-gv="erd-<i>-<slug>"` 只在本組內使用

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test。

In `tests/gate-redline.test.js`, append at the end of the file:

```js
// ---- Task 2: assets/station/gate-tab.js draws the two parts on the verify gate.
global.window = { STATION: { serve: false, pricesVerified: '2026-09-04' } };
const V = require('../assets/station/station.js');
const gr = require('../lib/gatereport.js');
const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'gate-frame.css'), 'utf8');
const ROWS = [
    { key: 'public.reminders', schema: 'public', table: 'reminders', kind: 'add', cols: [{ name: 'id', kind: 'add', from: null, to: 'uuid not null' }] },
    { key: 'public.users', schema: 'public', table: 'users', kind: 'mod', cols: [{ name: 'email', kind: 'mod', from: 'text', to: 'varchar(320) not null' }] },
];
const RED = { path: 'db/schema.jsonl', base: 'abc1234', stale: false, staleWhy: null, rows: ROWS };
const drawVerify = (extra) => V.gateTabHtml({ stage: 'verify' }, { stage: 'verify', path: TASK + '/verify.md', text: '', gate: null,
    parts: Object.assign(gr.parseReport('verify', '- the redline draws — held\n- docs: none\n'), extra) }, []);

test('the redline sits between the claims and the check lines, one row per table, counted in the head', () => {
    const html = drawVerify({ redline: RED, erd: null });
    const at = (s) => html.indexOf(s);
    assert.ok(at('<h3>驗了什麼') >= 0 && at('<h3>驗了什麼') < at('data-block="schema-redline"'));
    assert.ok(at('data-block="schema-redline"') < at('<dl class="gv-kv gv-checks">'));
    assert.match(html, /<li><b>2<\/b>個表改了<\/li>/);
    assert.match(html, /<h3>改了的表與欄 <small>2<\/small><\/h3>/);
    assert.equal(html.match(/<li class="sr-row">/g).length, 2);
    assert.match(html, /<span class="sr-k add"><span aria-hidden="true">\+<\/span>新增表<\/span><code>reminders<\/code><small>public<\/small>/);
    assert.match(html, /<li class="sr-c mod"><b aria-hidden="true">~<\/b><code>email<\/code><i>text 改成 varchar\(320\) not null<\/i>/);
});

test('a stale snapshot says so in the heading and on a line of its own; no rows says the task left the schema alone', () => {
    const stale = drawVerify({ redline: Object.assign({}, RED, { stale: true, staleWhy: 'migrations/0007.py is newer' }), erd: null });
    assert.match(stale, /<span class="sr-lag">落後<\/span><\/h3>/);
    assert.match(stale, /<p class="sr-lagline">[^<]*<code>db\/schema\.jsonl<\/code>[^<]*migrations\/0007\.py is newer<\/p>/);
    const none = drawVerify({ redline: Object.assign({}, RED, { rows: [] }), erd: null });
    assert.match(none, /<p class="sr-none">這次任務沒動 schema<\/p>/);
    assert.doesNotMatch(none, /個表改了/);
});

test('an unreadable snapshot is a red line naming it; no snapshot set draws nothing at all', () => {
    const bad = drawVerify({ redline: { error: 'unreadable', path: 'db/schema.jsonl', message: 'ENOENT' }, erd: null });
    assert.match(bad, /data-block="schema-redline" data-state="error"/);
    assert.match(bad, /<p class="gv-red">讀不到 schema 快照 <code>db\/schema\.jsonl<\/code>[^<]*ENOENT<\/p>/);
    assert.doesNotMatch(drawVerify({ redline: null, erd: null }), /schema-redline|schema-erd/);
});

test('the ERD draws one fold per schema, the changed one open, each fold keyed for the 5 s repaint', () => {
    const erd = { open: 'public', schemas: [
        { schema: 'public', svg: '<svg data-schema="public"></svg>', fallback: false, tables: 2, changed: 2 },
        { schema: 'RPG data', svg: '<svg data-schema="rpg"></svg><p data-block="erd-fallback">x</p>', fallback: true, tables: 1, changed: 0 },
    ] };
    const html = drawVerify({ redline: RED, erd });
    const at = (s) => html.indexOf(s);
    assert.ok(at('data-block="schema-redline"') < at('data-block="schema-erd"'));
    assert.ok(at('data-block="schema-erd"') < at('<dl class="gv-kv gv-checks">'));
    const folds = [...html.matchAll(/<details class="[^"]*" data-gv="([a-z0-9-]+)"( open)?/g)].map((m) => [m[1], Boolean(m[2])]);
    assert.deepEqual(folds, [['erd-0-public', true], ['erd-1-rpg-data', false]]);
    assert.match(html, /<summary>public<small>2 表 · 2 個改到<\/small><\/summary><div class="se-canvas"[^>]*><svg data-schema="public"><\/svg><\/div>/);
    assert.match(html, /<summary>RPG data<small>1 表 · 排不出連線，只列表格<\/small><\/summary>/);
});

test('a pending ERD is a loading section, an ERD error a red line', () => {
    const wait = drawVerify({ redline: null, erd: { pending: true, schemas: ['public', 'rpg'] } });
    assert.match(wait, /data-block="schema-erd" data-state="loading" aria-busy="true"/);
    assert.match(wait, /<p class="se-wait" role="status">結構圖排版中，2 個 schema；下次重新整理時畫出來<\/p>/);
    const err = drawVerify({ redline: null, erd: { error: 'layout blew up' } });
    assert.match(err, /data-block="schema-erd" data-state="error"[\s\S]*<p class="gv-red">畫不出結構圖：layout blew up<\/p>/);
});

test('gate-frame.css carries the redline and ERD rules', () => {
    for (const sel of ['.sr-rows>li', '.sr-k.add,.sr-c.add', '.sr-c.del code', '.sr-lagline', '.sr-none', '.se-pane>summary', '.se-canvas', '.gt-read .se-canvas svg']) {
        assert.ok(CSS.includes(sel + '{'), sel);
    }
});
```

2. Run it and watch it fail：

```
node --test tests/gate-redline.test.js
```

預期：Task 1 的五個測試仍過，新的六個失敗（沒有 `schema-redline` 區塊、CSS 沒有 `.sr-rows>li`）。

3. Write the minimal implementation。

In `assets/station/gate-tab.js`, above `// The verify gate: each claim held or did not, then the docs, fixed and adversary lines.` (line 255), add:

```js
        // The verify gate's schema redline (lib/gatereport.js `parts.redline`, design 2026-11-12-todo-batch §5):
        // one row per table the task added, dropped or changed, its columns under it. '' when the profile sets
        // no `schema.snapshot`, so a project without one sees the page it always had.
        var SR_SIGN = { add: '+', del: '−', mod: '~' };
        function srKind(k) {
            return '<span class="sr-k ' + k + '"><span aria-hidden="true">' + SR_SIGN[k] + '</span>'
                + (k === 'add' ? loc('det.srAddTable', '新增表') : k === 'del' ? loc('det.srDelTable', '刪除表') : loc('det.srModTable', '修改')) + '</span>';
        }
        function srCol(c) {
            var k = SR_SIGN[c.kind] ? c.kind : 'mod';
            var what = k === 'mod' && c.from ? loc('det.srFromTo', '{from} 改成 {to}', { from: esc(c.from), to: esc(c.to || '') }) : esc((k === 'del' ? c.from : c.to) || '');
            var said = k === 'add' ? loc('det.srAddCol', '新增欄') : k === 'del' ? loc('det.srDelCol', '刪除欄') : loc('det.srModCol', '修改欄');
            return '<li class="sr-c ' + k + '"><b aria-hidden="true">' + SR_SIGN[k] + '</b><code>' + esc(c.name) + '</code><i>' + what + '</i><span class="hm-sr">' + said + '</span></li>';
        }
        function gateRedline(r) {
            if (!r) return '';
            var title = loc('det.srTitle', '改了的表與欄');
            var open = '<section class="gv-sec sr" data-block="schema-redline"';
            if (r.error) {
                return open + ' data-state="error" aria-label="' + title + '"><h3>' + title + '</h3><p class="gv-red">'
                    + loc('det.srUnreadable', '讀不到 schema 快照 {path}，比不出這次改了哪些表：{why}', { path: '<code>' + esc(r.path) + '</code>', why: esc(r.message || r.error) }) + '</p></section>';
            }
            var rows = r.rows || [];
            var lag = r.stale ? '<span class="sr-lag">' + loc('det.srStale', '落後') + '</span>' : '';
            var lagLine = r.stale ? '<p class="sr-lagline">' + loc('det.srStaleLine', '快照 {path} 比最新的 migration 舊，下面看不到之後的改動；收下前先重拍快照。{why}',
                { path: '<code>' + esc(r.path) + '</code>', why: esc(r.staleWhy || '') }) + '</p>' : '';
            var list = rows.length ? '<ul class="sr-rows">' + rows.map(function (t) {
                var k = SR_SIGN[t.kind] ? t.kind : 'mod';
                return '<li class="sr-row"><div class="sr-t">' + srKind(k) + '<code>' + esc(t.table) + '</code><small>' + esc(t.schema) + '</small></div>'
                    + '<ul class="sr-cs" aria-label="' + loc('det.srColsOf', '{t} 的欄', { t: esc(t.table) }) + '">' + (t.cols || []).map(srCol).join('') + '</ul></li>';
            }).join('') + '</ul>' : '<p class="sr-none">' + loc('det.srNone', '這次任務沒動 schema') + '</p>';
            return open + ' aria-label="' + title + '"><h3>' + title + (rows.length ? ' <small>' + rows.length + '</small>' : '') + lag + '</h3>' + lagLine + list + '</section>';
        }
        // The ERD of the same snapshot (lib/gatereport.js `parts.erd`, drawn by lib/erd.js): one fold per
        // schema, the one with changed tables open. Each fold carries a data-gv key, so the focus page's
        // keepOpen (assets/station/focus-page.js) keeps the reader's pick through the 5 s repaint — the
        // switcher with no listener of its own. Pending while the layout runs; it draws on a later read.
        function gateErd(e) {
            if (!e) return '';
            var title = loc('det.seTitle', '結構圖');
            var head = '<h3>' + title + ' <small>' + loc('det.seReadOnly', '唯讀') + '</small></h3>';
            var open = '<section class="gv-sec se" data-block="schema-erd"';
            if (e.pending) {
                return open + ' data-state="loading" aria-busy="true" aria-label="' + title + '">' + head + '<p class="se-wait" role="status">'
                    + loc('det.seWait', '結構圖排版中，{n} 個 schema；下次重新整理時畫出來', { n: (e.schemas || []).length }) + '</p></section>';
            }
            if (e.error) return open + ' data-state="error" aria-label="' + title + '">' + head + '<p class="gv-red">' + loc('det.seError', '畫不出結構圖：{why}', { why: esc(e.error) }) + '</p></section>';
            var list = e.schemas || [];
            if (!list.length) return '';
            return open + ' aria-label="' + title + '">' + head + list.map(function (x, i) {
                var key = 'erd-' + i + '-' + String(x.schema).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
                return '<details class="gv-more se-pane" data-gv="' + key + '"' + (x.schema === e.open ? ' open' : '') + ' data-block="schema-erd-pane"><summary>' + esc(x.schema)
                    + '<small>' + loc('det.seTables', '{n} 表', { n: esc(x.tables) })
                    + (x.changed ? ' · ' + loc('det.seChanged', '{n} 個改到', { n: esc(x.changed) }) : '')
                    + (x.fallback ? ' · ' + loc('det.seFallback', '排不出連線，只列表格') : '') + '</small></summary>'
                    + '<div class="se-canvas" tabindex="0" role="region" aria-label="' + loc('det.seCanvas', '{s} schema 結構圖，可在框內捲動', { s: esc(x.schema) }) + '">'
                    + String(x.svg || '') + '</div></details>';
            }).join('') + '</section>';
        }
```

In `assets/station/gate-tab.js`, replace the body of `gateVerify(p)` (lines 256-267) with:

```js
        function gateVerify(p) {
            var claims = p.claims || [];
            var failed = claims.filter(function (c) { return !c.held; }).length;
            var changed = p.redline && p.redline.rows ? p.redline.rows.length : 0;
            var counts = '<li>' + loc('det.gateNClaims', '<b>{n}</b>項要驗', { n: claims.length }) + '</li>'
                + (failed ? '<li>' + loc('det.gateNNotHeld', '<b>{n}</b>項沒成立', { n: failed }) + '</li>' : '')
                + (changed ? '<li>' + loc('det.gateNSchema', '<b>{n}</b>個表改了', { n: changed }) + '</li>' : '');
            var rows = claims.length ? '<ul class="gv-rows">' + claims.map(function (c) {
                return '<li><code class="gv-path' + (c.held ? '' : ' gv-red') + '">' + (c.held ? loc('det.gateHeld', '成立') : loc('det.gateNotHeld', '沒成立')) + '</code><span>' + gateText(c.what) + '</span></li>';
            }).join('') + '</ul>' : '';
            var body = gateSec(loc('det.gateSecClaims', '驗了什麼'), claims.length, rows)
                + gateRedline(p.redline) + gateErd(p.erd)
                + gateKv([[loc('det.gateKDocs', '文件'), gateText(p.docs)], [loc('det.gateKFixed', '這裡修的'), gateText(p.fixed)], [loc('det.gateKAdversary', '反方審查'), gateText(p.adversary), 'warn']], 'gv-checks');
            return { counts: counts, body: body };
        }
```

In `assets/station/gate-frame.css`, append at the end of the file:

```css
/* ---- verify gate: schema redline and ERD (design 2026-11-12-todo-batch §5; mockup .fankeel/build/2026-11-12-todo-batch, blocks schema-redline and schema-erd) ---- */
.sr{container:sr/inline-size}
.sr h3{flex-wrap:wrap;row-gap:4px}
.sr-lag{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 8px;border-radius:var(--r-sm);background:var(--signal-tint);font:600 12px var(--f-ui);color:var(--signal-ink)}
.sr-lagline{margin:0 0 8px;padding:8px 16px;border-radius:var(--r-sm);background:var(--signal-tint);font-size:12.5px;line-height:1.7;color:var(--signal-ink)}
.sr-lagline code{font:12px var(--f-mono);color:var(--ink);overflow-wrap:anywhere}
.sr-none{margin:0;font-size:12.5px;line-height:1.6;color:var(--muted)}
.sr-rows{margin:0;padding:0;list-style:none;border-top:1px solid var(--rule)}
.sr-rows>li{display:grid;grid-template-columns:minmax(14em,.8fr) minmax(0,2fr);gap:8px 16px;align-items:start;padding:8px 0;border-bottom:1px solid var(--rule)}
.sr-t{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;min-width:0}
.sr-t code{font:600 12.5px var(--f-mono);color:var(--ink);overflow-wrap:anywhere;min-width:0}
.sr-t small{font:12px var(--f-mono);color:var(--muted)}
.sr-k{flex-shrink:0;display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:var(--r-sm);font:600 12px var(--f-ui);white-space:nowrap}
.sr-k.add,.sr-c.add{background:var(--pass-tint);color:var(--pass-ink)}
.sr-k.del,.sr-c.del{background:transparent;color:var(--ink2);box-shadow:inset 0 0 0 1px var(--rule2)}
.sr-k.mod,.sr-c.mod{background:var(--signal-tint);color:var(--signal-ink)}
.sr-cs{display:flex;flex-wrap:wrap;gap:4px;min-width:0;margin:0;padding:0;list-style:none}
.sr-c{display:inline-flex;align-items:baseline;flex-wrap:wrap;gap:0 8px;max-width:100%;min-width:0;padding:4px 8px;border-radius:var(--r-sm);font:12px/1.7 var(--f-mono)}
.sr-c b{font-weight:700}
.sr-c code{font:inherit;overflow-wrap:anywhere;min-width:0;max-width:calc(100% - 16px)}
.sr-c.del code{text-decoration:line-through;text-decoration-thickness:1px}
.sr-c i{font-style:normal}
@container sr (max-width:560px){.sr-rows>li{grid-template-columns:minmax(0,1fr)}}
.se{container:se/inline-size;display:grid;gap:8px}
.se h3 small{font:500 11.5px var(--f-mono);color:var(--muted)}
.se-wait{margin:0;font-size:12.5px;line-height:1.6;color:var(--muted)}
.se-pane>summary{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;font:600 12.5px var(--f-mono)}
.se-canvas{position:relative;max-height:640px;overflow:auto;margin-top:8px;padding:16px;border-radius:var(--r-sm);background:var(--inset);overscroll-behavior:contain}
.se-canvas:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
.gt-read .se-canvas svg{display:block;max-width:none;height:auto}
```

4. 英文字串。

In `assets/station/i18n.js`, after `'det.gateKClean': 'Clean',` (line 508), add (keep the twelve-space indent there):

```js
            'det.gateNSchema': '<b>{n}</b> tables changed',
            'det.srTitle': 'Tables and columns changed',
            'det.srAddTable': 'new table',
            'det.srDelTable': 'dropped table',
            'det.srModTable': 'changed',
            'det.srAddCol': 'new column',
            'det.srDelCol': 'dropped column',
            'det.srModCol': 'changed column',
            'det.srFromTo': '{from} to {to}',
            'det.srUnreadable': 'Cannot read the schema snapshot {path}, so the tables this task changed are unknown: {why}',
            'det.srStale': 'behind',
            'det.srStaleLine': 'Snapshot {path} is older than the newest migration; later changes are not shown. Retake the snapshot before accepting. {why}',
            'det.srColsOf': 'columns of {t}',
            'det.srNone': 'This task left the schema alone',
            'det.seTitle': 'Schema diagram',
            'det.seReadOnly': 'read-only',
            'det.seWait': 'Laying out the schema diagram, {n} schemas; it draws on the next refresh',
            'det.seError': 'Cannot draw the schema diagram: {why}',
            'det.seTables': '{n} tables',
            'det.seChanged': '{n} changed',
            'det.seFallback': 'no connections fit, tables only',
            'det.seCanvas': '{s} schema diagram, scrolls inside the frame',
```

5. Run it and watch it pass：

```
node --test tests/gate-redline.test.js
node --test tests/station-gate-tab.test.js tests/station-i18n.test.js tests/station-mod-gate-tab.test.js
```

預期：`gate-redline` 十一個測試全過；`station-i18n` 在第 4 步做完後過（每個新 `det.*` key 都有英文，`gate-tab.js` 的每個 CJK 字面值都在 `loc()` 裡）；既有的 gate-tab 測試不變。

6. Commit：

```
git add assets/station/gate-tab.js assets/station/gate-frame.css assets/station/i18n.js tests/gate-redline.test.js
git commit -m "feat: verify gate draws the redline and schema ERD"
```

## Coverage

| promise | task |
|---|---|
| verify gate：lib/gatereport.js 在 verify 時加 `parts.redline`；assets/station/gate-tab.js 的 gateVerify 在 claims 與 kv 之間加一段紅線表。 | Task 1（`parts.redline`）、Task 2（紅線表插在 claims 與 kv 之間） |
| ERD：board 加 `table` 形狀（標題列加欄位列）與接到欄位的邊；同一份 git 快照生成 ERD，一次一個 schema，附切換器，被改的表高亮。 | Task 1（同一份快照的 `tables` 逐 schema 交給 `renderErd`，帶 `highlight`）、Task 2（gate 頁一個 schema 一摺、切換器、改到的計數）；`table` 形狀、排版與退化格線屬 G 組 |
| 測試：一個 fixture 快照改一欄、加一表，gate 報告列出兩項；快照落後 fixture 標「落後」；80 表 fixture 在時間上限內產出 SVG；整段測試程序沒有任何 socket 連線到資料庫埠。 | Task 1、Task 2（gate 報告列出兩項、「落後」畫在 gate 頁）；diff、落後判定與無 socket 屬 F 組，80 表屬 G 組 |
