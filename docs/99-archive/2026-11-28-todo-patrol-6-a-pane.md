---
status: design-intent
task: task-20261127T172551
---

# Pane 總覽回到圖形（A pane）Implementation Plan

**Goal:** Pane 總覽照核可的 mockup 改成「v3 關卡區不動＋上一版圖形」（舊的 ctx/5h/7d 區塊原樣：壓縮線、配速刻度、7d 偏差；代理與背景終端兩張卡；TODO 環與花費環並排；塊與塊之間 1px 髮線），三種關卡狀態與極端資料都在 328×512 內；hooks 模組在 `claude plugin validate . --strict` 下 0 條型別警告，development.md 改帶 `--strict`。
**Architecture:** `hooks/pane-svg.ts` 的 `paneParts` 在 v3 分支（`input.pending !== undefined`）不再畫「現在在做」、花費列與 TODO 計數，改畫上一版原封的 `limitsSvg`（只加 opt-in 的 5h 未讀列）、既有的 `cardsSvg` 與新的未匯出 `donutPairSvg`；這幾塊不留上方空白列，塊與塊之間的 1px 髮線畫在前一塊自己底部的空白裡（`ruleAt`），不多佔一列，count 狀態剛好 512。`hooks/pane-status.ts` 把 v3 的區塊順序還原成上一版（limits、summary、todo、spend），limits 在 v3 保留 null 的 5h 列，summary 列在 v3 帶完成數與在跑數，當作圖的 alt。型別修正跟著檔案走：pane-svg.ts 的在 Task 1，pane.ts 的在 Task 2（可與 Task 1 同時），pane-status.ts 的在 Task 3（同檔，排在 Task 1 之後，最後整體跑 --strict）。
**Tech Stack:** Node >= 22.13（`package.json` engines）以 type stripping 直接載入 `hooks/*.ts`；型別檢查是 Claude Code 2.1.332 `claude plugin validate` 內建的 TypeScript，設定同 `.claude-plugin/types/tsconfig.json`（`strict`、`noUncheckedIndexedAccess`）；測試 `node:test`，沒有 npm 依賴。
**Spec:** [../../../.fankeel/build/task-20261127T172551/design.md](../../../.fankeel/build/task-20261127T172551/design.md)
**Planned at:** 6e48f8f3a

## Global Constraints

- 不加依賴、不在 `hooks/` 下新增檔案（CONTRIBUTING.md:41）；每個 export 都要有 importer（CONTRIBUTING.md:24）——本計畫新增的 `ruleAt`、`donutPairSvg`、`pairArcs` 一律不 export。
- `hooks/*.ts`：2 空白縮排、不加分號、單引號；import 路徑保留 `.ts` 副檔名（Node 的 type stripping 要它，`hooks/pane-svg.ts:6-8`）。`tests/*.test.js`：`'use strict';`、CommonJS、4 空白縮排、分號、`node:test`。
- Pane 寬 41 格 × `CELL_PX` 8 = 328px，一列 `ROW_PX` 16px（`hooks/pane-svg.ts:21`、`:189`）；單一 Svg 字元上限 `SVG_MAX` 131072（`hooks/pane-svg.ts:19`）；總覽 tab bar 加所有 part 的高度 ≤ 512（`tests/pane-v3-overview.test.js:174-183`）。
- 新程式要在 `strict`＋`noUncheckedIndexedAccess` 下乾淨（`.claude-plugin/types/tsconfig.json`）：陣列索引與 regex 群組都當成可能 `undefined`。
- 非 v3 的總覽順序被 `tests/overview-parity.test.js:62-63`、`:73` 釘住（todo 緊接 summary 之後）；本計畫的排序對 v3 與非 v3 得到同一個順序，這幾條要繼續過。
- 跑 `claude plugin validate` 前先 `unset CLAUDE_CODE_CHILD_SESSION`（docs/90-agent/todo/mod-2.md:14）。validate 不寫檔；`--strict` 只因 TypeScript 警告失敗，LICENSE、icon 兩條是 plugin directory 檢查，validate 輸出自己寫明不影響結果。
- 鄰居 session 正在改 `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`：本組不碰（index）。
- 實作者只跑自己的測試檔；整套 `suite.js --fast` 由 parent 在 commit 一組之前跑。

## Risks

- 極端資料（代理 999、其中 3 個在跑）讓 `tabCounts` 在分頁標籤上加數字，tab bar 若從 3 列（48px）變 4 列就超過 512 — Task 1 — 第 2 步先跑新的 fit 測試看 `extreme: tabs N`；N > 48 時停下回報，見下一條。
- 高度預估（使用者 11-28 加了舊 limits 與髮線之後）：實跑量到 tabs 48、remote 32、jump-gate 64、rule-task 16、jump-task 96，帶 context 與 limits 的 `limitsSvg` 80（.fankeel/build/task-20261127T172551/scratch/heights.mjs、heights2.mjs）；新版 count 狀態 48+32+64+16+96+80（limits）+64（卡）+80（雙環）+32（foot）=512，正好滿，所以髮線一律畫在 part 內部、foot 上的空白列也拿掉；terminal 與 clear 少 48 — Task 1 — fit 測試是判準。若 extreme 的 tab bar 變 4 列，沒有剩餘空間可退，回報 plan session 決定拿掉哪一塊，不自行刪。
- `cardsSvg` 也畫非 v3 的總覽（`paneParts without pending keeps F12's overview`），改字級會動到舊畫面 — Task 1 — 只加一個預設 20 的 `size` 參數，v3 傳 16。
- Task 3 的行號在 Task 1 之後會移動 — Task 3 — 每個修正以程式碼原句定位，第一步先重跑 validate 取當下行號。
- TS5097（import 以 `.ts` 結尾）不能靠 tsconfig 解：寫計畫時在 scratch 的小 plugin（.fankeel/build/task-20261127T172551/scratch/probe-plugin）實測 2.1.332，plugin 根目錄或 hooks 目錄放 `tsconfig.json`（`allowImportingTsExtensions: true`）都不被採用，import 上一行的 `// @ts-ignore` 有效；`hooks/mod.ts:2`、`:4` 已經這樣寫 — Task 1、2、3 — 照抄 mod.ts 的註解句，只加在值 import（`import type` 不被報）。
- 舊 `limitsSvg` 要原樣保留（使用者 11-28）：只加預設 false 的 `fiveNone` 參數，非 v3 總覽與花費分頁的呼叫不傳它，畫面不變 — Task 1 — `tests/pane-svg.test.js` 既有的 limits 斷言要繼續過。
- mockup 的「載入中」「讀不到」狀態：真 Pane 是同步從已讀到的資料畫，沒有這兩態；本組只保留既有的 empty 頁，極端資料由 fit 測試釘住，不另開 render 頁 — Task 1 — 不畫。

## Task 1: 總覽 v3 換回圖形，pane-svg.ts 型別清乾淨

**Files:**
- Modify: `hooks/pane-svg.ts:1-190` — 四個值 import 上加 `// @ts-ignore TS5097`，換掉 :6-8 的說明；`limitsSvg`（:132-184）加預設 false 的 `fiveNone`，其餘不動
- Modify: `hooks/pane-svg.ts:480-1422` — `cardsSvg` 加 `size`；`footSvg` 的 `opts[0]`；刪 `nowSvg`、`spendV3Svg`、`todoSumSvg`；新增 `ruleAt`、`pairArcs`、`donutPairSvg`；`paneParts` 的 v3 分支改畫舊 `limitsSvg`、兩張卡、雙環，塊與塊之間一條 1px 髮線、不留空白列；survey 迴圈的 `rest[i]`
- Modify: `hooks/pane-status.ts:1076-1254` — `limitsBlock` 加 `all`；summary 列在 v3 帶完成數與在跑數；總覽排序拿掉 v3 特例
- Read: `hooks/pane-lang.ts` — `card.done`、`card.run`、`card.go`、`tab.spend`、`tab.todo`、`todos.aside`、`todos.word`、`spend.head`、`spend.aside`、`spend.main`、`spend.agents`、`spend.known`、`spend.none` 的字
- Read: `hooks/pane-bar.ts` — `fivePaint`、`weekPaint` 回 `{ color, mark, bold }`
- Read: `hooks/pane-agents.ts` — `AgentNode`（`end`、`group`、`kids`）、`SpendCats`
- Read: `hooks/mod.ts` — :2、:4 的 `@ts-ignore TS5097` 原句
- Read: `.fankeel/build/2026-11-28-pane-merged/mockup.html` — 尺寸與顏色的來源
- Read: `tests/overview-parity.test.js` — 非 v3 順序，要繼續過
- Test: `tests/pane-v3-overview.test.js`
- Test: `tests/pane-svg.test.js`

**Interfaces:**
- Consumes: none
- Produces: `paneParts` 在 v3 總覽輸出的 part id 依序為 `remote`、（`jump-gate`）、`rule-task`、`jump-task`、`jump-limits`、`cards`、`donuts`、`foot`（中間沒有空白列 part；`jump-task`、`jump-limits`、`cards`、`donuts` 的 source 各以一條 `LINE` 髮線收尾）；`jump-limits` 一個 hit `{ press: 'tab', tab: 'spend' }`；`cards` 兩個 hit（tab `agents`、`shell`）；`donuts` 兩個 hit `[{ press: 'tab', tab: 'todo' }, { press: 'tab', tab: 'spend' }]`。`hooks/pane-svg.ts` 在 validate 下 0 條警告。

**Flows:** F1

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 改寫測試，先讓它失敗。

   In `tests/pane-v3-overview.test.js`, replace the header comment lines 3-4 with:

   ```js
   // station-v3 §7 kept for the gate block (countdown, terminal wait keyed on gateAt, or 不需要你); pane-37
   // (.fankeel/build/2026-11-28-pane-merged/mockup.html): under it the previous overview's graphics, all in 41×32.
   ```

   In `tests/pane-v3-overview.test.js`, right after the `FRAMES` constant (after line 110), add the extreme frame:

   ```js
   // design.md Pane 總覽資料, extreme column: four questions of 80 characters, 999 agents, 999 TODO, $9,999.99.
   const LONG_Q = (i) => ({ question: ('第' + i + '題' + '很長的題目'.repeat(16)).slice(0, 80), header: 'design', options: [{ label: '照這樣，畫其餘 (Recommended)' }, { label: '改圖' }, { label: '暫停' }] });
   const MANY = Array.from({ length: 999 }, (_, i) => node(100 + i, i < 3 ? null : NOW - M, 0.1));
   const TODOS_999 = [['ready', 210], ['decision', 87], ['blocked', 102], ['watch', 600]].flatMap(([state, n]) => Array.from({ length: n }, (_, i) => ({ id: `${state}-${i}`, title: state + i, state })));
   const SPEND_MAX = { main: cat(2899.99, 29), foreground: null, background: cat(7100, 71), workflow: null, total: 9999.99 };
   // The user's 11-28 limits: ctx 640k of a 1M window compacting at 780k, 5h 62% resetting in 110 min, 7d 48% resetting in
// three days (4 of 7 days gone, so 9 points under pace). paneParts reads them from more.context and more.limits.
const CTX = { tokens: 640000, at: 780000, window: 1000000 };
const LIMS = [{ kind: 'five_hour', percentUsed: 62, resetsAt: new Date(NOW + 110 * M).toISOString() }, { kind: 'seven_day', percentUsed: 48, resetsAt: new Date(NOW + 3 * 1440 * M).toISOString() }];
const EXTREME = frame({ gateAt: PENDING.at, pending: { questions: [1, 2, 3, 4].map(LONG_Q), at: PENDING.at, until: PENDING.until }, agents: MANY, todos: TODOS_999 });
   ```

   In `tests/pane-v3-overview.test.js`, in `draw` (line 114), the defaults object becomes, so every frame carries the limits:

   ```js
       return paneParts(input, statusRows(input), Object.assign({ client: true, spend: SPEND, context: CTX, limits: LIMS, gate: input.pending && input.pending.until > NOW ? input.pending : null }, more));
   ```

   In `tests/pane-v3-overview.test.js`, replace the whole test `paneParts v3: 現在在做, the spend rows and the TODO counts replace the cards and both donuts` (lines 152-172) with:

   ```js
   test('paneParts v3 (pane-37): under the gate block the ctx/5h/7d row, the two cards and the TODO and spend rings', async () => {
       const ps = await draw(FRAMES.clear);
       const ids = ps.map((p) => p.id ?? 'rows');
       assert.ok(!ids.includes('jump-now') && !ids.includes('jump-todo') && !ids.includes('jump-spend'), ids.join(','));
       const meters = ps.find((p) => p.id === 'jump-limits');
       assert.ok(meters, ids.join(','));
       // The old limitsSvg, unchanged: one 22px row a meter (80px, three rows), ctx against the window with the grey
       // compact-point line, 5h and 7d with their even-pace ticks, 7d's signed deviation.
       assert.deepEqual(words(meters.source).filter((w) => ['ctx', '5h', '7d'].includes(w)), ['ctx', '5h', '7d']);
       for (const w of ['640k', '/1M', '62%', '48%', '-9%']) assert.ok(words(meters.source).includes(w), `${w}: ${words(meters.source).join(' | ')}`);
       assert.equal((meters.source.match(/width="2" height="18" rx="1"/g) || []).length, 1, 'the compact line inside the window');
       assert.equal((meters.source.match(/width="1.5" height="16"/g) || []).length, 2, 'the 5h and 7d pace ticks');
       assert.equal(heightOf(meters), 80);
       assert.deepEqual(meters.hits[0].act, { press: 'tab', tab: 'spend' });
       // 5h unread: a dashed well and a grey —, never left out; the alt says it too.
       const unread = (await draw(FRAMES.clear, { limits: LIMS.slice(1) })).find((p) => p.id === 'jump-limits');
       assert.ok(words(unread.source).includes('5h') && words(unread.source).includes('—'), words(unread.source).join(' | '));
       assert.match(unread.source, /stroke-dasharray="2 2"/);
       assert.match(unread.alt, /5h\s+—/);
       const cards = ps.find((p) => p.id === 'cards');
       assert.ok(cards, ids.join(','));
       assert.deepEqual(cards.hits.map((h) => h.act.tab), ['agents', 'shell']);
       assert.equal(heightOf(cards), 64);
       assert.match(cards.source, /font-size="16" font-weight="700" text-anchor="end">42</);
       assert.match(cards.alt, /代理 42 · 39 完成/);
       assert.match(cards.alt, /背景終端 1 · 1 在跑/);
       const rings = ps.find((p) => p.id === 'donuts');
       assert.ok(rings, ids.join(','));
       assert.equal((rings.source.match(/class="dn-arc"/g) || []).length, 6, 'four TODO arcs and two spend arcs');
       assert.ok(rings.source.includes('dn-sweep'));
       assert.ok(words(rings.source).includes('78'));
       assert.ok(words(rings.source).includes('$37.57'));
       assert.ok(words(rings.source).includes('已知'));
       assert.deepEqual(rings.hits.map((h) => h.act), [{ press: 'tab', tab: 'todo' }, { press: 'tab', tab: 'spend' }]);
       assert.match(rings.alt, /可做 16、待決定 6、卡住 12、觀察 44/);
       assert.match(rings.alt, /主對話 \$10\.87、代理 \$26\.70/);
       assert.equal(heightOf(rings), 80);
   });

   test('paneParts v3 (pane-37): a 1px LINE hairline between every block — gate | task | limits | cards | TODO+spend | foot', async () => {
       for (const name of ['count', 'terminal', 'clear']) {
           const ps = await draw(FRAMES[name]);
           const ids = ps.map((p) => p.id ?? 'rows').join(',');
           // gate | task is rule-task; the others are drawn at the bottom of the part above the boundary.
           assert.ok(ps.some((p) => p.id === 'rule-task'), `${name}: ${ids}`);
           for (const id of ['jump-task', 'jump-limits', 'cards', 'donuts']) {
               const p = ps.find((x) => x.id === id);
               assert.ok(p, `${name}: no ${id} in ${ids}`);
               assert.match(p.source, /<line x1="10" [^>]*stroke="#7a7a7a" stroke-width="1"\/>/, `${name}: ${id}`);
           }
       }
   });
   ```

   In `tests/pane-v3-overview.test.js`, replace the fit test (lines 174-183) with:

   ```js
   test('paneParts v3: count, terminal wait, clear, empty and the extreme data each fit 41×32 (328×512) under the tab bar with no scroll', async () => {
       const { tabsSvg, tabCounts } = await load('pane-svg');
       const cases = [...Object.entries(FRAMES).map(([name, input]) => [name, input, {}]), ['empty', OVERVIEW_EMPTY, {}], ['extreme', EXTREME, { spend: SPEND_MAX }]];
       for (const [name, input, more] of cases) {
           const ps = await draw(input, more);
           const tabs = tabsSvg('overview', 41, 'zh', undefined, tabCounts(input)).rows * 16;
           const sum = ps.reduce((n, p) => n + heightOf(p), 0);
           assert.ok(tabs + sum <= 512, `${name}: tabs ${tabs} + parts ${sum} > 512 — ${ps.map((p) => `${p.id ?? 'rows'}:${heightOf(p)}`).join(' ')}`);
           for (const p of ps) if (p.source) assert.ok(p.source.length < 131072, `${name}: ${p.id} over SVG_MAX`);
       }
       const rings = (await draw(EXTREME, { spend: SPEND_MAX })).find((p) => p.id === 'donuts');
       assert.ok(words(rings.source).includes('999'));
       // $9,999.99 rounds to whole dollars at 1000 and up, as spendSvg's centre does.
       assert.ok(words(rings.source).includes('$10,000'));
   });
   ```

   In `tests/pane-v3-overview.test.js`, in the test `a drawn 16px rule, not a blank row, sits between the gate block and the task title`, replace its last three lines (the `The 不需要你 count row is LIT` comment, the `const now` line and its `assert.match`) with:

   ```js
       // pane-37: below the task every block opens on no blank row; the hairlines sit inside the parts.
       const clear = await draw(FRAMES.clear);
       const from = clear.findIndex((p) => p.id === 'jump-task');
       const blanks = clear.slice(from, clear.findIndex((p) => p.id === 'foot')).filter((p) => 'rows' in p && p.rows.every((r) => !r.segs.length));
       assert.equal(blanks.length, 0, clear.map((p) => p.id ?? 'rows').join(','));
   ```

   In `tests/pane-v3-overview.test.js`, replace the order test `paneParts v3: the parts run 現在在做, then the spend, then the TODO counts` (lines 210-216) with:

   ```js
   test('paneParts v3: the parts run the meters, the cards, the rings, then the foot (mockup.html pane-limits, pane-cards, pane-donuts)', async () => {
       const ids = (ps) => ps.map((p) => p.id).filter((id) => ['jump-limits', 'cards', 'donuts', 'foot'].includes(id));
       assert.deepEqual(ids(await draw(FRAMES.clear)), ['jump-limits', 'cards', 'donuts', 'foot']);
       // No priced spend: the spend ring is the grey track with a dash, and keeps its place beside the TODO ring.
       const bare = Object.assign({}, FRAMES.clear, { main: { model: 'opus 5.5', effort: 'high' }, agents: RUNNING.map((a) => Object.assign({}, a, { spend: null })) });
       const ps = await draw(bare, { spend: null });
       assert.deepEqual(ids(ps), ['jump-limits', 'cards', 'donuts', 'foot']);
       assert.ok(words(ps.find((p) => p.id === 'donuts').source).includes('—'));
   });
   ```

   In `tests/pane-svg.test.js`, in the test `every Client hit layer lies over its Svg row for row` (line 512), replace the comment lines 516-517 and the `assert.deepEqual(found.map(…))` line with:

   ```js
       // design §4: the ask row, hit layer remote, is the overview's first part, under the tab bar. pane-37: hooks/pane.ts
       // passes pending, so under the task come the ctx/5h/7d row, the two cards and the TODO and spend rings.
       assert.deepEqual(found.map((l) => l.client.props.id), ['tabs', 'remote', 'jump-task', 'jump-limits', 'cards', 'donuts', 'foot']);
   ```

   In `tests/pane-svg.test.js`, in the same test, replace the loop under the comment `station-v3 §7: each part of the overview opens its own tab` (the comment and the whole `for` through its closing brace) with:

   ```js
       // pane-37: the meters open the spend tab, the agents card the agents tab, the TODO ring the TODO tab, the spend ring the spend tab.
       for (const [id, at, word, tab] of [['jump-limits', 0, '前往花費', '▸花費'], ['cards', 0, '前往代理', '▸代理'], ['donuts', 0, '前往TODO', '▸TODO'], ['donuts', 1, '前往花費', '▸花費']]) {
           const fresh = await drawn({ client: true });
           const go = layers(await fresh.pane('desktop')).find((l) => l.client.props.id === id).client.props.targets[at];
           assert.ok(go.name.endsWith(word), go.name);
           await press(fresh.hooks, fresh.$, id, { x: go.x + Math.floor(go.w / 2), y: go.y + Math.floor(go.h / 2) });
           assert.ok(tabBar(await fresh.pane('desktop')).children[0].props.alt.includes(tab), `${id} ${at}`);
       }
   ```

   In `tests/pane-svg.test.js`, in the test `F12: on Claude Desktop the overview draws the gate ring …` (line 737), change its name's tail `and the ctx and 7d meters in its spend part` to `and ctx in the limits block`, and replace its last four lines (from the `the v3 overview's spend part carries ctx and 7d` comment to the last `assert.ok`) with:

   ```js
       // pane-37: the v3 overview draws the old limitsSvg on its own again: ctx as tokens against the window.
       const meters = svgs.find((n) => /<text [^>]*>ctx<\/text>/.test(n.props.source) && words(n.props.source).includes('/1M'));
       assert.ok(meters, 'no limits Svg');
       assert.ok(words(meters.props.source).includes('312k'), words(meters.props.source).join(' | '));
   ```

2. 跑測試，看它失敗。

   ```
   node --test tests/pane-v3-overview.test.js tests/pane-svg.test.js
   ```

   預期：找不到 `jump-limits`、`cards`、`donuts` 的幾條失敗。記下 fit 測試印的 `extreme: tabs N`；N > 48 時照 Risks 第一條處理。

3. 改 pane-status.ts。

   In `hooks/pane-status.ts`, replace `limitsBlock` (from its comment `// F12: what the band's second row drew` to its closing brace) with:

   ```ts
   // F12: what the band's second row drew — ctx, 5h, 7d — a row each: the label, a bar of the percent used, the
   // percent, and ⚠ where the paint has a mark. A reading that is null is not drawn, but with `all` (the v3 overview,
   // pane-37) it is a row of its label and a grey —, the alt of the meter row's dashed well; none at all, no block.
   function limitsBlock(limits: StatusInput['limits'], inner: number, all = false): Row[] {
     if (!limits) return []
     const meters: [string, number | null, (v: number) => Paint][] = [
       ['ctx', limits.ctx, fivePaint],
       ['5h', limits.five, fivePaint],
       ['7d', limits.seven, (v) => weekPaint(v, null)],
     ]
     // 4: the label and its space; 5: a space and the percent (pct pads to four); 2: a space and the ⚠.
     const cells = Math.max(4, Math.min(10, inner - 4 - 5 - 2))
     const rows: Row[] = []
     for (const [label, v, paintOf] of meters) {
       if (typeof v !== 'number' || !Number.isFinite(v)) {
         if (all) rows.push(row('limits', dim(label.padEnd(4)), dim('—')))
         continue
       }
       const paint = paintOf(v)
       const { fill, track } = bar(v, 100, cells)
       const ink = (text: string): Seg => ({ text, color: paint.color, ...(paint.bold ? { bold: true } : {}) })
       rows.push(row('limits', dim(label.padEnd(4)), ink(fill), { text: track, color: DIM }, ink(` ${pct(v)}`), ...(paint.mark ? [ink(` ${paint.mark}`)] : [])))
     }
     return rows
   }
   ```

   In `hooks/pane-status.ts`, in `statusRows`, replace the line `const limits = limitsBlock(input.limits, inner)` with:

   ```ts
     const limits = limitsBlock(input.limits, inner, tab === 'overview' && input.pending !== undefined)
   ```

   In `hooks/pane-status.ts`, in `statusRows`, replace the line `for (const [word, n, to] of counts) if (n > 0) parts.push([say(lang, word, { n }), to])` with:

   ```ts
         // pane-37: on the v3 overview the counts are the cards' alt, so they carry what the cards draw: the agents done,
         // the shells running.
         const flat = (l: AgentNode[]): AgentNode[] => l.flatMap((a) => [a, ...flat(a.kids)])
         const done = flat(input.agents ?? []).filter((a) => !a.group && a.end !== null).length
         const running = (input.shells ?? []).filter((s) => s.end === null).length
         const tail: Partial<Record<Word, string>> = input.pending !== undefined ? { 'summary.agents': ` · ${say(lang, 'card.done', { n: done })}`, 'summary.shells': ` · ${say(lang, 'card.run', { n: running })}` } : {}
         for (const [word, n, to] of counts) if (n > 0) parts.push([say(lang, word, { n }) + (tail[word] ?? ''), to])
   ```

   In `hooks/pane-status.ts`, in `statusRows`, replace the comment that starts `// The TODO block is not in OVERVIEW (lib/overview-fields.json mirrors it): it sits after the summary cards, and` through the line `blocks.sort((a, b) => at(a) - at(b))` with:

   ```ts
       // The TODO block is not in OVERVIEW (lib/overview-fields.json mirrors it): it sits after the summary cards. pane-37:
       // the v3 overview keeps this order too — the meters, the cards, then the TODO and spend rings side by side.
       const at = (block: Row[]): number => {
         const name = block[0]?.block ?? ''
         return name === 'todo' ? (OVERVIEW as readonly string[]).indexOf('summary') + 0.5 : (OVERVIEW as readonly string[]).indexOf(name)
       }
       blocks.sort((a, b) => at(a) - at(b))
   ```

4. 改 pane-svg.ts 的畫法。

   In `hooks/pane-svg.ts`, change the `cardsSvg` signature line to:

   ```ts
   function cardsSvg(cards: Card[], cols: number, lang?: Lang, mark?: Mark, size = 20): { source: string; hits: Hit[] } | null {
   ```

   In `hooks/pane-svg.ts`, in `cardsSvg`, the count line (the one with `font-size="20"`) becomes:

   ```ts
         b += `<text x="${r1(x + c.cw - PADX)}" y="${y + 22}" fill="${ink}" font-size="${size}" font-weight="700" text-anchor="end">${c.n}</text>`
   ```

   In `hooks/pane-svg.ts`, delete `nowSvg`, `spendV3Svg` and `todoSumSvg` with their comments (from `// station-v3 §7 (mockup-F6.html pane-now)` to the closing brace of `todoSumSvg`), and put this in their place:

   ```ts
   // pane-37 (user, 11-28): a 1px LINE hairline between every block of the v3 overview, drawn inside the part's own
   // spare bottom pixels (as rule-task's line, x 10 to W - 10) so it costs no row. `y` defaults to 3.5px above the bottom.
   function ruleAt(source: string, y?: number): string {
     const h = Number(/height="([\d.]+)"/.exec(source)?.[1] ?? 0)
     const w = Number(/width="([\d.]+)"/.exec(source)?.[1] ?? 0)
     const at = y ?? h - 3.5
     return source.slice(0, -6) + `<line x1="10" y1="${r1(at)}" x2="${r1(w - 10)}" y2="${r1(at)}" stroke="${LINE}" stroke-width="1"/></svg>`
   }

   // pane-37 (mockup.html pane-donuts): the small ring's arcs, r 26 and 8 wide on a 64px box, one dash a part in
   // order from the top, 2px of track between parts, none shorter than 3px; class dn-arc so DN_CSS sweeps them.
   const PR_R = 26, PR_SW = 8, PR_TOP = 0
   function pairArcs(cx: number, cy: number, parts: [number, string][]): string {
     const C = 2 * Math.PI * PR_R
     const live = parts.filter(([v]) => v > 0)
     const total = live.reduce((s, [v]) => s + v, 0)
     if (!total) return ''
     const gap = live.length > 1 ? 2 : 0
     const avail = C - gap * live.length
     let at = gap / 2
     let b = ''
     for (const [v, ink] of live) {
       const L = Math.max(3, (avail * v) / total)
       b += `<circle cx="${r1(cx)}" cy="${cy}" r="${PR_R}" stroke-width="${PR_SW}" fill="none" stroke="${ink}" class="dn-arc" stroke-dasharray="${r1(L)} ${r1(C)}" transform="rotate(${r1(-90 + (360 * at) / C)} ${r1(cx)} ${cy})" style="--len: ${r1(L)}; --d: 0ms; --t: 500ms"/>`
       at += L + gap
     }
     return b
   }

   // pane-37 (mockup.html pane-donuts): the TODO ring and the spend ring side by side, 80px tall (the ring 18 to 78). Each column: its name
   // bold, its aside grey, a ›, then the ring at the left and its legend at the right. TODO: the four states, each its
   // square (dashed at 0), name and count, the open count and 條 in the centre. Spend: 主對話 and 代理 (foreground,
   // background and workflow summed), each its share over its dollars, the total in the centre with 已知 over it while
   // a category is unread, a — with none. A press on a column opens its tab; `swept` leaves the sweep out.
   function donutPairSvg(todos: TodoEntry[], cats: SpendCats | null, cols: number, lang?: Lang, mark?: Mark, swept = false): { source: string; alt: string; hits: Hit[] } {
     const W = paneW(cols)
     const X0 = 3
     const GAP = 6
     const colW = (W - 2 * X0 - GAP) / 2
     const top = PR_TOP + 16
     const cy = top + 32
     const H = 80
     const dash = (x: number, y: number): string => `<rect x="${r1(x + 0.5)}" y="${y + 4.5}" width="7" height="7" rx="1.5" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="2 2"/>`
     // What each column says, worked out before either is drawn: the alt and the hit names carry it.
     const n = (k: string): number => todos.filter((t) => t.state === k).length
     const total = TODO_STATES.reduce((s, [k]) => s + n(k), 0)
     const todoAlt = `TODO ${todoCount(total, lang)}：${TODO_STATES.map(([k, w]) => `${say(lang, w)} ${n(k).toLocaleString('en-US')}`).join('、')}`
     const theirs = (['foreground', 'background', 'workflow'] as const).filter((k) => !!cats?.[k])
     const mainUsd = cats?.main ? cats.main.usd : null
     const agentUsd = theirs.length ? theirs.reduce((s, k) => s + (cats?.[k]?.usd ?? 0), 0) : null
     const shown = (mainUsd ?? 0) + (agentUsd ?? 0)
     const partial = SPEND_KEYS.some(([k]) => !cats?.[k])
     const money = shown >= 1000 ? `$${Math.round(shown).toLocaleString('en-US')}` : usd(shown)
     const known = mainUsd !== null || agentUsd !== null
     const spendRows: [string, number | null, string][] = [[say(lang, 'spend.main'), mainUsd, spendInk('main')], [say(lang, 'spend.agents'), agentUsd, spendInk('background')]]
     const spendAlt = `${say(lang, 'spend.head')} ${known ? (partial ? say(lang, 'spend.known', { t: money }) : money) : '—'}：${spendRows.map(([name, v]) => `${name} ${v !== null ? usd(v) : say(lang, 'spend.none')}`).join('、')}`
     const hits: Hit[] = []
     let b = ''
     const column = (i: number, name: string, aside: string, tab: Tab, said: string): number => {
       const x = X0 + i * (colW + GAP)
       const state = stateOf(mark, 'donuts', i)
       if (state) b += `<rect x="${r1(x)}" y="0" width="${r1(colW)}" height="${H}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}"/>`
       b += text(x + 4, PR_TOP + 12, name, { fill: LIT, bold: true })
       const room = colW - 4 - px(name) - 6 - 18
       if (room >= 24) b += text(x + 4 + px(name) + 6, PR_TOP + 12, fitPx(aside, room), { title: aside })
       b += icon('go', x + colW - 16, PR_TOP + 2, state ? LIT : WHERE, 12)
       b += `<circle cx="${r1(x + 36)}" cy="${cy}" r="${PR_R}" stroke-width="${PR_SW}" fill="none" stroke="${DIM}"/>`
       hits.push({ x, y: 0, w: colW, h: H, act: { press: 'tab', tab }, name: `${said}。${say(lang, 'card.go', { w: say(lang, `tab.${tab}` as Word) })}` })
       return x
     }
     // The TODO column.
     const tx = column(0, 'TODO', say(lang, 'todos.aside'), 'todo', todoAlt)
     b += pairArcs(tx + 36, cy, TODO_STATES.map(([k]): [number, string] => [n(k), todoInk(k)]))
     const big = total.toLocaleString('en-US')
     b += `<text x="${r1(tx + 36)}" y="${cy + 1}" fill="${LIT}" font-size="${px(big, 16) > 2 * (PR_R - PR_SW / 2) - 4 ? 13 : 16}" font-weight="700" text-anchor="middle">${esc(big)}</text>`
     if (say(lang, 'todos.word')) b += text(tx + 36, cy + 15, say(lang, 'todos.word'), { anchor: 'middle' })
     const tl = tx + 76
     const tr = tx + colW - 4
     TODO_STATES.forEach(([k, w], i) => {
       const y = top + i * 16
       const v = n(k)
       const c = v.toLocaleString('en-US')
       b += v ? sq(tl, y + 4, todoInk(k)) : dash(tl, y)
       b += text(tl + 12, y + 12, fitPx(say(lang, w), tr - tl - 12 - px(c) - 4), { fill: v ? LIT : WHERE, title: say(lang, w) })
       b += text(tr, y + 12, c, { fill: v ? LIT : WHERE, bold: true, anchor: 'end' })
     })
     // The spend column.
     const sx = column(1, say(lang, 'spend.head'), say(lang, 'spend.aside'), 'spend', spendAlt)
     b += pairArcs(sx + 36, cy, spendRows.map(([, v, ink]): [number, string] => [v ?? 0, ink]))
     if (known) {
       const size = px(money) > 40 ? 10 : 12
       if (partial) b += text(sx + 36, cy - 3, say(lang, 'spend.known', { t: '' }).trim(), { anchor: 'middle' })
       b += `<text x="${r1(sx + 36)}" y="${partial ? cy + 12 : cy + 5}" fill="${LIT}" font-size="${size}" font-weight="700" text-anchor="middle">${esc(money)}</text>`
     } else b += text(sx + 36, cy + 4, '—', { anchor: 'middle' })
     const sl = sx + 76
     const sr = sx + colW - 4
     spendRows.forEach(([name, v, ink], i) => {
       const y = top + i * 32
       const share = v !== null && shown > 0 ? `${Math.round((v / shown) * 100)}%` : '—'
       const amt = v !== null ? usd(v) : say(lang, 'spend.none')
       b += v !== null && v > 0 ? sq(sl, y + 4, ink) : dash(sl, y)
       b += text(sl + 12, y + 12, fitPx(name, sr - sl - 12 - px(share) - 4), { fill: v !== null ? LIT : WHERE, title: name })
       b += text(sr, y + 12, share, { anchor: 'end' })
       b += text(sl + 12, y + 28, fitPx(amt, sr - sl - 12), { fill: v !== null ? LIT : TODO, bold: v !== null })
     })
     return { source: svgDoc(W, H, (SWEEP && !swept ? DN_CSS : '') + b), alt: `${todoAlt}\n${spendAlt}`, hits }
   }
   ```

   In `hooks/pane-svg.ts`, in `paneParts`, delete the comment `// The v3 overview's spend rows carry ctx and 7d, so the limits block is not drawn on its own while a spend block is.`, the line under it that declares `hasSpend`, and inside the `for (const block of blocks)` loop the line that starts `if (v3 && hasSpend &&`.

   In `hooks/pane-svg.ts`, in `paneParts`, replace the two lines that push `rule-task` and `else keep(lead)` with:

   ```ts
       // pane-37: the limits, the cards, the rings and the foot open on no blank row on the v3 overview; the hairline above
       // each is drawn in the bottom of the part before it (ruleAt), so the three gate states fit 41×32.
       const flush = v3 && !!entry && ['limits', 'summary', 'todo', 'spend', 'foot'].includes(body[0]?.block ?? '')
       const graphic = flush && body[0]?.block !== 'foot'
       if (v3 && body[0]?.block === 'task') parts.push({ source: svgDoc(paneW(cols), ROW_PX, `<line x1="10" y1="8.5" x2="${r1(paneW(cols) - 10)}" y2="8.5" stroke="${LINE}" stroke-width="1"/>`), alt: '', id: 'rule-task' })
       else if (!flush) keep(lead)
   ```

   In `hooks/pane-svg.ts`, in `paneParts`, replace the whole v3 branch that opens with the comment `// station-v3 §7: on the v3 overview the counts are 現在在做, the spend is five rows` (through its `continue` and closing brace) with:

   ```ts
       // pane-37 (.fankeel/build/2026-11-28-pane-merged/mockup.html, and the user's 11-28 addition): under the v3 gate
       // block the previous overview's graphics — the old limitsSvg (ctx against the window with its compact line, 5h and
       // 7d with their pace ticks and 7d's deviation; 5h unread a dashed row), the agents and shell cards, then the TODO
       // and spend rings side by side, drawn on the TODO block with the spend block's rows in their alt. Each ends on
       // its hairline.
       if (graphic && entry) {
         if (name === 'limits') {
           const src = limitsSvg(more.context ?? null, more.limits ?? [], now, cols, GO_PX, true)
           if (!src) continue
           const s = ruleAt(whole(src))
           const cells = tall(s)
           draw(goOver(s, cols, stateOf(more.mark, 'jump-limits', 0)), body, { id: 'jump-limits', cells, hits: [{ x: 0, y: 0, w: paneW(cols), h: cells * ROW_PX, act: { press: 'tab', tab: 'spend' }, name: `${altOf(body.map((r) => r.segs))}。${say(lang, 'card.go', { w: say(lang, 'tab.spend') })}` }] })
         } else if (name === 'summary') {
           const c = cardsSvg(cardsOf(input).filter((k) => k.k !== 'notes'), cols, lang, more.mark, 16)
           if (c) draw(ruleAt(c.source), body, { id: 'cards', cells: tall(c.source), hits: c.hits })
           else keep(body)
         } else if (name === 'todo') {
           const spendRows = rows.filter((r) => r.block === 'spend' && r.segs.length)
           const d = donutPairSvg(input.todos ?? [], cats, cols, lang, more.mark, !!more.swept)
           draw(ruleAt(d.source, 79.5), [...body, ...spendRows], { id: 'donuts', cells: tall(d.source), hits: d.hits })
         }
         continue
       }
   ```

   In `hooks/pane-svg.ts`, in `paneParts`'s jump branch (the one that builds the task block with `routeSvg`), right after the line `src = src ? whole(src) : ''` add, so the task block ends on its hairline:

   ```ts
         if (src && v3 && name === 'task') src = ruleAt(src)
   ```

   In `hooks/pane-svg.ts`, `limitsSvg` keeps every line it has (the user wants the old block unchanged) and gains one opt-in; its signature becomes:

   ```ts
   export function limitsSvg(context: Context | null, limits: Limit[], now: number, cols: number, inset = 0, fiveNone = false): string {
   ```

   In `hooks/pane-svg.ts`, in `limitsSvg`, right after the closing brace of `if (five) { … }` add the 5h row the v3 overview draws when 5h is unread:

   ```ts
     else if (fiveNone) {
       // pane-37: 5h unread keeps its row on the v3 overview, a dashed well and a grey —.
       b += text(10, y + 15, '5h')
       b += `<rect x="${r1(LIMIT_X + 0.5)}" y="${y + 6.5}" width="${r1(LW - 1)}" height="9" rx="2" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="2 2"/>`
       b += text(LIMIT_X + LW + 6, y + 15, '—')
       y += LIMIT_ROW
     }
   ```

5. 清 pane-svg.ts 的型別警告。

   In `hooks/pane-svg.ts`, replace the comment lines 6-8 (`// tsc under .claude-plugin/types/tsconfig.json reports TS5097 …`) with:

   ```ts
   // `claude plugin validate` reports TS5097 on each value import below: its compiler options lack
   // allowImportingTsExtensions, and Node's type stripping needs the .ts extension to load these files. A tsconfig.json
   // at the plugin root or in hooks/ is not read by it (tried on 2.1.332), so each value import carries mod.ts's @ts-ignore.
   ```

   In `hooks/pane-svg.ts`, put this line above each of the four value imports (the ones from pane-status, pane-bar, pane-shell and pane-lang that are not `import type`):

   ```ts
   // @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
   ```

   In `hooks/pane-svg.ts`, in `footSvg`, the line `if (ver) opts.unshift({ ...opts[0], ver: true })` becomes:

   ```ts
     if (ver) opts.unshift({ en: true, full: true, ...opts[0], ver: true })
   ```

   In `hooks/pane-svg.ts`, in `paneParts`, the survey loop: right after `const r = rest[i]` add:

   ```ts
         if (!r) continue
   ```

6. 跑測試與 validate，看它通過。

   ```
   node --test tests/pane-v3-overview.test.js tests/pane-svg.test.js tests/pane-svg-fit.test.js tests/overview-parity.test.js tests/pane-todo.test.js tests/pane-todo-svg.test.js
   unset CLAUDE_CODE_CHILD_SESSION
   claude plugin validate . --strict 2>&1 | sed -n '/hooks\\pane-svg.ts$/,/^Validating/p' | grep -c "error TS"
   ```

   預期：測試全過（`writes the pane-overview pages` 會重寫 .fankeel/build/pane-overview 的 index、terminal、clear、empty 四頁，給 verify 的 render reviewer 走 F1）；grep 印 `0`。

7. Commit.

   ```
   git add hooks/pane-svg.ts hooks/pane-status.ts tests/pane-v3-overview.test.js tests/pane-svg.test.js
   git commit -m "feat: pane overview keeps the v3 gate block over the previous graphics"
   ```

## Task 2: pane.ts 的 strict 型別

**Files:**
- Modify: `hooks/pane.ts:1-1470` — 十個值 import 加 `// @ts-ignore TS5097`；其餘 12 條以 `?? ''`、可選串接、回傳型別與 `!!` 修掉
- Read: `hooks/mod.ts` — :2、:4 的註解原句
- Read: `.claude-plugin/types/claude-code/index.d.ts` — `RenderElement`（:9378，在 `declare module 'claude-code'` 底下 export）

**Interfaces:**
- Consumes: none
- Produces: `hooks/pane.ts` 在 `claude plugin validate . --strict` 下 0 條警告（Task 3 第 4 步要它）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 先看它失敗。

   ```
   unset CLAUDE_CODE_CHILD_SESSION
   claude plugin validate . --strict 2>&1 | sed -n '/hooks\\pane.ts$/,/^Validating/p' | grep "error TS"
   ```

   預期 22 條：TS5097 ×10、TS2532 ×5、TS2322 ×2、TS2345 ×2、TS18048 ×2、TS2774 ×1。

2. 修 TS5097 與 import。In `hooks/pane.ts`, put this line above each value import whose path ends in .ts (the ten from compact, pane-status, pane-bar, pane-gate, pane-survey, pane-shell, pane-agents, pane-svg, pane-lang and pane-limits; not the `import type` lines):

   ```ts
   // @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
   ```

   In `hooks/pane.ts`, line 1 becomes:

   ```ts
   import type { Register, EngineInterface, UiPressArgument, RenderElement } from 'claude-code'
   ```

3. 其餘 12 條，一處一處照原句換。

   In `hooks/pane.ts`, in `resolveIn`, the line `for (const seg of m[3].split('/')) {` becomes:

   ```ts
     for (const seg of (m[3] ?? '').split('/')) {
   ```

   In `hooks/pane.ts`, the bucket lookup line that starts `const head = posix(name.trim())` becomes:

   ```ts
     const head = (posix(name.trim()).replace(/^\.\//, '').replace(/\/+$/, '').split('/')[0] ?? '').toLowerCase()
   ```

   In `hooks/pane.ts`, in `groupSpend`, the `letter` line becomes:

   ```ts
     const letter = (want.split('-')[0] ?? '').replace(/[^a-z0-9]/g, '')
   ```

   In `hooks/pane.ts`, in the ledger scan, the `first` line becomes:

   ```ts
         const first = String(await $.fs.read(ledger)).split(/\r?\n/)[0] ?? ''
   ```

   In `hooks/pane.ts`, in `agentFiles`, the `out.push({ id: m[1], …` line keeps everything but its first field, which becomes `id: m[1] ?? ''`:

   ```ts
           out.push({ id: m[1] ?? '', at: f.mtimeMs, meta: await read(f.name, dir, at), prefix: await read(`agent-${m[1]}.prefix.json`, dir, at), tokens, started: begun, spend, ran, wrote })
   ```

   In `hooks/pane.ts`, in the workflow scan, the `spent.push({ id: m[1], …` line likewise:

   ```ts
             if (m && f.mtimeMs >= started) spent.push({ id: m[1] ?? '', spend: (await spentAt(dir + '/' + f.name, `${f.mtimeMs}:${f.size}`)).spend, workflow: true })
   ```

   In `hooks/pane.ts`, in `field`, the last two lines become:

   ```ts
     const kv = fm ? new RegExp(`^${key}\\s*:\\s*(.*)$`, 'mi').exec(fm[1] ?? '') : null
     return kv ? (kv[1] ?? '').trim().replace(/^["']|["']$/g, '') : ''
   ```

   In `hooks/pane.ts`, in the press handler, `act = hits[at].act` becomes:

   ```ts
             act = hits[at]?.act ?? null
   ```

   In `hooks/pane.ts`, the Pane render handler's opening line becomes:

   ```ts
     on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e): Promise<RenderElement> => {
   ```

   In `hooks/pane.ts`, the handler's two closing returns (the `h(Box, { flexDirection: 'column' }, ...head, ...parts)` one and the `...status.map(line)` one) end in a cast:

   ```ts
           return h(Box, { flexDirection: 'column' }, ...head, ...parts) as RenderElement
       return h(Box, { flexDirection: 'column' }, ...status.map(line)) as RenderElement
   ```

   In `hooks/pane.ts`, the Client check (a deliberate runtime test, mod-2.md:9) becomes:

   ```ts
           if (!bar && !!got.Svg) logOnce($, state.logged, 'paneClient', 'fankeel pane: tab bar not drawn, the engine has no Client')
   ```

4. 看它通過。

   ```
   unset CLAUDE_CODE_CHILD_SESSION
   claude plugin validate . --strict 2>&1 | sed -n '/hooks\\pane.ts$/,/^Validating/p' | grep -c "error TS"
   node --test tests/pane-svg.test.js tests/pane-todo.test.js
   ```

   預期 `0`，測試全過。若 validate 仍報 render handler 的 TS2345（handler 裡還有別的 return 帶 null），在 `on('ui.render', …)` 上一行加 `// @ts-ignore TS2345: the handler returns the Box h() builds; h's declared return includes null and undefined (2.1.332)`，再跑一次。

5. Commit.

   ```
   git add hooks/pane.ts
   git commit -m "fix: pane.ts clean under plugin validate --strict"
   ```

## Task 3: pane-status.ts 的 strict 型別，development.md 帶 --strict

**Files:**
- Modify: `hooks/pane-status.ts:1-1270` — 四個值 import 加 `// @ts-ignore TS5097`，其餘 27 條以 `?? ''`、可選串接與區塊名 helper 修掉
- Modify: `docs/01-guide/development.md:10-20` — :15 改 `claude plugin validate . --strict`
- Read: `hooks/mod.ts` — :2、:4 的註解原句

**Interfaces:**
- Consumes: Task 1 改過的 `hooks/pane-status.ts`（同檔，排在 Task 1 之後）；Task 2 之後 `hooks/pane.ts` 0 條警告（第 4 步的整體 `--strict` 要它）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 先看它失敗，並取當下行號。

   ```
   unset CLAUDE_CODE_CHILD_SESSION
   claude plugin validate . --strict 2>&1 | sed -n '/hooks\\pane-status.ts$/,/^Validating/p' | grep "error TS"
   ```

   預期 31 條：TS5097 ×4、TS2532 ×19、TS2322 ×4、TS2345 ×2、TS18048 ×2（寫計畫時的數；Task 1 的新程式不該多出任何一條）。

2. 修 TS5097。In `hooks/pane-status.ts`, put this line above each of the four value imports (from pane-bar, pane-agents, pane-shell and pane-lang; not the `import type` lines):

   ```ts
   // @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
   ```

3. 其餘警告，一處一處照原句換。

   In `hooks/pane-status.ts`, `stageColor` becomes:

   ```ts
   export const stageColor = (stage: string): string => (Object.hasOwn(RAMP, stage) ? RAMP[stage] ?? WHERE : WHERE)
   ```

   In `hooks/pane-status.ts`, in `askRows`, the line `const two = lines.length > 2 ? [lines[0], cut(rest, inner)] : lines` becomes:

   ```ts
       const two = lines.length > 2 ? [lines[0] ?? '', cut(rest, inner)] : lines
   ```

   In `hooks/pane-status.ts`, in the plan reader (the loop matching `## Task`), the line `task = { n: Number(t[1]), name: t[2].trim(), user: false, dispatch: '' }` becomes:

   ```ts
         task = { n: Number(t[1]), name: (t[2] ?? '').trim(), user: false, dispatch: '' }
   ```

   In `hooks/pane-status.ts`, in the same loop, the three lines from `task.dispatch = d[1].split(' — ')[0].trim()` to `task.user = …` become:

   ```ts
       const line1 = d[1] ?? ''
       task.dispatch = (line1.split(' — ')[0] ?? '').trim()
       const word = /^([a-z][a-z-]*)/i.exec(line1)
       task.user = !!word && (word[1] ?? '').toLowerCase() === 'user'
   ```

   In `hooks/pane-status.ts`, in `dispatchModel`, `if (m) return m[1]` becomes:

   ```ts
     if (m && m[1] !== undefined) return m[1]
   ```

   In `hooks/pane-status.ts`, in the tasks block, the line that starts `if (width(last.segs.slice(1)` becomes:

   ```ts
       if (last && width(last.segs.slice(1).map((s) => s.text).join('')) + width(idt) <= inner) last.segs.push(dim(idt))
   ```

   In `hooks/pane-status.ts`, in the TODO detail, `const state = Object.hasOwn(STATE_WORD, e.state) ? say(lang, STATE_WORD[e.state]) : e.state` becomes:

   ```ts
     const stateWord = Object.hasOwn(STATE_WORD, e.state) ? STATE_WORD[e.state] : undefined
     const state = stateWord ? say(lang, stateWord) : e.state
   ```

   In `hooks/pane-status.ts`, in `statusRows`, right after `const inner = Math.max(4, cols - 1)` add:

   ```ts
     // A block's name: its first row's block. A block is never empty, but the index type says it may be.
     const nameOf = (block: Row[]): string => block[0]?.block ?? ''
   ```

   then replace every remaining `block[0].block` in `statusRows` with `nameOf(block)` (the `alarm`, `kept`, `OWN[tab].includes`, the `JUMP` lookup, `ag`, the DROP loop's `at`, and the last `flatMap`). In `hooks/pane-status.ts`, the `ag` filter line becomes:

   ```ts
     if (!whole && size() > room && ag >= 0) blocks[ag] = (blocks[ag] ?? []).filter((r) => (r.agent ? r.agent.depth === 0 : !/^\s*[├└] /.test(r.segs[1]?.text ?? '')))
   ```

   In `hooks/pane-status.ts`, in the DROP loop, everything after `if (at < 0) continue` becomes:

   ```ts
       const hit = blocks[at]
       const head0 = hit?.[0]
       if (name === 'notes' || name === 'spend') blocks.splice(at, 1)
       // A head cut down to itself says so: its ▾ is the fold's, and would read as open and empty.
       else if (hit && head0 && hit.length > 1) blocks[at] = [{ ...head0, segs: [...head0.segs, dim(say(lang, 'status.noRoom'))] }]
   ```

   In `hooks/pane-status.ts`, the `railed` line becomes:

   ```ts
     const railed = blocks.map((block) => (ALARMS.includes(nameOf(block)) ? block : block.map((r, i) => (i ? { ...r, segs: [{ text: ' ' }, ...r.segs.slice(1)] } : r))))
   ```

4. 看它通過，並改文件。

   In `docs/01-guide/development.md`, line 15 becomes:

   ```md
   claude plugin validate . --strict
   ```

   ```
   unset CLAUDE_CODE_CHILD_SESSION
   claude plugin validate . --strict; echo "exit $?"
   node --test tests/pane-v3-overview.test.js tests/pane-svg.test.js tests/overview-parity.test.js tests/pane-todo.test.js
   ```

   預期：沒有任何 `error TS` 行，`exit 0`；測試全過。Task 2 還沒完成時 exit 不是 0、但 pane-status.ts 底下已沒有行，等 Task 2 完再跑一次。

5. Commit.

   ```
   git add hooks/pane-status.ts docs/01-guide/development.md
   git commit -m "fix: hooks clean under plugin validate --strict; development.md runs it"
   ```

## Coverage

| promise | task |
|---|---|
| hooks/pane-svg.ts — overview：最上面的 v3 關卡區（倒數、題目、已等 N 分、不需要你）原樣保留；下面換回路線點、ctx/5h/7d 一列長條、代理與背景終端兩張 56px 卡、TODO 環與花費環並排；gate 在等、terminal 等你、不需要你三種狀態與既有 empty 都 ≤512 | Task 1 |
| hooks/pane-status.ts — 和 pane-svg.ts 同一個任務：補回 5h（null 畫虛線「—」）、代理完成數、背景終端在跑數、TODO 四類計數、花費主對話與代理兩項 | Task 1 |
| tests/pane-v3-overview.test.js — 改寫 :152、:169 的「沒有環」斷言為「有兩個環與 ctx/5h/7d 長條」；加極端資料（4 題各 80 字、代理 999、TODO 999、$9,999.99）仍 ≤512；既有關卡區斷言不動 | Task 1 |
| proves it done: tests/pane-v3-overview.test.js 改寫後的環與長條斷言、極端 ≤512 斷言，現在失敗 | Task 1 |
| render reviewer 照兩張 mockup 走 F1、F2 | Task 1 重寫 pane-overview 四頁，render reviewer 在 verify 走 F1；F2 是 B 組 |
| lib/taskcard.js — 卡片多一個 `blocks` 陣列 | struck — B 組（index row B） |
| station-ui/src/v3/task/TaskPage.tsx、task.css、TaskPage.test.tsx — 改動地圖＋點塊右側面板 | struck — B 組（index row B） |
| skills/fankeel-design/mockup.md — Pane 這條 TODO 的完成條件：改既有畫面前，先把現版與新版並排給使用者看 | struck — D 組（index row D） |
| pane-37 完成條件：Pane 回到使用者認可的視覺化方向 | Task 1 |
| 使用者 11-28 補充 1：總覽 limits 區塊是舊的 `limitsSvg` 原樣——ctx 對 window 與灰色壓縮線、`640k/1M`、警示記號；5h 配速刻度；7d 配速刻度與 `-9%`；v3 花費列自己的 ctx/7d 拿掉；5h null 仍畫虛線列 | Task 1 |
| 使用者 11-28 補充 2：每個總覽區塊之間一條 1px `LINE` 髮線（gate、task、limits、cards、TODO＋花費、foot），三種狀態仍 ≤512 | Task 1 |
| pane-37 完成條件：改設計前先給使用者看圖再問 | struck — D 組的 mockup.md 列 |
| mod-2 完成條件：`claude plugin validate . --strict` 在 hooks 模組上 0 條型別警告 | Task 1、Task 2、Task 3 |
| mod-2 完成條件：development.md:15 帶 --strict | Task 3 |
| pane-33 完成條件：render.js --config 對 pane-todo 截出這四格與一個按下第一條再按 Esc 的步驟，render reviewer 回 ship | struck — 剩下的 fix 全在 pane-todo 頁的寫法（tests/pane-todo-press.test.js），不在本組 owns；見 notes |
