---
status: design-intent
last_verified: 2026-11-14
---

# 監控站 Implementation Plan

**Goal:** 清單上資料夾以外的專案，它的 session 和 docs、todos 用同一把頁鍵、`station.hide` 藏得到它的 session；docs-flow 兩個鑽入格改點對的元素，讓 verify 能在真瀏覽器重拍 Esc、平移還原與 412 寬麵包屑。
**Architecture:** station-100：gather 把 `readProjects` 讀到的清單放進每個 registry 的 `list`，`pkeyOf(r, s)` 先用 lib/projects.js 的 `rowFor` 把 session 的 `project`（`task.js start` 存的是清單名字）解析成路徑再交給既有的 `pkeyFor`；`flatten` 把算好的鍵帶在列上，serialize 直接用，其餘四處（gateSummary 兩處、tally、write 的 detail 迴圈）改呼叫同一個 `pkeyOf`。station-96：原因在 act 的選擇器，不在 diagram.js，所以只改 `.fankeel/render.json` 兩格的步驟並用 node 測試釘住。
**Tech Stack:** Node >=22.13（package.json `engines`），`node:test`；不加依賴。
**Spec:** [2026-11-14-land-log-design.md](2026-11-14-land-log-design.md)
**Planned at:** 3278b4d35

範圍：本組沒有設計段落，範圍是 survey 報告（.fankeel/build/task-20261113T220349/survey.md:18、:21）的 station-100、station-96 兩條，目標是 `docs/90-agent/todo/station-100.md` 與 `docs/90-agent/todo/station-96.md` 的完成條件。

### station-96 的原因（排 plan 時查清）

上一輪 verify 兩格都卡在「點 `.pele-node[data-drill]` 後沒有 `.dg-crumb[data-dg-go="top"]`」。diagram.js 的點擊處理沒有問題：tests/diagram-drill.test.js:79-92 用假 pele 點 stage 節點，麵包屑照樣畫出。問題在 act 的兩個選擇器都沒有指名路線圖：

1. `#dlg-read [data-dg-pan]` 取第一個圖框。docs/02-architecture/pipeline.md 的第一個 mermaid fence 在 :306（flow:hand，`flowchart TB`），路線圖在 :443，所以拖曳拖到的是 flow:hand —— 這正是 verify 截圖「對話框捲到另一張圖（flow:hand）」的來源，平移還原也因此沒測到路線圖。
2. `#dlg-read .pele-node[data-drill]` 取 DOM 裡第一個鑽入節點，是路線圖左上角的 `spike_survey`。diagram.js:198 在 `ctl.fit < 0.8` 時 `zoomTo(0.8)`，pele 用 viewBox 加 svg 寬度放大；`.dg-pan` 是 `overflow:hidden` 且置中（diagram.css:15，高 320px），往左、往上溢出的部分捲不到。scripts/render.js:417-429 的 `centre()` 只做 `scrollIntoView` 再取 `getBoundingClientRect` 中心，剪掉的節點中心落在圖框外，點擊打不到節點。412 寬那格沒有拖曳也失敗，只能由這一點解釋。

修法：每一步都以 `[data-dg-at]`（diagram.js:286 只在可鑽入的圖設）指名路線圖；點節點前先按該圖的「看整張」（`[data-dg-zoom="fit"]`，diagram.js:334 `ctl.reset()`，整張放進圖框）；點 `[data-drill="plan"]`——路線圖裡只有 architectural 那排有 plan，選擇器唯一。拖曳留在「看整張」之前，因為 pele 只在放大狀態下平移。

## Global Constraints

- Node `>=22.13`（package.json `engines.node`），`private: true`，不加任何依賴。
- 本 repo 沒有 CLAUDE.md；規則頁是 CONTRIBUTING.md（.fankeel/map.md 的「開發與測試」列）。既有程式碼四格縮排、`'use strict'`、CommonJS。
- CONTRIBUTING.md:20：`lib/` 是純函式、直接測，不伸進 `scripts/` 或 `hooks/`。
- CONTRIBUTING.md:24：每個 export 都要有 importer；新測試檔要先 `git add` 才看得到它（tests/source.test.js）。本組不加 export。
- `lib/station.js` 1505 行，超過 `READ_CAP` 1500（lib/plantasks.js），所以 Modify 帶行範圍。
- lib/projects.js:8-10：沒有清單檔時 `readProjects` 回 `null`，呼叫端要「做跟清單出現前完全一樣的事」——沒有清單時頁鍵仍是 `root + '/' + project`。
- lib/projects.js:10：清單上的名字勝過根目錄下同名資料夾；`rowFor`（:52）對相對值比第一段名字、不分大小寫。
- 測試用 `tests/tmp.js` 拿暫存資料夾，不要直接 `fs.mkdtempSync`。
- 實作者只跑自己的測試檔，不跑整套。
- TODO 條目用 `node scripts/todo.js done <id> --sha <sha> --session <id>` 關，在任務所在的 checkout 跑（worktree 就用 worktree 的 scripts/todo.js，不要 `--root` 指回 main）。scripts/todo.js 沒有加註記的指令，註記直接編輯條目檔。
- commit 訊息照 repo 慣例 `fix: ...` / `test: ...`，結尾帶 attribution 行。

## Risks

- lib/station.js 行號移動後，docs/90-agent/reference/station.md 引用的行號會被 docs-check 抓出 — Task 1 — 不是本組的檔；實作者在報告裡列出 `pkeyOf` 前後移動的行數，交給 verify 的 docs-check 修。
- 有測試對 registry 物件或 `--json` 的 registry 欄位做整體比對，加 `list` 會壞 — Task 1 — 先跑 `node --test tests/station-hide.test.js tests/station.test.js`，確認沒有壞再提交；排 plan 時 grep 過 tests/station*.test.js 的 `Object.keys(`，沒有比對 registry 欄位。
- pele 在拖曳後設的「吃掉下一個 click」旗標（vendor/pele.js 的 capture click 處理 `W`）沒被拖曳自己的 click 清掉，會吃掉節點點擊 — Task 2 — 拖曳的 mousedown 與 mouseup 都在同一個圖框內，Chrome 會在共同祖先發 click、由 pele 自己清掉旗標；中間的「看整張」點在 figcaption 不受影響。這只能在真瀏覽器確認，歸 verify。
- assets/station/flows.json 的 route 若不只一個 `["plan"]` 節點，選擇器不唯一 — Task 2 — 新測試先數 route 裡的 `["plan"]`，不是 1 就改點別的唯一 stage（`audit` 也只在 architectural 那排）。

## Task 1: 監控站 session 頁鍵經過專案清單

**Files:**
- Modify: `lib/station.js:785-1470` — gather 的 registry 加 `list`（:787 的 push 帶 `list: listed`，:790 `found.gone` 的 push 帶 `list: null`）；`pkeyOf` 由 `pkeyOf(row)`（:896，收一個合併過 root 的列）改成 `pkeyOf(r, s)` 並經清單解析，四個既有呼叫點（:909 flatten、:946 與 :990 gateSummary、:1468 write 的 detail 迴圈）全改成新簽名；`flatten` 帶 `pkey`；serialize 的 `pkey`（:1176）與 tally（:1379）原本自己拼鍵，也改用它
- Modify: `docs/90-agent/todo/station-100.md` — 由 `todo.js done` 關成 `state: done`
- Read: `lib/projects.js` — `rowFor(list, entry)`（:52）、`readProjects`（:31）
- Read: `lib/tracked.js` — `posix`（:418），測試用它算期望的鍵
- Read: `tests/station-hide.test.js` — 手做 model 與磁碟 fixture 的寫法，照抄
- Read: `tests/tmp.js` — 暫存資料夾
- Read: `lib/registry.js` — `ensureLayout`、`writeSession`
- Read: `lib/profile.js` — `write`、`projectFile`
- Read: `lib/detail.js` — `cachePath`
- Test: `tests/station-list-pkey.test.js`

**Interfaces:**
- Consumes: `rowFor(list: Array<{ name, path }>, entry: string) → row | null`（lib/projects.js:52）；`pkeyFor(root: string, dir: string) → string`（lib/station.js:873）
- Produces: gather 的每個 registry 多一欄 `list: Array<{ name, path, purpose, kind, remote }> | null`；`pkeyOf(r, s) → string`（不 export）；serialize 的 `sessions[].pkey` 對清單上的專案等於它 docs、todos 的 `pkey`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/station-list-pkey.test.js`:

```js
'use strict';
// station-100: a project the registry's list (.fankeel/projects.json,
// lib/projects.js) puts outside the root has its docs and todos keyed by its
// own absolute path (pkeyFor). Its sessions name it by the list's name, and
// have to land on that same key: the project page finds them by it and
// `station.hide` hides by it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const station = require('../lib/station.js');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const detail = require('../lib/detail.js');
const { posix } = require('../lib/tracked.js');
const tmp = require('./tmp.js');

const parse = (text) => JSON.parse(text.replace(/^window\.STATION = /, '').replace(/;\n$/, ''));

// ---- a hand-built model ----------------------------------------------------

const ROOT = path.join('C:', 'fake', 'root1');
const OUT = path.join('C:', 'fake', 'elsewhere', 'outside');
const A = '33333333-0000-4000-8000-00000000000a';
const B = '33333333-0000-4000-8000-00000000000b';

function session(id, project) {
    return {
        sessionId: id, project, task: 't', state: 'down', unknown: false,
        stage: 'build', route: [], step: 0, steps: 0,
        started: new Date(0).toISOString(), updated: 0, ended: null, model: null,
        burn: null, clock: null, waited: null, cost: null, agentCost: null, agents: null,
        stages: [], claims: [], notes: [], next: null, guard: '', backtracks: 0, detail: null,
    };
}

const entry = (hide) => ({ values: hide ? { 'station.hide': true } : {}, sources: {}, unreadable: [] });

function model(hide, withList) {
    const r = {
        root: ROOT, gone: false, unreadable: 0, build: [], mapAt: null,
        sessions: [session(A, 'outside'), session(B, 'inside')],
        profiles: { [ROOT]: entry(false), [OUT]: entry(hide) },
        docs: [{ pkey: posix(OUT) }],
        todos: [{ pkey: posix(OUT), mode: 'folder', folder: 'docs/90-agent/todo', open: [], done: [] }],
    };
    if (withList) r.list = [{ name: 'outside', path: OUT, purpose: '', kind: '', remote: null }];
    return {
        generatedAt: new Date(0).toISOString(), configDir: '', pricesVerified: 'n/a', scanStats: null,
        machineProfile: { values: {}, sources: {}, unreadable: [] },
        registries: [r],
    };
}

test('a listed project outside the root: its session, docs and todos carry one key', () => {
    const data = parse(station.serialize(model(false, true), {}));
    const s = data.sessions.find((x) => x.id === A);
    assert.ok(s, 'the session reached serialize');
    assert.equal(s.pkey, posix(OUT));
    assert.equal(data.projects[0].docs[0].pkey, s.pkey);
    assert.equal(data.projects[0].todos[0].pkey, s.pkey);
});

test('a project name the list does not carry keeps root/<project>', () => {
    const data = parse(station.serialize(model(false, true), {}));
    assert.equal(data.sessions.find((x) => x.id === B).pkey, ROOT + '/inside');
});

test('station.hide on the listed project hides its session as well as its docs and todos', () => {
    const m = model(true, true);
    assert.ok(station.hiddenPkeys(m).has(posix(OUT)));
    const data = parse(station.serialize(m, {}));
    assert.ok(!data.sessions.some((x) => x.id === A), 'the hidden session reached serialize');
    assert.ok(data.sessions.some((x) => x.id === B), 'the other session went with it');
    assert.deepEqual(data.projects[0].docs, []);
    assert.deepEqual(data.projects[0].todos, []);
});

test('with no list the key is root/<project>, as before the list existed', () => {
    const data = parse(station.serialize(model(false, false), {}));
    assert.equal(data.sessions.find((x) => x.id === A).pkey, ROOT + '/outside');
});

// ---- a real registry on disk, through gather and write ----------------------

function fixture(hide) {
    const base = tmp('fankeel-station-list-');
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    const outside = path.join(base, 'outside');
    registry.ensureLayout(root);
    fs.mkdirSync(outside, { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'projects.json'), JSON.stringify({ projects: [{ name: 'outside', path: outside }] }));
    const now = Date.now();
    const at = (ms) => new Date(ms).toISOString();
    registry.writeSession(root, A, { task: 'outside', project: 'outside', stage: 'build',
        route: ['survey', 'build'], active: false, claims: [], started: at(now - 3600e3), updated: at(now), configDir: cfg });
    if (hide) {
        const w = profile.write(profile.projectFile(outside), 'station.hide', 'true');
        assert.equal(w.ok, true, w.reason);
    }
    // a cache so write() reaches the branch that writes a detail file
    const file = detail.cachePath(cfg, A);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ v: 2, days: [], spans: [], peak: 0 }));
    return { cfg, root, outside };
}

test('write(): a session naming a listed project outside the root is keyed by that project\'s path', () => {
    const f = fixture(false);
    station.write({ configDir: f.cfg, root: f.root });
    const data = parse(fs.readFileSync(path.join(f.cfg, 'fankeel', 'station', 'station-data.js'), 'utf8'));
    const s = data.sessions.find((x) => x.id === A);
    assert.ok(s, 'the session is on the page');
    assert.equal(s.pkey, posix(path.resolve(f.root, f.outside)));
});

test('write(): station.hide on that project leaves its session off the page, the counts and the detail files', () => {
    const f = fixture(true);
    const out = station.write({ configDir: f.cfg, root: f.root });
    assert.equal(out.live + out.stale + out.down, 0, 'the hidden session was tallied');
    assert.equal(out.hidden, 1);
    assert.equal(fs.existsSync(path.join(f.cfg, 'fankeel', 'station', 'detail', A + '.js')), false);
    const data = parse(fs.readFileSync(path.join(f.cfg, 'fankeel', 'station', 'station-data.js'), 'utf8'));
    assert.ok(!data.sessions.some((x) => x.id === A));
});
```

2. Run it and watch it fail:

```
node --test tests/station-list-pkey.test.js
```

   Expected: the first, third, fifth and sixth tests fail (the session's `pkey` is still the root plus /outside, and the hidden session is still there); the second and fourth pass.

3. Write the implementation. In `lib/station.js`, the two `registries.push(...)` lines at :787 and :790 become:

```js
        registries.push({ root, gone: false, unreadable: all.unreadable, build: buildDirs(root, until, opts.buildMemo), mapAt: mapDate(root), board: fs.existsSync(boardPath(root)), sessions, profiles, docs, todos, list: listed });
    }
    for (const root of found.gone) {
        registries.push({ root, gone: true, unreadable: 0, build: [], mapAt: null, board: false, sessions: [], profiles: {}, docs: [], todos: [], list: null });
```

   In `lib/station.js`, replace `pkeyOf` (:896-898). It goes from `pkeyOf(row)` — one session row with `root` merged in — to `pkeyOf(r, s)`, the registry and the session, and all four existing callers change with it: :909 (flatten), :946 and :990 (gateSummary), :1468 (write's detail loop), each shown below. Nothing may still call the one-argument form; `grep -n "pkeyOf(" lib/station.js` after the edit shows only two-argument calls. The new function:

```js
// A session's page key (station-100). `task.js start` stores the list's name
// as `project`, and a listed project outside the root is keyed by its own
// absolute path (pkeyFor above), so the name is resolved through the
// registry's list first: the session, its project's docs and todos, and
// `station.hide` then share one key. A name the list does not carry, or a
// registry with no list, keeps `root/<project>` as before.
function pkeyOf(r, s) {
    if (!s.project) return r.root;
    const row = Array.isArray(r.list) ? projectList.rowFor(r.list, s.project) : null;
    return row ? pkeyFor(r.root, row.path) : r.root + '/' + s.project;
}
```

   In `lib/station.js`, the loop body of `flatten` (:907-911) becomes:

```js
        for (const s of r.sessions) {
            const key = pkeyOf(r, s);
            if (hidden.has(key)) continue;
            sessions.push(Object.assign({ root: r.root }, s, { pkey: key }));
        }
```

   In `lib/station.js`, `gateSummary`'s check at :946 becomes:

```js
            if (hidden.has(pkeyOf(r, s))) continue;
```

   In `lib/station.js`, its intercept loop's check at :990 becomes:

```js
            if (!hidden.has(pkeyOf(r, s))) continue;
```

   In `lib/station.js`, serialize's session `pkey` (:1175-1176) becomes:

```js
            // The project page's key, worked out once in flatten (pkeyOf).
            pkey: s.pkey,
```

   In `lib/station.js`, `tally`'s check at :1379 becomes:

```js
            if (hidden.has(pkeyOf(r, s))) continue;
```

   In `lib/station.js`, `write`'s detail loop check at :1468 becomes:

```js
                if (hidden.has(pkeyOf(r, s))) continue;
```

   After the edit, `grep -n "root + '/' + " lib/station.js` shows only `pkeyOf` and `pkeyFor`.

4. Run it and watch it pass, then the two neighbours that read the same keys:

```
node --test tests/station-list-pkey.test.js tests/station-hide.test.js tests/station.test.js tests/station-unregistered.test.js
```

5. Close the TODO entry and commit:

```
git add tests/station-list-pkey.test.js lib/station.js
git commit -m "fix: station keys a listed project's sessions like its docs and todos"
node scripts/todo.js done station-100 --sha <that commit's short sha> --session <session id>
git add -u docs/90-agent/todo/station-100.md
git commit -m "docs: close station-100"
```

   Both commit messages end with the attribution lines.

## Task 2: docs-flow 鑽入格指名路線圖

**Files:**
- Modify: `.fankeel/render.json` — `docs-flow-drill`（:49）與 `docs-flow-drill-412`（:50）兩格的 `act`
- Modify: `docs/90-agent/todo/station-96.md` — 加一段 2026-11-14 的註記：寫回任務卡分頁 s-card 的一行結果，記下鑽入格的原因與修法，不關
- Read: `assets/station/diagram.js` — :160 只有路線圖可鑽、:198 開到 80%、:286 `data-dg-at`、:307-316 點擊處理、:334 看整張
- Read: `assets/station/diagram.css` — :15 `.dg-pan` 的 overflow 與置中
- Read: `scripts/render.js` — :417-429 `centre()`、:505-536 步驟迴圈
- Read: `docs/02-architecture/pipeline.md` — :306 第一個 mermaid fence（flow:hand）、:443 路線圖
- Read: `assets/station/flows.json` — route 的 plan 節點
- Read: `lib/act.js` — `parseSteps`
- Read: `lib/shots.js` — `parseTargets`
- Read: `tests/diagram-drill.test.js` — :79-92 已證 diagram.js 點節點會畫麵包屑
- Read: `.fankeel/build/task-20261113T200112/verify.md` — :10 s-card ok，:14 截圖路徑
- Test: `tests/render-drill-cells.test.js`

**Interfaces:**
- Consumes: `parseSteps(json: string) → Array<{ kind, sel?, key?, name?, ... }>`（lib/act.js）；`parseTargets(text: string) → { pages: Map }`（lib/shots.js）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Replace the whole of `tests/render-drill-cells.test.js` with:

```js
'use strict';
// station-96: two cells verify's render reviewer shoots for the diagram drill-in —
// the desktop one pans, drills into a stage, presses Esc and checks the reader
// stayed open; the 412 one shows the crumbs at phone width.
// 2026-11-14: both failed in a real Chrome because no step named the route
// figure. docs/02-architecture/pipeline.md draws a flow:hand fence before the
// route, so `#dlg-read [data-dg-pan]` dragged that one; and the first
// `.pele-node[data-drill]` is the route's top-left node, which the pan
// (overflow:hidden, centred) clips once diagram.js opens the route at 80%, so
// the click landed outside it. Every step now names the route figure
// (`[data-dg-at]`, set only on a drillable one), fits it whole before the
// click, and clicks `plan`, the one stage only the architectural row has.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');
const { parseSteps } = require('../lib/act.js');

const FILE = path.join(__dirname, '..', '.fankeel', 'render.json');
const PIPELINE = path.join(__dirname, '..', 'docs', '02-architecture', 'pipeline.md');
const FLOWS = path.join(__dirname, '..', 'assets', 'station', 'flows.json');
const text = () => fs.readFileSync(FILE, 'utf8');
const pages = () => new Map(JSON.parse(text()).pages.map((p) => [p.name, p]));
const kinds = (p) => parseSteps(JSON.stringify(p.act)).map((s) => s.kind + (s.sel ? ' ' + s.sel : s.key ? ' ' + s.key : s.name ? ' ' + s.name : ''));

const ROUTE = '#dlg-read [data-dg-at]';
const FIT = 'click ' + ROUTE + ' [data-dg-zoom="fit"]';
const NODE = 'click ' + ROUTE + ' .pele-node[data-drill="plan"]';
const CRUMB = '#dlg-read .dg-crumb[data-dg-go="top"]';

test('the desktop drill cell pans the route, fits it, drills into plan, presses Esc and checks the route came back with the reader still open', () => {
    const byName = pages();
    const base = byName.get('docs-flow');
    const p = byName.get('docs-flow-drill');
    assert.ok(p, 'docs-flow-drill');
    assert.equal(p.url, base.url);
    assert.deepEqual(p.src, base.src);
    assert.equal(p.ready, base.ready);
    assert.equal(p.viewport, undefined);
    const k = kinds(p);
    const at = (step) => { const i = k.indexOf(step); assert.ok(i >= 0, step); return i; };
    const drag = at('drag ' + ROUTE + ' [data-dg-pan]');
    const panned = at('shot drill-panned');
    const fit = at(FIT);
    const drill = at(NODE);
    const inShot = at('shot drill-in');
    const esc = at('key Escape');
    assert.ok(drag < panned && panned < fit && fit < drill && drill < inShot && inShot < esc, k.join(' | '));
    const after = p.act.slice(esc + 1);
    assert.ok(after.some((s) => s.expect === CRUMB && s.absent === true), 'the crumbs left the stage');
    assert.ok(after.some((s) => s.expect === '#dlg-read[open]'), 'Esc did not close the reader');
});

test('the 412 cell fits the route, drills into plan and waits for the crumbs, without the pan', () => {
    const p = pages().get('docs-flow-drill-412');
    assert.ok(p, 'docs-flow-drill-412');
    assert.equal(p.viewport, '412,900');
    const k = kinds(p);
    assert.ok(k.indexOf(FIT) >= 0 && k.indexOf(FIT) < k.indexOf(NODE), k.join(' | '));
    assert.ok(p.act.some((s) => s.expect === CRUMB && s.absent !== true), 'the crumbs are waited for');
    assert.ok(!k.some((s) => s.startsWith('drag')), 'no pan at 412');
});

test('no step in either cell names a pan or a node outside the route figure', () => {
    for (const name of ['docs-flow-drill', 'docs-flow-drill-412']) {
        for (const step of kinds(pages().get(name))) {
            if (/\[data-dg-pan\]|\.pele-node|data-dg-zoom/.test(step)) assert.ok(step.includes(ROUTE + ' '), name + ': ' + step);
        }
    }
});

test('the cause, pinned: pipeline.md draws another fence before the route, and the route has one plan node', () => {
    const firsts = [...fs.readFileSync(PIPELINE, 'utf8').matchAll(/^```mermaid\r?\n([^\r\n]*)/gm)].map((m) => m[1].trim());
    assert.ok(firsts.includes('%% flow:route'), 'pipeline.md still draws the route');
    assert.notEqual(firsts[0], '%% flow:route', 'the route became the first fence; the scoping is still right, update this comment');
    const route = JSON.parse(fs.readFileSync(FLOWS, 'utf8')).route;
    assert.match(route, /^%% flow:route\r?\n/);
    assert.equal((route.match(/\["plan"\]/g) || []).length, 1, 'data-drill="plan" names one node');
});

test('render.json still parses, and the two cells follow docs-flow', () => {
    const t = parseTargets(text());
    for (const n of ['docs-flow-drill', 'docs-flow-drill-412']) assert.ok(t.pages.has(n), n);
    const names = JSON.parse(text()).pages.map((p) => p.name);
    assert.deepEqual(names.slice(names.indexOf('docs-flow'), names.indexOf('docs-flow') + 3), ['docs-flow', 'docs-flow-drill', 'docs-flow-drill-412']);
});
```

2. Run it and watch it fail:

```
node --test tests/render-drill-cells.test.js
```

   Expected: the first three tests fail on the old selectors; the last two pass. If the fourth fails on the plan count, switch `NODE` and the render.json step to `[data-drill="audit"]` and its count check to `["audit"]`.

3. Write the fix. In `.fankeel/render.json`, replace line 49 with:

```json
    { "name": "docs-flow-drill", "url": "http://127.0.0.1:28888/#/docs", "src": ["assets/station/docs-page.js", "assets/station/diagram.js", "assets/station/diagram.css", "assets/station/flows.json", "lib/flows.js", "docs/02-architecture/pipeline.md", "scripts/station.js"], "ready": "#dq", "act": [{ "click": "#dq" }, { "type": "#dq", "text": "flow:route" }, { "expect": "[data-dk-hit=\"0\"]", "within": 5000 }, { "click": "[data-dk-hit=\"0\"]" }, { "expect": "#rd-t", "text": "pipeline.md", "within": 5000 }, { "expect": "#dlg-read [data-block=\"dg-crumbs\"]:not([hidden])", "within": 8000 }, { "drag": "#dlg-read [data-dg-at] [data-dg-pan]", "by": [120, 0] }, { "wait": 300 }, { "expect": "#dlg-read .dg-crumb[data-dg-go=\"top\"]", "absent": true }, { "shot": "drill-panned" }, { "click": "#dlg-read [data-dg-at] [data-dg-zoom=\"fit\"]" }, { "wait": 300 }, { "click": "#dlg-read [data-dg-at] .pele-node[data-drill=\"plan\"]" }, { "expect": "#dlg-read .dg-crumb[data-dg-go=\"top\"]", "within": 3000 }, { "shot": "drill-in" }, { "key": "Escape" }, { "expect": "#dlg-read .dg-crumb[data-dg-go=\"top\"]", "absent": true, "within": 3000 }, { "expect": "#dlg-read[open]" }, { "wait": 300 }] },
```

   In `.fankeel/render.json`, replace line 50 with:

```json
    { "name": "docs-flow-drill-412", "url": "http://127.0.0.1:28888/#/docs", "src": ["assets/station/docs-page.js", "assets/station/diagram.js", "assets/station/diagram.css", "assets/station/flows.json", "lib/flows.js", "docs/02-architecture/pipeline.md", "scripts/station.js"], "viewport": "412,900", "ready": "#dq", "act": [{ "click": "#dq" }, { "type": "#dq", "text": "flow:route" }, { "expect": "[data-dk-hit=\"0\"]", "within": 5000 }, { "click": "[data-dk-hit=\"0\"]" }, { "expect": "#rd-t", "text": "pipeline.md", "within": 5000 }, { "expect": "#dlg-read [data-block=\"dg-crumbs\"]:not([hidden])", "within": 8000 }, { "click": "#dlg-read [data-dg-at] [data-dg-zoom=\"fit\"]" }, { "wait": 300 }, { "click": "#dlg-read [data-dg-at] .pele-node[data-drill=\"plan\"]" }, { "expect": "#dlg-read .dg-crumb[data-dg-go=\"top\"]", "within": 3000 }, { "wait": 300 }] },
```

4. Run it and watch it pass, with the render-act tests that also read render.json:

```
node --test tests/render-drill-cells.test.js tests/render-act-key.test.js tests/diagram-drill.test.js
```

5. Leave the dated note. Append to the end of `docs/90-agent/todo/station-96.md`:

```md

2026-11-14 TODO 全表盤點（task-20261113T220349）：上一輪 verify 用 Chrome 拍了任務卡分頁 s-card，結果 ok（.fankeel/build/task-20261113T200112/verify.md:10，截圖 .fankeel/build/task-20261113T200112/scratch/shots/guest/s-card.png，頁面顯示要求、決定、花費、每一站、commit、改了的檔，沒有 console 或 page 錯誤），任務卡分頁這項有了一行結果。兩個鑽入格失敗的原因查到了，在 act 的選擇器，不在 diagram.js。`#dlg-read [data-dg-pan]` 取到的是 pipeline.md 第一張圖（flow:hand），所以拖曳拖錯圖；`#dlg-read .pele-node[data-drill]` 取到路線圖左上角的節點，路線圖開在 80% 時它被圖框剪掉，點擊落在框外。兩格已改成指名路線圖（`[data-dg-at]`）、先按「看整張」再點 plan 節點，tests/render-drill-cells.test.js 釘住。Esc 退出、平移還原與 412 寬麵包屑三項仍要 verify 在真瀏覽器重拍，拍到之前這條不關。
```

6. Commit:

```
git add .fankeel/render.json tests/render-drill-cells.test.js docs/90-agent/todo/station-96.md
git commit -m "test: docs-flow drill cells name the route figure"
```

   The commit message ends with the attribution lines.

## Coverage

**Spec:** 指向的 land-log 設計，§1 land 步驟紀錄、§2 land 鎖、§3 audit 被拒紀錄與「What proves it done」各列，都屬於 A、B、E 組（見索引的 spec sections 欄），不在本組。本組的範圍是 survey 的兩條與它們的 TODO 完成條件：

| promise | task |
|---|---|
| station-100：lib/station.js:896 的 `pkeyOf`、:1176 的 session 頁鍵、:1379 的隱藏判斷都還是 `root + '/' + project`，沒經過 :873 的 `pkeyFor` | Task 1 |
| station-100 完成條件：清單上資料夾以外的專案，其 session 與 docs、todos 同一把鍵 | Task 1 |
| station-100 完成條件：station.hide 能藏它的 session，有測試 | Task 1 |
| station-96：兩個鑽入格在點了節點後找不到 `.dg-crumb[data-dg-go="top"]`……要查清再拍 Esc 與 412 寬 | Task 2（查清與改 act）；重拍歸 verify |
| station-96 完成條件：真瀏覽器上開過任務卡分頁，一行結果寫回本條 | Task 2（註記寫回上一輪 verify 的 s-card ok，verify.md:10） |
| station-96 完成條件：驗過 Esc、平移還原與 412 寬麵包屑三項，每項有截圖或一行結果 | struck — 真瀏覽器重拍是 verify 的事；Task 2 改好 act，條目不關 |
