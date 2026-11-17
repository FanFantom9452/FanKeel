---
status: design-intent
last_verified: 2026-11-18
---

# Pane 資料模型（P1 pane-model）Implementation Plan

**Goal:** 讓 `statusRows` 與 `agentTree` 交出 Pane 新六頁要的資料：六個分頁、每頁的問題、總覽各塊的跳頁目標、逐層可收合且每層有上限的代理樹（含花費與 Σ）、停住不算在跑、遠端讀不到算「不明」。
**Architecture:** 只動資料端（`hooks/pane-status.ts`、`hooks/pane-agents.ts`、`hooks/pane-lang.ts`、`lib/agentends.js`）；畫面（`hooks/pane-svg.ts`、`hooks/pane.ts`、`hooks/pane-tabs.ts`）是 P2 的，P2 讀本組在 `Row.agent`、`Row.jump`、`TABS`、`AgentNode.stalled` 上交出的欄位。停住在 `agentTree` 裡判定一次，`statusRows` 只讀布林值。
**Tech Stack:** Node >=22.13（`package.json` engines），hooks 的 `.ts` 由 node 原生去型別直接執行（測試用 `import(pathToFileURL(...))` 載入），`node:test` + `node:assert/strict`，沒有任何相依套件。
**Spec:** [../../../.fankeel/build/task-20261117T162222/design.md](../../../.fankeel/build/task-20261117T162222/design.md)
**Planned at:** 20fa06391

本組照 design §1 第 1、3 條，§2 第 1、2 條的資料面，§3 全部；另外收 TODO `pane-26`（停住計數）、`pane-27`（逐層收合）、`pane-28`（代理頁打不開）。索引：`docs/90-agent/plans/2026-11-18-todo-sweep-index.md`，本組列 P1。

## Global Constraints

- Node 版本下限 `>=22.13`（`package.json:8`），`package.json` 沒有 `dependencies`，不得新增套件。
- `hooks/*.ts` 在測試裡由 node 直接去型別執行（`tests/pane-status.test.js:9`、`tests/pane-agents.test.js:7`），只能用可抹除的 TypeScript：不用 `enum`、`namespace`、建構子參數屬性。
- mod 只 import 同層檔案，不能 require `lib/`（`hooks/pane-agents.ts:117` 的註解、`hooks/pane-status.ts:603`）；跨 `lib/` 與 `hooks/` 的常數各存一份，由測試鎖相等（先例：`REWRITE_AT`，`hooks/pane-agents.ts:195`）。
- 程式風格照檔案現況：`hooks/*.ts` 兩格縮排、無分號、單引號；`lib/*.js` 開頭 `'use strict';`、四格縮排、有分號、CommonJS；`tests/*.test.js` 四格縮排、`'use strict';`。
- commit 訊息符合 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（`.fankeel/profile.json` 的 `commit.format`）。
- `OVERVIEW`（`hooks/pane-status.ts:115`）不改：`lib/overview-fields.json` 與它由 `tests/overview-parity.test.js` 鎖相等，那個 json 不在本組。
- 字表每個字兩種語言都要有、英文不含 CJK、兩邊 `{vars}` 相同（`tests/pane-lang.test.js:15-25`）。
- 實作者只跑自己這個任務的測試檔，不跑整個 suite。

## Risks

- `hooks/pane-svg.ts` 與 `tests/pane-svg.test.js`（P2）現在讀舊的 `TABS`、用正則 `/^ [├└] $/` 找子列、畫待辦卡；本組先落地時 `tests/pane-svg.test.js` 可能轉紅，要等 P2 — Task 3 — 開工前與完成後各跑一次 `node --test tests/pane-svg.test.js`，把轉紅的測試名記在 commit 訊息裡，不改 P2 的檔。
- 停住需要 transcript 的最後寫入時間，`AgentFile` 目前沒有這個欄位；本組新增 `wrote?: number | null`，P2 的 `hooks/pane.ts` 要填它，填之前沒有任何 agent 會被判成停住 — Task 1 — 測試直接傳 `wrote`；缺漏寫在 `-notes.md`。
- 門檻數字衝突：TODO `pane-26` 寫沿用 `lib/handoff.js:879` 的 11 分鐘 `BUSY_MS`，索引 `## 共用介面` 定 `STALL_MS = 600000`（10 分鐘） — Task 1 — 照索引（P2 依它），衝突寫在 `-notes.md` 交給計畫站決定。
- Σ 是浮點加總，測試用 0.25 這種二進位可精確表示的值，畫面用 `toFixed(2)` — Task 2 — 先確認測試資料加總是精確值。
- 終端（沒有 `tab`）仍畫待辦區塊：design「TODO 只留 station」講的是 Desktop 分頁與總覽卡，本組只從分頁與總覽拿掉 — Task 3 — 確認 `tests/pane-status.test.js:575-643` 的終端待辦測試不需改。

## Task 1: 停住判定與結束紀錄不再被擠掉

pane-26 的病因是 `lib/agentends.js:17` 的 `KEEP = 200`：一個 session 派了 362 個 agent，最舊的結束紀錄被擠掉，又被算回在跑。改成依時間淘汰（最新一筆往前 7 天），並在 `agentTree` 給每個節點 `stalled`：沒有結束、自己的 transcript 超過 `STALL_MS` 沒寫入、底下每個 agent 不是已經結束（不論何時結束）就是自己也停住；剛結束的子 agent 不會讓安靜的父 agent 保持在跑。

**Files:**
- Modify: `lib/agentends.js` — `KEEP` 改成 `KEEP_MS`（依時間淘汰），新增並匯出 `STALL_MS`
- Modify: `hooks/pane-agents.ts` — `AgentFile.wrote`、`AgentNode.stalled`、`STALL_MS`、`agentTree` 第四個參數 `now`、`orderAgents` 與 `workflowNode` 認得停住
- Test: `tests/agentends-stalled.test.js`
- Test: `tests/pane-agents.test.js`

**Interfaces:**
- Consumes: none
- Produces: `lib/agentends.js` 匯出 `STALL_MS = 600000`、`KEEP_MS = 604800000`；`hooks/pane-agents.ts` 匯出 `STALL_MS = 600000`；`AgentFile.wrote?: number | null`（agent transcript 的 mtime，毫秒）；`AgentNode.stalled: boolean`；`agentTree(files: AgentFile[], ended: Record<string, number>, since: number, now: number = Date.now()): AgentNode[]`；`readEnds(root, sessionId)` 與 `markEnded(root, sessionId, agentId, at)` 的簽名不變（J 只呼叫這兩個；本任務只改 `write` 裡的淘汰）

**Dispatch:** implementer, sonnet — 計畫附完整程式碼，照抄加測試。

1. 寫失敗的測試。新建 `tests/agentends-stalled.test.js`：

   In `tests/agentends-stalled.test.js`, the whole file:

   ```js
   'use strict';
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const os = require('node:os');
   const path = require('node:path');
   const { pathToFileURL } = require('node:url');
   const ends = require('../lib/agentends.js');

   const NOW = Date.parse('2026-11-18T00:00:00.000Z');
   const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fk-agentends-'));

   // docs/90-agent/todo/pane-26.md: KEEP = 200 pushed the oldest of 362 stops out, and they read as running again.
   test('362 stops are all kept: none is pushed out and read as running again', () => {
       const root = tmp();
       for (let i = 0; i < 362; i++) ends.markEnded(root, 's1', 'a' + i, NOW - i * 1000);
       assert.equal(Object.keys(ends.readEnds(root, 's1')).length, 362);
   });

   test('a stop older than KEEP_MS before the newest goes on the next write', () => {
       const root = tmp();
       ends.markEnded(root, 's1', 'old', NOW - ends.KEEP_MS - 1);
       ends.markEnded(root, 's1', 'new', NOW);
       assert.deepEqual(Object.keys(ends.readEnds(root, 's1')), ['new']);
       assert.equal(ends.KEEP_MS, 7 * 24 * 3600000);
   });

   test('STALL_MS is ten minutes, and hooks/pane-agents.ts holds the same number', async () => {
       assert.equal(ends.STALL_MS, 600000);
       const m = await import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-agents.ts')).href);
       assert.equal(m.STALL_MS, ends.STALL_MS);
   });
   ```

   In `tests/pane-agents.test.js`, append at the end of the file:

   ```js
   // design §3, docs/90-agent/todo/pane-26.md: an agent that started and stopped reporting is stalled, not running.
   const quietFile = (id, wrote, parent) => ({ id, at: NOW - 30 * M, wrote, meta: { description: id, ...(parent ? { parentAgentId: parent } : {}) }, prefix: null });

   test('an agent with no stop whose transcript went quiet STALL_MS ago is stalled; one still writing under it keeps it running', async () => {
       const { agentTree, STALL_MS } = await load();
       const quiet = NOW - STALL_MS - 1;
       const tree = agentTree([quietFile('q', quiet), quietFile('live', NOW - M), quietFile('unread', null), quietFile('boss', quiet), quietFile('busy', NOW - M, 'boss')], {}, 0, NOW);
       const by = Object.fromEntries(tree.map((n) => [n.id, n]));
       assert.equal(by.q.stalled, true);
       assert.equal(by.live.stalled, false);
       // No transcript reading: never stalled.
       assert.equal(by.unread.stalled, false);
       // A parent waiting on a child that still writes is not stalled.
       assert.equal(by.boss.stalled, false);
       assert.equal(by.boss.kids[0].stalled, false);
       // The running sort first, the stalled one last.
       assert.equal(tree[tree.length - 1].id, 'q');
   });

   test('a stopped agent is never stalled, and a quiet parent whose every child stopped is, however recently they stopped', async () => {
       const { agentTree, STALL_MS } = await load();
       const quiet = NOW - STALL_MS - 1;
       const [boss] = agentTree([quietFile('boss', quiet), quietFile('kid', quiet, 'boss')], { kid: quiet }, 0, NOW);
       assert.equal(boss.stalled, true);
       assert.equal(boss.kids[0].stalled, false);
       // A child that stopped 3 minutes ago, inside STALL_MS, no longer keeps its quiet parent unstalled.
       const [lately] = agentTree([quietFile('boss', quiet), quietFile('kid', NOW - 3 * M, 'boss')], { kid: NOW - 3 * M }, 0, NOW);
       assert.equal(lately.stalled, true);
       assert.equal(lately.kids[0].stalled, false);
       const [ended] = agentTree([quietFile('e', quiet)], { e: quiet }, 0, NOW);
       assert.equal(ended.stalled, false);
   });

   test('workflowNode is stalled while it runs and every open agent under it is stalled', async () => {
       const { workflowNode } = await load();
       const n = (id, end, stalled) => ({ id, title: id, type: '', model: 'm', effort: 'e', at: NOW - M, end, tokens: null, stalled, kids: [] });
       assert.equal(workflowNode('w', [n('a', null, true), n('b', NOW, false)]).stalled, true);
       assert.equal(workflowNode('w', [n('a', null, true), n('b', null, false)]).stalled, false);
       assert.equal(workflowNode('w', [n('a', NOW, false)]).stalled, false);
   });
   ```

2. 跑測試，看它失敗（`KEEP_MS`、`STALL_MS` 未定義，`stalled` 是 undefined）：

   ```sh
   node --test tests/agentends-stalled.test.js tests/pane-agents.test.js
   ```

3. 改 `lib/agentends.js`。

   In `lib/agentends.js`, replace the two lines `// The most stops one file keeps; the oldest goes first.` and `const KEEP = 200;` (`:16-17`) with:

   ```js
   // The stops one file keeps: those within KEEP_MS of the newest; an older one
   // goes on the next write. It was a count, 200, and a session that sent 362
   // agents had its oldest stops pushed out and read as running again
   // (docs/90-agent/todo/pane-26.md).
   const KEEP_MS = 7 * 24 * 3600000;

   // How long an agent with no stop may go without a write to its transcript,
   // every agent under it stopped or stalled, before the Pane reads it as stalled rather than running.
   // hooks/pane-agents.ts STALL_MS is the same number: a mod cannot require lib/.
   const STALL_MS = 600000;
   ```

   In `lib/agentends.js`, replace the line `const kept = Object.entries(ended).sort((a, b) => b[1] - a[1]).slice(0, KEEP);` inside `write` (`:32`) with:

   ```js
       const newest = Math.max(0, ...Object.values(ended));
       const kept = Object.entries(ended).filter(([, at]) => at >= newest - KEEP_MS);
   ```

   In `lib/agentends.js`, replace `module.exports = { readEnds, markEnded, clearEnded };` (`:58`) with:

   ```js
   module.exports = { readEnds, markEnded, clearEnded, KEEP_MS, STALL_MS };
   ```

4. 改 `hooks/pane-agents.ts`。

   In `hooks/pane-agents.ts`, replace the two type lines `export type AgentFile = ...` and `export type AgentNode = ...` (`:13-14`) with:

   ```ts
   // wrote is the transcript's mtime, the agent's last report; absent or null where it was not read.
   export type AgentFile = { id: string; at: number; meta: Record<string, unknown> | null; prefix: Record<string, unknown> | null; tokens?: number | null; started?: number | null; spend?: Spend | null; ran?: Ran | null; wrote?: number | null }
   // stalled: no stop, its own transcript quiet for STALL_MS, and every agent under it stopped or stalled (agentTree).
   export type AgentNode = { id: string; title: string; type: string; model: string; effort: string; at: number; end: number | null; tokens: number | null; spend?: Spend | null; kids: AgentNode[]; group?: boolean; stalled: boolean }
   ```

   In `hooks/pane-agents.ts`, replace everything from the comment `// Every subagent dispatched at or after \`since\`` through the end of `orderAgents` (`:203-239`) with:

   ```ts
   // design §3: an agent with no stop that has not written for this long, every agent under it stopped or stalled, is stalled —
   // counted apart from running. lib/agentends.js STALL_MS is the same number, held equal by
   // tests/agentends-stalled.test.js, since a mod imports only its siblings.
   export const STALL_MS = 600000

   // Every subagent dispatched at or after `since`, hung under its parentAgentId;
   // one whose parent is not in the list is a root. The model is the
   // transcript's, else the prefix file's, else the title's, else the meta's,
   // else ?; the effort the transcript's, else the prefix file's, else the
   // title's, else ?. Each list puts first an agent that runs or has one running under it, then the newest.
   // Stalled at `now`: no stop, its own transcript read and quiet since now - STALL_MS, and every agent under it
   // stopped (at any time) or stalled itself. One whose transcript was not read is never stalled.
   export function agentTree(files: AgentFile[], ended: Record<string, number>, since: number, now: number = Date.now()): AgentNode[] {
     const nodes = new Map<string, { node: AgentNode; parent: string }>()
     const wrote = new Map<string, number>()
     for (const f of files) {
       if (!f.meta || !(f.at >= since)) continue
       const description = str(f.meta.description)
       const titled = TITLED.exec(description)
       const state = record(record(f.prefix).state)
       const ran = f.ran ?? null
       const model = ran && ran.model ? modelAlias(ran.model) : str(state.model) ? modelAlias(str(state.model)) : titled ? titled[1] : str(f.meta.model) || '?'
       const effort = (ran ? ran.effort : '') || str(state.effortValue) || (titled ? titled[2] : '') || '?'
       const end = typeof ended[f.id] === 'number' && Number.isFinite(ended[f.id]) ? ended[f.id] : null
       const tokens = typeof f.tokens === 'number' && Number.isFinite(f.tokens) ? f.tokens : null
       const at = typeof f.started === 'number' && Number.isFinite(f.started) ? f.started : f.at
       if (typeof f.wrote === 'number' && Number.isFinite(f.wrote)) wrote.set(f.id, f.wrote)
       const node: AgentNode = { id: f.id, title: titled ? titled[3] : description, type: str(f.meta.agentType), model, effort, at, end, tokens, spend: f.spend ?? null, kids: [], stalled: false }
       nodes.set(f.id, { node, parent: str(f.meta.parentAgentId) })
     }
     const roots: AgentNode[] = []
     for (const { node, parent } of nodes.values()) {
       const up = parent ? nodes.get(parent) : undefined
       if (up) up.node.kids.push(node)
       else roots.push(node)
     }
     const before = now - STALL_MS
     const mark = (n: AgentNode): void => {
       n.kids.forEach(mark)
       const w = wrote.get(n.id)
       n.stalled = n.end === null && w !== undefined && w < before && n.kids.every((k) => k.end !== null || k.stalled)
     }
     roots.forEach(mark)
     return orderAgents(roots)
   }

   // Each list puts first an agent that runs or has one running under it, then the newest; a stalled one does not run.
   export function orderAgents(list: AgentNode[]): AgentNode[] {
     const live = (n: AgentNode): boolean => (n.end === null && !n.stalled) || n.kids.some(live)
     for (const n of list) orderAgents(n.kids)
     list.sort((a, b) => (live(a) !== live(b) ? (live(a) ? -1 : 1) : b.at - a.at))
     return list
   }
   ```

   In `hooks/pane-agents.ts`, inside `workflowNode`, replace the `return { ... }` object's last line `at: Math.min(...every.map((n) => n.at)), end: running ? null : Math.max(...every.map((n) => n.end as number)), tokens: null, spend: null, kids, group: true,` (`:252`) with:

   ```ts
       at: Math.min(...every.map((n) => n.at)), end: running ? null : Math.max(...every.map((n) => n.end as number)), tokens: null, spend: null, kids, group: true,
       stalled: running && every.every((n) => n.end !== null || n.stalled),
   ```

5. 跑測試，看它通過：

   ```sh
   node --test tests/agentends-stalled.test.js tests/pane-agents.test.js
   ```

6. Commit：

   ```sh
   git add lib/agentends.js hooks/pane-agents.ts tests/agentends-stalled.test.js tests/pane-agents.test.js
   git commit -m "fix(pane): agents that stopped reporting are stalled, and no stop is pushed out"
   ```

## Task 2: 代理樹逐層收合、每層 8 列、花費與 Σ、停住另計

`agentsBlock`（`hooks/pane-status.ts:537-572`）改成遞迴畫任意深度：代理頁每層最多 `AGENT_LEVEL`（8）列，其餘收成一列「還有 N 個」；終端與總覽沿用 6 個根、每層 3 個。每列帶 `Row.agent`，`StatusInput.collapsed` 裡的 id 不畫子孫並在列尾寫 Σ 合計。在跑只算 `end === null && !stalled`，停住在標題列另計。

**Flows:** F3, F5

**Files:**
- Modify: `hooks/pane-status.ts` — `AgentRow`、`Row.agent`、`StatusInput.collapsed`、`AGENT_LEVEL`、`agentsBlock` 改寫、`tasksBlock` 的在跑判定、空間不夠時拿掉子列的條件
- Modify: `hooks/pane-lang.ts` — `status.agentsStalled`、`status.stalled`、`status.sum`、`card.stalled`（P2 的代理卡用）
- Read: `hooks/pane-agents.ts` — Task 1 的 `AgentNode.stalled`、`spendLabel`、`tokenLabel`，不改
- Read: `hooks/pane-bar.ts` — `cut`、`width`，不改
- Test: `tests/pane-status.test.js`
- Test: `tests/pane-lang.test.js`

**Interfaces:**
- Consumes: `AgentNode.stalled: boolean`（Task 1）
- Produces: `export type AgentRow = { id: string; depth: number; kids: number; spend: number; sum: number; folded: boolean; stalled: boolean }`；`Row.agent?: AgentRow`（「還有 N 個」那列沒有 `agent`）；`StatusInput.collapsed?: string[]`；`export const AGENT_LEVEL = 8`；`hooks/pane-lang.ts` 的 `Word` 多鍵 `card.stalled`（中文 `停住`、英文 `stalled`，P2 畫代理卡停住段時 `say(lang, 'card.stalled')`）

**Dispatch:** implementer, sonnet — 計畫附完整程式碼，照抄加測試。

1. 寫失敗的測試。

   In `tests/pane-status.test.js`, append at the end of the file:

   ```js
   // design §3: the Agents tab's tree — every level, eight to a level, a fold per agent, its spend and Σ, stalled apart.
   const treeNode = (id, kids = [], over = {}) => ({ id, title: id, type: '', model: 'sonnet 5.5', effort: 'medium', at: NOW - 60000, end: null, tokens: null, stalled: false, spend: { peak: 1000, usd: 0.25, written: 0 }, kids, ...over });
   const agentRows = (rows) => drawn(rows, 'agents').filter((r) => r.agent);

   test('362 agents: the Agents tab lists at most eight a level, the ninth row 還有 N 個 with no agent, every row its own spend', async () => {
       const m = await load();
       const grand = Array.from({ length: 322 }, (_, i) => treeNode('g' + i));
       const kids = Array.from({ length: 20 }, (_, i) => treeNode('k' + i, i ? [] : grand));
       const roots = Array.from({ length: 20 }, (_, i) => treeNode('r' + i, i ? [] : kids));
       const rows = status(m, { tab: 'agents', agents: roots, cols: 80 });
       const at = (d) => agentRows(rows).filter((r) => r.agent.depth === d).length;
       assert.deepEqual([at(0), at(1), at(2)], [8, 8, 8]);
       const more = drawn(rows, 'agents').filter((r) => !r.agent && /還有/.test(line(r)));
       assert.deepEqual(more.map((r) => line(r).trim()), ['└ 還有 314 個', '└ 還有 12 個', '還有 12 個']);
       assert.equal(drawn(rows, 'agents').length, 1 + 24 + 3);
       assert.equal(text(rows, 'agents')[0], '▌▾ 代理  362 在跑 · 0 完成');
       for (const r of agentRows(rows)) {
           assert.equal(r.agent.spend, 0.25);
           assert.ok(line(r).includes('$0.25'), line(r));
       }
       assert.equal(m.AGENT_LEVEL, 8);
   });

   test('a collapsed agent hides only its own descendants and reads Σ of its subtree; open again, its grandchildren are drawn', async () => {
       const m = await load();
       const tree = [treeNode('a', [treeNode('b', [treeNode('c')]), treeNode('d')]), treeNode('e')];
       const rowsOf = (over) => agentRows(status(m, { tab: 'agents', agents: tree, cols: 80, ...over }));
       const ids = (over) => rowsOf(over).map((r) => r.agent.id);
       assert.deepEqual(ids({}), ['a', 'b', 'c', 'd', 'e']);
       assert.deepEqual(rowsOf({}).map((r) => r.agent.depth), [0, 1, 2, 1, 0]);
       assert.deepEqual(ids({ collapsed: ['b'] }), ['a', 'b', 'd', 'e']);
       assert.deepEqual(ids({ collapsed: ['a'] }), ['a', 'e']);
       const [a] = rowsOf({ collapsed: ['a'] });
       assert.deepEqual(a.agent, { id: 'a', depth: 0, kids: 2, spend: 0.25, sum: 1, folded: true, stalled: false });
       assert.ok(line(a).endsWith(' · Σ $1.00'), line(a));
       // Open, no Σ; a leaf in collapsed is no fold, having nothing to hide.
       assert.ok(!line(rowsOf({})[0]).includes('Σ'));
       assert.equal(rowsOf({ collapsed: ['e'] }).pop().agent.folded, false);
   });

   test('a stalled agent is counted apart from running: ○ in GUARD, 停住 on its row, and the head says how many', async () => {
       const m = await load();
       const agents = [treeNode('run'), treeNode('quiet', [], { stalled: true }), treeNode('done', [], { end: NOW })];
       const rows = status(m, { tab: 'agents', agents, cols: 80 });
       assert.equal(text(rows, 'agents')[0], '▌▾ 代理  1 在跑 · 1 停住 · 1 完成');
       const quiet = agentRows(rows).find((r) => r.agent.id === 'quiet');
       assert.equal(quiet.agent.stalled, true);
       assert.deepEqual(quiet.segs[1], { text: '○', color: m.GUARD });
       assert.ok(line(quiet).includes(' · 停住'), line(quiet));
       assert.equal(text(status(m, { tab: 'agents', agents: [treeNode('run')], cols: 80 }), 'agents')[0], '▌▾ 代理  1 在跑 · 0 完成');
   });
   ```

   In `tests/pane-status.test.js`, in the test `each tab keeps its own whole block: nine agents all listed on Agents, ...` (`:764`), replace `assert.equal(names('agents').length, 9);` with:

   ```js
       assert.equal(names('agents').length, 8);
   ```

   In `tests/pane-lang.test.js`, append at the end of the file:

   ```js
   test('the agents tree words: stalled, its count beside running and done, and Σ of a folded subtree', async () => {
       const { say } = await load();
       assert.equal(say('zh', 'status.agentsStalled', { r: 1, s: 2, d: 3 }), '  1 在跑 · 2 停住 · 3 完成');
       assert.equal(say('en', 'status.agentsStalled', { r: 1, s: 2, d: 3 }), '  1 running · 2 stalled · 3 done');
       assert.equal(say('zh', 'status.stalled'), ' · 停住');
       assert.equal(say('en', 'status.stalled'), ' · stalled');
       assert.equal(say('en', 'status.sum', { v: '2.70' }), ' · Σ $2.70');
       assert.deepEqual([say('zh', 'card.stalled'), say('en', 'card.stalled')], ['停住', 'stalled']);
   });
   ```

2. 跑測試，看它失敗：

   ```sh
   node --test tests/pane-status.test.js tests/pane-lang.test.js
   ```

3. 加字。

   In `hooks/pane-lang.ts`, in `ZH`, after the line `'status.rootsMore': '還有 {n} 個',` (`:65`), add:

   ```ts
     // design §3: a stalled agent, the head's count with them, and a collapsed agent's subtree in dollars
     'status.agentsStalled': '  {r} 在跑 · {s} 停住 · {d} 完成',
     'status.stalled': ' · 停住',
     'status.sum': ' · Σ ${v}',
     // design §3: the stalled mark on an agent card (hooks/pane-svg.ts, P2)
     'card.stalled': '停住',
   ```

   In `hooks/pane-lang.ts`, in `EN`, after the line `'status.rootsMore': '{n} more',` (`:172`), add:

   ```ts
       'status.agentsStalled': '  {r} running · {s} stalled · {d} done',
       'status.stalled': ' · stalled',
       'status.sum': ' · Σ ${v}',
       'card.stalled': 'stalled',
   ```

4. 改 `hooks/pane-status.ts` 的型別。

   In `hooks/pane-status.ts`, replace the two lines `// One drawn row. No segments is the blank row above a block. ...` through `export type Row = { block: string; segs: Seg[]; who?: string }` (`:121-123`) with:

   ```ts
   // design §3: an agents-block row's agent — the tree's id (hooks/pane.ts collapses by it), its level (0 a root),
   // how many agents hang under it, its own dollars and its subtree's (0 where unpriced), whether it is collapsed,
   // and whether it is stalled. The 還有 N 個 row has none.
   export type AgentRow = { id: string; depth: number; kids: number; spend: number; sum: number; folded: boolean; stalled: boolean }
   // One drawn row. No segments is the blank row above a block. `who` is the
   // neighbour a clash row names: hooks/pane.ts counts them against the band's flag.
   export type Row = { block: string; segs: Seg[]; who?: string; agent?: AgentRow }
   ```

   In `hooks/pane-status.ts`, in `StatusInput`, after the line `folded?: Partial<Record<Fold, boolean>>` (`:147`), add:

   ```ts
     // design §3: the agents collapsed to their own row (hooks/pane.ts state, in memory); absent is every agent open.
     collapsed?: string[]
   ```

5. 在跑只算沒停住的。

   In `hooks/pane-status.ts`, in `tasksBlock`, replace `return !!a && a.end === null` (`:443`) with:

   ```ts
       return !!a && runs(a)
   ```

   In `hooks/pane-status.ts`, in `tasksBlock`, replace `if (agent && agent.end === null) return row('tasks', ...` (`:457`) — only its condition — so the line reads:

   ```ts
       if (agent && runs(agent)) return row('tasks', { text: '◉', color: OUT }, { text: name(by), bold: true }, { text: by, color: OUT })
   ```

6. 改寫 `agentsBlock`。

   In `hooks/pane-status.ts`, replace everything from `// The most roots the agents block lists, and the most agents under each.` through the closing `}` of `agentsBlock` (`:537-572`) with:

   ```ts
   // The most roots the agents block lists, and the most agents under each, where it shares the Pane with other blocks.
   const AGENT_ROOTS = 6
   const AGENT_KIDS = 3
   // design §3: on the Agents tab each level lists at most this many, the rest one 還有 N 個 row (pane-28: 362 agents).
   export const AGENT_LEVEL = 8

   // Running: no stop, and not stalled (hooks/pane-agents.ts agentTree).
   const runs = (n: AgentNode): boolean => n.end === null && !n.stalled
   // An agent's own dollars, 0 where unpriced or unread; and its subtree's, itself included.
   const usdOf = (n: AgentNode): number => (n.spend && typeof n.spend.usd === 'number' && Number.isFinite(n.spend.usd) ? n.spend.usd : 0)
   const sumOf = (n: AgentNode): number => n.kids.reduce((s, k) => s + sumOf(k), usdOf(n))

   // This task's subagents: a fold head, `▾ agents` with how many run, how many are
   // stalled (where any are) and how many stopped, then a row an agent — ○ running in OUT,
   // ○ stalled in GUARD, ● stopped in DONE — its title, its model, its effort, its minutes,
   // the spend its transcript showed, 停住 where stalled, and Σ of its subtree where it is
   // collapsed. Every level is drawn, two cells deeper a level behind ├ and └, except under an
   // agent in `collapsed`. On the Agents tab (`whole`) each level lists AGENT_LEVEL, elsewhere
   // AGENT_ROOTS roots and AGENT_KIDS under each; the rest is one 還有 N 個 row. The counts in
   // the head include every descendant, drawn or not. Folded, the head row alone.
   function agentsBlock(nodes: AgentNode[], inner: number, now: number, folded: boolean, lang?: Lang, whole = false, collapsed: string[] = []): Row[] {
     if (!nodes.length) return []
     const all = (list: AgentNode[]): AgentNode[] => list.flatMap((n) => [n, ...all(n.kids)])
     const every = all(nodes).filter((n) => !n.group)
     const running = every.filter(runs).length
     const stalled = every.filter((n) => n.end === null && n.stalled).length
     const done = every.length - running - stalled
     const shut = new Set(collapsed)
     const one = (n: AgentNode, lead: string, depth: number): Row => {
       const quiet = n.end === null && !!n.stalled
       const fold = n.kids.length > 0 && shut.has(n.id)
       const sum = sumOf(n)
       const spent = n.spend ? spendLabel(n.spend) : typeof n.tokens === 'number' ? ` · ${tokenLabel(n.tokens)}` : ''
       const after = ` · ${n.model} · ${n.effort} · ${say(lang, 'status.min', { n: mins((n.end ?? now) - n.at) })}${spent}${quiet ? say(lang, 'status.stalled') : ''}${fold ? say(lang, 'status.sum', { v: sum.toFixed(2) }) : ''}`
       const name = cut(n.title || n.type || n.id, Math.max(4, inner - width(lead) - 2 - width(after)))
       const mark: Seg = runs(n) ? { text: '○', color: OUT } : quiet ? { text: '○', color: GUARD } : { text: '●', color: DONE }
       const r = row('agents', { text: lead }, mark, runs(n) ? { text: ` ${name}`, bold: true } : dim(` ${name}`), dim(after))
       return { ...r, agent: { id: n.id, depth, kids: n.kids.length, spend: usdOf(n), sum, folded: fold, stalled: quiet } }
     }
     const counts = stalled ? say(lang, 'status.agentsStalled', { r: running, s: stalled, d: done }) : say(lang, 'status.agents', { r: running, d: done })
     const rows = [row('agents', head('agents', folded, say(lang, 'fold.agents')), dim(counts))]
     if (folded) return rows
     const walk = (list: AgentNode[], depth: number): void => {
       const cap = whole ? AGENT_LEVEL : depth ? AGENT_KIDS : AGENT_ROOTS
       const shown = list.slice(0, cap)
       const more = list.length - shown.length
       // Two cells deeper a level below the first.
       const pad = '  '.repeat(Math.max(0, depth - 1))
       shown.forEach((n, i) => {
         rows.push(one(n, depth ? `${pad} ${i === shown.length - 1 && !more ? '└' : '├'} ` : '', depth))
         if (n.kids.length && !shut.has(n.id)) walk(n.kids, depth + 1)
       })
       if (more) rows.push(row('agents', dim(depth ? pad + say(lang, 'status.kidsMore', { n: more }) : say(lang, 'status.rootsMore', { n: more }))))
     }
     walk(nodes, 0)
     return rows
   }
   ```

7. 接上 `statusRows`。

   In `hooks/pane-status.ts`, in `statusRows`, replace the line `const agents = agentsBlock(input.agents ?? [], inner, now, !!folded.agents, lang, input.tab === 'agents')` (`:732`) with:

   ```ts
     const agents = agentsBlock(input.agents ?? [], inner, now, !!folded.agents, lang, input.tab === 'agents', input.collapsed ?? [])
   ```

   In `hooks/pane-status.ts`, in `statusRows`, replace the comment and line `// Before any block goes, the agents' own agents do: their rows open with ├ or └.` … `if (!whole && size() > room && ag >= 0) blocks[ag] = blocks[ag].filter((r) => !/^ [├└] /.test(r.segs[1]?.text ?? ''))` (`:787-790`, keeping the `const ag` and `const whole` lines between them) so the comment and the filter line read:

   ```ts
     // Before any block goes, the agents' own agents do: every row below a root, and the 還有 N 個 rows under them.
     const ag = blocks.findIndex((block) => block[0].block === 'agents')
     const whole = !!tab && tab !== 'overview'
     if (!whole && size() > room && ag >= 0) blocks[ag] = blocks[ag].filter((r) => (r.agent ? r.agent.depth === 0 : !/^\s*[├└] /.test(r.segs[1]?.text ?? '')))
   ```

8. 跑測試，看它通過（含既有的代理區塊測試 `:487-525`、`:619-643`）：

   ```sh
   node --test tests/pane-status.test.js tests/pane-lang.test.js
   ```

9. Commit：

   ```sh
   git add hooks/pane-status.ts hooks/pane-lang.ts tests/pane-status.test.js tests/pane-lang.test.js
   git commit -m "feat(pane): agents tree folds at every level, eight a level, with spend, sum and stalled apart"
   ```

## Task 3: 六個分頁、每頁的問題、總覽跳頁目標、遠端不明

`TABS` 改成 `overview, agents, shell, tasks, notes, spend`：離開併進任務、待辦拿掉、Shell 與花費各自一頁。每個非總覽分頁的第一個區塊是 `ask`，寫這頁回答的問題（文字取自 mockup 的 `.tab-q`）。總覽的計數列一種一列，每列與每塊帶 `Row.jump`；待辦計數拿掉。`remote === null` 畫成「遠端 不明」。

**Flows:** F1, F2, F4, F6, F7, F8

**Files:**
- Modify: `hooks/pane-status.ts` — `TABS`、`Row.jump`、`RAILS.ask`、`remoteSegs` 的 null、`statusRows` 的分頁篩選、問題列、總覽計數列與跳頁
- Modify: `hooks/pane-lang.ts` — 六頁名稱、`ask.*`、`view.shell`、`view.spend`、`band.remoteUnknown`；拿掉 `tab.away`、`tab.todo`、`view.away`、`view.todo`、`summary.todo`
- Read: `.fankeel/build/2026-11-18-pane-redesign/mockup.html` — 各頁 `.tab-q` 的問題文字，不改
- Test: `tests/pane-status.test.js`
- Test: `tests/pane-lang.test.js`

**Interfaces:**
- Consumes: `Row.agent?: AgentRow`、`AGENT_LEVEL`（Task 2，同檔）
- Produces: `export const TABS = ['overview', 'agents', 'shell', 'tasks', 'notes', 'spend'] as const`，`Tab = (typeof TABS)[number]`；`Row.jump?: Tab | 'gate'`（只在總覽：`gate` → `'gate'`，`task`、`away` → `'tasks'`，`limits`、`spend` → `'spend'`，計數列各自 `'tasks'`／`'agents'`／`'shell'`／`'notes'`，`clash` 與 `foot` 沒有）；`StatusInput.remote?: boolean | null`（`null` 畫「遠端 不明」，沒給不畫）；新區塊名 `ask`（`RAILS.ask = WHERE`）

**Dispatch:** implementer, sonnet — 計畫附完整程式碼，照抄加測試。

1. 開工前記下 P2 的測試現況：

   ```sh
   node --test tests/pane-svg.test.js
   ```

2. 寫失敗的測試，改 `tests/pane-status.test.js`。

   In `tests/pane-status.test.js`, replace the `const RAIL = {...}` line (`:30`) with:

   ```js
   const RAIL = { clash: '#d7af5f', away: '#d7af5f', gate: '#d7af5f', limits: SECOND, spend: SECOND, view: SECOND, ask: SECOND, tasks: SECOND, agents: SECOND, shells: SECOND, notes: SECOND, todo: SECOND, foot: '#585858' };
   ```

   In `tests/pane-status.test.js`, in the test `under zh the Pane draws none of the English ...` (`:543`), replace `assert.deepEqual(text(overview, 'summary'), ['▌計畫步驟 1/5 · 代理 1 · 背景終端 1 · 筆記 2 · 待辦 4']);` (`:552`) with:

   ```js
       assert.deepEqual(text(overview, 'summary'), ['▌計畫步驟 1/5', ' 代理 1', ' 背景終端 1', ' 筆記 2']);
   ```

   In `tests/pane-status.test.js`, replace the whole test `the six tabs, in the order the bar draws them ...` (`:746-750`) with:

   ```js
   test('the six tabs, in the order the bar draws them: away went into tasks, the TODO into the station', async () => {
       const m = await load();
       assert.deepEqual(m.TABS, ['overview', 'agents', 'shell', 'tasks', 'notes', 'spend']);
       assert.equal(m.tabAt, undefined);
   });
   ```

   In `tests/pane-status.test.js`, replace the whole test `the overview swaps agents, shells, notes and todo for one count row ...` (`:752-762`) with:

   ```js
   test('the overview swaps agents, shells and notes for a count row each, nothing at 0, and counts no TODO', async () => {
       const m = await load();
       const summary = (over) => text(status(m, { tab: 'overview', ...over }), 'summary');
       const rows = status(m, { tab: 'overview', agents: [tabAgent(1)], shells: [tabShell(1)] });
       for (const gone of ['agents', 'shells', 'notes', 'todo']) assert.ok(!rows.some((r) => r.block === gone), gone);
       assert.deepEqual(summary({ entry: { ...entry, notes: [] } }), []);
       assert.deepEqual(summary({ entry: { ...entry, notes: [] }, agents: [tabAgent(1)] }), ['▌代理 1']);
       const todos = [{ id: 'a', title: 'a', state: 'ready' }, { id: 'b', title: 'b', state: 'ready' }];
       assert.deepEqual(summary({ agents: [tabAgent(1), tabAgent(2), tabAgent(3)], shells: [tabShell(1), tabShell(2)], todos, station: 'http://127.0.0.1:28888/', pkey: 'F:/ws' }), ['▌代理 3', ' 背景終端 2', ' 筆記 2']);
       assert.deepEqual(summary({ lang: 'en', entry: { ...entry, notes: ['one'] } }), ['▌notes 1']);
   });
   ```

   In `tests/pane-status.test.js`, replace the whole test `each tab keeps its own whole block: nine agents all listed on Agents, ...` (`:764-778`) with:

   ```js
   test('each tab keeps its own block: Agents the tree, eight a level; Shell the shells; the overview none; no tab the TODO', async () => {
       const m = await load();
       const agents = Array.from({ length: 9 }, (_, i) => tabAgent(i + 1));
       const names = (tab) => text(status(m, { tab, agents, shells: [tabShell(1)], room: 5 }), 'agents').filter((l) => /agent number/.test(l));
       assert.equal(names('agents').length, 8);
       assert.ok(text(status(m, { tab: 'agents', agents, room: 5 }), 'agents').includes(' 還有 1 個'));
       assert.equal(text(status(m, { tab: 'agents', agents, shells: [tabShell(1)] }), 'shells').length, 0);
       assert.equal(text(status(m, { tab: 'shell', agents, shells: [tabShell(1)], room: 5 }), 'shells').length, 2);
       assert.equal(names('overview').length, 0);
       assert.equal(text(status(m, { tab: 'notes' }), 'notes').length, 3);
       assert.equal(text(status(m, { tab: 'notes', entry: { ...entry, notes: ['1', '2', '3', '4', '5'] } }), 'notes').length, 6);
       assert.equal(text(status(m, { tab: 'tasks' }), 'agents').length, 0);
       const todos = [{ id: 'a', title: 'a todo', state: 'ready' }];
       for (const tab of m.TABS) assert.equal(text(status(m, { tab, todos, station: 'http://127.0.0.1:28888/', pkey: 'F:/ws' }), 'todo').length, 0, tab);
   });
   ```

   In `tests/pane-status.test.js`, replace the whole test `the away and clash rows and the task and foot are on every tab` (`:780-786`) with:

   ```js
   test('the gate, the clash and the foot are on every tab; the task and the away on the overview and Tasks alone', async () => {
       const m = await load();
       for (const tab of m.TABS) {
           const rows = status(m, { tab, entry: tabAway, others: [other], gateAt: NOW - 1000 });
           for (const block of ['gate', 'clash', 'foot']) assert.ok(drawn(rows, block).length, tab + ' ' + block);
           for (const block of ['task', 'away']) assert.equal(drawn(rows, block).length > 0, tab === 'overview' || tab === 'tasks', tab + ' ' + block);
       }
   });
   ```

   In `tests/pane-status.test.js`, replace the whole test `every tab but the overview draws the task, then the clash, then the away, then its own list; ...` (`:808-818`) with:

   ```js
   test('every tab but the overview opens with its question, then the gate and the clash, then its own blocks; the overview puts what needs the user above the task', async () => {
       const m = await load();
       const away = { ...entry, leavingAt: NOW - 5 * 60000, preanswered: { design: 1 } };
       const main = { model: 'opus 5.5', effort: null, spend: { peak: 1000, usd: 1, written: 0 } };
       const all = { entry: away, others: [other], plan: planOf(5, [1]), agents: [tabAgent(1)], shells: [tabShell(1)], limits: { ctx: 21, five: 34, seven: 41 }, main, room: 99 };
       const lists = { agents: ['agents'], shell: ['shells'], tasks: ['task', 'away', 'tasks'], notes: ['notes'], spend: ['limits', 'spend'] };
       for (const tab of m.TABS) {
           const order = blocksOf(status(m, { ...all, tab })).filter((b) => b !== 'summary' && b !== 'foot');
           assert.deepEqual(order, tab === 'overview' ? ['clash', 'away', 'task', 'limits', 'spend'] : ['ask', 'clash', ...lists[tab]], tab);
       }
       assert.deepEqual(blocksOf(status(m, all)).slice(0, 4), ['task', 'clash', 'away', 'limits']);
   });
   ```

   In `tests/pane-status.test.js`, replace the whole test `a tab with nothing of its own draws grey lines saying what fills it; ...` (`:846-864`) with:

   ```js
   test('a tab with nothing of its own draws grey lines saying what fills it; the overview and the terminal draw none', async () => {
       const m = await load();
       const view = (over) => text(status(m, over), 'view');
       const bare = { ...entry, notes: [] };
       for (const tab of ['agents', 'shell', 'tasks', 'notes', 'spend']) assert.ok(view({ tab, entry: bare }).length >= 1, tab);
       assert.deepEqual(view({ tab: 'tasks', entry: tabAway }), []);
       assert.deepEqual(view({ tab: 'notes' }), []);
       assert.deepEqual(view({ tab: 'overview' }), []);
       assert.deepEqual(view({}), []);
       assert.ok(view({ tab: 'shell', lang: 'en' })[0].startsWith('▌No background shells'), view({ tab: 'shell', lang: 'en' })[0]);
       for (const r of drawn(status(m, { tab: 'spend' }), 'view')) {
           assert.ok(m.width(line(r)) <= 41, line(r));
           assert.equal(r.segs[1].color, SECOND);
       }
       assert.deepEqual(drawn(status(m, { tab: 'spend' }), 'view')[0].segs[0], { text: '▌', color: SECOND });
   });
   ```

   In `tests/pane-status.test.js`, replace the whole test `the overview count row folds to a second row where the counts do not fit, and cuts none` (`:866-874`) with:

   ```js
   test('the overview count rows are one a kind, and none is cut', async () => {
       const m = await load();
       const rows = status(m, { tab: 'overview', lang: 'both', agents: [tabAgent(1)], shells: [tabShell(1)], cols: 24 });
       assert.deepEqual(text(rows, 'summary').map((l) => l.slice(1)), ['代理 1', '背景終端 1', '筆記 2']);
   });
   ```

   In `tests/pane-status.test.js`, in the test `F12: limits draw ctx, 5h and 7d ...` (`:943`), replace `for (const tab of ['agents', 'tasks', 'away', 'notes', 'todo']) assert.deepEqual(drawn(status(m, { limits, tab }), 'limits'), [], tab);` (`:955`) with:

   ```js
       for (const tab of ['agents', 'shell', 'tasks', 'notes']) assert.deepEqual(drawn(status(m, { limits, tab }), 'limits'), [], tab);
       assert.equal(text(status(m, { limits, tab: 'spend' }), 'limits').length, 3);
   ```

   In `tests/pane-status.test.js`, in the test `F12: the main row ends in 遠端 ✓ ...` (`:960`), replace `assert.equal(line(last({})).slice(1), '主對話 · opus 5.5 · medium');` (`:967`) with:

   ```js
       assert.equal(line(last({})).slice(1), '主對話 · opus 5.5 · medium');
       // design §4: null is a reading that failed — 不明, not 未連線.
       assert.equal(line(last({ remote: null })).slice(1), '主對話 · opus 5.5 · medium · 遠端 不明');
       assert.equal(line(last({ main: undefined, remote: null })).slice(1), '遠端 不明');
   ```

   In `tests/pane-status.test.js`, in the test `F12: the overview is gate, clash, away, task, limits, summary, spend, foot ...` (`:971`), replace `assert.deepEqual(text(rows, 'summary'), ['▌計畫步驟 2/5 · 代理 1 · 筆記 2']);` (`:979`) with:

   ```js
       assert.deepEqual(text(rows, 'summary'), ['▌計畫步驟 2/5', ' 代理 1', ' 筆記 2']);
   ```

   In `tests/pane-status.test.js`, append at the end of the file:

   ```js
   test('design §1: each tab but the overview opens with the one question it answers, grey, above the gate', async () => {
       const m = await load();
       const asks = { agents: '誰在跑、跑多久、誰派了誰？', shell: '哪些背景指令還在跑、結果如何？', tasks: '走到哪、還剩什麼？', notes: '這個任務記下了什麼？', spend: '錢和額度花在哪？' };
       for (const [tab, q] of Object.entries(asks)) {
           const rows = status(m, { tab, gateAt: NOW - 1000 });
           assert.equal(rows[0].block, 'ask', tab);
           assert.equal(line(rows[0]), '▌' + q, tab);
           assert.equal(rows[0].segs[1].color, SECOND);
       }
       assert.ok(!status(m, { tab: 'overview' }).some((r) => r.block === 'ask'));
       assert.ok(!status(m, {}).some((r) => r.block === 'ask'));
       assert.equal(line(status(m, { tab: 'spend', lang: 'en' })[0]), '▌Where did the money and the quota go?');
   });

   test('design §2: on the overview each block jumps to its tab — task and away to tasks, limits and spend to spend, the gate to the station — and the clash nowhere', async () => {
       const m = await load();
       const away = { ...entry, leavingAt: NOW - 5 * 60000, preanswered: { design: 1 } };
       const main = { model: 'opus 5.5', effort: 'medium', spend: { peak: 1000, usd: 1, written: 0 } };
       const rows = status(m, { tab: 'overview', entry: away, others: [other], gateAt: NOW - 1000, plan: planOf(5, [1]), agents: [tabAgent(1)], shells: [tabShell(1)], limits: { ctx: 21, five: 34, seven: 41 }, main, room: 99 });
       const jumps = (block) => [...new Set(drawn(rows, block).map((r) => r.jump))];
       assert.deepEqual(jumps('gate'), ['gate']);
       assert.deepEqual(jumps('task'), ['tasks']);
       assert.deepEqual(jumps('away'), ['tasks']);
       assert.deepEqual(jumps('limits'), ['spend']);
       assert.deepEqual(jumps('spend'), ['spend']);
       assert.deepEqual(jumps('clash'), [undefined]);
       assert.deepEqual(jumps('foot'), [undefined]);
       assert.deepEqual(drawn(rows, 'summary').map((r) => [line(r).slice(1), r.jump]), [['計畫步驟 1/5', 'tasks'], ['代理 1', 'agents'], ['背景終端 1', 'shell'], ['筆記 2', 'notes']]);
       // Off the overview nothing jumps.
       assert.ok(status(m, { tab: 'tasks', entry: away, gateAt: NOW - 1000 }).every((r) => r.jump === undefined));
   });
   ```

3. 改 `tests/pane-lang.test.js`。

   In `tests/pane-lang.test.js`, in the test `say both joins the Chinese and the English label, ...` (`:46`), replace the line `assert.equal(say('both', 'tab.todo'), 'TODO');` (`:55`) with:

   ```js
       assert.equal(say('both', 'tab.spend'), '花費(Spend)');
   ```

   In `tests/pane-lang.test.js`, in the same test, replace the line `assert.equal(say('zh', 'summary.todo', { n: 3 }), '待辦 3');` (`:58`) with:

   ```js
       assert.equal(say('zh', 'summary.notes', { n: 3 }), '筆記 3');
   ```

   In `tests/pane-lang.test.js`, in the test `the spend cards and the main row share one naming, ...` (`:100`), replace `for (const tab of ['agents', 'tasks', 'away', 'notes', 'todo']) assert.ok(say('en', 'view.' + tab).length > 0, tab);` (`:110`) with:

   ```js
       for (const tab of ['agents', 'shell', 'tasks', 'notes', 'spend']) for (const k of ['view.', 'ask.']) assert.ok(say('en', k + tab).length > 0, k + tab);
   ```

   In `tests/pane-lang.test.js`, append at the end of the file:

   ```js
   test('the six tab names, and 不明 for a Remote Control that could not be read', async () => {
       const { say } = await load();
       assert.deepEqual(['overview', 'agents', 'shell', 'tasks', 'notes', 'spend'].map((t) => say('zh', 'tab.' + t)), ['總覽', '代理', 'Shell', '任務', '筆記', '花費']);
       assert.equal(say('both', 'tab.shell'), 'Shell');
       assert.equal(say('zh', 'band.remoteUnknown'), '不明');
       assert.equal(say('en', 'band.remoteUnknown'), 'unknown');
   });
   ```

4. 跑測試，看它失敗：

   ```sh
   node --test tests/pane-status.test.js tests/pane-lang.test.js
   ```

5. 改字表。

   In `hooks/pane-lang.ts`, in `ZH`, after `'band.remote': '遠端',` (`:17`), add:

   ```ts
     // design §4: a Remote Control state that could not be read
     'band.remoteUnknown': '不明',
   ```

   In `hooks/pane-lang.ts`, in `ZH`, replace from the comment `// hooks/pane-status.ts statusRows: a tab with nothing of its own to list says what fills it` through `'tab.todo': 'TODO',` (`:75-91`) with:

   ```ts
     // hooks/pane-status.ts statusRows: a tab with nothing of its own to list says what fills it
     'view.agents': '目前沒有代理。派出代理後，這裡會列出來。',
     'view.shell': '目前沒有背景終端。開背景指令後，這裡會列出來。',
     'view.tasks': '還沒有計畫步驟。plan 站寫好計畫後，這裡列出每一步和誰在做。',
     'view.notes': '這個任務還沒有筆記。',
     'view.spend': '還沒有額度或花費的讀數。',
     // design §1: the question each tab but the overview answers, its first row
     'ask.agents': '誰在跑、跑多久、誰派了誰？',
     'ask.shell': '哪些背景指令還在跑、結果如何？',
     'ask.tasks': '走到哪、還剩什麼？',
     'ask.notes': '這個任務記下了什麼？',
     'ask.spend': '錢和額度花在哪？',
     'summary.agents': '代理 {n}',
     'summary.shells': '背景終端 {n}',
     'summary.notes': '筆記 {n}',
     'summary.tasks': '計畫步驟 {d}/{n}',
     'tab.overview': '總覽',
     'tab.agents': '代理',
     'tab.shell': 'Shell',
     'tab.tasks': '任務',
     'tab.notes': '筆記',
     'tab.spend': '花費',
   ```

   In `hooks/pane-lang.ts`, in `EN`, after `'band.remote': 'remote',` (`:129`), add:

   ```ts
       'band.remoteUnknown': 'unknown',
   ```

   In `hooks/pane-lang.ts`, in `EN`, replace from `'view.agents': 'No agents or background shells yet. ...',` through `'tab.todo': 'TODO',` (`:182-197`) with:

   ```ts
       'view.agents': 'No agents yet. They are listed here once one is sent.',
       'view.shell': 'No background shells yet. They are listed here once one is started.',
       'view.tasks': 'No plan steps yet. Once the plan stage writes a plan, each step and who works on it is listed here.',
       'view.notes': 'This task has no notes yet.',
       'view.spend': 'No quota or spend reading yet.',
       'ask.agents': 'Who is running, for how long, and who sent whom?',
       'ask.shell': 'Which background commands still run, and how did they end?',
       'ask.tasks': 'Where is the task, and what is left?',
       'ask.notes': 'What has this task noted?',
       'ask.spend': 'Where did the money and the quota go?',
       'summary.agents': 'agents {n}',
       'summary.shells': 'shells {n}',
       'summary.notes': 'notes {n}',
       'summary.tasks': 'tasks {d}/{n}',
       'tab.overview': 'Overview',
       'tab.agents': 'Agents',
       'tab.shell': 'Shell',
       'tab.tasks': 'Tasks',
       'tab.notes': 'Notes',
       'tab.spend': 'Spend',
   ```

6. 改 `hooks/pane-status.ts` 的分頁、型別與遠端。

   In `hooks/pane-status.ts`, replace `export const TABS = ['overview', 'agents', 'tasks', 'away', 'notes', 'todo'] as const` (`:111`) with:

   ```ts
   // design §1: six tabs, each answering one question. Away went into tasks; the TODO is the station's alone.
   export const TABS = ['overview', 'agents', 'shell', 'tasks', 'notes', 'spend'] as const
   ```

   In `hooks/pane-status.ts`, replace the Task 2 line `export type Row = { block: string; segs: Seg[]; who?: string; agent?: AgentRow }` with:

   ```ts
   // `jump` (the overview alone, design §2): the tab a press on the row opens, or 'gate' for the station's gate page.
   export type Row = { block: string; segs: Seg[]; who?: string; agent?: AgentRow; jump?: Tab | 'gate' }
   ```

   In `hooks/pane-status.ts`, in `StatusInput`, replace the two comment lines above `remote?: boolean | null` (`:167-168`) with:

   ```ts
     // F12: whether Remote Control is connected (Claude Code's session file, bridgeSessionId; hooks/pane.ts remoteOf).
     // null is a reading that failed and draws 遠端 不明 (design §4); absent draws no 遠端 mark.
   ```

   In `hooks/pane-status.ts`, in `RAILS`, after `view: WHERE,` (`:181`), add:

   ```ts
     ask: WHERE,
   ```

   In `hooks/pane-status.ts`, replace the comment and first line of `remoteSegs` — `// F12: 遠端 ✓ in CONNECTED ...` through `if (typeof remote !== 'boolean') return []` (`:329-331`) — with:

   ```ts
   // F12: 遠端 ✓ in CONNECTED while Remote Control is connected, ✗ in grey when not; design §4: 不明 in grey where
   // the reading failed (null). Absent draws nothing.
   function remoteSegs(remote: boolean | null | undefined, lang?: Lang, lead = ' · '): Seg[] {
     if (remote === undefined) return []
     if (remote === null) return [dim(`${lead}${say(lang, 'band.remote')} ${say(lang, 'band.remoteUnknown')}`)]
   ```

7. 改 `statusRows` 的分頁篩選與總覽。

   In `hooks/pane-status.ts`, in `statusRows`, replace the whole `if (tab) { ... }` block that follows the `todo` block (`:746-774`) with:

   ```ts
     if (tab) {
       // design §1: what each tab draws besides the gate and the clash, which every tab keeps. Away went into Tasks,
       // and the TODO is the station's alone (the terminal, with no tab, still draws its block).
       const OWN: Record<Tab, string[]> = { overview: [], agents: ['agents'], shell: ['shells'], tasks: ['tasks', 'away'], notes: ['notes'], spend: ['limits', 'spend'] }
       const VIEW: Record<Tab, string[]> = { ...OWN, overview: ['task', 'away', 'limits'], tasks: ['task', ...OWN.tasks] }
       const alarm = (block: Row[]): boolean => ['gate', 'clash'].includes(block[0].block)
       const kept = blocks.filter((block) => alarm(block) || VIEW[tab].includes(block[0].block))
       blocks.length = 0
       // The gate and the clash first, then the tab's own blocks in the order they were made.
       blocks.push(...kept.filter(alarm), ...kept.filter((block) => !alarm(block)))
       if (tab === 'overview' || tab === 'spend') {
         const spend = spendBlock(input.main, input.agents ?? [], inner, lang)
         if (spend.length) blocks.push(spend)
       }
       // A tab with nothing of its own says what fills it, so a press on it shows it changed.
       if (tab !== 'overview' && !blocks.some((block) => OWN[tab].includes(block[0].block))) {
         blocks.push(wrap(say(lang, `view.${tab}` as Word), inner).map((t) => row('view', dim(t))))
       }
       // design §1: the question the tab answers is its first row.
       if (tab !== 'overview') blocks.unshift(wrap(say(lang, `ask.${tab}` as Word), inner).map((t) => row('ask', dim(t))))
       if (tab === 'overview') {
         // design §2: a count row a kind, each a press to its tab; the TODO card is gone.
         const plan = input.plan
         const parts: [string, Tab][] = plan && plan.tasks.length ? [[say(lang, 'summary.tasks', { d: plan.tasks.filter((t) => plan.done.includes(t.n)).length, n: plan.tasks.length }), 'tasks']] : []
         const counts: [Word, number, Tab][] = [['summary.agents', (input.agents ?? []).length, 'agents'], ['summary.shells', (input.shells ?? []).length, 'shell'], ['summary.notes', allNotes.length, 'notes']]
         for (const [word, n, to] of counts) if (n > 0) parts.push([say(lang, word, { n }), to])
         if (parts.length) blocks.push(parts.map(([t, to]): Row => ({ ...row('summary', dim(cut(t, inner))), jump: to })))
       }
     }
   ```

   In `hooks/pane-status.ts`, in `statusRows`, replace the overview sort — the comment `// F12: the overview in OVERVIEW's order — the gate, the clash and away above the task.` and its `if (tab === 'overview') { ... }` (`:779-783`) — with:

   ```ts
     // F12: the overview in OVERVIEW's order — the gate, the clash and away above the task. design §2: every block
     // but the clash and the foot is a press — the gate to the station's gate page, the rest to the tab that answers it.
     if (tab === 'overview') {
       const at = (block: Row[]): number => (OVERVIEW as readonly string[]).indexOf(block[0].block)
       blocks.sort((a, b) => at(a) - at(b))
       const JUMP: Record<string, Tab | 'gate'> = { gate: 'gate', task: 'tasks', away: 'tasks', limits: 'spend', spend: 'spend' }
       blocks.forEach((block, i) => {
         const to = Object.hasOwn(JUMP, block[0].block) ? JUMP[block[0].block] : undefined
         if (to) blocks[i] = block.map((r) => ({ ...r, jump: to }))
       })
     }
   ```

8. 跑測試，看它通過；再跑一次 P2 的測試，把和步驟 1 相比新轉紅的測試名記下來（那些等 P2，不在本組修）：

   ```sh
   node --test tests/pane-status.test.js tests/pane-lang.test.js
   node --test tests/pane-svg.test.js
   ```

9. Commit（訊息最後一行列出步驟 8 記下的 P2 紅燈，沒有就寫 `pane-svg: unchanged`）：

   ```sh
   git add hooks/pane-status.ts hooks/pane-lang.ts tests/pane-status.test.js tests/pane-lang.test.js
   git commit -m "feat(pane): six tabs with their questions, overview jumps, remote unknown"
   ```

## Coverage

| promise | task |
|---|---|
| 分頁改成六個：總覽 · 代理 · Shell · 任務 · 筆記 · 花費（`TABS` in `hooks/pane-status.ts:111`），離開併進任務，TODO 拿掉。 | Task 3 |
| 六顆 pill 在 41 欄（328px）內不截斷；放不下時先拿掉有數字那幾顆的圖示，再拿掉全部圖示。 | struck — 畫面面，屬 P2（`hooks/pane-svg.ts`），見索引 P2 列 |
| 每個非總覽分頁第一行寫它回答的問題。 | Task 3 |
| 每塊可點：路線與離開 → 任務；代理卡 → 代理；背景終端卡 → Shell；筆記卡 → 筆記；額度與花費 → 花費；gate 開 station gate 頁；衝突不可點。 | Task 3（資料面 `Row.jump`；› 與 hit 是 P2） |
| 待辦卡拿掉。 | Task 3（總覽不再算待辦；卡片本身的繪製是 P2） |
| 只有 gate、衝突、離開、plan 與完整代理同時出現才捲動。 | struck — 畫布高度與捲動屬 P2（`hooks/pane-svg.ts`、`hooks/pane.ts`） |
| 每個有子 agent 的列都能摺疊，每一層都行（解「Pane｜Agents 樹不能逐層收合」）。 | Task 2 |
| 每列顯示自己的花費；收起時顯示子樹合計 Σ。 | Task 2 |
| 每層最多 8 列，其餘收成「還有 N 個」（解「Pane｜Agents 畫面打不開」）。 | Task 2 |
| 開始後不再回報的 agent 算「停住」，不算在跑（解「Pane 計數｜卡住的算 running」）。 | Task 1, Task 2 |
| 路線圖改成站點時間線：一站一點，目前站放大並寫已用分鐘，已走站寫各自分鐘。 | struck — §4 屬 P2（`routeSvg`） |
| 底部改成一行 app 式狀態列：模型晶片（effort 用強度條）、遠端晶片（已連線 / 未連線 / 不明）、版本、開 station 與換語言兩個圖示按鈕。 | struck — §4 屬 P2（`footSvg`）；「不明」的字與文字列在 Task 3 |
| `remoteOf`（`hooks/pane.ts:377`）讀不到時回 `null`，畫成「不明」，不再當成未連線。 | struck — `remoteOf` 屬 P2；`StatusInput.remote` 的 `null` 畫成「遠端 不明」在 Task 3 |
| pane-26 完成條件：超過 200 筆結束紀錄和過期 end-null 兩種 agent 都不算 running | Task 1, Task 2 |
| pane-27 完成條件：三層樹切換某節點只隱藏與顯示它自己的後代，展開時孫節點會畫出來 | Task 2 |
| pane-28 完成條件：大量 agent 時代理頁列數在有界範圍內 | Task 2 |
