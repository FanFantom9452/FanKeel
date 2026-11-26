---
status: design-intent
task: task-20261126T160536
date: 2026-11-27
---

# gate 關卡圖自動生成 Implementation Plan（C 組）

**Goal:** 本 session 當前 stage 的報告每次寫入，就在任務的 build 目錄重畫 `gate.board`（plan 拆解樹、verify／design／ask 流程圖、build／audit 變更分區），gate 頁優先顯示它。
**Architecture:** 新檔 `lib/gateboard.js` 從報告文字組出 chartroom 1 的 `.board` 文字：plan 讀報告點名的 index（A 組的 `parseIndex`）與各組 plan 的 `## Task N:`（`lib/plantasks.js` 的 `parseTasks`），流程圖整個交給 D 組的 `flowBoard`，變更分區讀報告開頭的檔案列與 `done:`／`deferred:` 行。`hooks/gate-write.js` 在寫入的檔就是當前 stage 的 handoff 檔時呼叫 `write()`，不論是不是 stage agent 寫的；GatePage 選板時先找名為 `gate` 的。
**Tech Stack:** Node ≥ 22.13（package.json `engines`），CommonJS、`node:test`；station-ui 為 React + Vite（`vite build` 打成 IIFE 寫進 `assets/station-v2/`，vite.config.ts:14 `OUT`）。
**Spec:** [2026-11-27-gate-diagram-fix-design.md](2026-11-27-gate-diagram-fix-design.md)
**Planned at:** b72c389e0

## Global Constraints

- 不加任何相依套件：package.json 沒有 `dependencies`，`"private": true`；station-ui 只用它 lockfile 裡已有的。
- lib/ 與 hooks/ 檔頭 `'use strict';`、CommonJS、4 格縮排；tests/ 2 格縮排（tests/gate-write.test.js）；暫存目錄一律從 `tests/tmp.js` 拿。
- hooks 的兩條規則（hooks/gate-write.js:18-21）：每條路都 exit 0；與本 session 無關的寫入不花成本——所以 `lib/gateboard.js` 只在路徑比對成功後才 `require`。
- 板名必須過 `NAME = /^[0-9A-Za-z._-]+$/`（lib/board.js:19），檔名 `gate.board`；`listBoards` 依名字排序（lib/board.js:43），所以 GatePage 不能靠順序找 `gate`。
- `.board` 每行一筆 JSON，第一行 header；node 欄位只有 lib/chartroom/core/fields.js:38-62 列的那些（`in`、`label`、`shape`、`frame`、`detail`、`stroke`、`color`、`strokeWidth`…），多的欄位 `checkBoard` 報 `unknown-key`（lib/board.js:197-201）。不寫 `x`/`y`/`w`/`h`（lib/chartroom/README.md:23）。
- 板子放在任務的 build 目錄：station 從 `handoff.dirFor(root, data)` 讀 `listBoards`（lib/station.js:721-729），handoff 檔就在同一目錄（lib/handoff.js:155 `dir + '/' + stage …`），所以用 `path.dirname(handoffPath(...))`。
- `assets/station-v2/` 是 vite build 的產物、commit 進 repo（vite.config.ts:2）：改 GatePage.tsx 必須重 build 並一起 commit。
- 跨組名字只用 index `## 共用介面` 列的：`parseIndex`（A，含 `name`、`dependsOn`、`buildOrder`）、`flowBoard`（D）、`NAME`／`listBoards`（lib/board.js 現有）。
- 實作者只跑自己的測試檔 `node --test tests/gateboard.test.js`；全套由 parent 跑。

## Risks

- A 組的 `buildOrder` 對 `B last.` 這種寫法讀成什麼 — Task 1 — 先跑 `node -e "console.log(JSON.stringify(require('./lib/planindex.js').parseIndex(require('fs').readFileSync('docs/90-agent/plans/2026-11-27-gate-diagram-fix-index.md','utf8')).buildOrder))"`，應印 `[["A","B","D"],["C"]]`；不是就照共用介面的形狀回報 A 組，不在這裡改 planindex。
- 設計說「那組等的別組，用虛線框放進來」，但 chartroom 的 node 沒有 `dash` 欄（fields.js:38-62 只有 edge 有）— Task 1 — 畫成灰框節點（`stroke:'#94a3b8'`）加一條虛線 edge 連到該組第一個 task；`checkBoard` 0 錯、0 個 `unknown-key` 才算過。
- `detail` 指到排在後面才出現的 view、frame 裡沒有子節點時 chartroom 驗不驗得過 — Task 1 — 測試直接對產出跑 `checkBoard`，空 frame 一律放一個「沒有」節點。
- 真實 task-20261126T085711 的 plan index 已被同名新任務覆蓋（設計 §1 的問題），plan.md 點名的 index 不存在 — Task 1 — 真實資料只用於 build.md、verify.md；plan 用測試自建的 index，並另驗 index 不存在時 `boardFor` 回 `null`。
- gate-write.js 原本只處理有 inflight mark 的寫入；plan 站常是 session 自己寫 plan.md — Task 2 — 畫圖放在 `ownMark` 檢查之前，測試用沒有 `agent_id` 的 payload。
- 總覽標籤若是單行長句（`name：N 個 task（mark）`），每排 4 個仍約 880px，超過 760（B 組 notes 第 2 條）— Task 1 — 標籤兩行：第一行 `name`，第二行 `N 個 task・先做／等 X／最後`，照 B 的 tests/fixtures/plan-11-groups.board；另加 11 組總覽經 `renderBoard` 寬 ≤ 760 的測試。這個測試靠 B 組的每排 4 個折行，所以本組除了 A、D 也依賴 B，B 未 land 前它會失敗（寬度破千）。B land 後仍超過時，先看總覽多出的 `legend` 文字節點是否多佔一格，回報 parent，不改 B 的 layout。
- worktree 裡沒有 `station-ui/node_modules`（2026-11-27 查過不存在）— Task 3 — 先查 `station-ui/node_modules/.bin/vite`，沒有就 `npm --prefix station-ui ci`（照 lockfile，不加套件）。

## Task 1: lib/gateboard.js 從報告畫出三種關卡圖

**Files:**
- Modify: `lib/gateboard.js` — 新檔：`write`、`boardFor`、plan／流程／變更分區三種板子
- Read: `lib/planindex.js` — `parseIndex`（A 組擴充後的 `name`、`dependsOn`、`buildOrder`）與 `isIndex`
- Read: `lib/plantasks.js` — `parseTasks`：`## Task N:` 與 `**Dispatch:**` 的第一個字
- Read: `lib/gateflow.js` — D 組的 `flowBoard`
- Read: `lib/board.js` — 測試用的 `checkBoard`
- Read: `docs/90-agent/records/task-20261126T085711/build.md` — 真實 build 報告
- Read: `docs/90-agent/records/task-20261126T085711/verify.md` — 真實 verify 報告
- Read: `docs/90-agent/records/task-20261126T085711/plan.md` — 真實 plan 報告（index 已不在磁碟上的情況）
- Test: `tests/gateboard.test.js`

**Interfaces:**
- Consumes: `parseIndex`, `isIndex`, `parseTasks`, `flowBoard`, `checkBoard`
- Produces: `write(taskDir: string, stage: string, report: string, opts?: { prev?: string|null, root?: string }) → string|null`（寫出的檔路徑，或沒畫時 `null` 並刪掉舊的 `gate.board`）、`boardFor(taskDir, stage, report, opts) → string|null`、`FILE = 'gate.board'`、`ZONE_CAP = 8`

**Dispatch:** implementer, opus — 程式與測試都在 plan 裡，轉寫加跑測試。

1. Write the failing test. 在 `tests/gateboard.test.js` 寫：

```js
'use strict';

// lib/gateboard.js: the board above the report on the gate page, drawn from
// the stage's own report (design 2026-11-27-gate-diagram-fix §4).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const tmp = require('./tmp.js');
const gateboard = require('../lib/gateboard.js');
const { checkBoard, renderBoard } = require('../lib/board.js');
const { flowBoard } = require('../lib/gateflow.js');

const ROOT = path.join(__dirname, '..');
const REC = path.join(ROOT, 'docs', '90-agent', 'records', 'task-20261126T085711');
const rec = (name) => fs.readFileSync(path.join(REC, name), 'utf8');
const recsOf = (text) => text.trim().split('\n').map((l) => JSON.parse(l));
const bad = async (text) => (await checkBoard(text)).problems.filter((p) => p.level === 'error' || p.code === 'unknown-key');
const ORANGE = '#c2410c';

// An index of four groups and their plans, under <root>/docs/plans.
function planRoot() {
  const root = tmp('fankeel-gateboard-');
  const dir = path.join(root, 'docs', 'plans');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'x-index.md'), [
    '# 推播 Implementation Plan — index', '',
    '**Spec:** [d.md](d.md)', '',
    '## 共用介面', '',
    '| 名字 | 產出組 | 使用組 | 精確形狀 |',
    '|---|---|---|---|',
    '| `send(x) → y` | E1 | E2 | lib/a.js |', '',
    '## Groups', '',
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
    '|---|---|---|---|---|---|---|',
    '| A 發版 | [x-a.md](x-a.md) | §1 | `docs/a.md` | 50 | none | none |',
    '| E1 Web Push 程式庫 | [x-e1.md](x-e1.md) | §2 | `lib/a.js` | 300 | `send` | none |',
    '| E2 站台推播 | [x-e2.md](x-e2.md) | §3 | `lib/b.js` | 200 | none | E1 |',
    '| B 補拍畫面 | [x-b.md](x-b.md) | §4 | `docs/b.md` | 40 | none | none |', '',
    'build order: A, E1 at once; then E2; B last.', '',
  ].join('\n'));
  const task = (n, name, dispatch) => ['## Task ' + n + ': ' + name, '', '**Files:**', '- Modify: `lib/a.js`', '', '**Dispatch:** ' + dispatch, ''].join('\n');
  fs.writeFileSync(path.join(dir, 'x-a.md'), '# A\n\n' + task(1, 'Ship', 'in-session — x') + task(2, 'User restarts', 'user — 重開'));
  fs.writeFileSync(path.join(dir, 'x-e1.md'), '# E1\n\n' + task(1, 'Library', 'implementer, sonnet') + task(2, 'Key', 'implementer, sonnet'));
  fs.writeFileSync(path.join(dir, 'x-e2.md'), '# E2\n\n' + task(1, 'Loop', 'implementer, sonnet'));
  fs.writeFileSync(path.join(dir, 'x-b.md'), '# B\n\n' + task(1, 'Shoot', 'in-session — x'));
  return root;
}
const PLAN_REPORT = 'docs/plans/x-index.md — 5 tasks in 4 groups\n';

// The 11 groups of task-20261126T085711, as in group B's
// tests/fixtures/plan-11-groups.board: [group, name, tasks, depends on, has a user task].
const ELEVEN = [
  ['A', 'A 發版', 2, 'none', true], ['B', 'B 補拍畫面', 2, 'none', false],
  ['C', 'C 擋整棵樹搜尋', 3, 'none', false], ['D', 'D 任務卡', 3, 'none', false],
  ['E1', 'E1 Web Push 程式庫', 2, 'none', false], ['E2', 'E2 站台推播', 2, 'E1', true],
  ['F', 'F 濃縮與規則', 3, 'none', false], ['G', 'G bench 外部模型', 2, 'E1', false],
  ['H', 'H 禁用表', 3, 'none', false], ['I', 'I 量測報告', 2, 'none', false],
  ['J', 'J 判決對照頁', 2, 'none', false],
];
function elevenRoot() {
  const root = tmp('fankeel-gateboard-');
  const dir = path.join(root, 'docs', 'plans');
  fs.mkdirSync(dir, { recursive: true });
  const file = (g) => 'y-' + g.toLowerCase() + '.md';
  fs.writeFileSync(path.join(dir, 'y-index.md'), [
    '# 十一組 Implementation Plan — index', '',
    '**Spec:** [d.md](d.md)', '',
    '## 共用介面', '',
    '| 名字 | 產出組 | 使用組 | 精確形狀 |',
    '|---|---|---|---|',
    '| `send(x) → y` | E1 | E2 | lib/e1.js |', '',
    '## Groups', '',
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
    '|---|---|---|---|---|---|---|',
    ...ELEVEN.map(([g, name, , dep]) => '| ' + name + ' | [' + file(g) + '](' + file(g) + ') | §1 | `lib/' + g.toLowerCase() + '.js` | 100 | none | ' + dep + ' |'), '',
    'build order: A, C, D, E1, F, H, I, J at once; then E2, G; B last.', '',
  ].join('\n'));
  for (const [g, , n, , hands] of ELEVEN) {
    const tasks = Array.from({ length: n }, (_, i) => ['## Task ' + (i + 1) + ': Step ' + (i + 1), '', '**Files:**', '- Modify: `lib/a.js`', '', '**Dispatch:** ' + (hands && i === n - 1 ? 'user — 手' : 'implementer, sonnet'), ''].join('\n'));
    fs.writeFileSync(path.join(dir, file(g)), '# ' + g + '\n\n' + tasks.join(''));
  }
  return root;
}

test('plan gate: one node per group, its task count and order mark, edges along dependsOn', async () => {
  const root = planRoot();
  const text = gateboard.boardFor(null, 'plan', PLAN_REPORT, { root });
  const recs = recsOf(text);
  assert.equal(recs[0].root, 'plan');
  const top = recs.filter((r) => r.node && r.in === 'plan' && r.node.startsWith('g-'));
  assert.deepEqual(top.map((r) => r.label), [
    'A 發版\n2 個 task・先做 ●',
    'E1 Web Push 程式庫\n2 個 task・先做',
    'E2 站台推播\n1 個 task・等 E1',
    'B 補拍畫面\n1 個 task・最後',
  ]);
  assert.equal(top[0].stroke, ORANGE);
  assert.equal(top[1].stroke, undefined);
  assert.ok(recs.some((r) => r.node === 'legend' && r.label === '● 含你親手做的 task'));
  assert.ok(recs.some((r) => r.edge && r.in === 'plan' && r.from === 'g-E1' && r.to === 'g-E2'));
  assert.deepEqual(await bad(text), []);
});

test('plan gate: each group has a sub view of its tasks, and the group it waits on as a grey box', () => {
  const recs = recsOf(gateboard.boardFor(null, 'plan', PLAN_REPORT, { root: planRoot() }));
  const views = recs.filter((r) => r.view).map((r) => r.view);
  for (const g of recs.filter((r) => r.node && r.node.startsWith('g-'))) assert.ok(views.includes(g.detail), g.detail);
  assert.deepEqual(recs.filter((r) => r.in === 'v-E1' && r.node).map((r) => r.label), ['Task 1：Library', 'Task 2：Key']);
  const wait = recs.find((r) => r.in === 'v-E2' && r.node && r.node.startsWith('w-'));
  assert.equal(wait.label, '等 E1 Web Push 程式庫（別組）');
  assert.equal(wait.stroke, '#94a3b8');
  assert.ok(recs.some((r) => r.edge && r.in === 'v-E2' && r.from === wait.node && r.to === 't-E2-1' && r.dash === true));
  const user = recs.find((r) => r.node === 't-A-2');
  assert.equal(user.label, 'Task 2：User restarts ●');
  assert.equal(user.stroke, ORANGE);
});

// Needs group B (TB layers four to a row): before B lands this one fails.
test('plan gate: the 11-group overview renders at most 760 wide', async () => {
  const text = gateboard.boardFor(null, 'plan', 'docs/plans/y-index.md — 26 tasks in 11 groups\n', { root: elevenRoot() });
  const top = recsOf(text).filter((r) => r.node && r.in === 'plan' && r.node.startsWith('g-'));
  assert.equal(top.length, 11);
  assert.ok(top.every((r) => r.label.split('\n').length === 2));
  const svg = await renderBoard(text);
  const m = /viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/.exec(svg);
  assert.ok(m, 'the svg has a viewBox');
  assert.ok(Number(m[1]) <= 760, 'width ' + m[1]);
  assert.deepEqual(await bad(text), []);
});

test('plan gate: an index the report names but that is not on disk draws nothing', () => {
  assert.equal(gateboard.boardFor(null, 'plan', rec('plan.md'), { root: ROOT }), null);
});

test('build gate: the real build.md splits into 程式, 文件與報告 and 沒做或留給 land, eight rows a zone', async () => {
  const text = gateboard.boardFor(null, 'build', rec('build.md'));
  const recs = recsOf(text);
  const inFrame = (id) => recs.filter((r) => r.frame === id);
  assert.deepEqual(recs.filter((r) => r.shape === 'frame').map((r) => r.node), ['code', 'docs', 'left']);
  const code = inFrame('code');
  assert.equal(code.length, gateboard.ZONE_CAP + 1);
  assert.equal(code[0].label, '～ lib/guard.js（C 組）');
  assert.equal(code.at(-1).label, '另 17 條');
  assert.ok(code.slice(0, -1).every((r) => r.stroke === ORANGE && r.strokeWidth === 3));
  assert.ok(code.every((r) => !r.label.includes('docs/')));
  assert.deepEqual(inFrame('docs').map((r) => r.label), ['～ docs/90-agent/reference/task-card.md（D 組）', '～ docs/90-agent/reports/（A、B、I 組）']);
  const left = inFrame('left');
  assert.equal(left.length, 2);
  assert.match(left[0].label, /^沒做的兩個是使用者自己的手/);
  assert.match(left[1].label, /^docs\/README\.md — /);
  assert.ok(left.every((r) => r.stroke === undefined));
  assert.deepEqual(await bad(text), []);
});

test('audit gate draws the same zones; a zone with no row says 沒有', () => {
  const recs = recsOf(gateboard.boardFor(null, 'audit', '# r\n\n- lib/a.js（A 組）— x\n\ndone: 3 of 3\n'));
  assert.deepEqual(recs.filter((r) => r.frame === 'code').map((r) => r.label), ['～ lib/a.js（A 組）']);
  assert.deepEqual(recs.filter((r) => r.frame === 'docs').map((r) => r.label), ['沒有']);
  assert.deepEqual(recs.filter((r) => r.frame === 'left').map((r) => r.label), ['沒有']);
});

test('verify gate: the real verify.md goes to flowBoard with the stage before it', () => {
  const report = rec('verify.md');
  const gate = JSON.parse(/```json gate\r?\n([\s\S]*?)\r?\n```/.exec(report)[1]);
  const q = gate.questions[0];
  const text = gateboard.boardFor(null, 'verify', report, { prev: 'build' });
  assert.equal(text, flowBoard({ stage: 'verify', prev: 'build', question: q.question, short: undefined, options: q.options.map((o) => ({ label: o.label })) }));
  assert.match(text, /"render":"mermaid"/);
});

test('design and ask gates pass a question\'s short through', () => {
  const report = '# r\n\n```json gate\n' + JSON.stringify({ questions: [{ question: 'Design -> Plan | p : t，進 plan 嗎？', short: '進 plan？', options: [{ label: 'Go to Plan' }, { label: '暫停' }] }] }) + '\n```\n';
  for (const stage of ['design', 'ask']) {
    assert.equal(gateboard.boardFor(null, stage, report, { prev: null }),
      flowBoard({ stage, prev: null, question: 'Design -> Plan | p : t，進 plan 嗎？', short: '進 plan？', options: [{ label: 'Go to Plan' }, { label: '暫停' }] }));
  }
});

test('write puts gate.board in the task directory, and a stage with no board removes the old one', () => {
  const dir = path.join(tmp('fankeel-gateboard-'), '.fankeel', 'build', 'task-20261127T000000');
  const file = gateboard.write(dir, 'build', rec('build.md'));
  assert.equal(file, path.join(dir, gateboard.FILE));
  assert.equal(fs.readFileSync(file, 'utf8'), gateboard.boardFor(dir, 'build', rec('build.md')));
  assert.equal(gateboard.write(dir, 'survey', '# survey\n'), null);
  assert.equal(fs.existsSync(file), false);
  assert.equal(gateboard.write(dir, 'land', '# land\n'), null);
});
```

2. Run it and watch it fail.

```
node --test tests/gateboard.test.js
```

預期：`Cannot find module '../lib/gateboard.js'`。

3. Write the minimal implementation. 建 `lib/gateboard.js`：

```js
'use strict';

// The board above the report on the gate page (design
// docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md §4). Every time
// the session's current-stage report is written, hooks/gate-write.js calls
// write(), and `gate.board` beside the report is drawn again from it:
//
//   plan                  the index the report names, one node per group
//   verify, design, ask   where each option goes — lib/gateflow.js flowBoard
//   build, audit          what changed: code, docs, and what was left
//
// Any other stage draws none, and the old gate.board is removed so the gate
// page does not show the last stage's picture under this stage's question.

const fs = require('node:fs');
const path = require('node:path');
const { parseIndex, isIndex } = require('./planindex.js');
const { parseTasks } = require('./plantasks.js');
const { flowBoard } = require('./gateflow.js');

const FILE = 'gate.board';
const ORANGE = '#c2410c';
const GREY = '#94a3b8';
// Rows a zone shows before the rest fold into one 「另 N 條」 node.
const ZONE_CAP = 8;
const LABEL_CAP = 40;
const FLOW = new Set(['verify', 'design', 'ask']);
const CHANGE = new Set(['build', 'audit']);
const BLOCK = /```json gate\r?\n([\s\S]*?)\r?\n```/g;

const J = (o) => JSON.stringify(o);
const clip = (s, n) => {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    const cap = n || LABEL_CAP;
    return t.length > cap ? t.slice(0, cap - 1) + '…' : t;
};
const readText = (file) => {
    try { return fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
};
const idOf = (s) => String(s).replace(/[^0-9A-Za-z_-]/g, '_');
const titleOf = (text) => ((/^#\s+(.+)$/m.exec(String(text || '')) || [])[1] || '').trim();

// The last `json gate` block, parsed, or null.
function gateOf(report) {
    let last = null;
    for (const m of String(report || '').matchAll(BLOCK)) last = m[1];
    if (last === null) return null;
    try { return JSON.parse(last); } catch (e) { return null; }
}

// ---- plan

// The first `-index.md` path the report names, relative to the checkout
// root; else its first `.md` path, read as a plan of one group.
function planFileOf(report) {
    const text = String(report || '');
    const index = /(?:^|[\s`(])((?:[\w.-]+\/)+[\w.-]+-index\.md)/m.exec(text);
    if (index) return index[1];
    const any = /(?:^|[\s`(])((?:[\w.-]+\/)+[\w.-]+\.md)/m.exec(text);
    return any ? any[1] : null;
}

function groupsOf(root, rel) {
    const file = path.resolve(root, rel);
    const text = readText(file);
    if (text === null) return null;
    const title = titleOf(text).replace(/\s*Implementation Plan.*$/, '');
    if (!isIndex(text)) {
        const tasks = parseTasks(text);
        if (!tasks.length) return null;
        return { title, groups: [{ group: 'P', name: title || path.basename(rel, '.md'), dependsOn: [], tasks }], buildOrder: [] };
    }
    const idx = parseIndex(text);
    const dir = path.dirname(file);
    const groups = idx.groups.map((g) => {
        const plan = g.plan ? readText(path.resolve(dir, g.plan)) : null;
        return { group: g.group, name: g.name || g.group, dependsOn: g.dependsOn || [], tasks: plan === null ? [] : parseTasks(plan) };
    });
    return { title, groups, buildOrder: idx.buildOrder || [] };
}

// The overview label is two lines — `name`, then `N 個 task・mark` — so four
// to a row fit 760px (group B's notes, item 2).
// 「等 X」 for a group with dependsOn, 「先做」 for one with none in the
// first batch, 「最後」 for one in the last of two or more batches.
function orderOf(g, buildOrder) {
    const marks = [];
    if (g.dependsOn.length) marks.push('等 ' + g.dependsOn.join('、'));
    else if (buildOrder.length && buildOrder[0].includes(g.group)) marks.push('先做');
    if (buildOrder.length > 1 && buildOrder[buildOrder.length - 1].includes(g.group)) marks.push('最後');
    return marks.join(' · ');
}

const handsOf = (t) => t.dispatch === 'user';

function planBoard(plan) {
    const { groups, buildOrder } = plan;
    const total = groups.reduce((n, g) => n + g.tasks.length, 0);
    const L = [
        J({ chartroom: 1, title: clip('plan 關卡：' + (plan.title ? plan.title + '，' : '') + groups.length + ' 組 ' + total + ' 個 task', 60), root: 'plan' }),
        J({ view: 'plan', title: '拆成哪幾組、誰等誰', dir: 'TB' }),
    ];
    const known = new Set(groups.map((g) => g.group));
    let hands = false;
    for (const g of groups) {
        const mark = orderOf(g, buildOrder);
        const mine = g.tasks.some(handsOf);
        hands = hands || mine;
        const node = { node: 'g-' + idOf(g.group), in: 'plan', label: clip(g.name, 24) + '\n' + g.tasks.length + ' 個 task' + (mark ? '・' + mark : '') + (mine ? ' ●' : ''), detail: 'v-' + idOf(g.group) };
        if (mine) node.stroke = ORANGE;
        L.push(J(node));
    }
    for (const g of groups) {
        for (const dep of g.dependsOn) {
            if (known.has(dep)) L.push(J({ edge: 'd-' + idOf(dep) + '-' + idOf(g.group), in: 'plan', from: 'g-' + idOf(dep), to: 'g-' + idOf(g.group) }));
        }
    }
    if (hands) L.push(J({ node: 'legend', in: 'plan', shape: 'text', label: '● 含你親手做的 task', color: ORANGE }));
    for (const g of groups) {
        const id = idOf(g.group);
        const view = 'v-' + id;
        L.push(J({ view, title: clip(g.name, 48), dir: 'TB' }));
        for (const t of g.tasks) {
            const n = { node: 't-' + id + '-' + t.n, in: view, label: clip('Task ' + t.n + '：' + t.name, 48) + (handsOf(t) ? ' ●' : '') };
            if (handsOf(t)) n.stroke = ORANGE;
            L.push(J(n));
        }
        for (const dep of g.dependsOn) {
            const other = groups.find((o) => o.group === dep);
            const wait = 'w-' + id + '-' + idOf(dep);
            L.push(J({ node: wait, in: view, label: clip('等 ' + (other ? other.name : dep) + '（別組）', 48), stroke: GREY }));
            if (g.tasks.length) L.push(J({ edge: wait + '-e', in: view, from: wait, to: 't-' + id + '-' + g.tasks[0].n, dash: true }));
        }
        if (!g.tasks.length && !g.dependsOn.length) L.push(J({ node: 't-' + id + '-none', in: view, label: 'plan 檔沒有 task' }));
    }
    return L.join('\n') + '\n';
}

// ---- build, audit

// The file rows at the head of the report: the `- ` bullets before its first
// other line, each split into its paths (`a、b（C 組）— what`).
function changeRows(report) {
    const rows = [];
    let started = false;
    for (const raw of String(report || '').split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) { if (started) break; continue; }
        if (/^#\s/.test(line) && !started) continue;
        if (!/^-\s/.test(line)) break;
        started = true;
        const head = line.replace(/^-\s+/, '').split(' — ')[0];
        const tag = (/（([^）]*組)）/.exec(head) || [])[1] || '';
        const paths = head.replace(/（[^）]*）/g, '').split(/[、,，]/)
            .map((p) => p.replace(/`/g, '').trim())
            .filter((p) => p && /[/.]/.test(p) && !/\s/.test(p));
        for (const p of paths) rows.push({ path: p, tag });
    }
    return rows;
}

// What was not done: the sentences of a short `done: N of M` line that say
// so (or a count when none does), and every `deferred:` line.
function leftRows(report) {
    const out = [];
    for (const raw of String(report || '').split(/\r?\n/)) {
        const line = raw.trim();
        const d = /^done:\s*(\d+)\s+of\s+(\d+)\s*(.*)$/.exec(line);
        if (d && Number(d[1]) < Number(d[2])) {
            const said = d[3].split(/[。；;]\s*/).filter((s) => /沒做|未做|not done/i.test(s));
            out.push(...(said.length ? said : [(Number(d[2]) - Number(d[1])) + ' 個 task 沒做完']));
        }
        const f = /^deferred:\s*(.+)$/.exec(line);
        if (f) out.push(f[1]);
    }
    return out;
}

function changeBoard(stage, report) {
    const rows = changeRows(report);
    const zones = [
        { id: 'code', label: '程式', rows: rows.filter((r) => !r.path.startsWith('docs/')).map((r) => '～ ' + r.path + (r.tag ? '（' + r.tag + '）' : '')), changed: true },
        { id: 'docs', label: '文件與報告', rows: rows.filter((r) => r.path.startsWith('docs/')).map((r) => '～ ' + r.path + (r.tag ? '（' + r.tag + '）' : '')), changed: true },
        { id: 'left', label: '沒做或留給 land', rows: leftRows(report), changed: false },
    ];
    const L = [
        J({ chartroom: 1, title: clip(stage + ' 關卡：' + (titleOf(report) || '動了哪裡'), 60), root: 'change' }),
        J({ view: 'change', title: '這次動了哪裡、哪裡沒動', dir: 'TB' }),
    ];
    for (const z of zones) {
        L.push(J({ node: z.id, in: 'change', shape: 'frame', label: z.label + '（' + z.rows.length + '）' }));
        z.rows.slice(0, ZONE_CAP).forEach((text, i) => {
            const n = { node: z.id + '-' + (i + 1), in: 'change', frame: z.id, label: clip(text) };
            if (z.changed) Object.assign(n, { stroke: ORANGE, strokeWidth: 3 });
            L.push(J(n));
        });
        if (z.rows.length > ZONE_CAP) L.push(J({ node: z.id + '-more', in: 'change', frame: z.id, label: '另 ' + (z.rows.length - ZONE_CAP) + ' 條' }));
        if (!z.rows.length) L.push(J({ node: z.id + '-none', in: 'change', frame: z.id, label: '沒有' }));
    }
    return L.join('\n') + '\n';
}

// ---- verify, design, ask

function flowOf(stage, report, prev) {
    const gate = gateOf(report);
    const q = gate && Array.isArray(gate.questions) ? gate.questions[0] : null;
    if (!q || !Array.isArray(q.options)) return null;
    return flowBoard({
        stage,
        prev: prev || null,
        question: String(q.question || ''),
        short: typeof q.short === 'string' ? q.short : undefined,
        options: q.options.map((o) => ({ label: String((o && o.label) || '') })),
    });
}

// The board text for this stage's report, or null when it draws none.
// `opts.root` is the checkout the plan paths are relative to; by default the
// directory three up from `<root>/.fankeel/build/task-<stamp>`.
function boardFor(taskDir, stage, report, opts) {
    const o = opts || {};
    if (stage === 'plan') {
        const root = o.root || (taskDir ? path.resolve(taskDir, '..', '..', '..') : null);
        const rel = planFileOf(report);
        const plan = root && rel ? groupsOf(root, rel) : null;
        return plan && plan.groups.length ? planBoard(plan) : null;
    }
    if (FLOW.has(stage)) return flowOf(stage, report, o.prev);
    if (CHANGE.has(stage)) return changeBoard(stage, report);
    return null;
}

function write(taskDir, stage, report, opts) {
    if (!taskDir) return null;
    const file = path.join(taskDir, FILE);
    const text = boardFor(taskDir, stage, report, opts);
    if (text === null) {
        fs.rmSync(file, { force: true });
        return null;
    }
    fs.mkdirSync(taskDir, { recursive: true });
    fs.writeFileSync(file, text);
    return file;
}

module.exports = { write, boardFor, FILE, ZONE_CAP };
```

4. Run it and watch it pass.

```
node --test tests/gateboard.test.js
```

預期 9 個 test：B 組 land 之後全過；B 未 land 時只有 `the 11-group overview renders at most 760 wide` 失敗（寬度破千），其餘 8 個過。`另 17 條`、`docs` 兩列不對時，先在 lib/gateboard.js 裡暫時 `console.error(changeRows(...))` 對 build.md:3-10 比對、比完刪掉，改的是切法，不改測試的真實資料。

5. Commit：`feat: lib/gateboard.js draws the gate board from the stage report`（`lib/gateboard.js`、`tests/gateboard.test.js`）。

## Task 2: gate-write.js 每次寫當前 stage 報告就重畫 gate.board

**Files:**
- Modify: `hooks/gate-write.js` — 比對路徑之後呼叫 `gateboard.write`，放在 `ownMark` 之前
- Read: `lib/handoff.js` — `handoffPath`（測試用來找報告路徑）
- Read: `tests/gate-write.test.js` — 照它的 `seed`／`run` 寫法
- Test: `tests/gateboard.test.js`

**Interfaces:**
- Consumes: `write`, `boardFor`, `FILE`
- Produces: none

**Dispatch:** implementer, opus — 程式與測試都在 plan 裡，轉寫加跑測試。

1. Write the failing test. 在 `tests/gateboard.test.js` 檔尾加：

```js
// hooks/gate-write.js draws the board whenever this session's current-stage
// report is written — by a stage agent or by the session itself.
const { execFileSync } = require('node:child_process');
const { handoffPath } = require('../lib/handoff.js');

const HOOK = path.join(ROOT, 'hooks', 'gate-write.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000c1';

function seed(root, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({ task: 'gate board', stage: 'build', active: true, started: '2026-11-27T01:02:03.000Z', updated: new Date().toISOString() }, over);
  fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(data, null, 2) + '\n');
  return data;
}

function hook(root, file) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: MINE, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'Write', tool_input: { file_path: file } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
  });
}

function report(root, data, stage, text) {
  const file = handoffPath(root, data, stage);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return file;
}

test('hook: a build report the session writes itself gets a gate.board, redrawn on every write', () => {
  const root = tmp('fankeel-gateboard-hook-');
  const data = seed(root, { stage: 'build' });
  const file = report(root, data, 'build', rec('build.md'));
  assert.equal(hook(root, file).trim(), '');
  const board = path.join(path.dirname(file), gateboard.FILE);
  assert.equal(fs.readFileSync(board, 'utf8'), gateboard.boardFor(path.dirname(file), 'build', rec('build.md')));
  fs.writeFileSync(file, '# r\n\n- lib/only.js（Z 組）— x\n');
  hook(root, file);
  assert.match(fs.readFileSync(board, 'utf8'), /～ lib\/only\.js（Z 組）/);
});

test('hook: another file in the same directory draws nothing', () => {
  const root = tmp('fankeel-gateboard-hook-');
  const data = seed(root, { stage: 'build' });
  const file = report(root, data, 'build', '# r\n');
  const notes = path.join(path.dirname(file), 'notes.md');
  fs.writeFileSync(notes, rec('build.md'));
  hook(root, notes);
  assert.equal(fs.existsSync(path.join(path.dirname(file), gateboard.FILE)), false);
});

test('hook: a verify report gets the flow board with the stage before verify on the route', () => {
  const root = tmp('fankeel-gateboard-hook-');
  const data = seed(root, { stage: 'verify' });
  const file = report(root, data, 'verify', rec('verify.md'));
  hook(root, file);
  const board = fs.readFileSync(path.join(path.dirname(file), gateboard.FILE), 'utf8');
  assert.equal(board, gateboard.boardFor(path.dirname(file), 'verify', rec('verify.md'), { prev: 'build' }));
});

test('hook: a plan report reads the index relative to the checkout root', () => {
  const root = planRoot();
  const data = seed(root, { stage: 'plan' });
  const file = report(root, data, 'plan', PLAN_REPORT);
  hook(root, file);
  const board = fs.readFileSync(path.join(path.dirname(file), gateboard.FILE), 'utf8');
  assert.match(board, /"node":"g-E1"/);
});

test('hook: a survey report removes the gate.board the last stage left', () => {
  const root = tmp('fankeel-gateboard-hook-');
  const data = seed(root, { stage: 'survey' });
  const file = report(root, data, 'survey', '# survey\n');
  const board = path.join(path.dirname(file), gateboard.FILE);
  fs.writeFileSync(board, '{"chartroom":1}\n');
  hook(root, file);
  assert.equal(fs.existsSync(board), false);
});
```

2. Run it and watch it fail.

```
node --test tests/gateboard.test.js
```

預期：`hook:` 開頭的四個 test 找不到 `gate.board`（survey 那個找到舊檔還在）。

3. Write the minimal implementation. 在 `hooks/gate-write.js` 的 `const path = require('node:path');` 下一行加 `const fs = require('node:fs');`，在 `ownMark` 函式之後加：

```js
// design 2026-11-27-gate-diagram-fix §4: the gate page's board is drawn from
// this stage's own report every time it is written — by a stage agent or by
// the session itself (plan writes plan.md in session), so this runs before
// the mark check below. lib/gateboard.js is required only once the path
// matches: every other write costs one path comparison. Whatever fails here,
// the report already landed and a board is not worth a word.
function drawBoard(root, mine, written) {
    try {
        const file = handoffPath(root, mine, mine.stage);
        if (!file || normalize(written) !== normalize(file)) return;
        const route = normaliseRoute(mine.route) || FULL_ROUTE;
        const at = route.indexOf(mine.stage);
        const dir = path.dirname(file);
        require('../lib/gateboard.js').write(dir, mine.stage, fs.readFileSync(file, 'utf8'), {
            prev: at > 0 ? route[at - 1] : null,
            root: path.resolve(dir, '..', '..', '..'),
        });
    } catch (e) { /* housekeeping */ }
}
```

再在 `hooks/gate-write.js` 的 `main` 裡，`if (!written) return;` 與 `const mark = ownMark(mine, payload.agent_id);` 之間加：

```js
    drawBoard(root, mine, written);
```

4. Run it and watch it pass.

```
node --test tests/gateboard.test.js tests/gate-write.test.js
```

預期兩個檔全過（11 組寬度那個 test 同 Task 1，要 B 組已 land）：tests/gate-write.test.js 的 survey 報告沒有板子可畫，`write` 只做一次 `rmSync(force)`，輸出不變。

5. Commit：`feat: gate-write redraws gate.board on every write of the stage report`（`hooks/gate-write.js`、`tests/gateboard.test.js`）。

## Task 3: GatePage 先用名為 gate 的板子，重 build station v2

**Files:**
- Modify: `station-ui/src/components/GatePage.tsx:552-552` — 選板改成先找 `gate`
- Modify: `assets/station-v2/app.js` — `vite build` 重出的 bundle
- Read: `station-ui/vite.config.ts` — `OUT` 是 `../assets/station-v2`
- Read: `station-ui/src/components/GatePage.test.tsx` — 只跑、不改
- Read: `tests/station-v2-bundle.test.js` — 只跑、不改
- Read: `tests/gatepage.test.js` — 只跑、不改

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus — 一行改動加重 build；沒有新的測試檔可寫（GatePage.test.tsx 不在本組 owns），驗證靠下面三條指令。

1. Write the change. 在 `station-ui/src/components/GatePage.tsx:552`，把

```text
  const board = s.boards?.[0]?.name;
```

換成（`station-ui/src/components/GatePage.tsx`）：

```tsx
  // lib/gateboard.js writes the stage's own board as `gate`; listBoards sorts by
  // name, so it is looked for by name. A task with none keeps the first board,
  // and design's own boards stay listed beside it.
  const board = (s.boards?.find((b) => b.name === 'gate') ?? s.boards?.[0])?.name;
```

2. Check the dependencies are there, and install them from the lockfile only if not.

```sh
ls F:/ymlab/fankeel/.fankeel/worktrees/960fee83/station-ui/node_modules/.bin/vite || npm --prefix F:/ymlab/fankeel/.fankeel/worktrees/960fee83/station-ui ci
```

3. Build and confirm the bundle carries the new choice.

```sh
npm --prefix F:/ymlab/fankeel/.fankeel/worktrees/960fee83/station-ui run build
node -e "const t=require('fs').readFileSync('F:/ymlab/fankeel/.fankeel/worktrees/960fee83/assets/station-v2/app.js','utf8');if(!/\.name===\"gate\"/.test(t)){console.error('bundle has no gate pick');process.exit(1)}console.log('bundle: gate pick present')"
```

預期印 `bundle: gate pick present`。`git status assets/station-v2` 只應列 `app.js`；列出 `app.css` 等其他檔就停下回報，不要一起 commit。

4. Run the existing tests that read this page and the bundle.

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/960fee83/station-ui && npx vitest run src/components/GatePage.test.tsx
node --test F:/ymlab/fankeel/.fankeel/worktrees/960fee83/tests/station-v2-bundle.test.js F:/ymlab/fankeel/.fankeel/worktrees/960fee83/tests/gatepage.test.js
```

預期全過。

5. Commit：`feat: gate page shows the gate board first`（`station-ui/src/components/GatePage.tsx`、`assets/station-v2/app.js`）。

## Coverage

| promise | task |
|---|---|
| planner 寫 index 前，若 `<stem>-index.md` 已存在，而且它的 frontmatter `task:` 不是本任務 | struck — A 組（2026-11-27-gate-diagram-fix-a-index.md） |
| `ledger.js lint` 讀到 index frontmatter 的 `task:` 和目前 session 的任務不同時 | struck — A 組 |
| `lib/planindex.js` 的 `parseIndex` 每組多回傳 `name`（Groups 表 `group` 欄的整格 | struck — A 組；本組 Task 1 讀它 |
| `parseIndex` 另回傳 `buildOrder: string[][]`，從 `build order:` 行讀出依序的批次 | struck — A 組；本組 Task 1 讀它 |
| `dependsOn` 指到 Groups 表裡沒有的組時，`ledger.js lint` 印 | struck — A 組 |
| `lib/chartroom/geometry/layout.js`：TB view 裡同一層超過 4 個節點，就依序折成每排 4 個的子排 | struck — B 組（2026-11-27-gate-diagram-fix-b-layout.md） |
| `lib/chartroom/geometry/route.js` 的 `ports()`：TB view 裡目標在來源下方的線 | struck — B 組 |
| 固定測資 `tests/fixtures/plan-11-groups.board`（task-20261126T085711 的 11 組與 E2、G 等 E1） | struck — B 組 |
| 新檔 `lib/gateboard.js` 的 `write(taskDir, stage, report)`：產生 `gate.board` 放在任務的 build 目錄。`hooks/gate-write.js` 在本 session 當前 stage 的 handoff 檔每次寫入時呼叫它 | Task 1（`write`）、Task 2（觸發） |
| `station-ui/src/components/GatePage.tsx:552` 選板子時先找名為 `gate` 的，沒有才照舊用第一個 | Task 3 |
| plan 關卡：總覽 view 一組一節點，標籤是 `name`、task 數（組 plan 檔裡 `## Task N:` 標題的數量 | Task 1 |
| verify／design／ask 關卡：流程 view，由上往下：上一站（session 的 route 裡這一站的前一站） | Task 1 呼叫 D 的 `flowBoard`、Task 2 從 route 取上一站；線與節點本身是 D 組 |
| 流程 view 由 Mermaid 加 vendored pele 出圖：`lib/board.js` 把它轉成 Mermaid 文字 | struck — D 組（2026-11-27-gate-diagram-fix-d-flow.md） |
| 菱形的短句：gate json 的 question 帶 `short` 就用它，`lib/handoff.js` 的 `readGate` 拒絕超過 20 字的 `short` | struck — D 組；本組 Task 1 把 `short` 原樣交給 `flowBoard` |
| build／audit 關卡：三個 frame。「程式」放 build 報告開頭、路徑不在 `docs/` 的檔案列 | Task 1 |
| 本設計取代 docs/90-agent/plans/2026-11-25-board-mermaid-design.md 的「所有 view 都走 Mermaid＋pele」 | struck — D 組 |
