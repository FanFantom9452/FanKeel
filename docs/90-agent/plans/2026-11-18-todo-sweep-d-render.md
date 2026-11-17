---
status: design-intent
last_verified: 2026-11-18
---

# 測試站 preflight（render-7）Implementation Plan

**Goal:** build 開工與 `task.js away` 時，先列出 render.json 宣告的哪個 origin 連不上、它的啟動指令與對應的窄 allow 規則，被擋就當場問，不排進收工清單。
**Architecture:** `.fankeel/render.json` 多一份 `origins` 清單（每個 origin 各帶 `start`），`lib/shots.js` 解析並提供純函式（origin 清單、allow 規則、輸出行）；`scripts/render.js preflight` 只做檢查（輪詢重用 `lib/pageload.js` 的 `pollUp`），不代為啟動；`task.js away` 交棒時先跑一次 preflight。啟動由主控用自己的背景 Bash 明著跑，build / verify SKILL 與 render reviewer 寫明這條路。
**Tech Stack:** Node ≥ 22.13（`package.json` `engines`），零依賴（`package.json` 沒有 `dependencies`），`node:test`、`node:http`、全域 `fetch`。
**Spec:** [../todo/render-7.md](../todo/render-7.md)
**Planned at:** 20fa06391

## Global Constraints

- 零依賴：只用 Node 內建模組（`package.json` 無 `dependencies`；`scripts/render.js:4-5` 寫明 "Zero dependencies, like everywhere else in this repository"）。
- Node 下限 `>=22.13`（`package.json` `engines.node`）。
- `lib/` 與 `scripts/` 四格縮排、`'use strict';` 開頭、單引號（照 `lib/shots.js`、`scripts/render.js` 現有寫法）。
- 測試用 `node:test` + `node:assert/strict`，暫存目錄一律從 `tests/tmp.js` 取（`tests/tmp.js` 開頭註解：每個測試檔的暫存目錄都由它在 exit 時刪）。
- Commit 訊息符合 profile 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（`.fankeel/profile.json`）。
- `tests/skill-size.test.js:19` 上限：`fankeel-build` 46900 bytes（HEAD 為 46863）；`tests/skill-size.test.js:24` `fankeel-verify` 19500 bytes（HEAD 為 19065）。本組不擁有 `tests/skill-size.test.js`，所以 build SKILL 加的字必須在同一檔內刪掉等量。
- `tests/skills.test.js:32`、`:43`、`:274`、`:647` 斷言 build SKILL 的原句（`` `scan` writes exactly what `groups` just printed — the thing ``、`The same asymmetry runs the other way. What you send is read`、`shared-cause check has nothing to match`、`spend words on the dispatch and buy them back on the return`）——這些句子不得動。
- `tests/render-json-repo.test.js:48-57`：build、verify SKILL 必須仍含 `is not a reason to skip the render reviewer` 與 `no way past`。
- `scripts/task.js` 2228 行，超過 `READ_CAP` 1500（`lib/plantasks.js`），Modify 必須寫行範圍。
- 不動 `tests/fixtures/focus-station.js`（A 有未提交修改，render-7.md 修法最後一條）；render.json 只引用它的指令字串。
- fankeel 不寫 settings 檔（`docs/90-agent/reference/subagents.md:877-881`）；render.js 只讀 settings 判斷 allow 規則在不在。
- render.js 不代為啟動 server（render-7.md 修法第 4 條；判決 `docs/90-agent/judgements/2026-11-17-six-fixes-design.md:124-136`）。
- 實作者只跑自己的測試檔，不跑全套（`scripts/ledger.js` brief footer：「Run only your own test command, never the full suite.」）。

## Risks

- build SKILL 只剩 37 bytes 空間，本計畫的刪改後量得 46895 bytes，只低於上限 5 bytes — Task 3 — 先 `wc -c skills/fankeel-build/SKILL.md` 確認起點是 46863，四處替換後跑 `node --test tests/skill-size.test.js`；若起點不同（鄰居先改了），停下回報，不自行另刪別段。
- 測試在同一個行程裡開 HTTP server 又用同步 `execFileSync` 叫 render.js，會卡死事件迴圈、server 回不了 — Task 2 — 用 `execFile` 的 Promise 包裝跑 CLI；away 的測試只用已關閉的 port，所以可用同步呼叫。
- Windows 上連已關閉的 port，錯誤字可能不是 `ECONNREFUSED` 或要約 2 秒才回 — Task 2 — down 行用 `^down: <origin> — ` 前綴比對，不比對原因全文。
- 給 render.json 加頂層 `origins` 後，其他讀 repo render.json 的測試（`tests/render-json-repo.test.js`、`tests/render-json-cells.test.js`）要仍綠 — Task 1 — 跑這兩個檔確認。
- `parseTargets` 回傳物件多一個欄位，`tests/render-json-keys.test.js` 只取個別欄位、不 deepEqual 整個物件 — Task 1 — 跑它確認。

## Task 1: render.json 的 origin 清單與 preflight 的純函式

**Files:**
- Modify: `lib/shots.js` — `parseTargets` 解析 `origins`；新增 `originsOf`、`allowRule`、`allowedIn`、`preflightLines`；開頭註解加 `origins` 一段
- Modify: `.fankeel/render.json` — 頂層加 `origins`，四個 port 各一筆
- Read: `lib/pageload.js` — 只為確認 `pollUp` 回傳 `{ ok, status }` / `{ ok: false, reason }`，`preflightLines` 收的 `reason` 就是它
- Read: `tests/fixtures/focus-station.js` — 只取它的啟動指令字串寫進 render.json，檔案不動
- Test: `tests/shots-origins.test.js`

**Interfaces:**
- Consumes: none
- Produces: `parseTargets(text).origins: Array<{ origin: string, start: string }>`（沒宣告時 `[]`）；`originsOf(targets) → Array<{ origin: string, url: string, start: string | null }>`；`allowRule(start: string) → string`（`'Bash(' + start + ':*)'`）；`allowedIn(start: string, sources: Array<{ name: string, text: string }>) → string | null`；`preflightLines(rows: Array<{ origin: string, start: string | null, up: boolean, reason: string | null, allowedBy: string | null }>) → string[]`，最後一行恆為 `ask: none` 或 `ask: <origin>, <origin>`

**Dispatch:** implementer, sonnet

1. Write the failing test. 建立 `tests/shots-origins.test.js`：

In `tests/shots-origins.test.js`, write:

```js
'use strict';
// render-7: render.json's `origins` — one per server the pages are served
// from, each with its own `start` — and the pure half of `render.js
// preflight`: which origins to poll, the narrow allow rule for each start,
// and the lines it prints.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets, originsOf, allowRule, allowedIn, preflightLines } = require('../lib/shots.js');

const conf = (extra, pages) => JSON.stringify(Object.assign({
    pages: pages || [{ name: 'home', url: 'http://127.0.0.1:28890/f/1/gate' }],
    roles: [{ name: 'guest' }],
}, extra));

test('origins are read one per server, each with its own start', () => {
    const t = parseTargets(conf({ origins: [{ origin: 'http://127.0.0.1:28890', start: ' node tests/fixtures/focus-station.js ' }] }));
    assert.deepEqual(t.origins, [{ origin: 'http://127.0.0.1:28890', start: 'node tests/fixtures/focus-station.js' }]);
    assert.deepEqual(parseTargets(conf({})).origins, []);
});

test('a bad origins entry is refused naming what is wrong', () => {
    const bad = (origins, re) => assert.throws(() => parseTargets(conf({ origins })), re);
    bad({ origin: 'x' }, /`origins` must be an array of \{ origin, start \}/);
    bad(['x'], /origins\[0\] must be an object \{ origin, start \}/);
    bad([{ origin: 'http://127.0.0.1:28890/f', start: 'x' }], /origins\[0\] needs an `origin` of scheme, host and port only/);
    bad([{ origin: 'http://127.0.0.1:28890' }], /origins\[0\] \("http:\/\/127\.0\.0\.1:28890"\) needs a `start` command/);
    bad([{ origin: 'http://127.0.0.1:28890', start: 'a', port: 28890 }], /origins\[0\] has unknown key `port`/);
    bad([{ origin: 'http://127.0.0.1:28890', start: 'a' }, { origin: 'http://127.0.0.1:28890', start: 'b' }], /origin http:\/\/127\.0\.0\.1:28890 is declared twice/);
});

test('originsOf lists each page origin once, in page order, with its start or null', () => {
    const t = parseTargets(conf({ origins: [
        { origin: 'http://127.0.0.1:28890', start: 'node f.js' },
        { origin: 'http://127.0.0.1:28899', start: 'node spare.js' },
    ] }, [
        { name: 'a', url: 'http://127.0.0.1:28888/#/' },
        { name: 'b', url: 'http://127.0.0.1:28890/f/1/gate', states: { empty: 'http://127.0.0.1:28891/m' } },
        { name: 'c', url: 'http://127.0.0.1:28890/v2' },
        { name: 'd', url: '../assets/x.html' },
    ]));
    assert.deepEqual(originsOf(t), [
        { origin: 'http://127.0.0.1:28888', url: 'http://127.0.0.1:28888/', start: null },
        { origin: 'http://127.0.0.1:28890', url: 'http://127.0.0.1:28890/f/1/gate', start: 'node f.js' },
        { origin: 'http://127.0.0.1:28891', url: 'http://127.0.0.1:28891/m', start: null },
        { origin: 'http://127.0.0.1:28899', url: 'http://127.0.0.1:28899/', start: 'node spare.js' },
    ]);
});

test('the allow rule is the narrow Bash prefix rule, found in whichever settings file holds it', () => {
    assert.equal(allowRule('node tests/fixtures/focus-station.js'), 'Bash(node tests/fixtures/focus-station.js:*)');
    const src = [
        { name: '.claude/settings.local.json', text: '{"permissions":{"allow":["Edit(/.fankeel/build/**)"]}}' },
        { name: '.claude/settings.json', text: '{"permissions":{"allow":["Bash(node tests/fixtures/focus-station.js:*)"]}}' },
        { name: 'broken', text: '{' },
    ];
    assert.equal(allowedIn('node tests/fixtures/focus-station.js', src), '.claude/settings.json');
    assert.equal(allowedIn('node other.js', src), null);
    assert.equal(allowedIn('node x.js', [{ name: 'a', text: '{"permissions":{"allow":["Bash(node x.js)"]}}' }]), 'a');
});

test('preflightLines: up, down with a start and its allow rule, down with none declared, then the ask line', () => {
    assert.deepEqual(preflightLines([
        { origin: 'http://127.0.0.1:28888', start: 'node s.js', up: true, reason: null, allowedBy: '.claude/settings.local.json' },
        { origin: 'http://127.0.0.1:28890', start: 'node f.js', up: false, reason: 'not up after 0 s: ECONNREFUSED', allowedBy: null },
        { origin: 'http://127.0.0.1:28891', start: null, up: false, reason: 'not up after 0 s: ECONNREFUSED', allowedBy: null },
    ]), [
        'up: http://127.0.0.1:28888',
        '  start: node s.js',
        '  allow: Bash(node s.js:*) — in .claude/settings.local.json',
        'down: http://127.0.0.1:28890 — not up after 0 s: ECONNREFUSED',
        '  start: node f.js',
        '  allow: Bash(node f.js:*) — not in settings',
        'down: http://127.0.0.1:28891 — not up after 0 s: ECONNREFUSED',
        '  start: none declared — add { "origin": "http://127.0.0.1:28891", "start": "<command>" } to render.json origins',
        'ask: http://127.0.0.1:28890, http://127.0.0.1:28891',
    ]);
    assert.equal(preflightLines([{ origin: 'http://127.0.0.1:1', start: 'a', up: true, reason: null, allowedBy: 'x' }]).at(-1), 'ask: none');
    assert.equal(preflightLines([{ origin: 'http://127.0.0.1:1', start: 'a', up: true, reason: null, allowedBy: null }]).at(-1), 'ask: http://127.0.0.1:1');
    assert.deepEqual(preflightLines([{ origin: 'http://127.0.0.1:1', start: null, up: true, reason: null, allowedBy: null }]), ['up: http://127.0.0.1:1', 'ask: none']);
});

test('the repo render.json declares a start for every origin its pages are served from', () => {
    const t = parseTargets(fs.readFileSync(path.join(__dirname, '..', '.fankeel', 'render.json'), 'utf8'));
    const got = originsOf(t);
    assert.deepEqual(got.map((o) => o.origin), ['http://127.0.0.1:28888', 'http://127.0.0.1:28889', 'http://127.0.0.1:28891', 'http://127.0.0.1:28890']);
    for (const o of got) assert.ok(o.start, o.origin + ' has no start in render.json origins');
    assert.equal(got.find((o) => o.origin === 'http://127.0.0.1:28890').start, 'node tests/fixtures/focus-station.js');
});
```

2. Run it and watch it fail:

```
node --test tests/shots-origins.test.js
```

預期：`originsOf is not a function` 之類的錯，全紅。

3. Write the minimal implementation. 在 `lib/shots.js` 的開頭註解，`// \`profiles\` is reserved: ...` 那三行之後（第 32 行後、`const fs = require('node:fs');` 之前）加：

In `lib/shots.js`, after the `profiles` comment lines (line 32), add:

```js
//
// `origins`, optional, lists each server the pages are served from with the
// command that starts it: `[{ "origin": "http://127.0.0.1:28890", "start":
// "node tests/fixtures/focus-station.js" }]`. `render.js preflight` polls each
// and prints the `start` of one that does not answer and the narrow allow rule
// for it; fankeel never runs it (render-7,
// docs/90-agent/judgements/2026-11-17-six-fixes-design.md item 3).
```

4. Write the minimal implementation. 在 `lib/shots.js` 的 `function fail(msg) {...}` 之後、`function parseTargets(text) {` 之前加：

In `lib/shots.js`, between `fail` and `parseTargets`, add:

```js
const ORIGIN = /^https?:\/\/[^/?#]+$/;
const ORIGIN_KEYS = ['origin', 'start'];

function parseOrigins(list) {
    if (list === undefined) return [];
    if (!Array.isArray(list)) fail('`origins` must be an array of { origin, start }');
    const seen = new Set();
    return list.map((o, i) => {
        if (!o || typeof o !== 'object' || Array.isArray(o)) fail('origins[' + i + '] must be an object { origin, start }');
        const extra = Object.keys(o).filter((k) => !ORIGIN_KEYS.includes(k));
        if (extra.length) fail('origins[' + i + '] has unknown key ' + extra.map((k) => '`' + k + '`').join(', '));
        if (typeof o.origin !== 'string' || !ORIGIN.test(o.origin)) fail('origins[' + i + '] needs an `origin` of scheme, host and port only, such as http://127.0.0.1:28890');
        if (typeof o.start !== 'string' || !o.start.trim()) fail('origins[' + i + '] ("' + o.origin + '") needs a `start` command');
        const at = new URL(o.origin).origin;
        if (seen.has(at)) fail('origin ' + o.origin + ' is declared twice');
        seen.add(at);
        return { origin: o.origin, start: o.start.trim() };
    });
}
```

5. Write the minimal implementation. 在 `lib/shots.js` 的 `parseTargets` 裡，把 `untraced` 那行檢查（第 62 行 `if (conf.untraced !== undefined && ...`）之後加一行，並改最後的 `return`：

In `lib/shots.js`, inside `parseTargets`, after the `untraced` check add:

```js
    const origins = parseOrigins(conf.origins);
```

In `lib/shots.js`, replace `return { pages, roles, src, look, extra, untraced: conf.untraced || [] };` with:

```js
    return { pages, roles, src, look, extra, untraced: conf.untraced || [], origins };
```

6. Write the minimal implementation. 在 `lib/shots.js` 的 `verdictRefusal` 之後、`module.exports` 之前加四個函式：

In `lib/shots.js`, before `module.exports`, add:

```js
// render-7: every http(s) origin the pages and their states are served from,
// in declaration order, each with the first url seen on it (its `#` dropped:
// that is what gets polled) and the `start` `origins` declares, or null. An
// origin declared with no page on it is listed last, polled at its root.
function originsOf(targets) {
    const out = new Map();
    const add = (u) => {
        if (!/^https?:\/\//.test(u)) return;
        let at;
        try { at = new URL(u).origin; } catch (e) { return; }
        if (!out.has(at)) out.set(at, { origin: at, url: u.split('#')[0], start: null });
    };
    for (const [name, u] of targets.pages) {
        add(u);
        const x = targets.extra.get(name);
        for (const s of Object.values((x && x.states) || {})) add(s);
    }
    for (const o of targets.origins || []) {
        const at = new URL(o.origin).origin;
        if (out.has(at)) out.get(at).start = o.start;
        else out.set(at, { origin: at, url: at + '/', start: o.start });
    }
    return [...out.values()];
}

// The narrow rule a user adds to let a session run `start` with no classifier
// in the way: an allow rule is read before the classifier
// (docs/90-agent/reference/subagents.md:877, fankeel writes no settings).
function allowRule(start) {
    return 'Bash(' + start + ':*)';
}

// The name of the first settings source whose `permissions.allow` holds the
// rule for `start` (the prefix form or the exact form), or null. A source that
// is not JSON is skipped, as Claude Code would not read it either.
function allowedIn(start, sources) {
    const rules = [allowRule(start), 'Bash(' + start + ')'];
    for (const s of sources || []) {
        let conf;
        try { conf = JSON.parse(s.text); } catch (e) { continue; }
        const allow = conf && conf.permissions && conf.permissions.allow;
        if (Array.isArray(allow) && allow.some((r) => rules.includes(r))) return s.name;
    }
    return null;
}

// What `render.js preflight` prints: per origin `up:` or `down: … — <reason>`,
// then its `start:` and `allow:` lines (a down origin with no start says how
// to declare one), and last `ask:` — every origin that is down, or whose start
// no allow rule lets through; `task.js away` asks about those before leaving.
function preflightLines(rows) {
    const lines = [];
    const ask = [];
    for (const r of rows) {
        lines.push(r.up ? 'up: ' + r.origin : 'down: ' + r.origin + ' — ' + r.reason);
        if (r.start === null) {
            if (!r.up) lines.push('  start: none declared — add { "origin": "' + r.origin + '", "start": "<command>" } to render.json origins');
        } else {
            lines.push('  start: ' + r.start);
            lines.push('  allow: ' + allowRule(r.start) + ' — ' + (r.allowedBy ? 'in ' + r.allowedBy : 'not in settings'));
        }
        if (!r.up || (r.start !== null && !r.allowedBy)) ask.push(r.origin);
    }
    lines.push('ask: ' + (ask.length ? ask.join(', ') : 'none'));
    return lines;
}
```

In `lib/shots.js`, replace the `module.exports` line with:

```js
module.exports = { parseTargets, cells, mobileDeclared, pagesTouched, loadTargets, renderFileRefusal, nearestTargets, pagesReached, renderScope, realPath, verdictRefusal, stuckLines, originsOf, allowRule, allowedIn, preflightLines, NAME };
```

7. Write the minimal implementation. 在 `.fankeel/render.json` 把最後兩行

```text
  "roles": [{ "name": "guest" }]
}
```

換成（四個 port 各一筆；28890 的指令照 render-7.md，`tests/fixtures/focus-station.js` 檔案本身不動）：

In `.fankeel/render.json`, replace the closing `roles` line and brace with:

```json
  "roles": [{ "name": "guest" }],
  "origins": [
    { "origin": "http://127.0.0.1:28888", "start": "node scripts/station.js serve --detach" },
    { "origin": "http://127.0.0.1:28889", "start": "node tests/fixtures/mobile-station.js" },
    { "origin": "http://127.0.0.1:28890", "start": "node tests/fixtures/focus-station.js" },
    { "origin": "http://127.0.0.1:28891", "start": "node tests/fixtures/mobile-station.js --port 28891 --empty-ask" }
  ]
}
```

8. Run it and watch it pass，連同讀 repo render.json 的既有測試：

```
node --test tests/shots-origins.test.js tests/render-json-repo.test.js tests/render-json-keys.test.js tests/render-json-cells.test.js tests/shots.test.js
```

9. Commit:

```
git add lib/shots.js .fankeel/render.json tests/shots-origins.test.js
git commit -m "feat(render): render.json origins with a start per server, preflight lines in lib/shots.js"
```

## Task 2: `render.js preflight` 與 `task.js away` 先跑 preflight

**Files:**
- Modify: `scripts/render.js` — `preflight [<render.json>] [--wait <s>]` 子指令；`--wait` 旗標；開頭用法註解
- Modify: `scripts/task.js:2040-2070` — `cmdAway` 先跑 preflight，新增 `awayPreflight`
- Read: `lib/pageload.js` — `pollUp(url, { sleep, timeoutMs })`，`timeoutMs: 0` 只試一次
- Read: `lib/registry.js` — `projectOf(data)` 回 entry 的 `project` 子目錄（`''` 表示 root）
- Read: `tests/task-away.test.js` — `task()` helper 的呼叫方式（`--root`、`--claude-dir`、`CLAUDE_CONFIG_DIR`）
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/render-preflight.test.js`

**Interfaces:**
- Consumes: `originsOf(targets)`、`allowedIn(start, sources)`、`preflightLines(rows)`、`parseTargets(text).origins`（Task 1 Produces，在 `lib/shots.js`）
- Produces: CLI `node scripts/render.js preflight [<render.json>] [--wait <seconds>]`：stdout 為 `preflightLines` 的行，最後一行 `ask: none` 或 `ask: <origin>, …`；沒有 render.json 時印 `preflight: no <file>` 與 `ask: none`；兩種都 exit 0；render.json 壞掉 exit 2；`--wait` 非數字或負數 exit 2。`task.js away` 的輸出在原兩行之後接 preflight 的行，`ask:` 不是 `none` 時再加一行 `ask before leaving: <origins> — down, or its start has no allow rule; ask now, as the last question before the user leaves, not on the 收工清單`

**Dispatch:** implementer, sonnet

1. Write the failing test. 建立 `tests/render-preflight.test.js`。server 與 CLI 在同一個測試行程，所以 CLI 一律用非同步的 `execFile`；away 只用已關閉的 port，可用同步呼叫：

In `tests/render-preflight.test.js`, write:

```js
'use strict';
// render-7: `render.js preflight` checks every origin render.json's pages are
// served from and starts nothing; `task.js away` runs it first, so a server
// that is down or not allowed is asked before the user leaves.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { execFile, execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const RENDER = path.join(ROOT, 'scripts', 'render.js');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000d7';

// Async: the server answering it lives in this process.
const render = (args, env) => new Promise((resolve) => {
    execFile(process.execPath, [RENDER, ...args], { encoding: 'utf8', env: Object.assign({}, process.env, env) },
        (err, stdout, stderr) => resolve({ code: err ? err.code : 0, stdout, stderr }));
});
const listen = () => new Promise((resolve) => {
    const s = http.createServer((q, r) => r.end('ok')).listen(0, '127.0.0.1', () => resolve(s));
});
const close = (s) => new Promise((resolve) => s.close(resolve));
// Two ports bound at once, then closed: two ports nothing answers on.
async function deadPorts() {
    const a = await listen();
    const b = await listen();
    const ports = [a.address().port, b.address().port];
    await close(a);
    await close(b);
    return ports;
}
function project(conf) {
    const dir = tmp('fankeel-preflight-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), JSON.stringify(conf));
    return dir;
}

test('preflight prints up and down origins, each start and its allow rule, and the ask line; exit 0', async (t) => {
    const up = await listen();
    t.after(() => close(up));
    const U = up.address().port;
    const [D, B] = await deadPorts();
    const dir = project({
        pages: [
            { name: 'up', url: 'http://127.0.0.1:' + U + '/#/' },
            { name: 'down', url: 'http://127.0.0.1:' + D + '/x' },
            { name: 'bare', url: 'http://127.0.0.1:' + B + '/' },
        ],
        roles: [{ name: 'guest' }],
        origins: [
            { origin: 'http://127.0.0.1:' + U, start: 'node up.js' },
            { origin: 'http://127.0.0.1:' + D, start: 'node down.js --port ' + D },
        ],
    });
    fs.mkdirSync(path.join(dir, '.claude'));
    fs.writeFileSync(path.join(dir, '.claude', 'settings.local.json'), JSON.stringify({ permissions: { allow: ['Bash(node up.js:*)'] } }));
    const r = await render(['preflight', path.join(dir, '.fankeel', 'render.json')], { CLAUDE_CONFIG_DIR: path.join(dir, 'cfg') });
    assert.equal(r.code, 0, r.stderr);
    const lines = r.stdout.trimEnd().split(/\r?\n/);
    assert.equal(lines[0], 'up: http://127.0.0.1:' + U);
    assert.equal(lines[1], '  start: node up.js');
    assert.equal(lines[2], '  allow: Bash(node up.js:*) — in .claude/settings.local.json');
    assert.match(lines[3], new RegExp('^down: http://127\\.0\\.0\\.1:' + D + ' — '));
    assert.equal(lines[4], '  start: node down.js --port ' + D);
    assert.equal(lines[5], '  allow: Bash(node down.js --port ' + D + ':*) — not in settings');
    assert.match(lines[6], new RegExp('^down: http://127\\.0\\.0\\.1:' + B + ' — '));
    assert.equal(lines[7], '  start: none declared — add { "origin": "http://127.0.0.1:' + B + '", "start": "<command>" } to render.json origins');
    assert.equal(lines[8], 'ask: http://127.0.0.1:' + D + ', http://127.0.0.1:' + B);
    assert.equal(lines.length, 9);
});

test('preflight with no render.json says so and asks nothing; a bad one or a bad --wait is exit 2', async () => {
    const dir = tmp('fankeel-preflight-');
    const none = await render(['preflight', path.join(dir, '.fankeel', 'render.json')]);
    assert.equal(none.code, 0, none.stderr);
    assert.match(none.stdout, /^preflight: no .*render\.json$/m);
    assert.match(none.stdout, /^ask: none$/m);
    const bad = project({ pages: [{ name: 'a', url: 'http://127.0.0.1:1/' }], roles: [{ name: 'guest' }], origins: [{ origin: 'http://127.0.0.1:1', port: 1 }] });
    const refused = await render(['preflight', path.join(bad, '.fankeel', 'render.json')]);
    assert.equal(refused.code, 2);
    assert.match(refused.stderr, /origins\[0\] has unknown key `port`/);
    const wait = await render(['preflight', '--wait', 'soon']);
    assert.equal(wait.code, 2);
    assert.match(wait.stderr, /--wait takes seconds/);
});

function task(dir, args) {
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

test('away runs preflight first and asks about a down server before leaving, not on the 收工清單', async () => {
    const [D] = await deadPorts();
    const dir = project({ pages: [{ name: 'f', url: 'http://127.0.0.1:' + D + '/f/1/gate' }], roles: [{ name: 'guest' }], origins: [{ origin: 'http://127.0.0.1:' + D, start: 'node fixture.js' }] });
    task(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'survey,build,verify,land']);
    const out = task(dir, ['away', '--session', MINE]);
    assert.match(out, /^fankeel — away: /m);
    assert.match(out, /^hard stops while set: /m);
    assert.match(out, new RegExp('^down: http://127\\.0\\.0\\.1:' + D + ' — ', 'm'));
    assert.match(out, /^ {2}start: node fixture\.js$/m);
    assert.match(out, /^ {2}allow: Bash\(node fixture\.js:\*\) — not in settings$/m);
    assert.match(out, new RegExp('^ask before leaving: http://127\\.0\\.0\\.1:' + D + ' — down, or its start has no allow rule; ask now, as the last question before the user leaves, not on the 收工清單$', 'm'));
});

test('away in a project with no render.json prints no preflight lines', () => {
    const dir = tmp('fankeel-preflight-');
    task(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'survey,build,verify,land']);
    const out = task(dir, ['away', '--session', MINE]);
    assert.doesNotMatch(out, /^(ask|preflight|up|down)/m);
});
```

2. Run it and watch it fail:

```
node --test tests/render-preflight.test.js
```

預期：`preflight` 被當成 URL 或 `render: unknown argument --wait`，away 沒有 `down:` 行。

3. Write the minimal implementation. `scripts/render.js` 開頭用法註解，在 `//   node scripts/render.js login <role> <url-or-file> [--out <dir>]` 之後加一行，並在 `// \`--layout\` shoots through DevTools ...` 那段之前加一段說明：

In `scripts/render.js`, after the `login` usage line, add:

```js
//   node scripts/render.js preflight [<render.json>] [--wait <seconds>]
```

In `scripts/render.js`, before the `// \`--layout\` shoots through DevTools` paragraph, add:

```js
// `preflight` (render-7) checks and starts nothing: each origin render.json's
// pages are served from is polled once, or for `--wait` seconds, and printed
// `up:` or `down:` with the `start:` its `origins` declares and the narrow
// `allow:` rule for it, found or not in .claude/settings.local.json,
// .claude/settings.json or the config dir's settings.json; last comes `ask:`.
// It exits 0 whatever is down — the lines are the answer, and `task.js away`
// reads them. A script that started the server itself would run, out of the
// classifier's sight, a command it had refused
// (docs/90-agent/judgements/2026-11-17-six-fixes-design.md item 3).
//
```

4. Write the minimal implementation. 在 `scripts/render.js` 第 68 行的 import 換成：

In `scripts/render.js`, replace `const { parseTargets, cells, NAME } = require('../lib/shots.js');` with:

```js
const { parseTargets, cells, NAME, originsOf, allowedIn, preflightLines } = require('../lib/shots.js');
```

5. Write the minimal implementation. 在 `scripts/render.js` 的 `OPTIONS` 裡 `max: { type: 'string' },` 之後加：

In `scripts/render.js`, in `OPTIONS` after `max`, add:

```js
    wait: { type: 'string' },
```

In `scripts/render.js`, in `parseArgs` after the `--max` check (the `if (!Number.isFinite(max) || max <= 0) {...}` block), add:

```js
    const wait = values.wait === undefined ? 0 : Number(values.wait);
    if (!Number.isFinite(wait) || wait < 0) {
        process.stderr.write('render: --wait takes seconds, 0 or more\n');
        process.exit(2);
    }
```

In `scripts/render.js`, in the object `parseArgs` returns, replace `max,` with:

```js
        max,
        wait,
```

6. Write the minimal implementation. 在 `scripts/render.js` 的 `function runLogin(args) {...}` 之後加 `runPreflight`：

In `scripts/render.js`, after `runLogin`, add:

```js
async function runPreflight(args) {
    const file = path.resolve(args.positionals[1] || path.join('.fankeel', 'render.json'));
    let text;
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        if (e.code !== 'ENOENT') throw e;
        process.stdout.write('preflight: no ' + file + '\nask: none\n');
        return;
    }
    let targets;
    try {
        targets = parseTargets(text);
    } catch (e) {
        process.stderr.write('render: ' + e.message + '\n');
        process.exit(2);
    }
    const project = path.dirname(path.dirname(file));
    const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
    const sources = [
        ['.claude/settings.local.json', path.join(project, '.claude', 'settings.local.json')],
        ['.claude/settings.json', path.join(project, '.claude', 'settings.json')],
        [path.join(configDir, 'settings.json'), path.join(configDir, 'settings.json')],
    ].map(([name, p]) => {
        try { return { name, text: fs.readFileSync(p, 'utf8') }; } catch (e) { return null; }
    }).filter(Boolean);
    const timeoutMs = args.wait * 1000;
    const rows = await Promise.all(originsOf(targets).map(async (o) => {
        const up = await pageload.pollUp(o.url, { sleep, timeoutMs });
        return Object.assign({}, o, { up: up.ok, reason: up.ok ? null : up.reason, allowedBy: o.start === null ? null : allowedIn(o.start, sources) });
    }));
    for (const l of preflightLines(rows)) process.stdout.write(l + '\n');
}
```

7. Write the minimal implementation. 在 `scripts/render.js` 的 `main()` 裡，`if (args.positionals[0] === 'login') return runLogin(args);` 之後加：

In `scripts/render.js`, in `main()` after the `login` line, add:

```js
    if (args.positionals[0] === 'preflight') {
        runPreflight(args).catch((e) => {
            process.stderr.write('render: ' + e.message + '\n');
            process.exit(1);
        });
        return;
    }
```

8. Write the minimal implementation. 在 `scripts/task.js` 把 `cmdAway`（第 2048-2059 行）整個換成下面這段，並在它後面加 `awayPreflight`（放在 `// docs/99-archive/2026-11-16-away-stuck-design.md §5` 註解之前）：

In `scripts/task.js`, replace `cmdAway` and add `awayPreflight` after it:

```js
function cmdAway(root, opts) {
    const id = requireSession(opts);
    const current = registry.readSession(root, id);
    if (!current || current.active !== true) fail('No active entry for this session under ' + root);
    const route = normaliseRoute(current.route) || FULL_ROUTE;
    const answers = opts.positional.length
        ? stageAnswers(opts.positional, route, 'away')
        : registry.awayAnswers(route, current.stage);
    const servers = awayPreflight(path.join(root, registry.projectOf(current)));
    if (!registry.leave(root, id, answers, rulesNow(root, current))) fail('Could not write the entry.');
    return ['fankeel — away: ' + Object.entries(answers).map(([s, l]) => s + '=' + l).join(' '),
        'hard stops while set: ' + registry.PREANSWER_STOPS.join(', ')].concat(servers).join(NL);
}

// render-7: the servers `.fankeel/render.json` declares, checked the moment
// the user leaves (`render.js preflight`, which starts nothing). One that is
// down, or whose start no allow rule lets through, is the last question
// before leaving — asked now, not queued to the 收工清單.
function awayPreflight(dir) {
    const file = path.join(dir, '.fankeel', 'render.json');
    if (!fs.existsSync(file)) return [];
    const r = require('node:child_process').spawnSync(process.execPath, [path.join(__dirname, 'render.js'), 'preflight', file],
        { encoding: 'utf8', windowsHide: true, timeout: 60000 });
    const out = String(r.stdout || '').trim();
    if (!out) return ['preflight: render.js printed nothing (' + (r.error ? r.error.message : 'exit ' + r.status) + ')'];
    const lines = out.split(/\r?\n/);
    const ask = lines.find((l) => l.startsWith('ask: '));
    if (ask && ask !== 'ask: none') {
        lines.push('ask before leaving: ' + ask.slice('ask: '.length) + ' — down, or its start has no allow rule; ask now, as the last question before the user leaves, not on the 收工清單');
    }
    return lines;
}
```

9. Run it and watch it pass，連同 away 與 render CLI 的既有測試：

```
node --test tests/render-preflight.test.js tests/task-away.test.js tests/render-cli.test.js tests/render-max.test.js
```

10. Commit:

```
git add scripts/render.js scripts/task.js tests/render-preflight.test.js
git commit -m "feat(render): render.js preflight checks each declared origin; task.js away runs it first"
```

## Task 3: build、verify 與 render reviewer 寫明 preflight 與當場問

**Files:**
- Modify: `skills/fankeel-build/SKILL.md` — Setup 的 neighbours 之後加 **Then the servers.**；另三處等量縮字以守住 46900 上限
- Modify: `skills/fankeel-verify/SKILL.md` — 派 render reviewer 之前先跑 preflight
- Modify: `agents/fankeel-render-reviewer.md` — Refusals 加一條：連不上的 origin 不是它啟動的
- Read: `scripts/render.js` — `preflight` 的輸出行（Task 2 產出），文字照它
- Read: `tests/skill-size.test.js` — 上限 `fankeel-build` 46900、`fankeel-verify` 19500
- Read: `tests/skills.test.js` — 第 32、43、274、647 行斷言的 build SKILL 原句不得動
- Test: `tests/render-preflight.test.js`

**Interfaces:**
- Consumes: CLI `node scripts/render.js preflight [<render.json>] [--wait <seconds>]` 的 `down:`、`start:`、`allow:`、`ask:` 行（Task 2 Produces）
- Produces: none

**Dispatch:** implementer, sonnet

1. Write the failing test. 在 `tests/render-preflight.test.js` 檔尾加：

In `tests/render-preflight.test.js`, append:

```js
test('build names preflight after the neighbours and asks at the hands question; verify and the render reviewer name it too', () => {
    const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
    const build = read('skills/fankeel-build/SKILL.md');
    assert.match(build, /\*\*Then the servers\.\*\* `node <plugin>\/scripts\/render\.js preflight`/);
    assert.ok(build.indexOf('**Then the neighbours.**') < build.indexOf('**Then the servers.**'), 'servers come after the neighbours');
    assert.ok(build.indexOf('**Then the servers.**') < build.indexOf('### 2. Open the ledger'), 'servers are in Setup step 1');
    assert.match(build, /Refused: ask at the hands question with its `allow:` line,\s+not the 收工清單\./);
    assert.match(read('skills/fankeel-verify/SKILL.md'), /`node <plugin>\/scripts\/render\.js preflight`[^]*?`allow:` line, never queued\./);
    assert.match(read('agents/fankeel-render-reviewer.md'), /`node scripts\/render\.js preflight`[^]*?`disposition: recapture`/);
});
```

2. Run it and watch it fail:

```
node --test tests/render-preflight.test.js
```

3. 先確認 build SKILL 的起點大小，不是 46863 就停下回報（鄰居先改過，下面的位元組帳不成立）：

```
wc -c skills/fankeel-build/SKILL.md skills/fankeel-verify/SKILL.md
```

4. Write the minimal implementation. 在 `skills/fankeel-build/SKILL.md` 做四處替換（量過：-123、-74、-27、+256，結果 46895 bytes，上限 46900）。

第一處，`## Rulings, not stalls` 裡（約第 625-627 行），把

```text
**With no plan the ruling goes in the response and then the commit message**, by
the branch in setup step 2 that sends the completion line to the same two places.
Nothing else in this section changes.
```

In `skills/fankeel-build/SKILL.md`, replace that paragraph with:

```md
**With no plan the ruling goes in the response and then the commit message.**
```

第二處，`## The patrol` 最後一段（約第 736-738 行），把

```text
A Watch entry also leaves by another door, not through this stage: a session
that meets the event an `if:` names moves the entry to `## Ready` or
`## Needs a decision` itself, dropping the `###` and the `if:` line.
```

In `skills/fankeel-build/SKILL.md`, replace that paragraph with:

```md
A session meeting a Watch entry's `if:` event moves it to `## Ready` or
`## Needs a decision` itself, dropping the `###` and the `if:` line.
```

第三處，`### 2. Open the ledger` 下（約第 75-76 行），把

```text
A ledger whose header names a different plan is another plan's progress. Leave it
where it is; `init` starts your own beside it.
```

In `skills/fankeel-build/SKILL.md`, replace that paragraph with:

```md
A ledger naming a different plan is another plan's progress: leave it;
`init` starts yours beside it.
```

第四處，Setup 第 1 步 neighbours 段的最後兩行（第 50-51 行）

```text
in these files: say it in the first dispatch announcement, before any
implementer goes out.
```

In `skills/fankeel-build/SKILL.md`, after those two lines, add (one blank line between):

```md

**Then the servers.** `node <plugin>/scripts/render.js preflight` prints each
`down:` origin of `.fankeel/render.json` with its `start:`; run it in your own
background Bash. Refused: ask at the hands question with its `allow:` line,
not the 收工清單.
```

5. Write the minimal implementation. 在 `skills/fankeel-verify/SKILL.md` 第 278 行，把 `Leave it off a change with no screen behind it.` 換成兩行：

In `skills/fankeel-verify/SKILL.md`, replace `Leave it off a change with no screen behind it.` with:

```md
Before it goes out, run `node <plugin>/scripts/render.js preflight` and start each `down:` origin's `start:` in your own background Bash; one refused is asked now with its `allow:` line, never queued.
Leave it off a change with no screen behind it.
```

6. Write the minimal implementation. 在 `agents/fankeel-render-reviewer.md` 的 `## Refusals`，`- No browser on this machine is not a finding of yours: ...` 那條（到 `that line.` 為止）之後加一條：

In `agents/fankeel-render-reviewer.md`, append to `## Refusals`:

```md
- A cell whose error is `page did not load` is a server that is not up, and
  starting it is not yours: run `node scripts/render.js preflight` and return
  `disposition: recapture` with its `down:` and `start:` lines.
```

7. Run it and watch it pass，連同守住原句與上限的測試：

```
node --test tests/render-preflight.test.js tests/skill-size.test.js tests/skills.test.js tests/render-json-repo.test.js tests/agents.test.js tests/render-walk.test.js
wc -c skills/fankeel-build/SKILL.md
```

預期 `skills/fankeel-build/SKILL.md` 為 46895。

8. Commit:

```
git add skills/fankeel-build/SKILL.md skills/fankeel-verify/SKILL.md agents/fankeel-render-reviewer.md tests/render-preflight.test.js
git commit -m "docs(render): build and verify run render.js preflight and ask a refused start at once"
```

## Coverage

| promise | task |
|---|---|
| render.json 加一份 origin 清單，每個 origin 各帶自己的 `start`，不用單一的 `{start, port}`。 | Task 1 |
| render.js 加一個只做檢查的子指令，放在 build Setup 裡 neighbours 之後執行。 | Task 2（子指令），Task 3（Setup 位置） |
| 它印出哪個 origin 連不上，以及那個 origin 宣告的啟動指令。輪詢重用 lib/pageload.js 的 pollUp。 | Task 1（`preflightLines`），Task 2（`pollUp`） |
| 由主控用自己的背景 Bash 明著跑宣告的啟動指令。被擋就在 skills/fankeel-build/SKILL.md:184 那個提問點當場問使用者，並印出使用者可以自己加的那條窄 allow 規則。fankeel 不寫 settings | Task 3（SKILL 文字），Task 1（`allowRule`），Task 2（只讀 settings） |
| render.js 不代為啟動 server | Task 2（preflight 只輪詢；開頭註解寫明理由） |
| 用窄的 allow 規則讓啟動自動化，例如 `Bash(node tests/fixtures/focus-station.js:*)` | Task 1（`allowRule`、`allowedIn`），Task 2（`allow:` 行標出在哪個 settings 檔） |
| `task.js away`（交棒）那一刻先跑一次 preflight。還沒放行、或連不上的 server，就當成離開前的最後一題當場問，不排進收工清單。 | Task 2 |
| 不要動 tests/fixtures/focus-station.js；也要改 skills/fankeel-verify/SKILL.md 和 agents/fankeel-render-reviewer.md | Task 3（兩檔都改；fixture 只被 render.json 引用指令字串） |
| 完成條件：build 開工時，preflight 列出連不上的 origin 和它宣告的啟動指令 | Task 2（輸出），Task 3（build Setup） |
| 使用者在場時，啟動被擋會當場問，不會排進收工清單 | Task 3 |
| `task.js away` 時先跑 preflight，未放行的 server 在離開前就問 | Task 2 |
| preflight 印出對應的 allow 規則 | Task 1、Task 2 |
| 有測試鎖住 preflight 的輸出和 render.json 的 origin 清單解析 | Task 1（`tests/shots-origins.test.js`），Task 2（`tests/render-preflight.test.js`） |
