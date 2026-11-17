---
status: design-intent
last_verified: 2026-11-18
---

# Pane 重新設計：畫面與接線（P2 pane-draw）Implementation Plan

**Goal:** 把 P1 給的六頁資料畫成 Desktop Pane：分頁 pill 不截斷、總覽每塊帶 › 可跳頁、代理樹逐層摺疊並標花費、路線圖改站點時間線、底部改一行狀態列，`remoteOf` 讀不到回 `null`，ask entry 也展開面板。
**Architecture:** 畫法全在 `hooks/pane-svg.ts`（純函式，`tests/pane-svg.test.js` 在 node 下直接跑）；`hooks/pane.ts` 只接線：分頁計數、點擊對應改用各層自己的 `hitAt`、`state.collapsed`、`remoteOf` 的 `null`。新的可點區塊沿用既有的 hit layer（`hooks/pane-tabs.ts` 的 Client 不用改邏輯），每個可點 Svg 都是整列高。
**Tech Stack:** Claude Code mod 引擎（`ui.render` 的 Svg 與 Client 元素）、TypeScript 由 node 直接載入（無 tsc 步驟）、`node:test`。
**Spec:** [../../../.fankeel/build/task-20261117T162222/design.md](../../../.fankeel/build/task-20261117T162222/design.md)
**Planned at:** 20fa06391

索引：[2026-11-18-todo-sweep-index.md](2026-11-18-todo-sweep-index.md)，本組 P2，等 P1 與 E。Mockup：`.fankeel/build/2026-11-18-pane-redesign/mockup.html`（右邊四框；路線圖取 strip 的 B 站點時間線）。

## Global Constraints

- Node `>=22.13`（`package.json` engines）；根目錄 `package.json` 沒有 `dependencies`，不得新增任何套件。
- 測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`；實作者只跑自己的測試檔，例如 `node --test tests/pane-svg.test.js`。
- 引擎拒絕「把 `$` 交給 closure」的模組（`hooks/pane.ts:924` 的註解）：新函式一律宣告在模組頂層，`$` 只當參數傳。
- mod 讀不到 `lib/`（`hooks/pane-status.ts:113-114`）：`hooks/` 下的檔不得 import `lib/`。
- Svg 的 `source` 上限 `SVG_MAX = 131072` 字元（`hooks/pane-svg.ts:16`）；超過就留成文字列（`paneParts` 的 `draw`）。
- Pane 寬 41 格、每格 `CELL_PX = 8`，共 328px；一列 `ROW_PX = 16`。帶 hit layer 的 Svg 高度必須是整列：`tests/pane-svg.test.js:650` 斷言 `h === box.props.height * 16`。
- 顏色只用既有常數（`WHERE`、`LINE`、`LIT`、`WHERE_HI`、`WHERE_LO`、`DIM`、`GUARD`、`FLAG`、`OUT`、`DONE`、`CONNECTED`、`INK`、`TODO`）：`tests/pane-svg.test.js:791` 斷言邊框 3:1、灰字 4.5:1，淺色底靠每個 Svg 的 `THEME` style。
- Open station 是 Pane 唯一的實心按鈕（`class="solid"`）；分頁 pill 永不實心（`tests/pane-svg.test.js:693`）。
- TS 檔：兩格縮排、無分號、單引號；測試檔：`'use strict'`、四格縮排、分號。
- commit 格式：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（`.fankeel/profile.json` `commit.format`）。
- 文件正文用繁體中文（`.fankeel/profile.json` `model.lang`）；`docs/02-architecture/users.md` 原本是英文段落，照原語言改寫。
- dispatch.floor 是 `sonnet`（`lib/profile.js:34` builtin，profile 沒有覆寫）。

## Risks

- P1 的 `statusRows` 列形狀與今天不同（代理列仍以 `○`／`●` 段開頭、其後是標題段與 ` · ` 開頭的 meta 段；總覽的可點塊不再有摺疊標題列）— Task 1、Task 2 — 動手前先跑 `node -e` 印出 `statusRows` 對本檔測試 fixture 的列（Task 1 第 1 步），段落位置不同就照實際位置改 `agentsSvg` 的讀法，摺疊標題仍在就保留 `plain` 的過濾（它只是不畫標題）。
- P1 改了 `TABS`（`away`、`todo` 拿掉）與字詞，`tests/pane-svg.test.js`、`tests/pane.test.js` 裡寫死舊分頁名的既有測試會紅 — Task 1（pane-svg.test.js）、Task 3（pane.test.js）— 各自先跑一次自己的測試檔，把只因舊分頁名而紅的斷言改成新六頁，不改別的語意。
- 總覽在「衝突 + plan、沒有 gate／離開／代理」時要放得進 32 列 — Task 1 — 先量 `drawn({ client: true })` 每個部件的列數（第 1 步印出），超過時縮的是本組的畫法（時間線 3 列、可點塊不畫空白列），不是 P1 的資料。
- 本組依賴 P1 的 `card.stalled`（`hooks/pane-lang.ts`，值是不帶 `{n}` 的「停住」／`stalled`，數字由本組接在前面）、`AgentFile.wrote` 與 `agentTree` 的第四個參數 `now`（`hooks/pane-agents.ts`）— Task 1、Task 3 — 動手前 `grep -n "card.stalled" hooks/pane-lang.ts` 與 `grep -n "wrote" hooks/pane-agents.ts`；沒有就是 P1 還沒落地，停下回報。
- Task 3 填了 `wrote` 之後，`tests/pane.test.js` 的 fake 沒設 mtime 的檔一律是 `1`（`tests/pane.test.js:23`），`agentRig` 裡在跑的 `run1` 會被判成停住，`1 在跑` 的既有斷言會紅 — Task 3 — `agentRig` 給 `agent-run1.jsonl` 設當下的 mtime（第 1 步）；其他只因此而紅的測試同樣給在跑 agent 的 transcript 設 `Date.now()`。
- 別組的測試檔（`tests/pane-status.test.js:746-749` 斷言 `m.tabAt === undefined`，指的是 pane-status 模組，不受影響）— none found 其他依賴 `routeSvg`／`footSvg`／`tabAt` 的測試檔（`grep -ln` 只命中三個 pane 測試檔）。

## Task 1: 分頁 pill 寬度規則、總覽跳頁與不捲動

**Flows:** F2, F3, F5, F6, F7, F8

**Files:**
- Modify: `hooks/pane-svg.ts` — `tabPills`／`tabsSvg`／`tabAt` 加計數與圖示退讓規則、新 `tabCounts`；`ICON` 加 `shell`、`spend`；`cardsOf` 拿掉待辦卡、Shell 卡跳 `shell`、停住不算在跑；新 `GO_PX`／`jumpAct`／`whole`／`stack`／`linesSvg`／`goOver`／`routeSpan`；`gateSvg`、`limitsSvg` 加 `inset`；`paneParts` 的跳頁分支
- Read: `hooks/pane-status.ts` — `TABS`、`Tab`、`Row.jump`、`StatusInput`（P1 產出）
- Read: `hooks/pane-agents.ts` — `AgentNode.stalled`（P1 產出）
- Test: `tests/pane-svg.test.js`

**Interfaces:**
- Consumes: `TABS`（六頁：overview, agents, shell, tasks, notes, spend）、總覽跳頁 hit（P1 的 Row 多出的 jump 欄位，值為 Tab 或 gate）、`AgentNode.stalled`、`card.stalled`（P1，見索引 `## 共用介面`）
- Produces: `tabCounts(input: StatusInput): Partial<Record<Tab, string>>`；`tabsSvg(active: Tab, cols: number, lang?: Lang, mark?: Mark, counts?: Partial<Record<Tab, string>>)`；`tabAt(x, y, cols, lang?, counts?)`；`whole(source: string): string`；hit layer id `jump-<block>`，其 `Hit.act` 為 `{ press: 'tab', tab }` 或 `{ press: 'station', to: '#/s/<id>/gate' }`

**Dispatch:** implementer, sonnet — 計畫帶了全部程式；照抄加測試。

1. 先看 P1 給的列。跑：

   ```
   node -e "import('./hooks/pane-status.ts').then(async (s) => { const { entry } = { entry: { task: 't', stage: 'build', active: true, route: ['survey','design','plan','build','verify','land'], clock: {}, claims: [] } }; for (const r of s.statusRows({ id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: Date.now(), tab: 'overview' })) console.log(r.block, r.jump ?? '-', JSON.stringify(r.segs.map((g) => g.text))) })"
   ```

   確認總覽列帶 `jump`。沒有 `jump` 欄位代表 P1 還沒落地，停下回報，不往下做。

2. 寫會紅的測試。在 `tests/pane-svg.test.js` 檔尾加：

   ```js
   test('§1: six pills stay on one row uncut at 41 cells; short of room the counted pills drop their icon first, then every pill does', async () => {
       const { tabsSvg } = await load('pane-svg');
       const icons = (s) => s.split('scale(0.5)').length - 1;
       const plain = tabsSvg('overview', 41, 'zh');
       assert.equal(plain.rows, 3);
       assert.equal(icons(plain.source), 6);
       assert.equal(icons(tabsSvg('overview', 41, 'zh', undefined, { agents: '4' }).source), 5);
       for (const counts of [{ agents: '4', shell: '1', tasks: '2/5' }, { agents: '362', shell: '12', tasks: '23/23' }]) {
           const got = tabsSvg('overview', 41, 'zh', undefined, counts);
           assert.equal(got.rows, 3, JSON.stringify(counts));
           assert.equal(icons(got.source), 0);
           for (const h of got.hits) {
               assert.ok(h.x >= 2.99 && h.x + h.w <= 41 * 8 - 2.99, JSON.stringify(h));
               assert.ok(words(got.source).includes(h.name), 'a label was cut: ' + h.name);
           }
       }
   });

   test('tabCounts: the agents running less the stalled, the shells running, the plan done of all; nothing where it is 0', async () => {
       const { tabCounts } = await load('pane-svg');
       const a = (id, end, stalled = false, kids = []) => ({ id, title: id, type: 't', model: 'm', effort: 'e', at: NOW, end, tokens: null, kids, stalled });
       const agents = [a('r', null, false, [a('k1', null, true), a('k2', NOW)]), a('g', null)];
       const shells = [{ id: 's1', command: 'npm test', at: NOW, end: null, code: null }, { id: 's2', command: 'x', at: NOW, end: NOW, code: 1 }];
       const base = { id: 'x', entry, others: [], cols: 41, room: 32, now: NOW };
       assert.deepEqual(tabCounts(Object.assign({}, base, { agents, shells, plan: planOf(5, 2) })), { agents: '2', shell: '1', tasks: '2/5' });
       assert.deepEqual(tabCounts(Object.assign({}, base, { plan: null })), {});
   });

   test('F2, F5-F8: an overview block with a jump is one drawing with its › and one target, a tab or the gate page; the clash has none', async () => {
       const { paneParts } = await load('pane-svg');
       const rail = { text: '▌' };
       const r = (block, text, jump) => Object.assign({ block, segs: [rail, { text }] }, jump ? { jump } : {});
       const gap = (block) => ({ block, segs: [] });
       const stations = ['survey', 'design', 'plan', 'build', 'verify', 'land'].flatMap((s, i) => (i ? [{ text: ' › ' }, { text: s }] : [{ text: s }]));
       const rows = [r('gate', 'gate 在等', 'gate'), r('gate', '帶這 21 條進 plan？', 'gate'), gap('clash'), r('clash', '⚑ lib/x.js'),
           gap('away'), r('away', '離開中 12 分', 'tasks'), gap('task'), r('task', 'TODO 全表盤點', 'tasks'), { block: 'task', segs: [rail, ...stations], jump: 'tasks' }];
       const input = { id: 'abc', entry, others: [], plan: null, cols: 41, room: 32, now: NOW, tab: 'overview' };
       const parts = paneParts(input, rows, { client: true, gate: { until: NOW + 40000, at: NOW - 20000 } });
       const by = (id) => parts.find((p) => p.id === id);
       assert.deepEqual(by('jump-gate').hits[0].act, { press: 'station', to: '#/s/abc/gate' });
       assert.deepEqual(by('jump-away').hits[0].act, { press: 'tab', tab: 'tasks' });
       assert.deepEqual(by('jump-task').hits[0].act, { press: 'tab', tab: 'tasks' });
       assert.ok(by('jump-task').source.includes('class="stop"'), 'the task block draws no route');
       for (const id of ['jump-gate', 'jump-away', 'jump-task']) {
           const p = by(id);
           const h = Number(/height="([\d.]+)"/.exec(p.source)[1]);
           assert.equal(h, p.cells * 16, id);
           assert.deepEqual([p.hits[0].x, p.hits[0].y, p.hits[0].w, p.hits[0].h], [0, 0, 328, h], id);
           assert.ok(p.source.includes('<polyline points="318,'), id + ' draws no ›');
       }
       assert.ok(!parts.some((p) => p.id === 'jump-clash'));
   });

   test('F5-F8 on the engine: a press on a jumping block opens the tab it names; the overview with the clash and a plan fits 32 rows unscrolled', async () => {
       const { pane, hooks, $ } = await drawn({ client: true });
       const tree = await pane('desktop');
       const tallOf = (n) => (n.tag === 'Box' && n.props.height ? n.props.height : n.tag === 'Svg' ? Math.ceil(Number(/height="([\d.]+)"/.exec(n.props.source)[1]) / 16) : 1);
       assert.ok(kids(tree).reduce((n, c) => n + tallOf(c), 0) <= 32, kids(tree).map(tallOf).join(','));
       const jumps = layers(tree).filter((l) => l.client.props.id.startsWith('jump-') && /前往/.test(l.client.props.targets[0].name));
       assert.ok(jumps.length >= 2, layers(tree).map((l) => l.client.props.id).join(','));
       for (const l of jumps) {
           const t = l.client.props.targets[0];
           await press(hooks, $, l.client.props.id, { x: t.x + Math.floor(t.w / 2), y: t.y });
           assert.ok(tabBar(await pane('desktop')).children[0].props.alt.includes('▸' + /前往(.+)$/.exec(t.name)[1]), t.name);
           await hooks['ui.message']($, { data: { id: 'tabs', at: 0 } }, async () => 'next');
       }
   });
   ```

3. 跑 `node --test tests/pane-svg.test.js`，看這四條紅（`tabCounts` 不存在、`jump-*` 沒有）。

4. 在 `hooks/pane-svg.ts` 第 6 行換掉 import（拿掉 `TODO_STATES`，待辦卡不再畫）：

   ```ts
   import { TODO, GUARD, CONNECTED, FLAG, WHERE, INK, RAMP, stageColor, claimsOf, ago, DONE, OUT, TABS, RAILS } from './pane-status.ts'
   ```

   `hooks/pane-svg.ts` 的 `ICON`（第 208 行起）在 `shells:` 那一行之後加兩個分頁圖示（Lucide terminal 與 wallet）：

   ```ts
     shell: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
     spend: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
   ```

5. `hooks/pane-svg.ts` 的 `gateSvg`（第 107 行）簽名與秒數那一行改成留出右端 `inset`：

   ```ts
   export function gateSvg(gate: { until: number; at: number | null }, now: number, cols: number, lang?: Lang, inset = 0): string {
   ```

   同一檔 `hooks/pane-svg.ts`：

   ```ts
     b += text(W - 4 - inset - px(secs), 20.5, secs, { fill: GUARD, bold: true })
   ```

   `hooks/pane-svg.ts` 的 `limitsSvg`（第 129-131 行）同樣：

   ```ts
   export function limitsSvg(context: Context | null, limits: Limit[], now: number, cols: number, inset = 0): string {
     const W = paneW(cols)
     const LW = Math.max(40, W - LIMIT_X - 124 - inset)
   ```

6. `hooks/pane-svg.ts` 的 `cardsOf`（第 467-497 行）整段換成：

   ```ts
   type Card = { k: 'agents' | 'shells' | 'notes'; tab: Tab; n: number; parts?: [number, string, 'ring' | 'dot' | 'sq', string][]; note?: string }
   // The overview's counts as cards, each opening its tab (design §2): the agents running, stalled and done — a stalled
   // one (AgentNode.stalled) is not running —, the shells running, ended and failed, the notes with the newest.
   // The TODO card is gone: TODO lives on the station.
   function cardsOf(input: StatusInput): Card[] {
     const lang = input.lang
     const cards: Card[] = []
     const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
     const agents = all(input.agents ?? []).filter((a) => !a.group)
     if (agents.length) {
       const run = agents.filter((a) => a.end === null && !a.stalled).length
       const stalled = agents.filter((a) => a.end === null && a.stalled).length
       const done = agents.length - run - stalled
       cards.push({ k: 'agents', tab: 'agents', n: agents.length, parts: [[run, OUT, 'ring', say(lang, 'card.run', { n: run })], [stalled, GUARD, 'ring', `${stalled} ${say(lang, 'card.stalled')}`], [done, DONE, 'dot', say(lang, 'card.done', { n: done })]] })
     }
     const shells = (input.shells ?? []).filter((s) => s.end === null || input.now - s.end < KEEP_MS)
     if (shells.length) {
       const run = shells.filter((s) => s.end === null).length
       const bad = shells.filter((s) => s.end !== null && s.code !== null && s.code !== 0).length
       const ended = shells.length - run - bad
       cards.push({ k: 'shells', tab: 'shell', n: shells.length, parts: [[run, OUT, 'ring', say(lang, 'card.run', { n: run })], [ended, DONE, 'dot', say(lang, 'card.ended', { n: ended })], [bad, FLAG, 'dot', say(lang, 'card.failed', { n: bad })]] })
     }
     const notes = input.entry ? list(input.entry.notes) : []
     if (notes.length) cards.push({ k: 'notes', tab: 'notes', n: notes.length, note: notes[notes.length - 1] })
     return cards
   }
   ```

7. `hooks/pane-svg.ts` 第 696-752 行（`tabPills`、`tabsSvg`、`tabAt`）整段換成：

   ```ts
   // What a pill says after its name: the agents running (a stalled one is not, AgentNode.stalled), the shells running,
   // the plan's steps done of all; nothing where the count is 0 or there is no plan.
   export function tabCounts(input: StatusInput): Partial<Record<Tab, string>> {
     const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
     const run = all(input.agents ?? []).filter((a) => !a.group && a.end === null && !a.stalled).length
     const shells = (input.shells ?? []).filter((s) => s.end === null).length
     const plan = input.plan
     const out: Partial<Record<Tab, string>> = {}
     if (run) out.agents = String(run)
     if (shells) out.shell = String(shells)
     if (plan && plan.tasks.length) out.tasks = `${plan.done.filter((n) => plan.tasks.some((t) => t.n === n)).length}/${plan.tasks.length}`
     return out
   }

   type Pill = { x: number; y: number; w: number; h: number; icon: boolean }
   // The tab pills (design §1): each as wide as its label, its count and its 12px icon with 4px each side, the row's
   // slack shared among them. The six stay on one row uncut: short of room the pills with a count drop their icon first,
   // then every pill does; only labels too wide even bare split three and three, the bar five rows tall instead of three.
   function tabPills(cols: number, lang?: Lang, counts: Partial<Record<Tab, string>> = {}): { rows: number; labels: string[]; pills: Pill[] } {
     const W = paneW(cols)
     const labels = TABS.map((name) => say(lang, `tab.${name}`) + (counts[name] ? ` ${counts[name]}` : ''))
     const PADX = 8
     const ICON_W = 16
     const GAP = 4
     const X0 = 3
     const room = W - 2 * X0
     const span = (idx: number[], icons: boolean[]): number => idx.reduce((n, i) => n + px(labels[i]) + PADX + (icons[i] ? ICON_W : 0), 0) + GAP * (idx.length - 1)
     const all = TABS.map((_, i) => i)
     const tries = [TABS.map(() => true), TABS.map((name) => !counts[name]), TABS.map(() => false)]
     const fit = tries.find((icons) => span(all, icons) <= room)
     const icons = fit ?? tries[0]
     const k = Math.ceil(TABS.length / 2)
     const lines = fit ? [all] : [all.slice(0, k), all.slice(k)]
     const h = fit ? 32 : 28
     const pills: Pill[] = []
     lines.forEach((idx, r) => {
       const slack = (room - span(idx, icons)) / idx.length
       let x = X0
       for (const i of idx) {
         const w = px(labels[i]) + PADX + (icons[i] ? ICON_W : 0) + slack
         pills[i] = { x, y: (fit ? 8 : 6) + r * 36, w, h, icon: icons[i] }
         x += w + GAP
       }
     })
     return { rows: fit ? 3 : 5, labels, pills }
   }

   // The tab bar. A pill at rest is a LINE outline with grey words; the selected one a WHERE outline 1.5px wide, tinted
   // 0.12, with a 2px underline and bold LIT words — never filled, so Open station stays the Pane's one solid button.
   // Under the pointer a pill is tinted 0.2 with a WHERE border and LIT words, 1px higher; held down tinted 0.5 with a
   // LIT border, 1px lower. Its hits are the pills where they rest; `counts` is tabCounts.
   export function tabsSvg(active: Tab, cols: number, lang?: Lang, mark?: Mark, counts: Partial<Record<Tab, string>> = {}): { source: string; alt: string; rows: number; hits: Hit[] } {
     const { rows, labels, pills } = tabPills(cols, lang, counts)
     let body = ''
     const hits = TABS.map((name, i): Hit => {
       const on = name === active
       const state = stateOf(mark, 'tabs', i)
       const label = labels[i]
       const p = pills[i]
       const y = p.y + lift(state)
       body += `<rect x="${r1(p.x + 0.5)}" y="${r1(y + 0.5)}" width="${r1(p.w - 1)}" height="${p.h - 1}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, on ? 0.12 : 0)}" stroke="${edgeOf(state, on ? WHERE : LINE)}" stroke-width="${on ? 1.5 : 1}"/>`
       if (on) body += `<rect x="${r1(p.x + 8)}" y="${y + p.h - 5}" width="${r1(p.w - 16)}" height="2" rx="1" fill="${WHERE}"/>`
       const ink = on || state ? LIT : WHERE
       const lx = p.x + p.w / 2 - (px(label) + (p.icon ? 16 : 0)) / 2
       if (p.icon) body += icon(name, lx, y + p.h / 2 - 6, ink, 12)
       body += text(lx + (p.icon ? 16 : 0), y + p.h / 2 + 4, label, { fill: ink, bold: on })
       return { x: p.x, y: p.y, w: p.w, h: p.h, act: { press: 'tab', tab: name }, name: label }
     })
     return { source: svgDoc(paneW(cols), rows * ROW_PX, body), alt: TABS.map((name, i) => `${name === active ? '▸' : ''}${labels[i]}`).join(' / '), rows, hits }
   }

   // The tab whose pill holds cell (x, y) of the bar tabsSvg draws at `cols` in `lang` with `counts`; null between the pills.
   export function tabAt(x: number, y: number, cols: number, lang?: Lang, counts: Partial<Record<Tab, string>> = {}): number | null {
     const hit = hitAt(tabsSvg('overview', cols, lang, undefined, counts).hits, x, y)
     return hit && hit.act.press === 'tab' ? TABS.indexOf(hit.act.tab) : null
   }

   // F2, F5-F8: an overview block that opens a page (Row.jump) keeps GO_PX at its right end for the ›.
   const GO_PX = 14
   const jumpAct = (jump: Tab | 'gate', id: string): Act => (jump === 'gate' ? { press: 'station', to: `#/s/${encodeURIComponent(id)}/gate` } : { press: 'tab', tab: jump })

   // `source` (an svgDoc) made a whole number of rows tall: a hit layer is laid in whole rows.
   export function whole(source: string): string {
     const h = Number(/height="([\d.]+)"/.exec(source)?.[1] ?? 0)
     const H = rowsOf(h) * ROW_PX
     return H === h ? source : source.replace(/height="[\d.]+" viewBox="0 0 ([\d.]+) [\d.]+"/, `height="${H}" viewBox="0 0 $1 ${H}"`)
   }

   // Drawings svgDoc made, one under another as one; '' when all are.
   function stack(cols: number, sources: string[]): string {
     let y = 0
     let b = ''
     for (const s of sources.filter(Boolean)) {
       b += `<g transform="translate(0 ${r1(y)})">${s.slice(s.indexOf('</style>') + 8, -6)}</g>`
       y += Number(/height="([\d.]+)"/.exec(s)?.[1] ?? 0)
     }
     return y ? svgDoc(paneW(cols), rowsOf(y) * ROW_PX, b) : ''
   }

   // Rows as one drawing, a 16px line each without the rail: each segment in its own colour and weight, the line
   // stopping short of `inset` at the right end; '' with no rows.
   function linesSvg(rows: Row[], cols: number, inset = 0): string {
     if (!rows.length) return ''
     const W = paneW(cols)
     let b = ''
     rows.forEach((r, i) => {
       let x = 10
       for (const s of r.segs.slice(1)) {
         const room = W - 4 - inset - x
         if (room <= 8) break
         const t = fitPx(s.text, room)
         b += text(x, i * ROW_PX + 12, t, { fill: s.color ?? LIT, bold: s.bold, title: s.title ?? s.text })
         x += px(t)
       }
     })
     return svgDoc(W, rows.length * ROW_PX, b)
   }

   // The › a jumping block always draws at its right end, grey at rest; under the pointer a tint across the whole block
   // and the › LIT, held down darker (the mockup's a.go).
   function goOver(source: string, cols: number, state: State): string {
     const W = paneW(cols)
     const h = Number(/height="([\d.]+)"/.exec(source)?.[1] ?? 0)
     const at = source.indexOf('</style>') + 8
     const tint = state ? `<rect x="0" y="0" width="${W}" height="${r1(h)}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}"/>` : ''
     const chev = `<polyline points="${W - 10},${r1(h / 2 - 4)} ${W - 6},${r1(h / 2)} ${W - 10},${r1(h / 2 + 4)}" fill="none" stroke="${state ? LIT : WHERE}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`
     return source.slice(0, at) + tint + source.slice(at, -6) + chev + '</svg>'
   }

   // The route rows of a task block as [from, to): right under the route's fold head wherever that head is, else the
   // last run of rows that hold only station names and ` › `.
   function routeSpan(rows: Row[], entry: Entry): [number, number] {
     const route = list(entry.route)
     const isRoute = (r: Row): boolean => r.segs.length > 1 && r.segs.slice(1).every((seg) => route.includes(seg.text) || seg.text === ' › ')
     const top = rows.findIndex((r) => r.segs[1]?.press === 'fold' && r.segs[1]?.fold === 'route')
     let from = top + 1
     let to = from
     if (top >= 0) {
       while (to < rows.length && isRoute(rows[to])) to++
       return [from, to]
     }
     to = rows.length
     while (to > 0 && !isRoute(rows[to - 1])) to--
     from = to
     while (from > 0 && isRoute(rows[from - 1])) from--
     return [from, to]
   }
   ```

8. `hooks/pane-svg.ts` 的 `paneParts`：第 803 行的 `spendBefore` 改成花費有自己一頁，代理頁不再先畫花費：

   ```ts
     const spendBefore = !cats || !entry ? [] : input.tab === 'overview' ? ['foot'] : []
   ```

   `hooks/pane-svg.ts` 第 816 行 `const name = body[0].block` 之後、`const spendTop` 之前插入跳頁分支（gate 的第一列是倒數環，其餘列是題目；可點塊裡的摺疊標題列不畫，只留在 alt）：

   ```ts
       if (name === 'spend') spent = true
       // F2, F5-F8: an overview block that opens a page is one drawing with its › and one target over it all. The cards
       // carry their own targets; the clash opens nothing, so it has no jump.
       const jump = client && entry && input.tab === 'overview' && name !== 'summary' ? body.find((r) => r.jump)?.jump : undefined
       if (jump && entry) {
         const plain = body.filter((r) => r.segs[1]?.press !== 'fold')
         let src = ''
         if (name === 'gate' && more.gate) src = stack(cols, [gateSvg(more.gate, now, cols, lang, GO_PX), linesSvg(plain.slice(1), cols, GO_PX)])
         else if (name === 'limits') src = limitsSvg(more.context ?? null, more.limits ?? [], now, cols, GO_PX)
         else if (name === 'spend' && cats) src = spendSvg(cats, cols, lang).source
         else if (name === 'task') {
           const [from, to] = routeSpan(plain, entry)
           src = stack(cols, [linesSvg(plain.slice(0, from), cols, GO_PX), routeSvg(entry, now, cols, lang), linesSvg(plain.slice(to), cols, GO_PX)])
         } else src = linesSvg(plain, cols, GO_PX)
         src = src ? whole(src) : ''
         if (src && src.length < SVG_MAX - 2048) {
           const id = `jump-${name}`
           const cells = tall(src)
           const to = jump === 'gate' ? say(lang, 'svg.gate') : say(lang, 'card.go', { w: say(lang, `tab.${jump}` as Word) })
           draw(goOver(src, cols, stateOf(more.mark, id, 0)), body, { id, cells, hits: [{ x: 0, y: 0, w: paneW(cols), h: cells * ROW_PX, act: jumpAct(jump, input.id), name: `${altOf([body[0].segs])}。${to}` }] })
           continue
         }
       }
   ```

   `hooks/pane-svg.ts` 第 851-870 行的 `if (name === 'task') { ... }` 改用 `routeSpan`：

   ```ts
       if (name === 'task') {
         // The route rows sit right under the route's fold head, wherever that head is in the block: the main row
         // (hooks/pane-status.ts mainRow) comes after them.
         const [from, to] = routeSpan(rest, entry)
         for (const r of rest.slice(0, from)) if (!head(r, false)) keep([r])
         draw(routeSvg(entry, now, cols, lang), rest.slice(from, to))
         for (const r of rest.slice(to)) if (!head(r, false)) keep([r])
   ```

9. 修既有測試（`tests/pane-svg.test.js`）。第 701-702 行換成新六頁：

    ```js
        for (const word of ['總覽', '代理', 'Shell', '任務', '筆記', '花費']) assert.ok(zh.source.includes('>' + word + '<'), word);
        assert.match(zh.alt, /^總覽 \/ ▸代理 \/ Shell \/ 任務/);
    ```

    第 646-663 行（`every Client hit layer lies over its Svg row for row` 那條的 id 清單與兩次按下）換成：

    同一檔 `tests/pane-svg.test.js`：

    ```js
        assert.equal(found[0].client.props.id, 'tabs');
        assert.equal(found[found.length - 1].client.props.id, 'foot');
        for (const { box, svg, client } of found) {
            const [, w, h] = /^<svg [^>]*width="([\d.]+)" height="([\d.]+)"/.exec(svg.props.source).map(Number);
            assert.equal(h, box.props.height * 16, client.props.id);
            assert.deepEqual([client.props.rows, client.props.height, client.props.columns, client.props.width], [box.props.height, box.props.height, 41, 41], client.props.id);
            assert.equal(w, 41 * 8);
            for (const t of client.props.targets) assert.ok(t.x >= 0 && t.y >= 0 && t.x + t.w <= 41 && t.y + t.h <= box.props.height, `${client.props.id}: ${JSON.stringify(t)}`);
        }
        const cards = found.find((l) => l.client.props.id === 'cards').client.props.targets;
        const note = cards.find((t) => t.name.startsWith('筆記'));
        await press(hooks, $, 'cards', { x: note.x + Math.floor(note.w / 2), y: note.y });
        assert.ok(tabBar(await pane('desktop')).children[0].props.alt.includes('▸筆記'));
    ```

    targets 已是 cells，所以按下點直接取 cell 中心。再跑一次本檔，其餘只因 `away`／`todo` 分頁或待辦卡消失而紅的斷言，改成新六頁的對應值（`grep -n "'todo'\|'away'\|離開\|TODO" tests/pane-svg.test.js` 列出位置）。

10. 跑 `node --test tests/pane-svg.test.js`，全綠。

11. Commit：`feat(pane): 分頁 pill 不截斷、總覽每塊可跳頁`。

## Task 2: 代理樹摺疊與花費、站點時間線、狀態列

**Flows:** F1, F3, F4, F5

**Files:**
- Modify: `hooks/pane-svg.ts` — `Act` 加 `{ press: 'agent'; id }`；`agentsSvg` 改讀 `Row.agent` 並回 hits；`routeSvg` 改站點時間線（刪 `pt`／`sector`／`arc`／`MOTION`／`cutsOf`）；`footSvg` 改一行狀態列；`ICON` 加 `remote`；`paneParts` 的 agents 與 foot 分支
- Read: `hooks/pane-status.ts` — `Row.agent`、`StatusInput.remote`、`StatusInput.collapsed`、`StatusInput.main`、`StatusInput.version`（P1 產出）
- Test: `tests/pane-svg.test.js`

**Interfaces:**
- Consumes: `Row.agent`（id、depth、kids、spend、sum、folded、stalled）、`StatusInput.remote`（boolean 或 null）、`StatusInput.collapsed`（P1）；Task 1 的 `whole(source: string): string`
- Produces: `Act` 多一種 `{ press: 'agent'; id: string }`（索引「摺疊 agent 的 hit」）；hit layer id `agents`，每個有子 agent 的列一個目標

**Dispatch:** implementer, sonnet — 計畫帶了全部程式；照抄加測試。

1. 寫會紅的測試。在 `tests/pane-svg.test.js` 檔尾加：

   ```js
   test('362 agents: at most 8 rows a level, a spend on every agent row, and a folded second level draws no rows under it and Σ its subtree', async () => {
       const { paneParts } = await load('pane-svg');
       const { statusRows } = await load('pane-status');
       const node = (id, kids = [], end = null) => ({ id, title: 'agent ' + id, type: 'fankeel-reader', model: 'sonnet 5.5', effort: 'medium', at: NOW - 5 * M, end, tokens: 1000, spend: { peak: 1000, usd: 0.01, written: 10 }, kids, stalled: false });
       const tree = [node('r0', Array.from({ length: 10 }, (_, i) => node('k' + i, Array.from({ length: 35 }, (_, j) => node(`k${i}-${j}`, [], NOW - M))))), node('r1')];
       const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 2000, now: NOW, agents: tree, tab: 'agents' };
       const draw = (collapsed) => {
           const input = Object.assign({}, base, { collapsed });
           const rows = statusRows(input);
           return { rows: rows.filter((r) => r.block === 'agents' && r.agent), part: paneParts(input, rows, { client: true }).find((p) => p.id === 'agents') };
       };
       const open = draw([]);
       const level = [];
       for (const r of open.rows) {
           level.length = r.agent.depth + 1;
           level[r.agent.depth] = (level[r.agent.depth] || 0) + 1;
           assert.ok(level[r.agent.depth] <= 8, `more than 8 rows under one parent at depth ${r.agent.depth}`);
       }
       assert.equal(words(open.part.source).filter((w) => /^(Σ )?\$\d/.test(w)).length, open.rows.length);
       assert.ok(open.part.hits.some((h) => h.act.press === 'agent' && h.act.id === 'r0'));
       const folded = draw(['k0']);
       assert.ok(!folded.rows.some((r) => r.agent.id.startsWith('k0-')));
       assert.ok(words(folded.part.source).includes('Σ $0.36'), 'Σ is not k0 and its 35 agents at $0.01 each');
   });

   test('§4 timeline: a dot a station on one line, the current one large with its name and minutes, done ones their minutes, ahead hollow', async () => {
       const { routeSvg } = await load('pane-svg');
       const s = routeSvg(entry, NOW, 41);
       assert.match(s, /^<svg [^>]*height="48"/);
       const dots = [...s.matchAll(/<g class="stop"><title>([^<]*)<\/title><circle cx="([\d.]+)" cy="12" r="(\d+)" fill="([^"]+)"/g)];
       assert.deepEqual(dots.map((d) => d[3]), ['4', '4', '4', '7', '4', '4']);
       assert.deepEqual(dots.slice(4).map((d) => d[4]), ['none', 'none']);
       for (const w of ['11分', '37分', '20分', 'build 47分']) assert.ok(words(s).includes(w), w + ' in ' + words(s).join('|'));
       assert.ok(!/<animate/.test(s));
       const long = Object.assign({}, entry, { route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], stage: 'verify', clock: Object.assign({}, entry.clock, { build: [NOW - 1300 * M, NOW - 1234 * M], verify: [NOW - 1234 * M, null] }), waited: {} });
       const xs = [...routeSvg(long, NOW, 41).matchAll(/<text x="([\d.]+)"/g)].map((m) => Number(m[1]));
       assert.deepEqual(xs, [...xs].sort((a, b) => a - b), 'the labels are not left to right');
       assert.ok(words(routeSvg(long, NOW, 41)).includes('verify 1234分'));
   });

   test('§4 foot: one status bar of the model chip with a five-step effort bar, the remote chip, the version and two icon buttons', async () => {
       const { paneParts } = await load('pane-svg');
       const { statusRows } = await load('pane-status');
       const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, station: 'http://127.0.0.1:28888/', version: '0.238.2', main: { model: 'opus 5.5', effort: 'medium', spend: null }, remote: true };
       const foot = (over, mark) => {
           const input = Object.assign({}, base, over);
           return paneParts(input, statusRows(input), { client: true, mark }).find((p) => p.id === 'foot');
       };
       const rest = foot({});
       assert.match(rest.source, /^<svg [^>]*height="32"/);
       assert.deepEqual(rest.hits.map((h) => h.key), ['s', 'l']);
       assert.equal(rest.source.split('class="lv on"').length - 1, 2);
       assert.equal(rest.source.split('class="lv"').length - 1, 3);
       assert.ok(words(rest.source).includes('v0.238.2'));
       assert.equal(rest.source.split('class="solid"').length - 1, 1);
       assert.ok(rest.source.includes('<title>遠端 ✓</title>'));
       assert.ok(foot({ remote: false }).source.includes('<title>遠端 ✗</title>'));
       assert.ok(foot({ remote: null }).source.includes('<title>遠端 ?</title>'));
       assert.match(foot({}, { hover: { id: 'foot', at: 0 }, down: null }).source, /class="solid" x="[\d.]+" y="1" [^>]*fill="#a8a8a8"/);
       assert.match(foot({}, { hover: null, down: { id: 'foot', at: 0 } }).source, /class="solid" x="[\d.]+" y="3" [^>]*fill="#767676"/);
       assert.match(foot({ opening: true }, { hover: { id: 'foot', at: 0 }, down: null }).source, /class="solid" x="[\d.]+" y="2" [^>]*fill="#767676"/);
       assert.match(foot({}, { hover: { id: 'foot', at: 1 }, down: null }).source, /fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1"/);
   });
   ```

2. 刪掉被取代的既有測試：`tests/pane-svg.test.js` 第 146 行（`// Route G read back from its Svg`）起到 `route G: a task that has run no minutes...` 那條測試結束（約第 271 行）的全部內容，連同只給它們用的 `deg`、`ringOf`、`routeOf`（刪完 `grep -n "ringOf\|routeOf\|deg(" tests/pane-svg.test.js` 應無結果）；以及第 759-779 行 `the foot: Open station is the one solid fill...` 那條。第 570-575 行那條的名稱與第 575 行改成：

   ```js
   test('nothing the gate row, the meters or the route draw is animated, and the route is never drawn interactive', async () => {
   ```

   同一檔 `tests/pane-svg.test.js`：

   ```js
       assert.equal((mod.routeSvg(entry, NOW, 41).match(/<animate/g) || []).length, 0);
   ```

   第 953 行（沒有 configDir 時）改成在 null 與 false 都成立的形式，嚴格的 `null` 斷言在 Task 3：

   同一檔 `tests/pane-svg.test.js`：

   ```js
       assert.doesNotMatch(await (await remoteRig({ entryData: rcLive, files, env: {} })).tick(), /遠端 ✓/);
   ```

3. 跑 `node --test tests/pane-svg.test.js`，看三條新測試紅。

4. `hooks/pane-svg.ts` 第 42-43 行的註解把 hit layer id 清單改成 `('tabs', 'cards', 'foot', 'agents', \`fold-${fold}\`, \`jump-${block}\`)`，第 189 行的 `Act` 換成：

   ```ts
   export type Act = { press: 'fold'; fold: Fold } | { press: 'lang' } | { press: 'station'; to: string } | { press: 'tab'; tab: Tab } | { press: 'agent'; id: string }
   ```

   `hooks/pane-svg.ts` 的 `ICON` 在 `wf:` 那一行後加（Lucide smartphone）：

   ```ts
     remote: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
   ```

5. 路線時間線。`hooks/pane-svg.ts` 第 283-303 行（`pt`、`sector`、`arc`、`MOTION`）與第 327-403 行（`cutsOf`、舊 `routeSvg`）刪掉，`stopsOf` 留著，在它後面放：

   ```ts
   // The route as a station timeline (design §4), 48px (three rows) tall: a dot a station, evenly spaced on one line
   // that is DONE up to the station the task is at and DIM after it. A station done is a small dot in its RAMP colour
   // with its minutes under it; the one the task is at a large dot with its name and its minutes so far, bold; one
   // ahead a hollow grey ring. A done label that would run into the one after it is left off, and every one before it:
   // the earliest go first. Each dot's <title> carries its minutes and its gate wait. '' when the stage is not on the route.
   export function routeSvg(entry: Entry, now: number, cols: number, lang?: Lang): string {
     const got = stopsOf(entry, now)
     if (!got) return ''
     const { stops, at } = got
     const W = paneW(cols)
     const Y = 12
     const n = stops.length
     const xs = stops.map((_, i) => (n > 1 ? 12 + (i * (W - 24)) / (n - 1) : W / 2))
     const rad = (i: number): number => (i === at ? 7 : 4)
     const mins = (s: Stop): string => say(lang, 'route.min', { n: s.work + s.wait })
     let b = ''
     for (let i = 0; i + 1 < n; i++) {
       b += `<line x1="${r1(xs[i] + rad(i) + 2)}" y1="${Y}" x2="${r1(xs[i + 1] - rad(i + 1) - 2)}" y2="${Y}" stroke="${i < at ? DONE : DIM}" stroke-width="2"/>`
     }
     stops.forEach((s, i) => {
       const tip = s.state === 'ahead' ? s.name : `${s.name} · ${mins(s)}${s.wait ? ` · ${say(lang, 'route.wait', { n: s.wait })}` : ''}`
       const mark = s.state === 'ahead'
         ? `<circle cx="${r1(xs[i])}" cy="${Y}" r="4" fill="none" stroke="${TODO}" stroke-width="1.5"/>`
         : `<circle cx="${r1(xs[i])}" cy="${Y}" r="${rad(i)}" fill="${stageColor(s.name)}"/>`
       b += `<g class="stop"><title>${esc(tip)}</title>${mark}</g>`
     })
     const here = `${stops[at].name} ${mins(stops[at])}`
     const hx = Math.max(2, Math.min(W - 2 - px(here), xs[at] - px(here) / 2))
     let labels = text(hx, 38, here, { fill: LIT, bold: true })
     let left = hx
     for (let i = at - 1; i >= 0; i--) {
       const t = mins(stops[i])
       const x = Math.max(2, xs[i] - px(t) / 2)
       if (x + px(t) > left - 6) break
       labels = text(x, 38, t) + labels
       left = x
     }
     return svgDoc(W, 48, b + labels)
   }
   ```

6. 代理樹。`hooks/pane-svg.ts` 第 435-462 行的 `agentsSvg` 換成：

   ```ts
   // The agents block's rows under its head as a tree (design §3, F5), a 22px row an agent, read from Row.agent: 10px in
   // a level; a chevron where it has agents of its own, down open and right folded, whose press is { press: 'agent', id };
   // a ring while it runs, a GUARD ring once it stalled, a dot once it ended; its title, its model, effort and minutes,
   // and at the right end its own spend — folded, Σ and its subtree's sum, with its agent count boxed. A row with no
   // agent (P1's 還有 N 個) is its words, at the level above it. Under the pointer a chevron is tinted, held down darker.
   function agentsSvg(rows: Row[], cols: number, mark?: Mark): { source: string; hits: Hit[] } {
     const W = paneW(cols)
     const ROW = 22
     const IND = 10
     const CW = px('Σ $00.00')
     let b = ''
     const hits: Hit[] = []
     rows.forEach((r, i) => {
       const y = i * ROW
       const segs = r.segs.slice(1)
       const words = segs.map((s) => s.text).join('').trim()
       const a = r.agent
       if (!a) {
         const ox = 4 + (rows[i - 1]?.agent?.depth ?? 0) * IND
         b += text(ox + 32, y + 15, fitPx(words, W - 4 - ox - 32), { title: words })
         return
       }
       const ox = 4 + a.depth * IND
       if (a.depth > 0) b += `<path d="M ${ox - IND + 24} ${y} V ${y + 11} H ${ox + 18}" fill="none" stroke="${DIM}" stroke-width="1"/>`
       if (a.kids > 0) {
         const state = stateOf(mark, 'agents', hits.length)
         if (state) b += `<rect x="${ox}" y="${y + 2}" width="16" height="18" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}"/>`
         const pts = a.folded ? `${ox + 6},${y + 7} ${ox + 10},${y + 11} ${ox + 6},${y + 15}` : `${ox + 4},${y + 9} ${ox + 8},${y + 13} ${ox + 12},${y + 9}`
         b += `<polyline points="${pts}" fill="none" stroke="${state ? LIT : WHERE}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`
         hits.push({ x: ox, y, w: 16, h: ROW, act: { press: 'agent', id: a.id }, name: altOf([r.segs]) })
       }
       const m = segs.findIndex((s) => s.text === '○' || s.text === '●')
       const running = m >= 0 && segs[m].color === OUT && !a.stalled
       const mx = ox + 24
       b += a.stalled ? ring(mx, y + 11, GUARD) : running ? ring(mx, y + 11) : dot(mx, y + 11)
       const title = (m >= 0 ? segs[m + 1]?.text ?? '' : words).trim()
       const meta = (m >= 0 ? segs[m + 2]?.text ?? '' : '').replace(/^ · /, '').replace(/ · \$[\d,.]+$/, '')
       const folded = a.folded && a.kids > 0
       b += text(W - 4, y + 15, folded ? `Σ ${usd(a.sum)}` : usd(a.spend), { anchor: 'end', fill: LIT })
       let right = W - 4 - CW - 6
       const shown = meta ? fitPx(meta, Math.max(8, right - mx - 60)) : ''
       if (shown) {
         b += text(right, y + 15, shown, { anchor: 'end', title: meta })
         right -= px(shown) + 6
       }
       if (folded) {
         const n = `+${a.kids}`
         const nw = px(n) + 6
         b += `<rect x="${r1(right - nw)}" y="${y + 4}" width="${r1(nw)}" height="14" rx="3" fill="none" stroke="${LINE}" stroke-width="1"/>` + text(right - nw + 3, y + 15, n)
         right -= nw + 6
       }
       b += text(mx + 8, y + 15, fitPx(title, Math.max(8, right - mx - 8)), { bold: running, title })
     })
     return { source: whole(svgDoc(W, rows.length * ROW, b)), hits }
   }
   ```

   `hooks/pane-svg.ts` 的 `paneParts` 第 876 行 agents 分支換成：

   ```ts
       else if (name === 'agents' && client) {
         const a = agentsSvg(rest, cols, more.mark)
         draw(a.source, rest, a.hits.length ? { id: 'agents', cells: tall(a.source), hits: a.hits } : {})
       }
   ```

7. 狀態列。`hooks/pane-svg.ts` 第 655-694 行的 `footSvg` 換成：

   ```ts
   // Effort as five steps of a strength bar, low to max; an effort off the scale lights none.
   const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']
   type FootIn = { model: string | null; effort: string | null; remote: boolean | null | undefined; version: string | null | undefined }
   // The foot as one app-style status bar, two rows tall (design §4): the model chip — the main session's model and its
   // effort as a five-step bar —, the remote chip — a CONNECTED dot while Remote Control is connected, a DIM one when it
   // is not, a dashed ring when it could not be read (StatusInput.remote null) —, the version, and at the right end two
   // icon buttons: Open station, the Pane's one solid fill, and the language, a LINE outline. Under the pointer a button
   // is lit and 1px higher, held down darker and 1px lower; while the station opens (`opening`) its button is the darker
   // fill with a still bar along its foot and shows no hover. With no station up its place is a dashed outline that says
   // `idle`. A chip that does not fit is left off; each carries its words in a <title>.
   function footSvg(info: FootIn, station: Seg | null, next: Seg | null, idle: string, cols: number, lang?: Lang, mark?: Mark, opening = false): { source: string; hits: Hit[] } {
     const W = paneW(cols)
     const BTN = 28
     let b = ''
     const hits: Hit[] = []
     const live = !!station && station.to !== undefined
     const langX = W - 4 - (next ? BTN : 0)
     const stationX = langX - (live || idle ? BTN + 6 : 0)
     if (live && station) {
       const state = opening ? null : stateOf(mark, 'foot', hits.length)
       const dy = lift(state)
       const fill = opening || state === 'down' ? WHERE_LO : state === 'hover' ? WHERE_HI : WHERE
       b += `<rect class="solid" x="${r1(stationX)}" y="${2 + dy}" width="${BTN}" height="28" rx="3" fill="${fill}"><title>${esc(station.text)}</title></rect>` + icon('globe', stationX + 7, 9 + dy, INK)
       if (opening) b += `<rect x="${r1(stationX + 4)}" y="26" width="${r1((BTN - 8) * 0.4)}" height="2" fill="${INK}" opacity="0.6"/>`
       hits.push({ x: stationX, y: 2, w: BTN, h: 28, act: { press: 'station', to: station.to as string }, name: `${station.text}（s）`, key: 's' })
     } else if (idle) {
       b += `<rect x="${r1(stationX + 0.5)}" y="2.5" width="${BTN - 1}" height="27" rx="3" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="3 3"><title>${esc(idle)}</title></rect>` + icon('globe', stationX + 7, 9, DIM)
     }
     if (next) {
       const state = stateOf(mark, 'foot', hits.length)
       const dy = lift(state)
       b += `<rect x="${r1(langX + 0.5)}" y="${2.5 + dy}" width="${BTN - 1}" height="27" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}" stroke="${edgeOf(state, LINE)}" stroke-width="1"><title>${esc(next.text)}</title></rect>` + icon('lang', langX + 7, 9 + dy, state ? LIT : WHERE)
       hits.push({ x: langX, y: 2, w: BTN, h: 28, act: { press: 'lang' }, name: `${next.text}（l）`, key: 'l' })
     }
     const stop = stationX - 6
     let x = 4
     const chip = (w: number, title: string, inner: (x0: number) => string): void => {
       if (x + w > stop) return
       b += `<g><title>${esc(title)}</title><rect x="${r1(x + 0.5)}" y="6.5" width="${r1(w - 1)}" height="19" rx="3" fill="none" stroke="${LINE}" stroke-width="1"/>${inner(x)}</g>`
       x += w + 6
     }
     if (info.model) {
       const model = info.model
       const lv = EFFORTS.indexOf(info.effort ?? '') + 1
       const mw = px(model)
       chip(8 + mw + 6 + 5 * 4 + 4, `${say(lang, 'status.main')} · ${model}${info.effort ? ` · ${info.effort}` : ''}`, (x0) =>
         text(x0 + 8, 20, model, { fill: LIT }) + EFFORTS.map((_, i) => `<rect class="lv${i < lv ? ' on' : ''}" x="${r1(x0 + 8 + mw + 6 + i * 4)}" y="${20 - (i + 1) * 2}" width="3" height="${(i + 1) * 2}" rx="0.5" fill="${i < lv ? LIT : DIM}"/>`).join(''))
     }
     if (info.remote !== undefined) {
       const on = info.remote
       const sign = on === null ? '?' : on ? '✓' : '✗'
       chip(34, `${say(lang, 'band.remote')} ${sign}`, (x0) => icon('remote', x0 + 6, 10, WHERE, 12) +
         (on === null ? `<circle cx="${r1(x0 + 25)}" cy="16" r="3" fill="none" stroke="${WHERE}" stroke-width="1" stroke-dasharray="1.5 1.5"/>` : `<circle cx="${r1(x0 + 25)}" cy="16" r="3" fill="${on ? CONNECTED : DIM}"/>`))
     }
     if (info.version !== undefined) {
       const v = `v${info.version ?? '?'}`
       if (x + px(v) <= stop) b += text(x, 20, v)
     }
     return { source: svgDoc(W, 2 * ROW_PX, b), hits }
   }
   ```

   `hooks/pane-svg.ts` 的 `paneParts` 裡 `foot`（第 791-801 行）換成（整個 foot 塊都是這條狀態列，各列文字成為它的 alt）：

   ```ts
     const foot = (rs: Row[]): void => {
       const at = rs.findIndex((r) => r.segs.some((s) => s.press === 'station' || s.press === 'lang'))
       if (!client || at < 0) return keep(rs)
       const before = at > 0 ? rs[at - 1].segs[rs[at - 1].segs.length - 1] : undefined
       const idle = before && !before.press && before.text === say(lang, 'foot.noStation') ? before.text : ''
       const segs = rs.slice(at).flatMap((r) => r.segs)
       const main = input.main
       const f = footSvg({ model: main?.model ?? null, effort: main?.effort ?? null, remote: input.remote, version: input.version }, segs.find((s) => s.press === 'station') ?? null, segs.find((s) => s.press === 'lang') ?? null, idle, cols, lang, more.mark, !!input.opening)
       draw(f.source, rs, { id: 'foot', cells: tall(f.source), hits: f.hits })
     }
   ```

8. 跑 `node --test tests/pane-svg.test.js`，全綠；`grep -n "cutsOf\|sector(\|MOTION" hooks/pane-svg.ts` 應無結果。

9. Commit：`feat(pane): 代理樹逐層摺疊與花費、站點時間線、狀態列`。

## Task 3: pane.ts 接線：分頁計數、摺疊狀態、remoteOf 回 null、ask entry 展開面板

**Flows:** F2, F5, F6

**Files:**
- Modify: `hooks/pane.ts` — 分頁列傳 `tabCounts(input)`、點擊一律用 `hitAt`、拿掉 `tabCols`／`tabLang`；`State.collapsed` 與 `pressed` 的 `agent`；`StatusInput.collapsed` 傳進 `statusRows`；`remoteOf` 回 `Promise<boolean | null>`；`Seen.remote` 型別；`look()` 的 ask entry 註解；`agentFiles` 填 `AgentFile.wrote`、`agentTree` 傳 `Date.now()`
- Modify: `hooks/pane-tabs.ts` — 檔頭註解列出新的 hit layer
- Modify: `docs/02-architecture/users.md` — Pane 一段改成六頁與各頁回答的問題
- Read: `hooks/pane-svg.ts` — Task 1 的 `tabCounts`、`tabsSvg(..., counts)`；Task 2 的 `Act`（`{ press: 'agent'; id }`）
- Read: `hooks/compact.ts` — `isActive`（只排除 init 且無 task）
- Read: `hooks/pane-agents.ts` — `AgentFile.wrote`、`agentTree(files, ended, since, now)`（P1 產出）
- Read: `hooks/pane-status.ts` — `StatusInput.collapsed`、`StatusInput.remote`（P1）
- Test: `tests/pane.test.js`

**Interfaces:**
- Consumes: Task 1 的 `tabCounts(input: StatusInput): Partial<Record<Tab, string>>` 與 `tabsSvg(active, cols, lang?, mark?, counts?)`；Task 2 的 `Act` `{ press: 'agent'; id: string }` 與 hit layer `agents`；P1 的 `StatusInput.collapsed`、`StatusInput.remote`、`AgentFile.wrote` 與 `agentTree` 的 `now`；E 的 ask entry `{ active: true, stage: 'ask', class: 'ask', task: '' }`
- Produces: none

**Dispatch:** implementer, sonnet — 計畫帶了全部程式；照抄加測試。

1. 寫會紅的測試。`tests/pane.test.js` 第 878-890 行那條換成：

   ```js
   test('Remote Control: bridgeSessionId null, absent or empty is not connected, 遠端 ✗; a torn file, no file of this session and no sessions directory cannot be told, neither ✓ nor ✗', async () => {
       for (const files of [
           { [CLAUDE + '1.json']: JSON.stringify({ sessionId: ID, bridgeSessionId: null }) },
           { [CLAUDE + '1.json']: JSON.stringify({ sessionId: ID }) },
           { [CLAUDE + '1.json']: JSON.stringify({ sessionId: ID, bridgeSessionId: '' }) },
       ]) assert.match((await remoteWith(files)).lines[0], /遠端 ✗/, JSON.stringify(files));
       for (const files of [
           { [CLAUDE + '1.json']: '{"sessionId": ' },
           { [CLAUDE + '1.json']: JSON.stringify({ sessionId: 'someone-else', bridgeSessionId: 'br' }) },
           {},
       ]) assert.doesNotMatch((await remoteWith(files)).lines[0], /遠端 [✓✗]/, JSON.stringify(files));
   });
   ```

   `tests/pane.test.js` 的 `agentRig`（第 1099-1101 行那三行 mtime 之後）加一行，在跑的 `run1` 剛寫過 transcript：

   ```js
       rig.mtimes[SUBS + '/agent-run1.jsonl'] = Date.now();
   ```

   同一檔 `tests/pane.test.js`，第 1120 行（`the Pane lists this session's subagents` 那條結束）之後加：

   ```js
   test('停住: agentFiles reads an agent\'s transcript mtime as wrote, so one quiet past STALL_MS is stalled, not running; one with no transcript is never stalled', async () => {
       const hooks = await wired();
       const { $, log, store, mtimes } = agentRig();
       mtimes[SUBS + '/agent-run1.jsonl'] = Date.now() - 11 * 60000;
       store[SUBS + '/agent-quiet1.meta.json'] = JSON.stringify({ agentType: 'reader', description: 'no transcript yet' });
       mtimes[SUBS + '/agent-quiet1.meta.json'] = STARTED + 3000;
       await hooks['session.start']($, {}, async () => ({}));
       await log.ticks[0].fn();
       const lines = await drawn(hooks, $);
       const run = lines.find((l) => l.includes('building it'));
       const quiet = lines.find((l) => l.includes('no transcript yet'));
       assert.ok(run && run.includes('停住'), String(run));
       assert.ok(quiet && quiet.includes('○') && !quiet.includes('停住'), String(quiet));
       assert.ok(lines.some((l) => l.includes('1 在跑') && l.includes('1 停住')), lines.join('\n'));
   });
   ```

   在 `tests/pane.test.js` 第 1709 行 `const layer = ...` 之後加：

   ```js
   test('§4: remoteOf with no config directory to read is null, and the Desktop foot draws 遠端 ?, not ✗', async () => {
       const hooks = await wired();
       const { $, log } = fake({ files: entryFile(live) });
       desktop($);
       await hooks['session.start']($, {}, async () => ({}));
       await log.ticks[0].fn();
       const svg = nodes(await hooks['ui.render']($, DESK)).find((n) => n.tag === 'Svg' && n.props.source.includes('<title>遠端'));
       assert.ok(svg && svg.props.source.includes('<title>遠端 ?</title>'), svg && svg.props.source);
   });

   test('F5: a press on an agent\'s chevron in the Desktop agents tab folds its agents away, and a second press opens them', async () => {
       const hooks = await wired();
       const rig = agentRig();
       rig.store[SUBS + '/agent-kid1.meta.json'] = JSON.stringify({ agentType: 'reader', description: 'kid work', parentAgentId: 'run1' });
       rig.mtimes[SUBS + '/agent-kid1.meta.json'] = STARTED + 3000;
       const { $, log } = rig;
       desktop($);
       await hooks['session.start']($, {}, async () => ({}));
       await log.ticks[0].fn();
       const send = (id, data) => hooks['ui.message']($, { element: 'hit-' + id, data: Object.assign({ id }, data) }, async () => 'next');
       await hooks['ui.render']($, DESK);
       await send('tabs', { at: 1 });
       const kid = async () => nodes(await hooks['ui.render']($, DESK)).some((n) => n.tag === 'Svg' && n.props.alt.includes('kid work'));
       assert.ok(await kid(), 'the kid is not drawn under its parent');
       assert.ok(layer(await hooks['ui.render']($, DESK), 'agents'), 'no agents hit layer');
       await send('agents', { at: 0 });
       assert.ok(!(await kid()), 'the folded parent still draws its kid');
       await send('agents', { at: 0 });
       assert.ok(await kid());
   });

   test('§1: the Desktop tab bar carries the counts (tabCounts), and a press on a pill lands on it by hitAt, its width moved by its count', async () => {
       const hooks = await wired();
       const { $, log } = fake({ files: entryFile(live) });
       desktop($);
       await hooks['session.start']($, {}, async () => ({}));
       await hooks['tool.call']($, { tool: 'Bash', command: 'npm test' }, async () => ({ result: { backgroundTaskId: 'b1' } }));
       await log.ticks[0].fn();
       const bar = async () => nodes(await hooks['ui.render']($, DESK)).find((n) => n.tag === 'Svg' && n.props.alt.includes('總覽'));
       assert.ok((await bar()).props.alt.includes('Shell 1'), (await bar()).props.alt);
       const t = layer(await hooks['ui.render']($, DESK), 'tabs').props.props.targets[2];
       await hooks['ui.message']($, { element: 'hit-tabs', data: { id: 'tabs', x: t.x + Math.floor(t.w / 2), y: t.y } }, async () => 'next');
       assert.ok((await bar()).props.alt.includes('▸Shell 1'), (await bar()).props.alt);
   });

   test('entry-9: an ask entry opens the Pane once with no route drawn; closed, it stays closed, and the task that takes the entry over does not reopen it', async () => {
       const hooks = await wired();
       const { $, log, store } = fake({ files: entryFile({ active: true, stage: 'ask', class: 'ask', task: '' }) });
       await hooks['session.start']($, {}, async () => ({}));
       await log.ticks[0].fn();
       assert.deepEqual(log.opened.map((p) => p.id), ['fankeel']);
       assert.ok(!/survey| › /.test(await paneText(hooks, $)));
       await $.ui.close({ id: 'fankeel' });
       await log.ticks[0].fn();
       store[ROOT + '/.fankeel/sessions/' + ID + '.json'] = JSON.stringify(live);
       await log.ticks[0].fn();
       assert.equal(log.opened.length, 1);
   });
   ```

2. 跑 `node --test tests/pane.test.js`，看 remote 兩條、停住、分頁計數與摺疊那條紅（ask entry 那條在今天的程式已綠：`isActive` 只排除 init，它鎖住這個行為）。

3. `hooks/pane.ts` 第 42-43 行與第 75 行：

   ```ts
     // Whether Remote Control is connected, from Claude Code's own session file; null where that cannot be read (remoteOf).
     remote: boolean | null
   ```

   同一檔 `hooks/pane.ts`：

   ```ts
   const blank = (id: string): Seen => ({ id, entry: null, init: false, others: [], pending: null, context: null, limits: [], plan: null, remote: null, probe: null, agents: [], shells: [], station: null, pkey: '', todos: [], model: null, effort: null, spend: null, lang: 'zh', root: '' })
   ```

4. `hooks/pane.ts` 的 `remoteOf`（第 373-416 行）：第 376 行註解末句換成「null where it cannot be told (design §4): no config directory, no sessions directory, no readable file naming this session, or a read that throws — drawn 不明, never 未連線.」，然後這幾行照下面改（其餘不動）：

   ```ts
   async function remoteOf($: EngineInterface, entry: Entry, id: string, cache: Cache, logged: Logged): Promise<boolean | null> {
     try {
       const configDir = await configDirOf($, entry)
       if (!configDir) return null
       const dir = `${configDir}/sessions`
       if (!(await $.fs.exists(dir))) return null
   ```

   同一檔 `hooks/pane.ts`：

   ```ts
       let remote: boolean | null = null
   ```

   同一檔 `hooks/pane.ts`：

   ```ts
           remote = file.mtimeMs === newest ? remote === true || on : on
   ```

   同一檔 `hooks/pane.ts`：

   ```ts
       logOnce($, logged, 'remote', `fankeel pane: Remote Control state unreadable, ${String(err)}`)
       return null
   ```

5. `hooks/pane.ts` 的 `look()` 第 755-756 行之間加註解：

   ```ts
     const found = await findEntry($, id)
     // entry-9: an ask entry (scripts/judge.js open: { active: true, stage: 'ask', class: 'ask', task: '' }) is active —
     // hooks/compact.ts isActive leaves out only init with no task — so /fankeel-ask with no task opens the Pane as a task
     // does, once; its stage is on no route, so routeSvg draws nothing. A session already in a task gets no second entry.
     if (!found || !isActive(found.entry)) {
   ```

6. 摺疊狀態。`hooks/pane.ts` 的 `State` 在 `folded` 之後加：

   ```ts
     // The agents folded to their own row in the agents tab, by agent id (StatusInput.collapsed): memory only, as `folded` is.
     collapsed: string[]
   ```

   `hooks/pane.ts` 第 980 行的初值換成（`tabCols`／`tabLang` 拿掉，見第 8 步）：

   ```ts
       folded: {}, collapsed: [], shells: [], shellAt: 0, tasksDir: '', tab: 'overview', hits: new Map(), mark: { hover: null, down: null }, opening: 0, openSeq: 0,
   ```

   `hooks/pane.ts` 的 `pressed`（第 636-647 行）換成：

   ```ts
   // A press on a drawn target (hooks/pane-svg.ts Act): a tab, a fold, an agent's fold (F5), the language, or the station at `to`.
   async function pressed($: EngineInterface, state: State, act: Act): Promise<void> {
     if (act.press === 'lang') return pressLang($, state)
     if (act.press === 'station') {
       const url = state.seen.station
       if (url) await pressStation($, state, url + act.to, 'desktop')
       return
     }
     if (act.press === 'tab') state.tab = act.tab
     else if (act.press === 'agent') state.collapsed = state.collapsed.includes(act.id) ? state.collapsed.filter((id) => id !== act.id) : [...state.collapsed, act.id]
     else state.folded[act.fold] = !state.folded[act.fold]
     $.ui.invalidate('ui.render')
   }
   ```

   `hooks/pane.ts` 的 `ui.render` 裡 `input` 的 `folded: state.folded,` 之後加：

   ```ts
         collapsed: state.collapsed,
   ```

7. 停住的資料。`hooks/pane.ts` 的 `agentFiles`（第 496-506 行）換成，`wrote` 是同一份 listing 裡 `agent-<id>.jsonl` 的 mtime，沒有 transcript 就是 `null`（P1 的 `agentTree` 對 `null` 永不判停住）：

   ```ts
       const agentFiles = async (dir: string, list: typeof listed): Promise<AgentFile[]> => {
         const at = new Map(list.map((f) => [f.name, `${f.mtimeMs}:${f.size}`]))
         const mtime = new Map(list.map((f) => [f.name, f.mtimeMs]))
         const out: AgentFile[] = []
         for (const f of list) {
           const m = /^agent-(.+)\.meta\.json$/.exec(f.name)
           if (!m || f.mtimeMs < started) continue
           const { tokens, started: begun, spend, ran } = await spentAt(`${dir}/agent-${m[1]}.jsonl`, at.get(`agent-${m[1]}.jsonl`))
           // wrote: the transcript's mtime, the agent's last report (AgentFile.wrote, P1's stall test); null with no transcript.
           const wrote = mtime.get(`agent-${m[1]}.jsonl`) ?? null
           out.push({ id: m[1], at: f.mtimeMs, meta: await read(f.name, dir, at), prefix: await read(`agent-${m[1]}.prefix.json`, dir, at), tokens, started: begun, spend, ran, wrote })
         }
         return out
       }
   ```

   同一檔 `hooks/pane.ts` 第 532-533 行換成，一次讀的鐘給每棵樹：

   ```ts
       const now = Date.now()
       const groups = runs.map((r) => workflowNode(r.name, agentTree(r.files, ended, started, now))).filter((n): n is AgentNode => n !== null)
       return { nodes: orderAgents([...agentTree(files, ended, started, now), ...groups]), spent }
   ```

8. 分頁列接線。`hooks/pane.ts` 第 3 行（import 拿掉 `TABS`）與第 14 行（換成 `tabCounts`、拿掉 `tabAt`）依序換成：

   ```ts
   import { statusRows, ledgerDoneIds, planTasks, awaySince } from './pane-status.ts'
   ```

   同一檔 `hooks/pane.ts`：

   ```ts
   import { paneParts, tabsSvg, tabCounts, hitAt, cellsOf } from './pane-svg.ts'
   ```

   `hooks/pane.ts` 的 `State`（第 895-898 行）只留 `tab`（`tabCols`／`tabLang` 不再需要：每層的點擊都用 `hitAt` 對應它上次畫的目標）：

   ```ts
     // The desktop Pane's tab: memory only.
     tab: Tab
   ```

   `hooks/pane.ts` 第 1032-1037 行註解的第四、五行改成「A press maps its cell to the target the layer's last drawing laid there (hitAt), the tab bar's pills included: their widths follow the counts (tabCounts).」，第 1051-1062 行的按下分支換成：

   ```ts
         else if (x !== null && y !== null) {
           const t = hitAt(hits, x, y)
           const at = t ? hits.indexOf(t) : -1
           if (at >= 0) {
             remark($, state, 'down', { id, at })
             act = hits[at].act
           }
         }
   ```

   刪掉第 1086 行 `state.tabCols = bar ? cols : 0` 與第 1144 行 `state.tabLang = seen.lang`，第 1143 行換成：

   同一檔 `hooks/pane.ts`：

   ```ts
           const tabs = bar ? tabsSvg(state.tab, cols, seen.lang, state.mark, tabCounts(input)) : null
   ```

9. `docs/02-architecture/users.md`：frontmatter `last_verified: 2026-11-18`，第 15-20 行換成：

    ```md
    - Pane: inside Claude Code itself, the fankeel mod (`hooks/pane.ts`) draws one side pane on the terminal and on Claude Desktop, with six tabs on Desktop (`TABS` in `hooks/pane-status.ts`), each opening with the one question it answers: 總覽 (does this session need me now), 代理 (who is running, for how long, who sent whom), Shell (which background commands still run and how they ended), 任務 (where the route is, and what happened while I was away), 筆記 (what the task noted) and 花費 (where the money went). Away moved into 任務 and the TODO tab is gone; TODO stays on the station. Since 2026-11-17 it is the mod's only drawing.
      The two rows above the prompt (the Band) are no longer drawn.
      What they held is in the Pane's overview, in the order of `lib/overview-fields.json`.
      That order is the gate with its seconds left, the files another session also holds, and away.
      Next is the task with its route as a station timeline, then ctx / 5h / 7d, the counts and the spend.
      Every overview block but the clash carries a › and opens its tab; the gate opens the station's gate page (`#/s/<id>/gate`).
      The foot is one status bar: the model with its effort, the Remote Control chip (已連線 / 未連線 / 不明), the version, and the station and language buttons.
    ```

10. `hooks/pane-tabs.ts` 第 1-2 行註解換成：

   ```ts
   // Surface module of the desktop Pane's hit layers (hooks/pane.ts): a transparent layer over an Svg — the tab pills,
   // a fold head, the count cards, an overview block that opens a page (jump-<block>), the agents tree's chevrons, the foot's buttons — that tells hooks/pane.ts ui.message what the pointer does over
   ```

11. 跑 `node --test tests/pane.test.js`，全綠；其餘只因 P1 拿掉 `away`／`todo` 分頁而紅的既有斷言，改成新六頁的對應值（`grep -n "'todo'\|'away'" tests/pane.test.js` 列出位置），不改別的語意。

12. Commit：`feat(pane): 分頁計數、摺疊 agent 記憶、remoteOf 讀不到回 null、ask entry 展開面板`。

## Coverage

| promise | task |
|---|---|
| 分頁改成六個：總覽 · 代理 · Shell · 任務 · 筆記 · 花費（`TABS` in `hooks/pane-status.ts:111`），離開併進任務，TODO 拿掉。 | Task 1 畫六顆 pill 與圖示；`TABS` 本身是 P1 |
| 每個非總覽分頁第一行寫它回答的問題。 | P1 的列（本組以文字列原樣畫出，不另加畫法） |
| 待辦卡拿掉。 | Task 1（`cardsOf` 不再產生待辦卡） |
| 六顆 pill 在 41 欄（328px）內不截斷；放不下時先拿掉有數字那幾顆的圖示，再拿掉全部圖示。 | Task 1（規則）、Task 3（引擎傳計數） |
| 每塊可點：路線與離開 → 任務；代理卡 → 代理；背景終端卡 → Shell；筆記卡 → 筆記；額度與花費 → 花費；gate 開 station gate 頁；衝突不可點。 | Task 1（畫、hit 與引擎上的按下） |
| 只有 gate、衝突、離開、plan 與完整代理同時出現才捲動。 | Task 1（引擎測試量 32 列） |
| 每個有子 agent 的列都能摺疊，每一層都行（解「Pane｜Agents 樹不能逐層收合」）。 | Task 2（畫與 hit）、Task 3（`state.collapsed`）；資料面 P1 |
| 每列顯示自己的花費；收起時顯示子樹合計 Σ。 | Task 2；資料面 P1 |
| 每層最多 8 列，其餘收成「還有 N 個」（解「Pane｜Agents 畫面打不開」）。 | Task 2（測試鎖住畫面）；資料面 P1 |
| 開始後不再回報的 agent 算「停住」，不算在跑（解「Pane 計數｜卡住的算 running」）。 | Task 1（卡片與分頁計數）、Task 2（停住環）、Task 3（`agentFiles` 填 `wrote`、`agentTree` 傳 `now`，`tests/pane.test.js` 的停住測試）；資料面 P1 |
| 路線圖改成站點時間線：一站一點，目前站放大並寫已用分鐘，已走站寫各自分鐘。 | Task 2 |
| 底部改成一行 app 式狀態列：模型晶片（effort 用強度條）、遠端晶片（已連線 / 未連線 / 不明）、版本、開 station 與換語言兩個圖示按鈕。 | Task 2 |
| `remoteOf`（`hooks/pane.ts:377`）讀不到時回 `null`，畫成「不明」，不再當成未連線。 | Task 3（`null`）、Task 2（畫成 ?） |
| proves it done: `tests/pane-status.test.js` 斷言 `TABS` 為六頁、`tests/pane-svg.test.js` 斷言 362 個 agent 時代理頁每層最多 8 列且每列有花費、摺疊第二層後子列不畫、`remoteOf` 讀不到時為 `null` | Task 2（362 agents、Σ）、Task 3（`remoteOf` 為 `null`，放在 `tests/pane.test.js`）；`TABS` 六頁是 P1 的 `tests/pane-status.test.js` |
| 畫面上代理頁 Σ 合計等於該子樹各列花費之和。 | Task 2（`Σ $0.36` = k0 與 35 個子 agent） |
| docs/02-architecture/users.md 的 Pane 一段（寫六個舊分頁）要跟著改 | Task 3 |
| entry-9 面板那一半：沒有任務時跑 /fankeel-ask，ask entry 展開面板；已在任務中不重開 | Task 3 |
