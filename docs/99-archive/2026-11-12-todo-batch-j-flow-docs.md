---
status: current
last_verified: 2026-11-12
---

# 文件標記與防漂移 Implementation Plan

**Goal:** 文件頁裡的流程圖分成「生成區」與「手畫區」兩種標記，`scripts/docs-audit.js` 重新生成後比對，生成區過時即 defect。
**Architecture:** docs-audit 只消費 I 組的 `lib/flows.js`（`FLOW_NAMES`、`regionsIn`、`renderRegions`）：把一頁的標記區以 `renderRegions` 重生成，再用 `regionsIn` 逐區比對 body，不一致就列一行 defect，並把生成區裡的 mermaid 圍欄從既有的目錄盤點檢查（`diagramsIn`）排除。三頁現有的 19 個手畫圖裡，pipeline.md 的 hook 順序圖換成 `hooks` 生成區，其餘 18 個是概念圖，以 `flow:hand` 標記包住保留，另在 pipeline.md 新增 `route`、`agents`、`gate` 三個生成區，最後由 `node scripts/flows.js gen` 寫入內容。
**Tech Stack:** Node `>=22.13` 內建模組（`node:test`、`node:fs`、`node:child_process`），無依賴；mermaid 原始碼由 `lib/flows.js` 產生，station 的 `assets/station/diagram.js` 照舊畫。
**Spec:** [2026-11-12-todo-batch-design.md](2026-11-12-todo-batch-design.md)

本組在 index 的 build order 裡排在 I 之後：`lib/flows.js` 與 `scripts/flows.js` 落地前，兩個任務都無法跑。

手畫 mermaid 的盤點（`^```mermaid`，2026-11-12 本 worktree）：

- 本組擁有的頁共 19 個，全部處理：`docs/02-architecture/pipeline.md` 10 個、`docs/01-guide/design.md` 8 個、`docs/02-architecture/layout.md` 1 個。換掉 1 個（pipeline.md 的 hook 觸發順序圖，正好是 `flow('hooks')` 由 `.claude-plugin/plugin.json` 畫出的東西），18 個標 `hand`。pipeline.md 的整條路線圖（「which script each stage calls」）不換：它畫的是每站呼叫哪支 script，`flow('route')` 畫的是各 class 走哪些站，兩者不是同一張圖，所以它標 `hand`，`route` 生成區另外放在「Three classes, three routes」表格下面。
- `docs/99-archive` 以外、`judgements/` 與 `records/` 底下共 5 個，不動：`docs/90-agent/records/task-20261102T091626/design.md` 2 個、`docs/90-agent/records/task-20261105T094037/build-2.md` 1 個、`docs/90-agent/judgements/2026-11-04-review-findings-pstack-compose.md` 2 個。理由：這兩個 bucket 在 `.fankeel/docs.json` 是 `report` 角色，記的是當天畫出來的樣子；改成生成區等於改寫歷史紀錄，而且 docs-audit 的檢查只讀「現行參考頁」（`current(rel)`：`reference` 角色且宣告 current），這 5 個本來就不在檢查範圍。`docs/99-archive` 底下 11 個檔是 `archive` 角色，同樣不讀、不動。
- `docs/90-agent/reference/station.md` 與 `docs/03-decisions/2026-10-26-station-mermaid-pele.md` 沒有 mermaid 圍欄；本組改它們只是寫下標記的慣例。

後續（2026-11-13，audit-9）：落地後三頁的手畫區 18 個：`docs/02-architecture/pipeline.md` 9、`docs/01-guide/design.md` 8、`docs/02-architecture/layout.md` 1；生成區 4 個，全在 pipeline.md（`hooks`、`route`、`agents`、`gate`）。上面的 19 是落地前畫的圖數（pipeline.md 10 個），其中 1 個換成 `hooks` 生成區，所以現況是 18 個手畫加 4 個生成，不是 19 個手畫。在 repo 裡 grep 手畫標記會多出 1 筆，那是 `docs/90-agent/records/task-20261112T194201/survey.md` 引用的字面，不是圖。`node scripts/docs-audit.js` 沒有任何 `flow region` 列，四個生成區都與 `lib/flows.js` 一致；手畫區 docs-audit 不比對也不計數，數字以 `lib/flows.js` 的 `regionsIn` 讀三頁為準，`tests/render-json-cells.test.js` 對照這一行。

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

- `regionsIn` 回傳的 `line` 是 1 起算還是 0 起算、`body` 是否含頭尾換行，是 I 組的細節 — Task 1 的 `generatedSpans` 用它算生成區涵蓋哪幾行 — Task 1 第一步先讀 `lib/flows.js` 的 `regionsIn` 與 `tests/flows.test.js` 的對應測試；比對過時本身只用 `renderRegions` → `regionsIn` 的來回，與兩者無關。
- `lib/flows.js` 讀資料的位置（`require('./stages')`、`__dirname` 相對的 `.claude-plugin/plugin.json` 與 `agents/`，或 `--root`／cwd）— Task 1 的複本端對端測試 — 測試把 `lib`、`scripts`、`hooks`、`agents`、`.claude-plugin` 整份複製到暫存目錄、`cwd` 與 `--root` 都指向複本，三種讀法都落在複本上；Task 1 先讀 `lib/flows.js` 開頭確認沒有寫死絕對路徑。
- `regionsIn` 若把行內程式碼或圍欄裡的標記字面也當成區，現行參考頁裡寫出 `<!-- flow:… -->` 字面的說明文字就會變成假 defect — Task 1（station.md）與 Task 2（三頁的說明句）— 兩個任務的說明文字都不寫出完整的標記註解，只寫 `flow:<name>`、`flow:hand`、`/flow` 這種片段；Task 2 的測試斷言三頁沒有 `unknown` 列。
- `node scripts/flows.js gen` 同時改寫 `assets/station/flows.json`（I 組擁有）— Task 2 — Task 2 step 8 跑完 `gen` 以 `git diff --quiet assets/station/flows.json` 檢查，有差異就 `git restore` 還原，不 stage。
- 生成的 hooks 圖會列出 `hooks/` 底下多數檔名，觸發既有的「diagram 落後於目錄」檢查 — Task 2 落地後的 docs-audit — Task 1 讓生成區內的圍欄跳過那項檢查，並有一條對照測試。
- pipeline.md 改動後行號會移動 — Task 2 — 每個手畫圖以所在的 `###` 標題定位，不以行號定位。

## Task 1: docs-audit 比對生成區

**Files:**
- Modify: `scripts/docs-audit.js` — 新增 `staleFlows`、`generatedSpans`；`sweep` 第 7 節跳過生成區內的圍欄並加第 7b 節；`report` 加一段；`defects` 計入；export `staleFlows`
- Modify: `docs/90-agent/reference/station.md:1160-1175` — mermaid 段落補一句生成區與 docs-audit 的檢查（frontmatter 不動：這一頁只改一段，沒有重讀全頁）
- Modify: `docs/03-decisions/2026-10-26-station-mermaid-pele.md` — 加「後續（2026-11-12）」一節
- Read: `lib/flows.js` — `FLOW_NAMES`、`regionsIn`、`renderRegions`（共用介面表），不改
- Read: `scripts/flows.js` — `gen [--root <dir>] <page>...` 印的那一行，不改
- Read: `lib/stages.js` — `CLASSES.spike.route` 的寫法 `route: ['survey', 'build'],`，只在暫存複本裡改
- Read: `lib/docs.js` — `PRESETS.flat`、`write`
- Read: `lib/report.js` — `section` 每列前加兩個空白
- Read: `tests/tmp.js` — `tmp(prefix)`
- Read: `tests/docs-audit.test.js` — fixture 寫法（`tree`、`withTree`）
- Test: `tests/docs-audit-flows.test.js`

**Interfaces:**
- Consumes: `lib/flows.js` 的 `FLOW_NAMES = ['route', 'hooks', 'agents', 'gate']`、`regionsIn(text) → [{ name, line, body }]`、`renderRegions(text) → string`；`scripts/flows.js gen [--root <dir>] <page>...` 每頁印 `flows: <page> <n> region(s) written`（共用介面表）。
- Produces: `staleFlows(text: string) → [{ line: number, name: string, unknown: boolean }]`（`scripts/docs-audit.js` export）；`sweep()` 回傳新欄 `flows: [{ file, line, name, unknown }]`；docs-audit 的 defect 行 `flow region <page>:<line> <name> is stale — run node scripts/flows.js gen <page>`（index 本組列），名字不在 `FLOW_NAMES` 也不是 `hand` 時是 `flow region <page>:<line> <name> is not one of route, hooks, agents, gate`。

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. 先讀 `lib/flows.js` 的 `regionsIn`、`renderRegions` 與開頭的 require，確認 `line` 的起算與 `body` 的形狀（見 Risks）。下面的 `generatedSpans` 假設 `line` 是開頭標記所在的 1 起算行號、`body` 是兩個標記之間的文字；若不同，只改 `generatedSpans` 的算式。

2. Write the failing test. 新檔 `tests/docs-audit-flows.test.js`，四個空白縮排：

In `tests/docs-audit-flows.test.js`, the whole file:

```js
'use strict';

// The generated half of the docs' diagrams. A region between a `flow:<name>`
// opening comment and its `/flow` closer is lib/flows.js's output pasted in by
// `scripts/flows.js gen`; docs-audit regenerates it and names every region that
// no longer matches. `hand` marks a diagram somebody drew, and is left alone.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const docs = require('../lib/docs.js');
const flows = require('../lib/flows.js');
const audit = require('../scripts/docs-audit.js');
const tmp = require('./tmp.js');

const REPO = path.join(__dirname, '..');
const NOW = Date.UTC(2026, 10, 12, 12, 0, 0);
const HEAD = '---\nstatus: current\nlast_verified: 2026-11-12\n---\n\n# Guide\n\n';
const CLOSE = '<!-- /flow -->';
const region = (name, body) => ['<!-- flow:' + name + ' -->', body, CLOSE].join('\n');
const fresh = (name) => flows.renderRegions(region(name, ''));

function page(files) {
    const root = tmp('fankeel-flows-audit-');
    for (const [rel, body] of Object.entries(files)) {
        const full = path.join(root, ...rel.split('/'));
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, body);
    }
    docs.write(root, docs.PRESETS.flat);
    return root;
}

const STALE_BODY = '```mermaid\nflowchart TB\n  old --> route\n```';

test('a region that matches what lib/flows.js draws is no defect', () => {
    const root = page({ 'docs/guide.md': HEAD + fresh('route') + '\n' });
    const r = audit.sweep(root, 14, NOW);
    assert.deepEqual(r.flows, []);
});

test('a stale region is a defect naming its page, line and the command that fixes it', () => {
    const text = HEAD + region('route', STALE_BODY) + '\n';
    const root = page({ 'docs/guide.md': text });
    const r = audit.sweep(root, 14, NOW);
    const line = flows.regionsIn(text)[0].line;
    assert.deepEqual(r.flows, [{ file: 'docs/guide.md', line, name: 'route', unknown: false }]);
    assert.ok(audit.defects(r) >= 1);
    assert.ok(audit.report(r).includes('flow region docs/guide.md:' + line
        + ' route is stale — run node scripts/flows.js gen docs/guide.md'));
});

test('a hand region is never compared', () => {
    const text = HEAD + region('hand', '```mermaid\nflowchart TD\n  A --> B\n```') + '\n';
    assert.deepEqual(audit.staleFlows(text), []);
    const r = audit.sweep(page({ 'docs/guide.md': text }), 14, NOW);
    assert.deepEqual(r.flows, []);
});

test('a name lib/flows.js does not draw is named as such, not as stale', () => {
    const text = HEAD + region('routes', STALE_BODY) + '\n';
    const r = audit.sweep(page({ 'docs/guide.md': text }), 14, NOW);
    assert.equal(r.flows.length, 1);
    assert.equal(r.flows[0].unknown, true);
    assert.ok(audit.report(r).includes(' routes is not one of route, hooks, agents, gate'));
});

test('only current reference pages are read: a plan quoting a stale region is not', () => {
    const root = page({ 'docs/plans/2026-11-12-x.md': '# plan\n\n' + region('route', STALE_BODY) + '\n' });
    const r = audit.sweep(root, 14, NOW);
    assert.deepEqual(r.flows, []);
});

test('a fence inside a generated region is left out of the directory inventory', () => {
    const fence = '```mermaid\nflowchart LR\n  a["a.js"] --> b["b.js"] --> c["c.js"]\n```';
    const hooks = {};
    for (const n of ['a', 'b', 'c', 'd', 'e']) hooks['hooks/' + n + '.js'] = '// ' + n + '\n';
    const loose = audit.sweep(page({ ...hooks, 'docs/guide.md': HEAD + fence + '\n' }), 14, NOW);
    assert.equal(loose.diagrams.length, 1, 'the control: the same fence outside a region is an inventory');
    const wrapped = audit.sweep(page({ ...hooks, 'docs/guide.md': HEAD + region('hooks', fence) + '\n' }), 14, NOW);
    assert.deepEqual(wrapped.diagrams, []);
});

test('a route changed in CLASSES is a stale region until flows.js gen runs again', () => {
    const root = tmp('fankeel-flows-copy-');
    for (const dir of ['lib', 'scripts', 'hooks', 'agents', '.claude-plugin']) {
        fs.cpSync(path.join(REPO, dir), path.join(root, dir), { recursive: true });
    }
    fs.mkdirSync(path.join(root, 'assets', 'station'), { recursive: true });
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'guide.md'), HEAD + region('route', '') + '\n');
    docs.write(root, docs.PRESETS.flat);
    const node = (script, ...args) => {
        try {
            return execFileSync(process.execPath, [path.join(root, 'scripts', script), ...args], { cwd: root, encoding: 'utf8' });
        } catch (e) {
            return String(e.stdout || '');
        }
    };
    const STALE = /flow region docs\/guide\.md:\d+ route is stale — run node scripts\/flows\.js gen docs\/guide\.md/;

    assert.match(node('flows.js', 'gen', '--root', root, 'docs/guide.md'), /flows: docs\/guide\.md 1 region\(s\) written/);
    assert.doesNotMatch(node('docs-audit.js', '--root', root), STALE);

    const stages = path.join(root, 'lib', 'stages.js');
    const before = fs.readFileSync(stages, 'utf8');
    const SPIKE = "route: ['survey', 'build'],";
    assert.ok(before.includes(SPIKE), 'the copy of lib/stages.js no longer spells the spike route this way');
    fs.writeFileSync(stages, before.replace(SPIKE, "route: ['survey', 'design', 'build'],"));
    assert.match(node('docs-audit.js', '--root', root), STALE);

    node('flows.js', 'gen', '--root', root, 'docs/guide.md');
    assert.doesNotMatch(node('docs-audit.js', '--root', root), STALE);
});
```

3. Run it and watch it fail：

```
node --test tests/docs-audit-flows.test.js
```

預期 `r.flows` 是 `undefined`、`audit.staleFlows is not a function`，複本測試的第二個 `assert.match` 不中。

4. Write the minimal implementation. In `scripts/docs-audit.js`, beside the other requires after `const { resolveRoot } = require('../lib/registry.js');`, add:

```js
const flows = require('../lib/flows.js');
```

5. In `scripts/docs-audit.js`, directly after `diagramsIn` (the function that ends before `// --- reading in batches`), add:

```js
// --- generated flow regions --------------------------------------------------

// A region between a `flow:<name>` opening comment and its `/flow` closer is
// lib/flows.js's output, pasted into the page by `scripts/flows.js gen`. It is
// checked by drawing it again rather than by reading it: whatever it says, the
// only question is whether it is what the code draws today. `hand` marks a
// diagram somebody drew and keeps, and is never compared. A name lib/flows.js
// does not draw is said as such — running gen would not fix it.
function staleFlows(text) {
    const have = flows.regionsIn(text || '');
    if (!have.some((r) => r.name !== 'hand')) return [];
    const unknown = have.filter((r) => r.name !== 'hand' && !flows.FLOW_NAMES.includes(r.name));
    if (unknown.length) return unknown.map((r) => ({ line: r.line, name: r.name, unknown: true }));
    const want = flows.regionsIn(flows.renderRegions(text));
    const out = [];
    have.forEach((r, i) => {
        if (r.name === 'hand') return;
        if (!want[i] || want[i].body !== r.body) out.push({ line: r.line, name: r.name, unknown: false });
    });
    return out;
}

// The lines a generated region covers, opening comment to closer. A fence in
// there names what plugin.json registers, not what a directory holds, so the
// inventory check leaves it to `staleFlows`.
function generatedSpans(text) {
    return flows.regionsIn(text || '').filter((r) => r.name !== 'hand')
        .map((r) => ({ from: r.line, to: r.line + String(r.body).split(/\r?\n/).length + 1 }));
}
```

6. In `scripts/docs-audit.js`, in `sweep`'s section 7, replace the loop head

```js
    for (const rel of markdown) {
        if (!current(rel)) continue;
        for (const graph of diagramsIn(bodies.get(rel))) {
```

with this, in `scripts/docs-audit.js`:

```js
    for (const rel of markdown) {
        if (!current(rel)) continue;
        const spans = generatedSpans(bodies.get(rel));
        for (const graph of diagramsIn(bodies.get(rel))) {
            if (spans.some((s) => graph.line > s.from && graph.line < s.to)) continue;
```

7. In `scripts/docs-audit.js`, in `sweep`, right after `diagrams.sort((a, b) => b.missing.length - a.missing.length);`, add:

```js

    // 7b. Generated flow regions that no longer match what lib/flows.js draws.
    // Current reference pages only, as above: a plan or a record quoting a
    // region is quoting what it was on that day.
    const flowRegions = [];
    for (const rel of markdown) {
        if (!current(rel)) continue;
        for (const s of staleFlows(bodies.get(rel))) flowRegions.push({ file: rel, ...s });
    }
```

and in the `return { ... }` of `sweep`, change `drift, overlaps, pool, landed, index, orphans, uncovered, diagrams,` to `drift, overlaps, pool, landed, index, orphans, uncovered, diagrams, flows: flowRegions,`.

8. In `scripts/docs-audit.js`, in `report`, directly after the `lines.push(...section(plural(r.diagrams.length, ...` statement (before the `uncovered` section, so `said` counts it), add:

```js

    const stale = r.flows || [];
    lines.push(...section(plural(stale.length, 'generated flow region has', 'generated flow regions have')
        + ' drifted from lib/flows.js:',
    stale.map((f) => 'flow region ' + f.file + ':' + f.line + ' ' + f.name + (f.unknown
        ? ' is not one of ' + flows.FLOW_NAMES.join(', ')
        : ' is stale — run node scripts/flows.js gen ' + f.file))));
```

and change the footer line `lines.push('Drift, landed plans, a broken index and a diagram behind its directory are');` to these two lines in `scripts/docs-audit.js`:

```js
    lines.push('Drift, landed plans, a broken index, a diagram behind its directory and a');
    lines.push('stale flow region are');
```

9. In `scripts/docs-audit.js`, in `defects`, change `+ r.diagrams.length` to `+ r.diagrams.length + (r.flows || []).length`, add `staleFlows` to `module.exports`, and add `a stale flow region` to the comment above `defects` listing what makes the run fail.

10. Run it and watch it pass：

```
node --test tests/docs-audit-flows.test.js
node --test tests/docs-audit.test.js
```

兩支都要 0 failures；後者是既有測試，確認 `report` 的 quiet 判斷沒被新段落打破。

11. In `docs/90-agent/reference/station.md`, at the end of the paragraph that begins "A ```mermaid fence in a doc, or in a gate report's rest", append (one space before it, same paragraph):

```md
A fence inside a generated region of a doc — opened by a `flow:<name>` comment and closed by a `/flow` comment, its source written by `node scripts/flows.js gen <page>` from `lib/flows.js` — is drawn the same way; `scripts/docs-audit.js` names a region whose source no longer matches what `lib/flows.js` draws, and leaves a `flow:hand` region, a diagram somebody drew, alone.
```

12. In `docs/03-decisions/2026-10-26-station-mermaid-pele.md`, after the `## 放棄了什麼` list, add:

```md

## 後續（2026-11-12）

- 文件裡的 mermaid 分成兩種。由 `lib/flows.js` 從程式資料生成的四張（`route`、`hooks`、`agents`、`gate`），以 `flow:<name>` 註解開頭、`/flow` 註解收尾的區塊嵌在頁面原位，內容由 `node scripts/flows.js gen <page>` 寫入；手畫的概念圖以 `flow:hand` 區塊包住保留。station 照這一頁的決定畫兩種圖，不分彼此。
- `scripts/docs-audit.js` 重新生成後與生成區比對，不一致即 defect，訊息附上修正指令；手畫區不比對。
- `judgements/` 與 `records/` 底下的 mermaid 是當天的紀錄，不加標記、不重生成。
```

13. Commit：

```
git add tests/docs-audit-flows.test.js scripts/docs-audit.js docs/90-agent/reference/station.md docs/03-decisions/2026-10-26-station-mermaid-pele.md
git commit -m "feat: docs-audit reports stale generated flow regions"
```

## Task 2: 三頁的手畫圖標記與生成區

**Files:**
- Modify: `docs/02-architecture/pipeline.md:1-940` — hook 順序圖換成 `hooks` 生成區；新增 `route`、`agents`、`gate` 生成區；其餘 9 個圖包 `flow:hand`；`last_verified` 改 2026-11-12
- Modify: `docs/01-guide/design.md:1-290` — 8 個圖包 `flow:hand`；`last_verified` 改 2026-11-12
- Modify: `docs/02-architecture/layout.md:1-100` — 1 個圖包 `flow:hand`；`last_verified` 改 2026-11-12
- Read: `scripts/flows.js` — `gen`、`check` 兩個子指令與它們印的行，不改
- Read: `lib/flows.js` — `regionsIn`，不改
- Read: `scripts/docs-audit.js` — Task 1 的 `staleFlows` 與 defect 行，不改
- Read: `scripts/docs-check.js` — step 9 跑它查斷連結，不改
- Read: `assets/station/flows.json` — 不 stage，屬 I 組；step 8 的 `gen` 若改寫它就還原
- Test: `tests/docs-audit-flows.test.js`

**Interfaces:**
- Consumes: Task 1 的 `staleFlows(text) → [{ line, name, unknown }]`；`lib/flows.js` 的 `regionsIn(text) → [{ name, line, body }]`；`node scripts/flows.js gen <page>...`（每頁印 `flows: <page> <n> region(s) written`）與 `node scripts/flows.js check <page>...`（一致時印 `flows: <n> region(s) current`）（共用介面表）。
- Produces: none — 三頁的內容就是交付。

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test. In `tests/docs-audit-flows.test.js`, append at the end of the file:

```js

test('the three architecture pages: every mermaid fence sits in a flow region, none is stale', () => {
    const pages = ['docs/02-architecture/pipeline.md', 'docs/02-architecture/layout.md', 'docs/01-guide/design.md'];
    const isFence = (l) => /^ {0,3}```+\s*mermaid\b/i.test(l);
    let hand = 0;
    let generated = 0;
    for (const rel of pages) {
        const text = fs.readFileSync(path.join(REPO, ...rel.split('/')), 'utf8');
        const regions = flows.regionsIn(text);
        const fences = text.split(/\r?\n/).filter(isFence).length;
        const inside = regions.reduce((n, r) => n + String(r.body).split(/\r?\n/).filter(isFence).length, 0);
        assert.equal(inside, fences, rel + ' has a mermaid fence outside every flow region');
        assert.deepEqual(audit.staleFlows(text), [], rel);
        for (const r of regions) if (r.name === 'hand') hand++; else generated++;
    }
    assert.equal(hand, 18, '19 drawn diagrams: one replaced by the hooks region, 18 kept as hand');
    assert.equal(generated, 4, 'route, hooks, agents and gate, once each');
});
```

2. Run it and watch it fail：

```
node --test tests/docs-audit-flows.test.js
```

預期新測試在 `has a mermaid fence outside every flow region` 失敗，前七條仍通過。

3. Write the hand wrappers. 每個手畫圖的開頭圍欄上一行加 `<!-- flow:hand -->`，收尾圍欄下一行加 `<!-- /flow -->`，圍欄與內容一字不改。以 pipeline.md「Inside each stage」底下的 survey 圖為例，改完是：

In `docs/02-architecture/pipeline.md`, under `### survey`, the drawn diagram becomes:

````md
<!-- flow:hand -->
```mermaid
flowchart TD
    A["<b>1 · locate</b><br/>orient<br/>root, git state, is this a worktree"]
```
<!-- /flow -->
````

（中間的節點行原樣保留，上面只示意頭尾。）照這個形狀包住下列 18 個，以標題定位，不以行號：

- `docs/02-architecture/pipeline.md`：`# Stages, and the route through them` 底下那張整條路線圖（`flowchart TB`，`U([/fankeel]) --> INIT` 開頭）；`### survey`、`### design`、`### plan`、`### build`、`### verify`、`### audit`、`### land` 各一張；`### build` 底下第二張（`Q{"something blocks the loop"}` 開頭）。共 9 個。
- `docs/01-guide/design.md`：`## 0. INIT`、`## 1. SURVEY`、`## 2. DESIGN`、`## 3. PLAN`、`## 4. BUILD`、`## 5. VERIFY`、`## 6. AUDIT`、`## 7. LAND` 各一張。共 8 個。
- `docs/02-architecture/layout.md`：`## What lives where` 底下那一張（`%%{init: ...}%%` 開頭）。共 1 個。

4. Write the hooks replacement. In `docs/02-architecture/pipeline.md`, replace the sentence that begins "The hooks do not belong to one stage." and the `flowchart LR` fence under it (`SS["SessionStart<br/>carry.js ...` through `ST --> SE[...]`) with:

```md
The hooks do not belong to one stage. They fire on Claude Code's own events, in the order `.claude-plugin/plugin.json` registers them, around every stage above. The diagram is drawn by `lib/flows.js` from that file and written here by `node scripts/flows.js gen docs/02-architecture/pipeline.md`; `scripts/docs-audit.js` reports it once it no longer matches.

<!-- flow:hooks -->
<!-- /flow -->
```

5. Write the route region. In `docs/02-architecture/pipeline.md`, under `### Three classes, three routes`, directly after the three-row `| Class | Route | What it means |` table and before the `node <plugin>/scripts/task.js start` command fence, add:

```md

The same three routes, drawn from `CLASSES` and `FULL_ROUTE` in `lib/stages.js`:

<!-- flow:route -->
<!-- /flow -->
```

6. Write the agents and gate regions. In `docs/02-architecture/pipeline.md`, under `## Inside each stage`, replace the paragraph that begins "Every one of them ends at the same gate" with:

```md
Which agents each stage dispatches, drawn from `agents/*.md` and the stage rules:

<!-- flow:agents -->
<!-- /flow -->

Every one of them ends at the same gate, so the gate is described once, in
[concepts.md](../01-guide/concepts.md), and left off all seven here. What the
gate checks before it opens is drawn from `gateErrors` in `lib/stagegate.js`:

<!-- flow:gate -->
<!-- /flow -->
```

7. 三頁 frontmatter 的 `last_verified` 都改 `2026-11-12`。說明句裡不寫出完整的標記註解（見 Risks）。

8. 填入生成區：

```
node scripts/flows.js gen docs/02-architecture/pipeline.md docs/02-architecture/layout.md docs/01-guide/design.md
node scripts/flows.js check docs/02-architecture/pipeline.md docs/02-architecture/layout.md docs/01-guide/design.md
git diff --quiet assets/station/flows.json || git restore assets/station/flows.json
git diff --quiet assets/station/flows.json
```

`gen` 每頁印一行 `flows: <page> <n> region(s) written`；`check` 印 `flows: <n> region(s) current` 且 exit 0。`assets/station/flows.json` 屬 I 組：`gen` 若改寫了它，第三行把它還原成已提交的版本，最後一行 exit 0 表示它與 HEAD 一致；它不進 step 10 的 `git add`（見 Risks）。

9. Run it and watch it pass：

```
node --test tests/docs-audit-flows.test.js
node scripts/docs-audit.js
node scripts/docs-check.js
```

測試 0 failures；docs-audit 的輸出不含 `flow region` 也不含這三頁的 `diagram lists a directory` 列；docs-check 沒有新的斷連結。

10. Commit：

```
git add tests/docs-audit-flows.test.js docs/02-architecture/pipeline.md docs/02-architecture/layout.md docs/01-guide/design.md
git commit -m "docs: mark drawn diagrams hand, add generated flows"
```

## Coverage

| promise | task |
|---|---|
| 現有 19 個手畫 mermaid：能由上面四張取代的換掉，概念圖加 `<!-- flow:hand -->` 標記保留。 | Task 2（1 個換成 `hooks` 生成區、18 個標 hand；`judgements/`、`records/` 的 5 個不動，理由見開頭盤點） |
| 防漂移：scripts/docs-audit.js 在 diagramsIn（:376）旁加一項：重生成後與標記區比對，不一致即 defect。 | Task 1 |
| 測試：改 `CLASSES` 的一個 route 後 docs-audit 報 defect，`flows.js gen` 後轉綠；四張圖各有一條快照測試。 | Task 1（docs-audit 一項，在暫存複本裡改 `CLASSES`）；四張快照屬 I 組 |
