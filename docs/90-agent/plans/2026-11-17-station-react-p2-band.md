---
status: design-intent
last_verified: 2026-11-17
---

# P2 band：Band 拿掉，Pane 總覽畫它的欄位 Implementation Plan

**Goal:** Band（輸入框上方兩列）不再畫；它的 gate 倒數、ctx/5h/7d 量表在 Desktop Pane 的總覽畫成 Svg，`hooks/pane-band.ts` 與它的兩個測試刪除。
**Architecture:** P1 已把 Band 的共用名字搬進 `hooks/pane-status.ts`，並讓 `statusRows` 在總覽回 `gate`、`clash`、`away`、`task`、`limits`、`summary`、`spend`、`foot` 這些 block（`lib/overview-fields.json`；計數那格沿用 `summary`）。這組改三處：`hooks/pane-svg.ts` 刪掉 `bandRow1Svg`／`bandRow2Svg`，新增 `gateSvg` 與 `limitsSvg`，`paneParts` 認得新 block；`hooks/pane.ts` 拿掉 `AbovePrompt` hook，填 `StatusInput.limits`／`remote`，把 gate 與原始量表數字交給 `paneParts`；`tests/pane.test.js` 與 `tests/mod.test.js` 的 Band 斷言同一個 task 拿掉或改從 Pane 讀；最後刪 `hooks/pane-band.ts`，測試改從 pane-status 讀。
**Tech Stack:** Claude Code mod 引擎（`hooks/*.ts` 由引擎與 `node --test` 直接載入，只用可抹除的型別語法），Node >= 22.13，`node:test`。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- Node `>=22.13`（`package.json` `engines`）；root `package.json` 沒有 `dependencies`，這組不加任何依賴。
- 測試是 `node:test`，每個 task 只跑自己的檔：`node --test tests/<file>`；整套由 parent 在 commit 前跑（`suite.js --fast`）。
- 每個匯出的名字都要有 importer，測試也算（`tests/source.test.js:144`，`tests/` 底下的檔不被當成匯出方）。新檔要先 `git add` 才看得到（CONTRIBUTING.md「Tests」列）。
- `hooks/*.ts` 不可把 `$` 傳給 import 進來的函式（`tests/mod-load.test.js:9`）；引擎只跟著 `$` 進同檔的函式，也拒絕把 `$` 交給 closure 的 module（`hooks/pane.ts:108`、`hooks/pane.ts:902`）。新加的 `overviewLimits` 不收 `$`。
- `hooks/*.ts` 由 node 直接 strip types 載入：不可用 enum、namespace、parameter property 這類非抹除語法。
- Svg 字數上限 `SVG_MAX = 131072`（`hooks/pane-svg.ts:18`，測試斷言）；一格 `CELL_PX = 8` px、一列 `ROW_PX = 16` px，Desktop 的 Pane 是 41 格 328px（`hooks/pane-svg.ts:19-20,341`）。
- Svg 是當圖片畫的，看不到主題色：灰字一律 `WHERE`，淺色背景靠每張 Svg 自帶的 `THEME` style（`hooks/pane-svg.ts:42`）；新 Svg 都經 `svgDoc` 產生，所以自動帶上。
- Remote Control 與手機 app 不畫 mod（`hooks/pane.ts:30-31` `PLACES`）；遠端狀態只在 Pane 的任務列，手機看 `/m`（K1 組）。
- `StatusInput.limits` 的三個數字是 0 到 100 的整數百分比：ctx 是用掉的 context 視窗比例，five、seven 是引擎的 `percentUsed`（共用介面「Pane 共用名字」列）。總覽計數那格的 block 名是 `summary`（共用介面 `lib/overview-fields.json` 列）。
- `hooks/pane-lang.ts` 歸 P1，P1 只新增鍵，`svg.gate`（`gate 在等`）與 `band.left`（`還 {n} 秒`）照舊（共用介面 `hooks/pane-lang.ts` 列）；Band 拿掉後沒人用的 `band.*` 鍵留著，不在這組清。
- 文件：`docs/02-architecture` 是給人看的 reference（`.fankeel/docs.json` audience preset，CONTRIBUTING.md「Documentation」列）；改既有頁不新增 README 列，frontmatter 的 `last_verified` 跟著改。
- 版號只用 `scripts/version.js` 動（CONTRIBUTING.md「Version numbers」），在 land 做，不是這組的 task。

## Risks

- `tests/pane.test.js` 有約 70 處讀 Band（`hooks.band`、`bandLines`、`BAND`，例如 `:152-221`、`:335-412`、`:648-705`、`:1001-1073`、`:1148`、`:1693-1728`、`:1850`），`tests/mod.test.js:15` 斷言 `['AbovePrompt', 'Pane']`；兩檔歸這組 — Task 2 — 用一支一次性的 node 腳本改 pane.test.js（每處寫出預期的原文與次數，對不上就丟錯停下），mod.test.js 改成 `['Pane']`。腳本在 e9a7cd3e7 的 pane.test.js 複本上試跑過：`node --check` 過，對現在的 hooks 跑只有 10 個測試失敗（`the Pane draws the task block on top…` 與九個 `Remote Control:`），都是要靠這個 task 填的 `limits`／`remote` 才會過的。
- Task 2 起終端 Pane 多一列 ctx（P1 的 `limitsBlock`，第一列以 `▌ctx ` 開頭，P1 plan 的測試 `:319`）與 `遠端 ✗`（P1 的 `mainRow`；沒有模型名時那列只剩 `遠端 ✗`，P1 plan `:339`），pane.test.js 釘死整個 Pane 的測試改經 `sansBand` 讀 — Task 2 — 若跑完仍有測試只差在遠端那一列的字，先 `node -e` 印出 `statusRows` 在 `remote: false`、`main: { model: null, effort: null, spend: null }` 下的那一列，把 `sansBand` 的 `' 遠端 ✗'` 換成它。
- P1 落地後終端 Pane 在 gate 開著時多一列 `gate 在等 · 已等 N 秒`（P1 plan `:307`），pane.test.js `:363` 的 `/gate|Go on|Stay/` 會紅，而 P1 不能改這檔 — Task 2 — 腳本把它改成 `/Go on|Stay/`；動手前先跑一次 `node --test tests/pane.test.js` 記下已經紅的，腳本跑完還紅、又不在上兩條的，是 P1 的 `statusRows` 改了列：照它現在印的列改期望值，並在回報列出。
- `StatusInput` 只有 `gateAt`，沒有 gate 的 `until`；P1 的 `gate` block 是一列 `gate 在等 · 已等 N 秒`（從 `gateAt` 算） — Task 1 — Desktop 的倒數環與剩餘秒數從 `paneParts` 的 `more.gate`（pending 檔的 `until`、`at`）畫，Svg 換掉 gate block 的第一列，其餘列（若有）照文字留著。
- P1 的總覽 `spend` block 第一列是不是 fold head，介面沒說（mockup 寫「花費（預設收合）」，P1 plan 的 `spendBlock` 是一列、沒有 fold head） — Task 1 — `paneParts` 兩種都處理：有 fold head 就留它當按鈕、只在展開時畫花費 Svg；沒有 `spend` block 時照舊插在 foot 前。
- `since`、`clashes`、`CLASH` 在 Band 拿掉後，hooks 裡沒有人 import（只剩 Band 用過），`tests/source.test.js:144` 會把它們列為孤兒 — Task 3 — 在 `tests/pane-stopped.test.js` 加一個測試 import 它們；回報提醒 P1 這三個名字可以從介面拿掉。
- `docs/02-architecture/users.md` 的 `:4`、`:13`、`:14` 引用 `assets/station/index.html` 與 `assets/station/`，X 之後刪那些檔，`docs-check` 會報 — Task 3 — 三處都改指 `station-ui/`、`station-ui/src/components/Shell.tsx`、`assets/station-v2/index.html`（現在就在樹裡）；P2 落地時 `/` 可能還是舊頁，所以文字寫 React 站在 `/v2`、舊頁在 cutover 退場，不寫成已經換掉。
- mockup-F12.html 每個框左邊那條琥珀虛線（`.frame::before`，`top: 512px`，16px 左欄裡的 12px 短線）標的是 Desktop 量到的 32 列在哪裡結束，是 mockup 自己的量尺，不是 Pane 要畫的東西 — Task 1 — 不畫；總覽超過 32 列由引擎捲動，`statusRows` 的 `room` 照舊決定丟哪些 block。

## Task 1: pane-svg 畫總覽的 gate 與量表，刪掉 Band 的兩張 Svg

**Flows:** F12

**Files:**
- Modify: `hooks/pane-svg.ts` — 刪 `BAND_H`、`bandRow1Svg`、`bandRow2Svg`；`well` 改成可指定位置與寬度；新增 `gateSvg`、`limitsSvg`；`paneParts` 認 `gate`、`limits`、`spend` block（`summary` 照舊畫計數卡）；import 改從 `./pane-status.ts`
- Read: `hooks/pane-status.ts` — P1 匯出的顏色、`stageColor`、`claimsOf`，`statusRows` 總覽回的 block 名
- Read: `hooks/pane-bar.ts` — `Context`、`Limit`、`ctxPaint`、`ctxWindowPaint`、`fivePaint`、`weekPaint`、`deviation`、`elapsed`、`limitOf`、`kilo`、`signed`、`secondsLeft`、`DIM`
- Read: `hooks/pane-lang.ts` — `svg.gate`、`band.left`（P1 不改）
- Read: `lib/overview-fields.json` — 總覽 block 的順序與名字
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F12.html` — `R.gate`（`:502-507`）、`R.limits`（`:543-556`）的版面
- Test: `tests/pane-svg.test.js`

**Interfaces:**
- Consumes: P1 經 共用介面 給的 `TODO, GUARD, CONNECTED, FLAG, WHERE, INK, RAMP, stageColor, claimsOf`（`hooks/pane-status.ts`）；`lib/overview-fields.json` 列的 block 名（gate、limits、summary、spend 四個這個 task 會畫；summary 的計數卡是現有的分支）
- Produces: `gateSvg(gate: { until: number; at: number | null }, now: number, cols: number, lang?: Lang): string`；`limitsSvg(context: Context | null, limits: Limit[], now: number, cols: number): string`（沒東西可畫時回 `''`）；`paneParts(input: StatusInput, rows: Row[], more: { client?: boolean; spend?: SpendCats | null; mark?: Mark; gate?: { until: number; at: number | null } | null; context?: Context | null; limits?: Limit[] } = {}): Part[]`；`bandRow1Svg`、`bandRow2Svg` 不再匯出

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 先寫失敗的測試。在 `tests/pane-svg.test.js` 的 `altOf` 測試（`:41-44`）後面加：

   In `tests/pane-svg.test.js`, after the `altOf is the rows as the terminal draws them` test, add:

   ```js
   // F12: the band's second row is the overview's limits block, one meter a row.
   const X = { 190: '#d7ff00', 193: '#d7ffaf', 200: '#ff00d7', 201: '#ff00ff', 208: '#ff8700', 214: '#ffaf00', 226: '#ffff00' };
   const meterCtx = (tokens, window) => ({ tokens, at: 450000, window });

   test('limitsSvg: ctx, 5h and 7d one meter a row, the compact point in ctx and the even pace in 5h and 7d, inside the Pane', async () => {
       const { limitsSvg } = await load('pane-svg');
       const { deviation, signed } = await load('pane-bar');
       const source = limitsSvg(context, limits, NOW, 41);
       // Three rows of 22px take 66px: five whole Pane rows.
       assert.match(source, /^<svg [^>]*width="328" height="80"/);
       const w = words(source);
       assert.deepEqual(w.slice(0, 3), ['ctx', '372k', '/1M']);
       assert.deepEqual(w.slice(w.indexOf('5h'), w.indexOf('5h') + 2), ['5h', '46%']);
       assert.deepEqual(w.slice(w.indexOf('7d'), w.indexOf('7d') + 3), ['7d', '64%', signed(deviation(limits[1], NOW))]);
       // The compact point: 450k of the 1M window, on a 168px well that starts at x 36.
       assert.ok(source.includes('<rect x="110.7" y="2" width="2" height="18" rx="1" fill="#8a8a8a"/>'), 'no compact point');
       assert.equal((source.match(/width="1\.5" height="16" fill="#8a8a8a"/g) || []).length, 2, 'one pace tick on 5h and one on 7d');
       assert.ok(rightEdge(source) <= widthOf(source), String(rightEdge(source)));
   });

   test('limitsSvg: no window is measured against the threshold, compact.at off with no window is the count alone, and nothing is no drawing', async () => {
       const { limitsSvg } = await load('pane-svg');
       assert.deepEqual(words(limitsSvg({ tokens: 372000, at: 450000 }, [], NOW, 41)), ['ctx', '372k', '/450k', '⚠']);
       const bare = limitsSvg({ tokens: 212000, at: Infinity }, [], NOW, 41);
       assert.deepEqual(words(bare), ['ctx', '212k']);
       assert.ok(!bare.includes('height="10" rx="2"'), 'a well with nothing to measure against');
       const off = limitsSvg({ tokens: 212000, at: Infinity, window: 1000000 }, [], NOW, 41);
       assert.ok(!off.includes('width="2" height="18"'), 'compact.at off still drew its point');
       assert.equal(limitsSvg(null, [], NOW, 41), '');
   });

   test('limitsSvg: the ctx meter follows TokenBar\'s tier of the window, the 💥💥 and 💥💥💥 rungs on 1M, and a NaN, Infinity or negative window reads as none', async () => {
       const { limitsSvg } = await load('pane-svg');
       const row = (tokens, window) => limitsSvg(meterCtx(tokens, window), [], NOW, 41);
       assert.ok(row(250000, 500000).includes(X[214]));
       assert.ok(row(400000, 800000).includes(X[208]));
       assert.deepEqual(words(row(400000, 500000)), ['ctx', '400k', '/500k', '⚠']);
       assert.ok(row(400000, 500000).includes(X[201]));
       assert.deepEqual(words(row(640000, 800000)), ['ctx', '640k', '/800k', '⚠']);
       assert.deepEqual(words(row(750000, 1000000)), ['ctx', '750k', '/1M', '💥💥']);
       assert.deepEqual(words(row(850000, 1000000)), ['ctx', '850k', '/1M', '💥💥💥']);
       assert.ok(row(100000, 200000).includes('#ffff00'));
       assert.deepEqual(words(limitsSvg({ tokens: 900000, at: 950000, window: 1000000 }, [], NOW, 41)), ['ctx', '900k', '/1M', '💀']);
       const unsized = { tokens: 372000, at: 450000 };
       for (const window of [NaN, Infinity, -1]) assert.equal(limitsSvg(Object.assign({}, unsized, { window }), [], NOW, 41), limitsSvg(unsized, [], NOW, 41), String(window));
   });

   test('ctxWindowPaint switches tier one token past 500000 and past 800000, and each 1M rung one token under its edge', async () => {
       const { ctxWindowPaint } = await load('pane-bar');
       assert.equal(ctxWindowPaint(250000, 500000).color, X[214]);
       assert.equal(ctxWindowPaint(250000, 500001).color, X[208]);
       assert.equal(ctxWindowPaint(400000, 800000).color, X[208]);
       assert.equal(ctxWindowPaint(400000, 800001).color, X[214]);
       assert.equal(ctxWindowPaint(640000, 800000).mark, '⚠');
       assert.equal(ctxWindowPaint(520001, 800001).mark, '💥');
       assert.equal(ctxWindowPaint(699999, 1000000).color, '#ff00af');
       for (const [tokens, mark] of [[649999, '⚠'], [749999, '💥'], [849999, '💥💥'], [899999, '💥💥💥']]) assert.equal(ctxWindowPaint(tokens, 1000000).mark, mark, String(tokens));
   });

   test('gateSvg: two rows, a GUARD rail, the ring full at the whole wait, the words and the seconds left at the right end', async () => {
       const { gateSvg } = await load('pane-svg');
       const source = gateSvg({ until: NOW + 42000, at: NOW - 18000 }, NOW, 41);
       assert.match(source, /^<svg [^>]*width="328" height="32"/);
       assert.deepEqual(words(source), ['gate 在等', '還 42 秒']);
       // 42 of 60 seconds left: 0.7 of a ring of 40.8.
       assert.match(source, /stroke="#d7af5f" stroke-width="2\.5" stroke-dasharray="28\.6 40\.8"/);
       assert.match(gateSvg({ until: NOW + 42000, at: null }, NOW, 41), /stroke-dasharray="40\.8 40\.8"/);
       assert.deepEqual(words(gateSvg({ until: NOW + 42000, at: NOW - 18000 }, NOW, 41, 'en')), ['gate waiting', '42s left']);
       assert.ok(rightEdge(source) <= widthOf(source));
   });

   test('paneParts draws the overview\'s gate head row and limits block as Svg, and keeps them as rows with nothing to draw from', async () => {
       const { paneParts } = await load('pane-svg');
       const seg = (text) => ({ text });
       const gateRows = [{ block: 'gate', segs: [seg('▌'), seg('gate 在等 還 42 秒')] }, { block: 'gate', segs: [seg(' '), seg('Go on?')] }];
       const limitRows = [{ block: 'limits', segs: [] }, { block: 'limits', segs: [seg('▌'), seg('ctx 37%')] }];
       const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
       const parts = paneParts(base, [...gateRows, ...limitRows], { gate: { until: NOW + 42000, at: NOW - 18000 }, context, limits });
       assert.equal(parts[0].alt, 'gate 在等 還 42 秒');
       assert.deepEqual(parts[1], { rows: [gateRows[1], limitRows[0]] });
       assert.equal(parts[2].alt, 'ctx 37%');
       assert.ok(words(parts[2].source).includes('46%'));
       assert.deepEqual(paneParts(base, [...gateRows, ...limitRows]), [{ rows: [...gateRows, ...limitRows] }]);
   });

   test('paneParts draws the overview\'s summary block as the cards and its spend block as the spend, once, not again before the foot', async () => {
       const { paneParts } = await load('pane-svg');
       const seg = (text) => ({ text });
       const rows = [
           { block: 'summary', segs: [seg('▌'), seg('agents 1')] },
           { block: 'spend', segs: [] }, { block: 'spend', segs: [seg('▌'), seg('花費 $0.50')] },
           { block: 'foot', segs: [] }, { block: 'foot', segs: [seg('▌'), seg('abcdef12 · /fankeel-panel')] },
       ];
       const spend = { main: { usd: 0.5, share: 100, reports: 0 }, foreground: null, background: null, workflow: null, total: 0.5 };
       const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, tab: 'overview', agents: [{ id: 'a', title: 't', type: 'x', model: 'opus', effort: 'high', at: NOW - M, end: null, kids: [] }] };
       const parts = paneParts(input, rows, { client: true, spend });
       assert.equal(parts.filter((p) => p.id === 'cards').length, 1);
       const spent = parts.filter((p) => 'source' in p && p.alt.startsWith('花費'));
       assert.equal(spent.length, 2, 'the spend head and its cards, once');
       assert.ok(parts.findIndex((p) => p === spent[0]) < parts.findIndex((p) => 'rows' in p && p.rows.some((r) => r.block === 'foot')));
   });

   test('F12: the band\'s two drawings are gone from pane-svg', async () => {
       const mod = await load('pane-svg');
       assert.equal(mod.bandRow1Svg, undefined);
       assert.equal(mod.bandRow2Svg, undefined);
   });
   ```

2. 同一檔刪掉 Band 的測試與 fixture。整個 `test(...)` 區塊照標題刪：`each dot of the band's route is its own station's colour, and the state is the shape`、`the band's tasks are one cell a task with the count beside them, the same count the text row has`、`past ten tasks the band draws one bar as wide as the 5h track, and the band stops growing`、`a waiting gate is a badge and a ring full at the whole wait, with the seconds left beside it`、`the band's second row draws ctx, 5h and 7d as meters, the compact point in ctx, the pace in 7d and ⚑N last`、`a narrow band draws ⚑N right after the rail, inside the width, when the row would run past it`、`compact.at off leaves no compact point; with no window it is the count alone; with nothing to draw there is no row`、`the band's route starts 12px past its head`、`on Claude Desktop the band is two Svg rows, each alt the row the terminal draws, with the same numbers`、`a gate waiting on Claude Desktop draws its ring from the pending file's at to its until`（Task 2 補回 Pane 版）、`the band's rail is the clash colour only while a file is shared`、`the band's window and compact.at-off wording are the rows bandRows produces`、`a band with one row on Claude Desktop is one Svg`、`a band drawing that throws on Claude Desktop falls back to the terminal rows, and logs once to debug`、`the band and the Pane drawings both throwing log once each, not again every render`、`the band Svg ctx follows the TokenBar tier of the window`、`Remote Control connected draws 遠端 ✓ at the end of the first row, the ✓ green`、`Remote Control not connected, or not said, draws 遠端 ✗ in the grey text colour, never green or red`、`a waiting gate keeps row one inside its width, giving up 遠端 first and then the stage minutes`、`the band's head draws the loaded version after the badge, v? when it could not be read`。再刪 `const bandInput = …`（`:30`）與 `function dots(…)`（`:31-37`）。`drawn()` 刪 `const band = (surface) => …` 那行（`:386`），回傳改成 `return { pane, store, logs, tick: ticks[0], hooks, $ };`。最後把剩下的 `load('pane-band')` 改成 `load('pane-status')`：

   ```bash
   cd F:/ymlab/fankeel && sed -i "s/load('pane-band')/load('pane-status')/g" tests/pane-svg.test.js && grep -n "bandInput\|bandRow\|pane-band\|band(" tests/pane-svg.test.js
   ```

   grep 只該剩 fixture 文字裡的 `band 倒數改秒數` 與 `drawn()` 裡註冊 `AbovePrompt` 的那一行（Task 2 改）。

3. 同一檔改寫四個還提到 band 的測試。

   In `tests/pane-svg.test.js`, replace the test `every surface but the desktop draws the text exactly, and asks the engine for no Svg` with:

   ```js
   test('every surface but the desktop draws the text exactly, and asks the engine for no Svg', async () => {
       const { pane } = await drawn();
       for (const surface of ['terminal', 'vscode', 'mobile']) assert.deepEqual(bare(await pane(surface)), bare(await pane(undefined)), surface);
       const tags = (node) => [node.tag, ...(node.children || []).filter((c) => c && c.tag).flatMap(tags)];
       assert.ok(!tags(await pane('terminal')).includes('Svg'));
   });
   ```

   In `tests/pane-svg.test.js`, replace the test `sixty tasks and a long clash stay far under the engine's 131072 characters` with:

   ```js
   test('a long clash, the gate, the meters and a forty-station route stay far under the engine\'s 131072 characters', async () => {
       const { clashSvg, gateSvg, limitsSvg, routeSvg, SVG_MAX } = await load('pane-svg');
       const many = Array.from({ length: 20 }, (_, i) => ({ id: 'n' + i, entry: { task: 'y'.repeat(200), stage: 'build', claims: entry.claims } }));
       const stages = Array.from({ length: 40 }, (_, i) => 's' + 'x'.repeat(30) + i);
       const longRoute = Object.assign({}, entry, { route: stages, stage: stages[30], clock: Object.fromEntries(stages.slice(0, 31).map((s, i) => [s, [NOW - (40 - i) * M, i === 30 ? null : NOW - (39 - i) * M]])), waited: Object.fromEntries(stages.map((s) => [s, 9 * M])) });
       for (const source of [clashSvg(entry, many, NOW, 41), gateSvg({ until: NOW + 42000, at: NOW - 18000 }, NOW, 200), limitsSvg(context, limits, NOW, 200), routeSvg(longRoute, NOW, 200)]) {
           assert.ok(source.length > 0 && source.length < SVG_MAX / 4, String(source.length));
       }
       assert.equal(SVG_MAX, 131072);
   });
   ```

   In `tests/pane-svg.test.js`, in the test `nothing the band draws is animated, the route's one motion is its scan line, and the route is never drawn interactive`, rename it `nothing the gate row or the meters draw is animated, the route's one motion is its scan line, and the route is never drawn interactive` and replace its `mod.bandRow1Svg(bandInput())` line with:

   ```js
       for (const s of [mod.gateSvg({ until: NOW + 42000, at: NOW - 18000 }, NOW, 41), mod.limitsSvg(context, limits, NOW, 41)]) assert.ok(!/<animate|fk-br|fk-pulse|class="[^"]*live/.test(s));
   ```

   In `tests/pane-svg.test.js`, replace the test `under ui.lang en the Desktop band and the route are English, inside their width; unset is Chinese` with:

   ```js
   test('under ui.lang en the route is English; unset is Chinese', async () => {
       const { routeSvg } = await load('pane-svg');
       const CJK = /[\u3400-\u9fff]/;
       const en = routeSvg(entry, NOW, 41, 'en');
       assert.deepEqual(words(en), ['50%', '3/6 done · build in progress']);
       assert.match(en, />work 103 min<tspan fill="#d7af5f"> · gate wait 12 min \(10%\)<\/tspan>/);
       assert.doesNotMatch(en, CJK);
       assert.equal(routeSvg(entry, NOW, 41, 'zh'), routeSvg(entry, NOW, 41));
   });
   ```

   In `tests/pane-svg.test.js`, in the test `borders are 3:1 and grey words 4.5:1 on the dark and the light Pane ground…`, the first line becomes `const { tabsSvg, routeSvg, limitsSvg, spendSvg } = await load('pane-svg');` and the THEME loop becomes:

   ```js
       for (const s of [tabsSvg('overview', 41).source, routeSvg(entry, NOW, 41), limitsSvg(context, limits, NOW, 41)]) assert.ok(s.includes(THEME));
   ```

4. 跑它看它失敗：

   ```
   node --test tests/pane-svg.test.js
   ```

   新加的 `limitsSvg`、`gateSvg`、`paneParts … gate`、`paneParts … summary block … spend block` 與 `the band's two drawings are gone` 失敗（`limitsSvg is not a function` 等）。

5. 寫實作。`hooks/pane-svg.ts` 開頭到 `import type { Lang, Word } from './pane-lang.ts'`（`:1-15`）換成：

   In `hooks/pane-svg.ts`, replace lines 1-15 (the header comment and the imports) with:

   ```ts
   // The desktop drawings of the Pane: the rows hooks/pane-status.ts draws, turned into `<svg>` strings for the
   // engine's Svg element. No engine call here, so tests/pane-svg.test.js runs it under plain node.
   // docs/90-agent/plans/2026-10-14-pane-svg-design.md is the design; the overview that took in the band's fields
   // (2026-11-17, F12) is .fankeel/build/2026-11-17-station-v2/mockup-F12.html.

   import { TODO, GUARD, CONNECTED, FLAG, WHERE, INK, RAMP, stageColor, claimsOf, ago, DONE, OUT, TABS, RAILS, TODO_STATES } from './pane-status.ts'
   import type { Entry, Other, Row, Seg, StatusInput, Tab, Fold } from './pane-status.ts'
   import { str, list, kilo, ctxPaint, ctxWindowPaint, fivePaint, weekPaint, deviation, elapsed, FIVE_HOURS, limitOf, signed, minutes, secondsLeft, DIM } from './pane-bar.ts'
   import type { Context, Limit } from './pane-bar.ts'
   import { KEEP_MS } from './pane-shell.ts'
   import type { AgentNode, SpendCat, SpendCats } from './pane-agents.ts'
   import { say } from './pane-lang.ts'
   import type { Lang, Word } from './pane-lang.ts'
   ```

   In `hooks/pane-svg.ts`, the comment above `const CELL_PX = 8` becomes `// One terminal cell in CSS pixels: the Pane's 41 cells are 328px.`

   In `hooks/pane-svg.ts`, replace everything from `// The band's rows are this tall, and a row's text sits on y 15.` through the closing `}` of `bandRow2Svg` (`:98-336`, which holds `BAND_H`, `bandRow1Svg`, `WELL`, `well` and `bandRow2Svg`) with:

   ```ts
   // A meter: a DIM well `w` px wide at (x0, y0), the used part in its paint, then any marks over it.
   function well(x0: number, y0: number, w: number, share: number, color: string, marks = ''): string {
     let s = `<rect x="${r1(x0)}" y="${y0 + 6}" width="${r1(w)}" height="10" rx="2" fill="${DIM}"/>`
     const fw = Math.max(0, Math.min(1, share)) * (w - 2)
     if (fw > 0) s += `<rect x="${r1(x0 + 1)}" y="${y0 + 7}" width="${r1(fw)}" height="8" rx="1.5" fill="${color}"/>`
     return s + marks
   }

   // F12: the gate row that opens the overview, two rows tall, as the band's badge was: a GUARD rail, the countdown
   // ring full at the gate's whole wait (from `at` to `until`, the pending file's), the words, and the seconds left
   // at the right end. The rows under it in the gate block (the question) stay text.
   export function gateSvg(gate: { until: number; at: number | null }, now: number, cols: number, lang?: Lang): string {
     const W = paneW(cols)
     const left = secondsLeft(gate.until, now)
     const whole = gate.at !== null && gate.until > gate.at ? (gate.until - gate.at) / 1000 : left
     const share = whole > 0 ? Math.min(1, left / whole) : 0
     const r = 6.5
     const c = 2 * Math.PI * r
     let b = `<rect x="0" y="6" width="3" height="20" fill="${GUARD}"/>`
     b += `<circle cx="18" cy="16" r="${r}" fill="none" stroke="${DIM}" stroke-width="2.5"/>`
     b += `<circle cx="18" cy="16" r="${r}" fill="none" stroke="${GUARD}" stroke-width="2.5" stroke-dasharray="${r1(c * share)} ${r1(c)}" transform="rotate(-90 18 16)"/>`
     b += `<text x="32" y="20.5" fill="${GUARD}" font-size="13" font-weight="700">${esc(say(lang, 'svg.gate'))}</text>`
     b += text(W - 4, 20.5, say(lang, 'band.left', { n: left }), { fill: GUARD, bold: true, anchor: 'end' })
     return svgDoc(W, 2 * ROW_PX, b)
   }

   // F12: ctx, 5h and 7d in the overview, one 22px row a meter — the band's second row moved into the Pane: a label,
   // a well from x 36 that leaves 124px for the figure, then the figure. The band's choices hold: ctx against the
   // window where the engine reports one, a grey line at the compact point inside it, else against the threshold,
   // with neither the count alone; 5h and 7d carry a thin grey tick at the even pace. '' with nothing to draw.
   const LIMIT_ROW = 22
   const LIMIT_X = 36
   export function limitsSvg(context: Context | null, limits: Limit[], now: number, cols: number): string {
     const W = paneW(cols)
     const LW = Math.max(40, W - LIMIT_X - 124)
     let b = ''
     let y = 0
     type Said = { s: string; fill?: string; bold?: boolean; gap?: number }
     const meter = (label: string, share: number | null, color: string, marks: string, said: Said[]): void => {
       b += text(10, y + 15, label)
       let x = LIMIT_X
       if (share !== null) {
         b += well(x, y, LW, share, color, marks)
         x += LW + 6
       }
       for (const p of said) {
         b += text(x + (p.gap ?? 0), y + 15, p.s, { fill: p.fill, bold: p.bold })
         x += (p.gap ?? 0) + px(p.s)
       }
       y += LIMIT_ROW
     }
     const pace = (share: number): string => `<rect x="${r1(LIMIT_X + 1 + share * (LW - 2) - 0.75)}" y="${y + 3}" width="1.5" height="16" fill="${WHERE}"/>`
     const warn = (mark: string, color: string): Said[] => (mark ? [{ s: mark, fill: color, bold: true, gap: 6 }] : [])
     if (context) {
       const window = context.window
       const sized = typeof window === 'number' && Number.isFinite(window) && window > 0
       const finite = Number.isFinite(context.at)
       const paint = sized ? ctxWindowPaint(context.tokens, window as number) : ctxPaint(context.tokens, context.at)
       const whole = sized ? (window as number) : finite ? context.at : 0
       const point = sized && finite && context.at < whole
         ? `<rect x="${r1(LIMIT_X + 1 + (context.at / whole) * (LW - 2) - 1)}" y="${y + 2}" width="2" height="18" rx="1" fill="${WHERE}"/>`
         : ''
       meter('ctx', whole > 0 ? context.tokens / whole : null, paint.color, point, [
         { s: kilo(context.tokens), bold: true },
         ...(whole > 0 ? [{ s: `/${kilo(whole)}` }] : []),
         ...warn(paint.mark, paint.color),
       ])
     }
     const five = limitOf(limits, 'five_hour')
     if (five) {
       const paint = fivePaint(five.percentUsed)
       const gone = elapsed(five, now, FIVE_HOURS)
       meter('5h', five.percentUsed / 100, paint.color, gone === null ? '' : pace(gone), [{ s: `${Math.round(five.percentUsed)}%`, bold: true }, ...warn(paint.mark, paint.color)])
     }
     const week = limitOf(limits, 'seven_day')
     if (week) {
       const dev = deviation(week, now)
       const paint = weekPaint(week.percentUsed, dev)
       meter('7d', week.percentUsed / 100, paint.color, dev === null ? '' : pace(Math.max(0, Math.min(100, week.percentUsed - dev)) / 100), [
         { s: `${Math.round(week.percentUsed)}%`, bold: true },
         ...(dev === null ? [] : [{ s: signed(dev), gap: 6 }, ...warn(paint.mark, paint.color)]),
       ])
     }
     return y ? svgDoc(W, rowsOf(y) * ROW_PX, b) : ''
   }
   ```

   In `hooks/pane-svg.ts`, replace the `paneParts` signature line with:

   ```ts
   // more.gate is the pending file's until and at (hooks/pane.ts), more.context and more.limits the engine's own
   // readings: the overview's gate row and meters are drawn from them, the rows statusRows drew being their alt.
   export function paneParts(input: StatusInput, rows: Row[], more: { client?: boolean; spend?: SpendCats | null; mark?: Mark; gate?: { until: number; at: number | null } | null; context?: Context | null; limits?: Limit[] } = {}): Part[] {
   ```

   In `hooks/pane-svg.ts`, in `paneParts`, replace the four lines from `if (!spent && cats && spendBefore.includes(name)) {` through its closing `}` and the blank-row `keep` with a helper call, and add the overview's spend block right after `const name = body[0].block`:

   ```ts
       const spendTop = (total: string): void => {
         parts.push({ source: headSvg({ label: say(lang, 'spend.head'), count: total, ink: WHERE, rail: WHERE, folded: null, flag: false }, cols), alt: `${say(lang, 'spend.head')} ${total}` })
       }
       // F12: the overview has a spend block of its own; its fold head, where it has one, stays the press, and the
       // spend is drawn only while it is open.
       if (name === 'spend' && entry) {
         spent = true
         let open = body
         if (body[0].segs[1]?.press === 'fold') {
           if (!head(body[0], true)) keep([body[0]])
           open = body.slice(1)
         }
         if (!open.length) continue
         if (!cats) {
           keep(open)
           continue
         }
         const s = spendSvg(cats, cols, lang)
         if (open === body) spendTop(s.head)
         parts.push({ source: s.source, alt: s.alt })
         continue
       }
       if (!spent && cats && spendBefore.includes(name)) {
         spent = true
         const s = spendSvg(cats, cols, lang)
         spendTop(s.head)
         parts.push({ source: s.source, alt: s.alt })
         keep([{ block: 'spend', segs: [] }])
       }
   ```

   In `hooks/pane-svg.ts`, in `paneParts`, replace the two lines `} else if (name === 'clash') draw(clashSvg(entry, input.others, now, cols), rest)` and `else if (name === 'agents' && client) draw(agentsSvg(rest, cols), rest)` (`:1002-1003`) with the lines below; the `summary` branch under them (`:1004-1007`) stays as it is:

   ```ts
       } else if (name === 'gate' && more.gate) {
         draw(gateSvg(more.gate, now, cols, lang), rest.slice(0, 1))
         keep(rest.slice(1))
       } else if (name === 'limits') draw(limitsSvg(more.context ?? null, more.limits ?? [], now, cols), rest)
       else if (name === 'clash') draw(clashSvg(entry, input.others, now, cols), rest)
       else if (name === 'agents' && client) draw(agentsSvg(rest, cols), rest)
   ```

   `draw` keeps the rows as text when the source is `''` (`:930`), so a limits block with no reading to draw from stays rows.

   The comment above `paneParts` that says the spend is drawn above the overview's foot gets one more clause: `, or in the overview's spend block where statusRows drew one`.

6. 跑它看它通過：

   ```
   node --test tests/pane-svg.test.js
   ```

   每個測試都過；`grep -n "bandRow\|BAND_H\|pane-band" hooks/pane-svg.ts` 沒有輸出。

7. Commit：`git add hooks/pane-svg.ts tests/pane-svg.test.js`，訊息 `feat(pane): overview draws the gate ring and the ctx/5h/7d meters, band Svg removed`。

## Task 2: pane.ts 不再畫 Band，填總覽的額度與遠端

**Flows:** F12

**Files:**
- Modify: `hooks/pane.ts` — 刪 `AbovePrompt` 的 `ui.render` hook 與 band 的 import、`Logged.bandSvg`；新增 `overviewLimits`；`StatusInput` 填 `limits`、`remote`（Pane 畫圖與 `writePane` 兩處）；`paneParts` 多傳 `gate`、`context`、`limits`；註解裡的 band 改成 Pane
- Read: `hooks/pane-svg.ts` — Task 1 的 `paneParts` 的 `more`
- Read: `hooks/pane-status.ts` — P1 的 `StatusInput.limits`、`StatusInput.remote`、總覽 `limits` block 怎麼印那三個數字
- Read: `hooks/pane-bar.ts` — `Context`、`Limit`、`limitOf`
- Test: `tests/pane-svg.test.js`
- Test: `tests/pane.test.js` — 約 70 處 Band 斷言拿掉或改從 Pane 讀；終端 Pane 多出的 ctx 列與 `遠端 ✗` 由 `sansBand` 濾掉
- Test: `tests/mod.test.js` — 第一個測試只剩一個 `ui.render`（`['Pane']`）

**Interfaces:**
- Consumes: Task 1 的 `paneParts(input, rows, more: { client?; spend?; mark?; gate?: { until: number; at: number | null } | null; context?: Context | null; limits?: Limit[] })`；P1 經 共用介面「Pane 共用名字」列給的 StatusInput 兩個選填欄位 limits（ctx、five、seven 三個 number 或 null）與 remote（boolean 或 null）
- Produces: `overviewLimits(context: Context | null, limits: Limit[]): { ctx: number | null; five: number | null; seven: number | null }`（`hooks/pane.ts`，整數百分比）；`register` 只註冊一個 `ui.render`（`{ component: 'Pane', requestId: PANE }`），不再有 `AbovePrompt`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 先寫失敗的測試。

   In `tests/pane-svg.test.js`, in `drawn()`, the `register(...)` line becomes `register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });` and, at the end of the file, add:

   ```js
   test('F12: the mod draws no band above the prompt; the Pane is its one ui.render', async () => {
       const { register } = await load('pane');
       const drawings = [];
       register((event, a) => { if (event === 'ui.render') drawings.push(a && a.component); });
       assert.deepEqual(drawings, ['Pane']);
   });

   test('overviewLimits: ctx in whole percent of the window, else of the compact threshold, else none; 5h and 7d the engine\'s percentUsed', async () => {
       const { overviewLimits } = await load('pane');
       assert.deepEqual(overviewLimits(context, limits), { ctx: 37, five: 46, seven: 64 });
       assert.deepEqual(overviewLimits({ tokens: 225000, at: 450000 }, []), { ctx: 50, five: null, seven: null });
       assert.deepEqual(overviewLimits({ tokens: 212000, at: Infinity }, []), { ctx: null, five: null, seven: null });
       assert.deepEqual(overviewLimits({ tokens: 212000, at: 450000, window: NaN }, []), { ctx: 47, five: null, seven: null });
       assert.deepEqual(overviewLimits(null, limits), { ctx: null, five: 46, seven: 64 });
   });

   test('F12: on Claude Desktop the overview draws the gate ring from the pending file\'s at to its until, and the ctx, 5h and 7d meters', async () => {
       const { pane, store, tick } = await drawn({ client: true });
       const T = Date.now();
       store[ROOT + '/.fankeel/build/task-20261010T203351/build-pending.json'] = JSON.stringify({ questions: [{ question: 'Go on?', options: [{ label: 'Yes' }] }], at: T - 30000, until: T + 30000 });
       await tick();
       const svgs = flatten(await pane('desktop')).filter((n) => n.tag === 'Svg');
       const gate = svgs.find((n) => words(n.props.source).includes('gate 在等'));
       assert.ok(gate, 'no gate Svg');
       // Half of the 60 seconds left, give or take the second the test took: about half a circle of 40.8.
       const share = Number(/stroke-dasharray="([\d.]+) 40\.8"/.exec(gate.props.source)[1]) / 40.8;
       assert.ok(share > 0.45 && share <= 0.53, String(share));
       const meters = svgs.find((n) => words(n.props.source)[0] === 'ctx');
       assert.ok(meters, 'no limits Svg');
       for (const w of ['400k', '5h', '7d']) assert.ok(words(meters.props.source).includes(w), w);
   });

   // remoteOf through the Pane, which carries 遠端 now the band is gone, on a fake engine with just what the tick touches.
   const RC_ENTRY = ROOT + '/.fankeel/sessions/' + SID + '.json';
   const rcLive = { task: 'demo task', stage: 'design', class: 'bounded', active: true, guard: 'deny', route: ['survey', 'design', 'build'], started: '2026-10-10T20:33:51.000Z', claims: ['a.js'] };
   const rcSession = (bridge) => JSON.stringify({ sessionId: SID, bridgeSessionId: bridge });
   async function remoteRig({ entryData, files = {}, env = {} }) {
       const { register } = await load('pane');
       const hooks = {};
       register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
       const store = Object.assign({ [RC_ENTRY]: JSON.stringify(entryData) }, files);
       const reads = [];
       const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: 1, isLink: false });
       const ticks = [];
       const $ = {
           plugin: { root: 'F:/plugin', name: 'fankeel' },
           session: {
               id: async () => SID, root: async () => ROOT + '/sub', surfaces: async () => ['terminal'], surface: async () => 'terminal',
               usage: async () => ({ startedAt: 0, context: { tokens: 312400, window: 1000000, percent: 31 }, rateLimits: [] }),
           },
           env: { get: async (name) => env[name] },
           fs: {
               exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
               read: async (p) => { reads.push(p); return store[p]; },
               write: async (p, text) => { store[p] = text; },
               stat: async (p) => { if (!(p in store)) throw new Error('ENOENT ' + p); return stat(p); },
               list: async (dir) => Object.keys(store).filter((p) => p.startsWith(dir + '/') && !p.slice(dir.length + 1).includes('/')).map((p) => Object.assign({ name: p.slice(dir.length + 1) }, stat(p))),
           },
           clock: { now: async () => Date.parse('2026-10-12T00:00:00.000Z'), every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; } },
           command: { register: async () => ({}) },
           ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [], toast() {}, invalidate() {}, log() {}, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button' }) },
       };
       await hooks['session.start']($, {}, async () => ({}));
       const tick = async () => {
           await ticks[0]();
           return textOf(await hooks['ui.render']($, { surface: 'terminal', props: { bodyColumns: 60, scroll: { bodyRows: 80 } } }));
       };
       return { tick, store, reads };
   }

   test('remoteOf finds the file under a configDir ending in / or //, and the Pane says 遠端 ✓', async () => {
       for (const configDir of ['F:/cfg/', 'F:/cfg//']) {
           const r = await remoteRig({ entryData: Object.assign({}, rcLive, { configDir }), files: { 'F:/cfg/sessions/1.json': rcSession('br') } });
           assert.match(await r.tick(), /遠端 ✓/, configDir);
       }
   });

   test('remoteOf falls back to USERPROFILE/.claude when HOME is unset, and reads ✗ with no configDir, HOME or USERPROFILE', async () => {
       // The /sessions file is what a missing `if (!configDir) return false` would read.
       const files = { 'F:/home/.claude/sessions/1.json': rcSession('br'), '/sessions/1.json': rcSession('br') };
       assert.match(await (await remoteRig({ entryData: rcLive, files, env: { USERPROFILE: 'F:/home' } })).tick(), /遠端 ✓/);
       assert.match(await (await remoteRig({ entryData: rcLive, files, env: {} })).tick(), /遠端 ✗/);
   });

   test('remoteOf: two files of this session with the same mtime read ✓ when either is connected, in either listing order, and ✗ when both are null', async () => {
       const a = 'F:/cfg/sessions/1.json';
       const b = 'F:/cfg/sessions/2.json';
       const cfg = Object.assign({}, rcLive, { configDir: 'F:/cfg' });
       assert.match(await (await remoteRig({ entryData: cfg, files: { [a]: rcSession(null), [b]: rcSession(null) } })).tick(), /遠端 ✗/);
       for (const files of [{ [a]: rcSession('br'), [b]: rcSession(null) }, { [a]: rcSession(null), [b]: rcSession('br') }]) {
           assert.match(await (await remoteRig({ entryData: cfg, files })).tick(), /遠端 ✓/);
       }
   });

   test('remoteOf: a tick on another directory keeps the first directory cache', async () => {
       const a = 'F:/cfg/sessions/1.json';
       const r = await remoteRig({ entryData: Object.assign({}, rcLive, { configDir: 'F:/cfg' }), files: { [a]: rcSession('br'), 'F:/other/sessions/1.json': rcSession(null) } });
       assert.match(await r.tick(), /遠端 ✓/);
       r.store[RC_ENTRY] = JSON.stringify(Object.assign({}, rcLive, { configDir: 'F:/other' }));
       assert.match(await r.tick(), /遠端 ✗/);
       r.store[RC_ENTRY] = JSON.stringify(Object.assign({}, rcLive, { configDir: 'F:/cfg' }));
       const before = r.reads.filter((p) => p === a).length;
       assert.match(await r.tick(), /遠端 ✓/);
       assert.equal(r.reads.filter((p) => p === a).length, before, 'the first directory was read again');
   });
   ```

   In `tests/pane-svg.test.js`, in the test `on Claude Desktop the Pane draws the route and the clash as Svg…`, the overview now carries meters too, so the two Svg counts pick the route and the clash by their alt. Replace `const svgs = kids(desk).filter((n) => n.tag === 'Svg');` and `assert.equal(svgs.length, 2);` with:

   ```js
       const routeOrClash = (n) => n.tag === 'Svg' && (n.props.alt.startsWith('survey') || n.props.alt.startsWith('⚑'));
       const svgs = kids(desk).filter(routeOrClash);
       assert.equal(svgs.length, 2);
   ```

   In `tests/pane-svg.test.js`, in the same test, replace `assert.equal(kids(await hot.pane('desktop')).filter((n) => n.tag === 'Svg').length, 2);` with:

   ```js
       assert.equal(kids(await hot.pane('desktop')).filter(routeOrClash).length, 2);
   ```

   In `tests/mod.test.js`, replace the first test (`:9-16`) with:

   ```js
   test("mod register wires the compact hook, the pane, one turn.complete, the turn.step effort observer, the tool.call shells observer, the dispatch-gate decider, the Pane's ui.message tab press, nothing else", async () => {
       const { register } = await load();
       const calls = [];
       register((...args) => { calls.push(args); });
       assert.deepEqual(calls.map((a) => a[0]).sort(), ['agent.spawn', 'command.run', 'session.start', 'tool.call', 'tool.check', 'turn.complete', 'turn.step', 'ui.message', 'ui.render'],
           'mod.ts registers a different set: ' + JSON.stringify(calls.map((a) => a[0])));
       assert.deepEqual(calls.filter((a) => a[0] === 'ui.render').map((a) => a[1].component), ['Pane']);
   });
   ```

   `tests/pane.test.js` 先跑一次記下已經紅的（Risks 第三條）：

   ```
   node --test tests/pane.test.js
   ```

   再用下面的一次性腳本改它（不 commit 腳本，從 stdin 跑）。它刪掉主題就是 Band 的 10 個測試，`wired()` 不再把 `AbovePrompt` 另存成 `band`，加 `paneText` 與 `sansBand`，其餘測試裡讀 Band 的行刪掉或改讀 Pane，標題裡的 band 改掉；每一處都先數原文出現幾次，不對就丟錯、不寫檔：

   ```bash
   cd F:/ymlab/fankeel && node - tests/pane.test.js <<'EOF'
   // One-off (F12): takes the band out of tests/pane.test.js. Each edit names the text it expects and stops when the count differs.
   const fs = require('node:fs');
   const FILE = process.argv[2];
   const R = String.raw;
   let src = fs.readFileSync(FILE, 'utf8');
   const count = (s) => src.split(s).length - 1;
   const lineAt = (i) => [src.lastIndexOf('\n', i) + 1, src.indexOf('\n', i) + 1];
   const body = (text, tail) => text.replace(/^\n/, '').replace(/\s*$/, tail);
   // The test whose title line holds `sub`, through its closing `});` and the blank line after it.
   const testAt = (sub) => {
       if (count(sub) !== 1) throw new Error('test ' + count(sub) + 'x: ' + sub);
       const i = src.indexOf(sub);
       const end = src.indexOf('\n});\n', i) + 5;
       return [src.lastIndexOf('\ntest(', i) + 1, src[end] === '\n' ? end + 1 : end];
   };
   const cut = (sub) => { const [a, b] = testAt(sub); src = src.slice(0, a) + src.slice(b); };
   const swapTest = (sub, text) => { const [a, b] = testAt(sub); src = src.slice(0, a) + body(text, '\n\n') + src.slice(b); };
   // The lines holding `sub`, which must be `n`, become `to`; null drops them.
   const line = (sub, to, n = 1) => {
       if (count(sub) !== n) throw new Error('line ' + count(sub) + 'x, not ' + n + ': ' + sub);
       for (let k = 0; k < n; k++) {
           const [a, b] = lineAt(src.indexOf(sub));
           src = src.slice(0, a) + (to === null ? '' : to + '\n') + src.slice(b);
       }
   };
   const retitle = (sub, title) => line(sub, "test('" + title + "', async () => {");
   const all = (from, to) => { if (!count(from)) throw new Error('none: ' + from); src = src.split(from).join(to); };
   const region = (from, to, text) => {
       const a = lineAt(src.indexOf(from))[0];
       const z = src.indexOf(to, a);
       if (src.indexOf(from) < 0 || z < 0) throw new Error('region: ' + from);
       src = src.slice(0, a) + body(text, '\n') + src.slice(lineAt(z)[1]);
   };

   // The tests whose subject is the band: tests/pane-svg.test.js draws its gate ring and meters in the Pane now.
   for (const sub of [
       'the band above the prompt draws the stage',
       'the band yields to a survey holding it',
       'first row carries the badge and the seconds left',
       'context count is coloured by TokenBar',
       'the band is measured against the profile',
       'with no FANKEEL_COMPACT_AT the threshold is MAIN_AT',
       'leaves the band measured against the threshold',
       'rows are never drawn interactive',
       'holds open with no pending file counts into 等你 on the band',
       'a turn.step from an agent leaves the band effort',
   ]) cut(sub);

   region('Two hooks share the event', '    return hooks;', R`
   // The module's one turn.complete is compact.ts's, so the hooks come from mod.ts, which registers them all.
   async function wired() {
       const { register } = await import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'mod.ts')).href);
       const hooks = {};
       register((event, a, b) => {
           hooks[event] = typeof a === 'function' ? a : b;
           hooks[event + ':matcher'] = typeof a === 'function' ? null : a;
       });
       return hooks;
   `);
   region('const bandLines = ', 'const BAND = ', R`
   // The Pane row by row: a row is a Box of Text (and Button) children, or one blank Text.
   const paneLines = (tree) => tree.children.map((row) => texts(row).join(''));
   // The terminal Pane as one string, with rows enough for every block.
   const paneText = async (hooks, $) => paneLines(await hooks['ui.render']($, { viewport: { columns: 44, rows: 120 } })).join('\n');
   // F12: the terminal Pane carries the band's ctx row and its 遠端 mark now; the tests that pin the other rows read them without.
   const sansBand = (lines) => {
       const out = lines.filter((l) => l !== ' 遠端 ✗');
       const at = out.findIndex((l) => l.startsWith('▌ctx '));
       return at < 0 ? out : [...out.slice(0, at), ...out.slice(at + 2)];
   };
   `);

   swapTest('an active neighbour that is not in live.json is no clash', R`
   test('an active neighbour that is not in live.json is no clash, unless its file moved since; with no list every active neighbour counts', async () => {
       const hooks = await wired();
       const LIVE = ROOT + '/.fankeel/build/live.json';
       const A = ROOT + '/.fankeel/sessions/11111111-0000-4000-8000-000000000002.json';
       const B = ROOT + '/.fankeel/sessions/22222222-0000-4000-8000-000000000003.json';
       const peer = (task) => JSON.stringify({ task, stage: 'build', active: true, updated: new Date().toISOString(), claims: ['a.js'] });
       const { $, log, store, mtimes } = fake({ files: Object.assign(entryFile(live), { [A]: peer('still here'), [B]: peer('long gone') }) });
       // The sessions the Pane names under the shared file, after a tick.
       const named = async () => { await log.ticks[0].fn(); const pane = await paneText(hooks, $); return ['still here', 'long gone'].filter((task) => pane.includes(task + ' @ build')); };
       const both = ['still here', 'long gone'];
       const list = (ids, at) => JSON.stringify({ at: at === undefined ? 5 : at, ids });
       await hooks['session.start']($, {}, async () => ({}));
       // No list: as it always was.
       assert.deepEqual(await named(), both);
       // Every registry file here has mtimeMs 1, older than the list's at of 5.
       store[LIVE] = list(['11111111-0000-4000-8000-000000000002']);
       assert.deepEqual(await named(), ['still here']);
       // A registry file newer than the list is a session that moved after it was written.
       mtimes[B] = 6;
       assert.deepEqual(await named(), both);
       mtimes[B] = 5;
       assert.deepEqual(await named(), ['still here'], 'a file as old as the list counted as newer');
       store[LIVE] = list([]);
       assert.deepEqual(await named(), []);
       assert.doesNotMatch(await paneText(hooks, $), /⚑/);
       // Cannot tell is not nobody: null ids, a file that does not parse, one with no at, and no file.
       for (const text of [list(null), '{ not json', JSON.stringify({ ids: [] }), JSON.stringify({ at: 'soon', ids: [] })]) {
           store[LIVE] = text;
           assert.deepEqual(await named(), both, text);
       }
       delete store[LIVE];
       assert.deepEqual(await named(), both);
   });
   `);
   swapTest('switching it off is seen on the next tick', R`
   test('Remote Control: switching it off is seen on the next tick', async () => {
       const hooks = await wired();
       const { $, log, store, mtimes } = fake({ files: Object.assign(entryFile(Object.assign({}, live, { configDir: 'F:/cfg' })), { [CLAUDE + '1.json']: JSON.stringify({ sessionId: ID, bridgeSessionId: 'br' }) }) });
       await hooks['session.start']($, {}, async () => ({}));
       await log.ticks[0].fn();
       assert.match(await paneText(hooks, $), /遠端 ✓/);
       store[CLAUDE + '1.json'] = JSON.stringify({ sessionId: ID, bridgeSessionId: null });
       mtimes[CLAUDE + '1.json'] = 99;
       await log.ticks[0].fn();
       assert.match(await paneText(hooks, $), /遠端 ✗/);
   });
   `);
   region('async function bandWith(', R`    return { lines: bandLines(tree), log };`, R`
   async function remoteWith(files, over = {}) {
       const hooks = await wired();
       const { $, log } = fake({ files: Object.assign(entryFile(Object.assign({}, live, { configDir: 'F:/cfg' }, over)), files) });
       await hooks['session.start']($, {}, async () => ({}));
       await log.ticks[0].fn();
       return { lines: [await paneText(hooks, $)], log };
   `);

   retitle('the band and the Pane speak the machine profile', 'the Pane speaks the machine profile ui.lang, and a switch shows on the next tick');
   retitle('the Pane draws the empty block and the band is not drawn at all', 'with no active entry the Pane draws the empty block');
   retitle('neighbours are read with the pane closed, for the band', 'neighbours are read with the pane closed, for the Pane file, and a file that has not changed is read once');
   retitle('no open, no toast, and the band keeps its badge', 'a waiting gate opens no Pane and makes no toast, and the Pane draws no gate button or question');
   retitle('the band redraws when a gate arrives', 'the Pane redraws when a gate arrives and when it goes, with the minute unchanged');
   retitle('the two drawings agree', 'the Pane names each session that shares one of its files, once');
   retitle('the band is measured against FANKEEL_COMPACT_AT', 'a new token count redraws, FANKEEL_COMPACT_AT set');
   retitle('compact.at off draws the count with no threshold on the band', 'compact.at off: the Pane has no context block');
   retitle('a usage() that rejects drops the band', 'a usage() that rejects stops nothing else of the tick');
   retitle('on the band as a count, and a line added', 'a claimed plan with a build ledger draws its tasks, and a line added to the ledger redraws');
   retitle('rate limits are bars on the band', 'a new rate-limit figure redraws');
   retitle('so the band countdown moves', 'while a gate waits a new second redraws, so the countdown moves; with none it does not');
   retitle('a new minute redraws, so the band', 'a new minute redraws, so the minutes and the neighbours ages move');
   retitle('does not keep the band off the screen', 'an open that keeps rejecting does not keep the task off the screen');
   retitle('puts 遠端 ✓ on the band', 'Remote Control: the session file whose sessionId is this session, bridgeSessionId a string, puts 遠端 ✓ in the Pane');
   retitle('the band row ends with the session model', 'turn.step passes the step on with the effort it carried');
   retitle('leaves the band without a model and says so once', 'a session.model() that rejects is said once');
   retitle('version shows in the band and the Pane', 'the loaded plugin package.json version shows in the Pane, and v? when it cannot be read');

   // The Pane's exact rows, now with the ctx row and 遠端 beside them.
   line(R`    assert.deepEqual(paneLines(tree), [`, R`    assert.ok(paneLines(tree).some((l) => /^▌ctx .* 40%$/.test(l)), paneLines(tree).join('\n'));
       assert.deepEqual(sansBand(paneLines(tree)), [`);
   all('deepEqual(paneLines(await draw()), ', 'deepEqual(sansBand(paneLines(await draw())), ');
   line(R`(await draw('desktop')).children.filter((n) => n.tag === 'Svg').length;`, R`    const svgs = async () => (await draw('desktop')).children.filter((n) => n.tag === 'Svg' && !String(n.props.alt).startsWith('ctx')).length;`);
   // An open gate is a row on the terminal now (hooks/pane-status.ts gateBlock); the question still is not.
   line(R`assert.doesNotMatch(paneLines(tree).join('\n'), /gate|Go on|Stay/);`, R`    assert.doesNotMatch(paneLines(tree).join('\n'), /Go on|Stay/);`);

   // The band's own lines in the tests that stay: dropped, or read from the Pane.
   line("on you 0 min  remote ✗'", null);
   line("'▌FANKEEL DESIGN v?  ●●○  等你 0 分  遠端 ✗');", R`    assert.ok((await paneText(hooks, $)).includes(' station 未啟動'));`, 2);
   line(R`bandLines(await hooks.band($, BAND, passed))[0], /FANKEEL DESIGN/);`, null, 2);
   line('the band drew before any tick had read the registry', null);
   line(R`await hooks.band($, BAND, passed), 'passed');`, null);
   line(R`hooks.band($, BAND, passed)).join('\n'), /⚑1/);`, R`    assert.match(await paneText(hooks, $), /⚑/);`);
   line(R`hooks.band($, BAND, passed)).join('\n'), /⚑/);`, R`    assert.doesNotMatch(await paneText(hooks, $), /⚑/);`, 2);
   line(`/⚑1/, 'a read that failed was cached');`, R`    assert.match(await paneText(hooks, $), /⚑/, 'a read that failed was cached');`);
   line(R`hooks.band($, BAND, passed))[0], /gate 在等`, null);
   line('const first = async () => bandLines', null);
   line('await first()', null, 3);
   line('const band = bandLines(', null);
   line(R`band[1].match(/⚑(\d+)/)`, null);
   line('assert.doesNotMatch(band[0], /⚑/);', null);
   line('The tokens and the threshold are written once, on the band', null);
   line('past four fifths of the compact line', null);
   line(R`assert.match(band[1], /^▌ctx`, null);
   line(R`/context|\d+k|█|░|%/);`, null);
   line(`'▌ctx ███│░░░░░░ 312k/1M');`, null);
   line(R`/ 250k\/1M$/);`, null);
   line(R`/ 240k\/1M$/);`, null);
   line(`'▌ctx ██████████ 2M/1M 💀');`, null);
   line(R`/ 400k\/1M/);`, null);
   line('the band kept a count the engine could not give', null);
   line('/FANKEEL BUILD/);', null);
   line(R`/ {2}tasks 1\/2 {2}/);`, null);
   line(R`/ {2}tasks 2\/2 {2}/);`, null);
   line(R`hooks.band($, BAND, passed))[0], /tasks/);`, null);
   line('5h ██████│░░░  66%', null);
   line('/█|░|%|剩|↻|重置|用量額度/);', null);
   line('// A window with no reset is still a bar on the band.', null);
   line('5h ██████│░░░  67%', null);
   line('// An engine that reports no limits at all: the band is ctx alone.', null);
   line(`'▌ctx ████████▉░ 312k/350k ⚠');`, null);
   line(R`const pane = async () => paneLines(await hooks['ui.render']($, { viewport: { columns: 44, rows: 60 } }));`, null);
   line('const band = async () => bandLines(await hooks.band($, BAND, passed))[0];', R`    const shown = async () => paneText(hooks, $);`);
   line('const band = async () => { const drawn = await hooks.band(', R`    const shown = async () => paneText(hooks, $);`);
   line(`assert.equal(await band(), 'passed', 'the band still draws`, R`    assert.doesNotMatch(await shown(), /demo task/, 'the Pane still draws a task whose file stayed unreadable');`);
   line(`'the band waited on an open that never went through');`, R`    assert.match(await paneText(hooks, $), /demo task/, 'the Pane waited on an open that never went through');`);
   line(`'the twentieth unreadable tick overall read as no task');`, R`    assert.match(await paneText(hooks, $), /demo task/, 'the twentieth unreadable tick overall read as no task');`);
   all('await band()', 'await shown()');
   all('/FANKEEL DESIGN/', '/demo task/');
   all(`'the band lost the task'`, `'the Pane lost the task'`);
   all('bandWith(', 'remoteWith(');
   line(R`hooks['band']($, { surface: 'terminal', ...BAND }, passed))[0], /遠端 ✓$/);`, R`    assert.match(await paneText(hooks, $), /遠端 ✓/);`, 2);
   line(R`return bandLines(await hooks['band'](rig.$`, R`    const tick = async () => { await rig.log.ticks[0].fn(); return paneText(hooks, rig.$); };`);
   // The Pane text is many rows: 遠端 is not at the end of it.
   all('遠端 ✓$', '遠端 ✓');
   all('遠端 ✗$', '遠端 ✗');
   line('/sonnet 5.5 · high$/);', null);
   line('/sonnet 5.5 · 8000$/);', null);
   line('/sonnet|opus|haiku/);', null);
   line(`'band lacks ' + want);`, null);
   line('compact-5: the same source as hooks/compact.ts threshold, so the band and the', null);
   line("// Pane move with the profile's compact.at.", null);

   fs.writeFileSync(FILE, src);
   EOF
   grep -n "hooks.band\|hooks\['band'\]\|bandLines\|BAND\b\|AbovePrompt\|bandWith" tests/pane.test.js
   ```

   grep 沒有輸出。

2. 跑它看它失敗：

   ```
   node --test tests/pane-svg.test.js tests/mod.test.js tests/pane.test.js
   ```

   mod.test.js 與 `the mod draws no band` 得到 `['AbovePrompt', 'Pane']`；pane.test.js 失敗的是 `the Pane draws the task block on top…`（還沒有 ctx 列）與九個 `Remote Control:`（Pane 還沒有遠端）；`overviewLimits is not a function`；gate 與量表的 Svg 找不到；遠端的四個測試若 P1 的任務列已畫遠端，會因為 `StatusInput.remote` 沒填而讀到 `遠端 ✗`。

3. 寫實作。

   In `hooks/pane.ts`, replace the import lines 5 and 13-15 (the type import from pane-bar, the two imports from pane-band and the import from pane-svg) with:

   ```ts
   import { limitOf } from './pane-bar.ts'
   import type { Context, Limit } from './pane-bar.ts'
   import { paneParts, tabsSvg, tabAt, hitAt, cellsOf } from './pane-svg.ts'
   ```

   In `hooks/pane.ts`, replace the comment block above `export const PANE = 'fankeel'` (`:21-25`) with:

   ```ts
   // The fankeel mod's drawing: the Pane, on the terminal and Claude Desktop. It opens itself when the session starts
   // /fankeel init or owns a task, and is never closed by the mod; /fankeel-panel toggles it. Since 2026-11-17 (F12)
   // nothing is drawn above the prompt: what the band held — the gate's seconds, the clash, away, Remote Control and
   // ctx/5h/7d — is in the Pane's overview. docs/90-agent/plans/2026-10-12-pane-band-design.md was the design.
   // Nothing here runs unless the module was enabled, and nothing outside it depends on it.
   ```

   In `hooks/pane.ts`, in `type Logged` and in the `logged:` initialiser in `register`, delete the `bandSvg` key (`bandSvg: string;` and `bandSvg: '',`).

   In `hooks/pane.ts`, the comment `// hooks/pane-band.ts lastStopped's reading: …` in `paneRecord` becomes `// hooks/pane-status.ts lastStopped's reading: a list now, an older record one object.`

   In `hooks/pane.ts`, right after `const openGateAt …`'s function (`:103-106`), add:

   ```ts
   // F12: the overview's ctx, 5h and 7d (hooks/pane-status.ts StatusInput.limits) as whole percents: ctx of the window
   // where the engine reports one, else of the compact threshold, null with neither; 5h and 7d the engine's percentUsed.
   export function overviewLimits(context: Context | null, limits: Limit[]): { ctx: number | null; five: number | null; seven: number | null } {
     const window = context?.window
     const whole = !context ? 0 : typeof window === 'number' && Number.isFinite(window) && window > 0 ? window : Number.isFinite(context.at) && context.at > 0 ? context.at : 0
     const pct = (l: Limit | null): number | null => (l && Number.isFinite(l.percentUsed) ? Math.round(l.percentUsed) : null)
     return { ctx: context && whole > 0 ? Math.round((context.tokens / whole) * 100) : null, five: pct(limitOf(limits, 'five_hour')), seven: pct(limitOf(limits, 'seven_day')) }
   }
   ```

   In `hooks/pane.ts`, in `writePane`, the `StatusInput` literal's last line `todos: seen.todos, pkey: seen.pkey, lang: seen.lang,` becomes:

   ```ts
         todos: seen.todos, pkey: seen.pkey, lang: seen.lang, limits: overviewLimits(seen.context, seen.limits), remote: seen.remote,
   ```

   In `hooks/pane.ts`, delete the whole `AbovePrompt` hook: from `// Two rows while the session owns a task; otherwise the band is the next hook's, and with none it is not drawn.` through the `})` that closes `on('ui.render', { component: 'AbovePrompt' }, …)` (`:1010-1055`).

   In `hooks/pane.ts`, in the Pane's `ui.render`, the `StatusInput` literal's `opening: state.opening > 0,` line becomes:

   ```ts
         opening: state.opening > 0,
         limits: overviewLimits(seen.context, seen.limits),
         remote: seen.remote,
   ```

   In `hooks/pane.ts`, in the Pane's `ui.render`, the `paneParts(...)` call becomes:

   ```ts
           const gate = seen.pending ? { until: seen.pending.until, at: seen.pending.at ?? now } : null
           const parts = paneParts(input, status, { client: bar, spend: seen.spend, mark: state.mark, gate, context: seen.context, limits: seen.limits }).flatMap((part) => {
   ```

   In `hooks/pane.ts`, four comments still name the band; change them so they name the Pane: above `async function look` (`:725-729`) `The neighbours are read whether or not the Pane is up, because the band's flag needs them.` becomes `The neighbours are read whether or not the Pane is up, because the Pane file (writePane) records the clash.`; in `tick` (`:933`) `No toast: the band shows the task.` becomes `No toast: the Pane shows the task.`; above `on('turn.step'` (`:975`) `what the band shows` becomes `what the Pane's task block shows`; in `type Seen` (`:64`) `every word the band and the Pane draw follows it` becomes `every word the Pane draws follows it`.

4. 跑它看它通過，再確認沒有人還 import band：

   ```
   node --test tests/pane-svg.test.js tests/pane-stopped.test.js tests/mod-load.test.js tests/mod.test.js tests/pane.test.js
   grep -n "pane-band\|bandRow\|BandInput\|AbovePrompt\|bandSvg" hooks/pane.ts tests/pane.test.js tests/mod.test.js
   ```

   五個測試檔都過，grep 沒有輸出。

5. Commit：`git add hooks/pane.ts tests/pane-svg.test.js tests/pane.test.js tests/mod.test.js`，訊息 `feat(pane): Band no longer drawn; the Pane overview carries limits and Remote Control`。

## Task 3: 刪掉 pane-band.ts 與它的兩個測試，users.md 寫 Pane 現在放什麼

**Flows:** F12

**Files:**
- Modify: `docs/02-architecture/users.md` — Frame 的兩條改指 React 站，不再引用 `assets/station/`；加 Pane 一條寫六個分頁與總覽欄位、Band 已不畫；frontmatter 更新
- Delete: `hooks/pane-band.ts` — Band 的文字列；共用名字 P1 已搬進 pane-status
- Delete: `tests/pane-band.test.js` — 只測 `bandRows` 與 `awaySegs` 的 Band 版
- Delete: `tests/band-0108.test.js` — Band 的窗格邊界；它的 ctx 分檔與 remoteOf 測試已在 Task 1、Task 2 搬進 `tests/pane-svg.test.js`
- Read: `hooks/pane-status.ts` — P1 匯出的 `lastStopped`、`awaySegs`、`RAMP`、`since`、`clashes`、`claimsOf` 等
- Read: `lib/overview-fields.json` — users.md 列的欄位順序
- Read: `docs/03-decisions/2026-10-15-pane-svg.md` — 被取代的 band 條（X 寫新決策頁，這組不改）
- Read: `station-ui/src/components/Shell.tsx` — users.md 的 Shell 一條改指它（頂列與側邊導覽）
- Test: `tests/away-minutes.test.js`
- Test: `tests/pane-stopped.test.js`

**Interfaces:**
- Consumes: Task 2 的 `register`（不再註冊 `AbovePrompt`，`hooks/pane.ts` 不再 import pane-band）與 Task 1 的 `paneParts`（`hooks/pane-svg.ts` 不再 import pane-band）；P1 經 共用介面 給的 `RAMP, TODO, GUARD, FLAG, WHERE, CLASH, INK, CONNECTED, stageColor, claimsOf, clashes, since, lastStopped, awaySince, awaySegs`（`hooks/pane-status.ts`）
- Produces: none — `hooks/pane-band.ts` 與 `bandRows` 不再存在

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 先寫失敗的測試。

   In `tests/away-minutes.test.js`, replace lines 2 and 12-23 (the comment and the loop) with:

   ```js
   // away-2: the Pane and the phone read the same leavingAt; 125.5 minutes away is 125 on both, and awaySegs says it too.
   ```

   In `tests/away-minutes.test.js`, the loop:

   ```js
   for (const min of [125.5, 125.4, 0.5, 59.99]) {
       test('the Pane and the phone say the same minutes for ' + min + ' minutes away', async () => {
           const { awaySegs, awayBlock } = await import('../hooks/pane-status.ts');
           const segs = awaySegs(away(min), NOW, 'en').map((s) => s.text).join(' ');
           const pane = JSON.stringify(awayBlock(away(min), 80, NOW, 'en'));
           const phone = mobile.mobileModel({ registries: [{ root: '/ws', profiles: {}, sessions: [row(min)] }] }, NOW, 'h').tasks[0].away.minutes;
           assert.match(segs, new RegExp('away ' + phone + ' min'));
           assert.match(pane, new RegExp('away ' + phone + ' min'));
           assert.equal(phone, Math.floor(min));
       });
   }
   ```

   In `tests/pane-stopped.test.js`, the header comment (`:3-4`) becomes `// docs/03-decisions/2026-11-06-away-queue.md: the Pane draws the newest entry of \`stopped\`, now a list, with +N for the rest.`; in the tests `lastStopped: newest of a list…`, `the band and the Pane say +1 beside the newest stop` and `awaySegs: a handover alone yields the band away group`, every dynamic import of ../hooks/pane-band.ts becomes one of ../hooks/pane-status.ts; the second is renamed `awaySegs and the Pane say +1 beside the newest stop`, the third `awaySegs: a handover alone yields the away group`. At the end of the file add:

   ```js
   // F12: the band is gone. The names it shared live in hooks/pane-status.ts, and bandRows is nowhere.
   test('pane-status keeps the band\'s colours, stageColor, since and clashes, and exports no bandRows', async () => {
       const fs = require('node:fs');
       const path = require('node:path');
       const m = await import('../hooks/pane-status.ts');
       assert.deepEqual(m.RAMP, { survey: '#5f5f87', design: '#5f5fd7', plan: '#5f87af', build: '#5f87d7', verify: '#5fafff', audit: '#5fd787', land: '#5fd7ff' });
       assert.deepEqual([m.TODO, m.GUARD, m.FLAG, m.WHERE, m.CLASH, m.INK, m.CONNECTED], ['#878787', '#d7af5f', '#ff5f5f', '#8a8a8a', '#ff0000', '#000000', '#87af5f']);
       assert.equal(m.stageColor('verify'), '#5fafff');
       assert.equal(m.stageColor('init'), '#8a8a8a');
       assert.equal(m.stageColor('constructor'), '#8a8a8a');
       const entry = { stage: 'build', claims: ['a.ts', 'b.ts'], clock: { build: [NOW - 98 * 60000, NOW - 60000] }, moves: [['plan', NOW - 120 * 60000], ['build', NOW - 38 * 60000]] };
       assert.equal(m.since(entry, 'build'), NOW - 38 * 60000);
       assert.equal(m.since(Object.assign({}, entry, { moves: undefined }), 'build'), NOW - 98 * 60000);
       assert.equal(m.since({ stage: 'build' }, 'build'), null);
       const other = { id: 'o1', entry: { claims: ['a.ts'] } };
       const apart = { id: 'o2', entry: { claims: ['z.ts'] } };
       assert.equal(m.clashes(entry, [other, apart, other]), 2);
       assert.deepEqual(m.claimsOf({ scope: ['s.ts'] }), ['s.ts']);
       assert.equal(m.bandRows, undefined);
       assert.equal(fs.existsSync(path.join(__dirname, '..', 'hooks', 'pane-band.ts')), false, 'hooks/pane-band.ts is still there');
   });
   ```

2. 跑它看它失敗：

   ```
   node --test tests/away-minutes.test.js tests/pane-stopped.test.js
   ```

   只有新加的 `pane-status keeps the band's colours…` 失敗在最後一行（`hooks/pane-band.ts is still there`）；其他都過，證明 P1 已把名字搬好。若別的也失敗，停下來回報 P1 的匯出與 共用介面 不符。

3. 刪檔，並確認沒有 import 留著：

   ```bash
   cd F:/ymlab/fankeel && git rm hooks/pane-band.ts tests/pane-band.test.js tests/band-0108.test.js && grep -rn "pane-band.ts'" hooks tests lib scripts
   ```

   grep 沒有輸出（pane-bar.ts 第 1 行與 pane-lang.ts 第 10 行的註解提到 pane-band，但不是 import，不歸這組，留著）。

4. 改 `docs/02-architecture/users.md`。

   In `docs/02-architecture/users.md`, replace the frontmatter lines `last_verified: 2026-11-13` and `source_of_truth: …` with:

   ```md
   last_verified: 2026-11-17
   source_of_truth: .fankeel/render.json, station-ui/src/components/Shell.tsx, assets/station-v2/index.html, lib/station.js, scripts/station.js, station-ui/package.json, lib/remote.js, hooks/pane.ts, lib/overview-fields.json
   ```

   In `docs/02-architecture/users.md`, replace the `- Framework and components: …` and `- Shell: …` bullets (`:13-14`, the two lines that cite the old pages' folder) with these three:

   ```md
   - Framework and components: the station is built from `station-ui/` (React 19.3.1, Vite 8.3.8, Tailwind 4.3.5, Radix, cmdk, Sonner and Vaul, all `devDependencies` of `station-ui/package.json`) into `assets/station-v2/` by `npm run build` there; nothing under `station-ui/` ships, and the root `package.json` has no `dependencies`. The plain HTML, CSS and JavaScript pages that came before it leave in the 2026-11-17 cutover; until then they still answer `/`, and the React station is at `/v2`.
   - Shell: the React station's frame, `Shell` in `station-ui/src/components/Shell.tsx` — the top bar (brand, search, language, appearance, the bell with the gates waiting) and the side nav; the phone page at `/m`; and the page that holds it, `assets/station-v2/index.html` at `/v2`, which a paired phone reaching it through the tailnet is sent on to `/m` from unless it asks `?full=1` (`lib/remote.js`).
   - Pane: inside Claude Code itself, the fankeel mod (`hooks/pane.ts`) draws one side pane on the terminal and on Claude Desktop, with six tabs on Desktop (`TABS` in `hooks/pane-status.ts`). Since 2026-11-17 it is the mod's only drawing: the two rows above the prompt (the Band) are no longer drawn, and what they held is in the Pane's overview, in the order of `lib/overview-fields.json` — the gate with its seconds left, the files another session also holds, away, the task with its route, model and the Remote Control mark (遠端 ✓ / ✗), ctx / 5h / 7d, the counts, the spend, and the foot with the station and language buttons. Remote Control and the mobile app draw no mod (`PLACES` in `hooks/pane.ts`); there the phone page `/m` shows the same overview fields.
   ```

   Then check that nothing in the page still names a file X deletes:

   ```bash
   cd F:/ymlab/fankeel && grep -n "assets/station/\|focusShell\|aside#nav" docs/02-architecture/users.md
   ```

   grep 沒有輸出。

5. 跑它看它通過：

   ```
   node --test tests/away-minutes.test.js tests/pane-stopped.test.js tests/pane-svg.test.js
   ```

   三檔都過。

6. Commit：`git add -u && git add docs/02-architecture/users.md`，訊息 `refactor(pane): delete hooks/pane-band.ts and its tests; users.md says what the Pane holds`。

## Coverage

| promise | task |
|---|---|
| F12 \| guest \| Desktop 看狀態 \| 0 \| Pane \| Pane 概覽 (merged：Band 資訊)；Band (removed) \| 概覽區 \| 概覽含 stage、gate 秒數、away、ctx/5h/7d，Band 不再畫 | Task 1（gate 秒數與 ctx/5h/7d 的 Svg）、Task 2（Band 不再畫，總覽拿到 limits 與 remote）、Task 3（Band 的檔刪除）；stage 與 away 的列是 P1 的 `statusRows` |
| `hooks/pane-status.ts`、`pane-svg.ts`、`pane.ts` — 總覽吸收 Band 的欄位（gate 秒數、撞檔、away、遠端、ctx/5h/7d） | Task 1（`pane-svg.ts`）、Task 2（`pane.ts`）；`pane-status.ts` 是 P1 |
| `hooks/pane-band.ts`、`tests/pane-band.test.js`、`band-0108.test.js` — Band 不再畫；共用的 `WHERE`、`claimsOf`、`awaySince` 移進 pane-status | Task 2（不再畫）、Task 3（刪除三檔，測試改從 pane-status 讀）；搬名字是 P1 |
| `tests/overview-parity.test.js`（新）：同一份 entry fixture，Pane `statusRows` 的總覽欄位與 /m 總覽欄位都等於 `overview-fields.json`；`bandRows` 不再匯出。 | Task 3（`bandRows` 不再匯出、`hooks/pane-band.ts` 不在，`tests/pane-stopped.test.js` 斷言）；`overview-parity.test.js` 本身是 P1 與 K1 |
| mockup-F12.html 左邊的琥珀 32 列短線 | struck — mockup 的量尺（`.frame::before`），不是 Pane 畫的東西；見 Risks |
