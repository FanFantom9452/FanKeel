---
status: design-intent
last_verified: 2026-11-15
---

# TODO 全表盤點 B 組：Pane 互動 Implementation Plan

**Goal:** 讓 Desktop Pane 的 hit 層把滑過、按下、放開都送回 `hooks/pane.ts`，記成 A 組的 `Mark` 交給畫法；Open station 按下後顯示「開啟中…」最多 5 秒，終端機的 station Button 也一樣；順手修 pane-21 的四處瑕疵。
**Architecture:** `hooks/pane-tabs.ts` 的 Hit 層在 `move`／`enter`／`leave` 時算出游標下的 target 索引，變了才 post `{id, hover}`；`down` 只收左鍵，`up` post `{id, up: true}`。`hooks/pane.ts` 的 `ui.message` 先核對 `e.element` 是 `hit-<id>`，再把 hover／down 存進 `state.mark`，只在變動時 invalidate，畫圖時把它交給 `tabsSvg` 與 `paneParts`。station 按下改走一個 `pressStation`，Desktop 與終端共用，把 `state.opening` 經 `StatusInput.opening` 交給 `statusRows`，兩邊畫出同一個字。
**Tech Stack:** Claude Code engine modules in TypeScript (`hooks/*.ts`, types at `.claude-plugin/types/claude-code/index.d.ts`), `node:test` with `node:assert/strict`, Node `>=22.13`, no dependencies.
**Spec:** [../../../.fankeel/build/task-20261115T061851/design.md](../../../.fankeel/build/task-20261115T061851/design.md)
**Planned at:** 419faee58

依 index（[2026-11-15-todo-sweep-index.md](2026-11-15-todo-sweep-index.md)）這組是 B，等 A 組完成才開工：本組只用 `## 共用介面` 表上的 `Mark`、`paneParts(…, { mark })`、`tabsSvg(…, mark)`、`StatusInput.opening` 與 `say(lang, 'foot.opening')`，A 組的檔案在本組一律是 `Read:`。

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md` 也沒有 `AGENTS.md`，約定寫在 `CONTRIBUTING.md`（`CONTRIBUTING.md:8`）。
- 不加相依：`package.json` 沒有 `dependencies`，`CONTRIBUTING.md:41` 規定不得新增相依、不得在 `hooks/` 下新增檔案。本組不新增檔案。
- Node 版本下限 `"node": ">=22.13"`（`package.json` `engines`）。
- 測試用 `node --test`（`CONTRIBUTING.md:24`）；派出去的 implementer 只跑自己的測試檔：`node --test tests/pane.test.js`，整套由 parent 跑 `suite.js --fast`。
- 每個 export 都要有 importer（`CONTRIBUTING.md:24`）：本組不新增 export。
- `hooks/*.ts` 是兩格縮排、不寫分號；`tests/*.test.js` 是四格縮排、寫分號（照 `hooks/pane.ts` 與 `tests/pane.test.js` 現有寫法）。
- 帶 `$` 的函式宣告在模組層，不放進 `register` 裡（`hooks/pane.ts:840`：「the engine refuses a module that hands $ to a closure」）；`register` 裡把 `() => tick($, state)` 交給 `$.clock.every` 是現有寫法（`hooks/pane.ts:909`），交給 `$.clock.after` 同理。
- Pane 的錯誤不拋出，經 `logOnce` 寫到 debug log（`hooks/pane.ts:87-91`）；`Logged` 的每個鍵都要在 `register` 的初值裡出現（`hooks/pane.ts:79`、`:895`）。
- `tests/mod.test.js:13` 斷言 mod 註冊的事件清單恰好是 `agent.spawn, command.run, session.start, tool.call, tool.check, turn.complete, turn.step, ui.message, ui.render, ui.render`：本組不得新增 `on(...)` 事件。
- `tests/pane-svg.test.js:706` 的 `press` 送 `ui.message` 時不帶 `element`（A 組擁有該檔）：本組的 `element` 檢查必須讓沒有 `element` 的事件照舊通過，否則 A 組的測試會紅。
- 引擎事實：`Client` 的 `key` 就是 `ui.message` 的 `e.element`（`.claude-plugin/types/claude-code/index.d.ts:1508`）；Pane 的 hit 層 key 是 `` `hit-${id}` ``（`hooks/pane.ts:1085`）；`post` 的資料只有本 plugin 的 hook 看得到（`index.d.ts:1604`）；`button` 在 `down`／`move`（按住時）／`up` 才有，hover 的 `move`、`enter`、`leave` 沒有（`index.d.ts:1483-1486`）；`ClientPointerType = 'down' | 'move' | 'up' | 'enter' | 'leave'`（`index.d.ts:1499`）；`$.clock.after: (ms, fn) => Timer`（`index.d.ts:3461`、`:12634`）。
- 檔案長度：`tests/pane.test.js` 1936 行，超過 `READ_CAP` 1500（`lib/plantasks.js`），`Modify:`／`Test:` 寫成 `path:a-b`；Task 1 在檔尾空一行後加 77 行，之後是 2014 行，Task 2 的範圍以這個長度算；`hooks/pane.ts` 1103 行，不需範圍。
- TODO entry 的內文至少 200 字，說明來源、要變成什麼、什麼算完成（`CONTRIBUTING.md:27`）；改完跑 `node scripts/todo-check.js`。
- 版號由 `scripts/version.js` 移動（`CONTRIBUTING.md:29`），在 land 時做，不在本組 task 裡。

## Risks

- A 組的 `tabsSvg(…, mark)` 若對 hover 或 down 畫出與平常相同的 source，Task 1 的 `assert.notEqual(hovered, plain)` 會紅 — Task 1 — 開工前先跑 `node -e` 呼叫 A 組的 `tabsSvg('overview', 41, 'zh', { hover: { id: 'tabs', at: 2 }, down: null })` 與不帶 mark 的結果比對；相同就停下回報 A 組，不改斷言。
- A 組 foot 的 Svg `alt` 若不含 `開啟中…`，Task 2 的 Desktop 斷言會紅 — Task 2 — 開工前讀 `hooks/pane-svg.ts` 的 `footSvg` 與它的 alt 怎麼組；alt 不含就改成斷言 foot 的 `source` 含 `開啟中…`。
- 引擎在同一 Client instance 重畫時是否重跑 Hit 函式並保留監聽器：監聽器只在第一次（`surface.state === undefined`）註冊，閉包裡的 `targets` 會是第一次的 — Task 1 — 用模組層 `WeakMap` 依 surface 存最新的 targets，監聽器每次讀它；同一 surface 物件與否兩種情況都正確。
- Desktop 引擎實際會不會把 `move` 送到透明 hit 層，單元測試證不了（design.md「unverified」）— Task 2 — 留在 pane-21 的 verify 項，不在 build 宣稱通過。
- `$.clock.after` 在測試的 `fake()`（`tests/pane.test.js:51`，不在本組的行範圍）不存在，呼叫會丟 TypeError — Task 2 — `pressStation` 用 `try` 包住 `after`，openStation 結束時照樣清掉；新測試自己掛上 `$.clock.after`。

## 終端機對等（使用者在 plan 期間的裁定：「CLI 互動上完全相同就好」）

終端機的 Pane 走 `hooks/pane.ts:1101` 的文字列與 `:1058` 的 `piece`（Button 與快捷鍵），樣子不變。這輪 Desktop 新增的互動在終端機的對應如下，Task 2 的終端測試逐條斷言有對應的那幾條：

| Desktop 這輪的互動 | 終端機 | 依據 |
|---|---|---|
| Open station 按下後「開啟中…」最多 5 秒 | 有：station Button 的 label 變成 `開啟中…`，openStation 結束或 5 秒後回到 `開啟 station`；同一個 `state.opening` → `StatusInput.opening` → `statusRows` | Task 2 |
| 按完讀得出選中狀態 | 有，現況：摺疊標頭的 `▾`／`▸`（`tests/pane.test.js:1500-1505`）與語言按鈕換字；Task 2 再斷言一次 | Task 2 |
| 字串改名：主對話 | 有：main 列是 `status.main`（`主對話 · …`），終端照畫 | Task 2 |
| 字串改名：前景 agent、Workflow（Spend 卡） | 沒有：Spend 卡只由 `paneParts` 從 `seen.spend` 畫（`hooks/pane.ts:1090`），`StatusInput` 沒有 spend 欄位，終端從不出現這些字；終端測試斷言沒有一列含 `subagent` | Task 2 |
| tab 列、計數卡跳 tab、tab 選中樣子 | 沒有：`bar` 只在 `e.surface === 'desktop'` 且引擎有 `Svg` 與 `Client` 時為 true（`hooks/pane.ts:1025-1033`），終端的 `input.tab` 是 `undefined`（`:1053`）；`statusRows` 只在有 `tab` 時篩 block（`hooks/pane-status.ts:543-562`），終端每個 block 都畫，計數卡是 Svg | — |
| Away 空 tab 的空狀態文字 | 沒有：只有 `tab === 'away'` 時 VIEW 是 `[]`（`hooks/pane-status.ts:546`）；終端沒有 tab，away block 有內容就畫（KEEP），不存在「空 tab」 | — |
| 滑過的目標變亮、按下的壓下底色 | 沒有：hover 與 down 來自 hit 層 `Client`，只在 Desktop 畫（`hooks/pane.ts:1077-1085`）；終端 Button 的按下是引擎自己畫，plugin 收不到滑過 | — |
| route 圓盤、圓盤掃描線在減少動態時停住 | 沒有：都是 Svg；終端畫 route 的文字列 | — |
| TODO 狀態鍵（`Ready 3` 這類，按了開 station 的 TODO 頁） | 兩邊相同，都不顯示「開啟中…」：這個 Button 只有一份，在 `piece` 的 `todo` 分支（`hooks/pane.ts:1063`），Desktop 的文字列（`:1091` `part.rows.map(line)`）與終端（`:1101`）都畫它，所以沒有 Desktop 獨有的行為要補。不改走 `pressStation`：`StatusInput.opening` 只改 station 段的字（A 組介面），按 TODO 鍵卻讓「開啟 station」變成「開啟中…」是說錯了對象；F4 只講 session 頁按鈕 | —（不改） |
| 邊框對比 ≥3:1、只有一個實心主按鈕 | 沒有：邊框與按鈕底色是 Svg 的；終端 Button 由引擎畫。灰字顏色若 A 組改在 `Seg.color`，終端的 `Text` 照用（`hooks/pane.ts:1071` `color: seg.color`），不需本組另做 | — |

## Task 1: Hit 層的滑過、左鍵按下與放開，Pane 記成 Mark

**Files:**
- Modify: `hooks/pane-tabs.ts` — `onPointer` 處理 `move`／`enter`／`leave`／`up`，`down` 只收左鍵；檔頭註解改寫
- Modify: `hooks/pane.ts` — `ui.message` 核對 `e.element`、收 hover／down／up；`state.mark`；`remark`；no-Client 改用 `paneClient` 記錄鍵；把 `state.mark` 交給 `tabsSvg` 與 `paneParts`
- Test: `tests/pane.test.js:1844-1936` — 改 `:1880`、`:1918` 兩處 `ui.message` 帶 `element: 'hit-foot'`；檔尾新增三個測試
- Read: `hooks/pane-svg.ts` — A 組的 `Mark`、`tabsSvg(active, cols, lang, mark)`、`paneParts(input, rows, { client, spend, mark })`、現有 `hitAt`、`tabAt`、`cellsOf`、`Hit`
- Read: `.claude-plugin/types/claude-code/index.d.ts` — `ClientPointerEvent` 的 `button`（:1483-1486）、`ClientPointerType`（:1499）、`ClientProps.key`（:1508）、`UiMessageArgument.element`
- Read: `tests/pane-svg.test.js` — `:706` 的 `press` 不帶 `element`，必須照舊通過

**Interfaces:**
- Consumes: `export type Mark = { hover: { id: string; at: number } | null; down: { id: string; at: number } | null }`（`hooks/pane-svg.ts`，A 組）；`tabsSvg(active: Tab, cols: number, lang?: Lang, mark?: Mark): { source: string; alt: string; rows: number; hits: Hit[] }`；`paneParts(input: StatusInput, rows: Row[], more: { client?: boolean; spend?: SpendCats | null; mark?: Mark } = {}): Part[]`
- Produces: Hit 層 post 的四種資料，`ui.message` 的 `e.data`：`{ id: string; hover: number }`（`-1` 是不在任何 target 上）、`{ id: string; x: number; y: number }`（只左鍵）、`{ id: string; up: true }`、`{ id: string; at: number }`（鍵盤，現況）；`State.mark: Mark`；模組層 `function remark($: EngineInterface, state: State, which: keyof Mark, to: Mark['hover']): void`；`Logged.paneClient: string`

**Flows:** F2, F3

**Dispatch:** implementer, opus, high — class architectural: dispatchFor floor opus, effort high (lib/profile.js:461)

1. Write the failing tests. In `tests/pane.test.js`, change the two `ui.message` calls that stand for the foot's Client so they carry the element the engine stamps. Line 1880 becomes:

   In `tests/pane.test.js`, replace line 1880 with:

   ```js
    assert.equal(await hooks['ui.message']($, { element: 'hit-foot', data: { id: 'foot', at } }, async () => 'next'), 'next');
   ```

   In `tests/pane.test.js`, replace line 1918 with:

   ```js
    await hooks['ui.message']($, { element: 'hit-foot', data: { id: 'foot', x: t.x + Math.floor(t.w / 2), y: t.y } }, async () => 'next');
   ```

   Then, at the end of `tests/pane.test.js` (after line 1936), add:

   ```js
test('the hit layer posts the target under the pointer when it changes, -1 off them all, a press for the left button alone, and the release', async () => {
    const { default: Hit } = await import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-tabs.ts')).href);
    const posted = [];
    let onPointer = null;
    const surface = { elements: { Box: 'Box', Text: 'Text' }, state: undefined, setState(s) { this.state = s; }, onPointer(fn) { onPointer = fn; }, post: (d) => posted.push(d) };
    Hit({ id: 'tabs', columns: 41, rows: 3, targets: [{ x: 0, y: 0, w: 6, h: 2, name: 'a' }, { x: 7, y: 0, w: 6, h: 2, name: 'b' }] }, surface);
    onPointer({ type: 'enter', x: 1, y: 0 });
    onPointer({ type: 'move', x: 2, y: 1 });
    onPointer({ type: 'move', x: 8, y: 0 });
    onPointer({ type: 'move', x: 6, y: 0 });
    onPointer({ type: 'leave', x: 6, y: 0 });
    onPointer({ type: 'move', x: 20, y: 2 });
    onPointer({ type: 'down', x: 8, y: 0, button: 'right' });
    onPointer({ type: 'down', x: 8, y: 0, button: 'middle' });
    onPointer({ type: 'down', x: 8, y: 0, button: 'left' });
    onPointer({ type: 'up', x: 8, y: 0, button: 'left' });
    assert.deepEqual(posted, [{ id: 'tabs', hover: 0 }, { id: 'tabs', hover: 1 }, { id: 'tabs', hover: -1 }, { id: 'tabs', x: 8, y: 0 }, { id: 'tabs', up: true }]);
    // A redraw that hands the layer new targets is what the next move is measured against.
    Hit({ id: 'tabs', columns: 41, rows: 3, targets: [{ x: 20, y: 2, w: 4, h: 1, name: 'c' }] }, surface);
    onPointer({ type: 'move', x: 21, y: 2 });
    assert.deepEqual(posted.at(-1), { id: 'tabs', hover: 0 });
});

test('a hover or a press on a hit layer is the Mark the drawing is handed, redrawn only when it moves; a post from another element does nothing', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    desktop($);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const send = (element, data) => hooks['ui.message']($, { element, data }, async () => 'next');
    const bar = async () => nodes(await hooks['ui.render']($, DESK)).find((n) => n.tag === 'Box' && n.props.key === 'tabs').children[0].props.source;
    const plain = await bar();
    const at = log.invalidated;
    assert.equal(await send('hit-tabs', { id: 'tabs', hover: 2 }), 'next');
    assert.equal(log.invalidated, at + 1);
    await send('hit-tabs', { id: 'tabs', hover: 2 });
    assert.equal(log.invalidated, at + 1, 'the same target again is no redraw');
    const hovered = await bar();
    assert.notEqual(hovered, plain);
    // Another layer's pointer leaving it leaves the tab bar's hover alone; an index past the targets is none.
    await send('hit-foot', { id: 'foot', hover: -1 });
    assert.equal(log.invalidated, at + 1);
    await send('hit-tabs', { id: 'tabs', hover: 99 });
    assert.equal(log.invalidated, at + 2);
    assert.equal(await bar(), plain);
    // A left press marks the pill it landed on and switches the tab; the release takes the mark off.
    const t = layer(await hooks['ui.render']($, DESK), 'tabs').props.props.targets[1];
    await send('hit-tabs', { id: 'tabs', x: t.x + Math.floor(t.w / 2), y: t.y });
    const down = await bar();
    await send('hit-tabs', { id: 'tabs', up: true });
    const up = await bar();
    assert.notEqual(up, down);
    // A post whose element is not the layer's Client is not the layer's: no mark, no press.
    const before = log.invalidated;
    assert.equal(await send('other', { id: 'tabs', hover: 0 }), 'next');
    assert.equal(await send('hit-foot', { id: 'tabs', x: 0, y: 0 }), 'next');
    assert.equal(log.invalidated, before);
    assert.equal(await bar(), up);
});

test('the Desktop Pane says once that it has no Client and once that its Svg broke, each under its own key', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    // Each draw resolves three times: the elements, the Client check, the Svg drawing; the third throws.
    let calls = 0;
    $.ui.resolve = () => {
        calls += 1;
        if (calls % 3 === 0) throw new Error('svg broke');
        return { Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg' };
    };
    await hooks['ui.render']($, DESK);
    await hooks['ui.render']($, DESK);
    assert.equal(log.logs.filter((m) => /the engine has no Client/.test(m)).length, 1, JSON.stringify(log.logs));
    assert.equal(log.logs.filter((m) => /Pane Svg not drawn/.test(m)).length, 1, JSON.stringify(log.logs));
});
   ```

2. Run it and watch it fail.

   ```
   node --test tests/pane.test.js
   ```

   Expected: the hit-layer test fails (only `down` posts, and with no `button` check the right press posts too); the Mark test fails at `log.invalidated, at + 1` (hover is ignored); the log test fails with 2 of each line (the shared `paneSvg` key lets the two messages displace each other).

3. Write the Hit layer. Replace the whole of `hooks/pane-tabs.ts` with:

   In `hooks/pane-tabs.ts`, the whole file:

   ```ts
// Surface module of the desktop Pane's hit layers (hooks/pane.ts): a transparent layer over an Svg — the tab pills,
// a fold head, the count cards, the foot's buttons — that tells hooks/pane.ts ui.message what the pointer does over
// them, in cells: {id, hover: at} each time the target under it changes (at its index in `targets`, -1 over none or
// once it leaves), {id, x, y} when the left button goes down (ui.message maps the cell to the target its drawing laid
// there, pane-svg.ts tabAt, hitAt), and {id, up: true} when a button comes up. Any other button's press posts nothing.
// `targets` are those targets in cells, each with its name and any shortcut: where the surface hands the layer keys,
// Tab moves the focus between them, drawn as a line under the focused one, and Enter, Space or a target's shortcut
// posts {id, at}.
type Target = { x: number; y: number; w: number; h: number; name: string; key?: string }
// The targets the layer was last drawn with, by surface: its listeners are set once, on the first draw, and a redraw
// can hand it others (the foot gains the station button when one comes up).
const LATEST = new WeakMap<object, Target[]>()
export default function Hit(props: { id: string; columns: number; rows: number; targets?: Target[] }, surface: any) {
  const { Box, Text } = surface.elements
  const targets = props.targets ?? []
  LATEST.set(surface, targets)
  if (surface.state === undefined) {
    surface.setState({ focus: -1 })
    const now = (): Target[] => LATEST.get(surface) ?? targets
    const under = (x: number, y: number): number => now().findIndex((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h)
    // Which target the pointer was last said to be over: a move inside one pill posts nothing.
    let over = -1
    surface.onPointer((e: any) => {
      if (e.type === 'down') {
        if (e.button === 'left') surface.post({ id: props.id, x: e.x, y: e.y })
        return
      }
      if (e.type === 'up') {
        surface.post({ id: props.id, up: true })
        return
      }
      const at = e.type === 'leave' ? -1 : under(e.x, e.y)
      if (at === over) return
      over = at
      surface.post({ id: props.id, hover: at })
    })
    // Not every surface hands a Client its keys: where none does, the layer takes the pointer alone.
    if (typeof surface.onKey === 'function') {
      surface.onKey((e: any) => {
        const list = now()
        const focus = surface.state?.focus ?? -1
        if (e.key === 'Tab' && list.length) surface.setState({ focus: (focus + (e.shift ? list.length - 1 : 1)) % list.length })
        else if ((e.key === 'Enter' || e.key === ' ') && focus >= 0) surface.post({ id: props.id, at: focus })
        else {
          const at = list.findIndex((t) => t.key && t.key === e.key)
          if (at >= 0) surface.post({ id: props.id, at })
        }
      })
    }
  }
  const focused = targets[surface.state?.focus ?? -1]
  const rows = []
  for (let i = 0; i < props.rows; i++) {
    const under = focused && i === focused.y + focused.h - 1
    rows.push(h(Text, {}, under ? ' '.repeat(focused.x) + '▔'.repeat(focused.w) + ' '.repeat(Math.max(0, props.columns - focused.x - focused.w)) : ' '.repeat(props.columns)))
  }
  return h(Box, { flexDirection: 'column' }, ...rows)
}
   ```

4. Write the Pane side in `hooks/pane.ts`.

   In `hooks/pane.ts`, line 16, import the Mark type beside Act and Hit:

   ```ts
import type { Act, Hit, Mark } from './pane-svg.ts'
   ```

   In `hooks/pane.ts`, line 79, the `Logged` type gains `paneClient` (the no-Client warning's own key, so a Svg error after it is not taken for the same line):

   ```ts
type Logged = { context: string; plan: string; open: string; registry: string; neighbour: string; gate: string; live: string; remote: string; bandSvg: string; paneSvg: string; paneClient: string; agents: string; station: string; todo: string; model: string; shells: string; lang: string; limits: string; paneFile: string; main: string }
   ```

   In `hooks/pane.ts`, in `type State` after `hits: Map<string, Hit[]>` (line 832), add:

   ```ts
  // The target the pointer is over and the one a left press holds down, by hit layer id and index (hooks/pane-tabs.ts
  // posts them), handed to the drawing as hooks/pane-svg.ts Mark: memory only.
  mark: Mark
   ```

   In `hooks/pane.ts`, after the closing `}` of `type State` (line 833), add:

   ```ts
// The hover or the press a hit layer posted, kept as the Mark the drawing is handed: a redraw only when it moved to
// another target, so a pointer gliding inside one pill costs nothing.
function remark($: EngineInterface, state: State, which: keyof Mark, to: Mark['hover']): void {
  const was = state.mark[which]
  if (was === to || (was && to && was.id === to.id && was.at === to.at)) return
  state.mark = { ...state.mark, [which]: to }
  $.ui.invalidate('ui.render')
}
   ```

   In `hooks/pane.ts`, in `register`, the `logged` initialiser (line 895) gains `paneClient: ''` and the state gains `mark` (line 896):

   ```ts
    logged: { context: '', plan: '', open: '', registry: '', neighbour: '', gate: '', live: '', remote: '', bandSvg: '', paneSvg: '', paneClient: '', agents: '', station: '', todo: '', model: '', shells: '', lang: '', limits: '', paneFile: '', main: '' },
    folded: {}, shells: [], shellAt: 0, tasksDir: '', tab: 'overview', tabCols: 0, tabLang: 'zh', hits: new Map(), mark: { hover: null, down: null },
   ```

   In `hooks/pane.ts`, replace the comment and the `ui.message` hook (lines 995-1013) with:

   ```ts
  // A post from a hit layer (hooks/pane-tabs.ts), the Client keyed `hit-<id>`: {id, hover: at} as the pointer moves
  // onto another target (-1 off them all), {id, x, y} in cells for a left press, {id, up: true} when it is let go,
  // and {id, at} for the target the keyboard pressed. A press on the tab bar maps its cell to the pill (tabAt), on
  // any other layer to the target its last drawing laid there (hitAt). Only this plugin's hooks see its posts
  // (index.d.ts, Client post): one from a Client that is not that layer's, or naming a layer no drawing laid, goes on
  // untouched. An event with no element is passed as the layer's: the engine always stamps one, the tests' fakes do not.
  on('ui.message', async ($, e, next) => {
    const d = e.data as { id?: unknown; x?: unknown; y?: unknown; at?: unknown; hover?: unknown; up?: unknown } | null
    const id = d && typeof d.id === 'string' ? d.id : null
    const hits = id !== null && (!e.element || e.element === `hit-${id}`) ? state.hits.get(id) : undefined
    if (d && id !== null && hits) {
      const x = typeof d.x === 'number' ? d.x : null
      const y = typeof d.y === 'number' ? d.y : null
      let act: Act | null = null
      if (typeof d.hover === 'number') {
        if (d.hover >= 0 && d.hover < hits.length) remark($, state, 'hover', { id, at: d.hover })
        else if (state.mark.hover?.id === id) remark($, state, 'hover', null)
      } else if (d.up === true) remark($, state, 'down', null)
      else if (typeof d.at === 'number') act = hits[d.at]?.act ?? null
      else if (x !== null && y !== null) {
        let at = -1
        if (id === 'tabs') at = tabAt(x, y, state.tabCols, state.tabLang) ?? -1
        else {
          const t = hitAt(hits, x, y)
          at = t ? hits.indexOf(t) : -1
        }
        if (at >= 0) {
          remark($, state, 'down', { id, at })
          act = id === 'tabs' ? { press: 'tab', tab: TABS[at] } : hits[at].act
        }
      }
      if (act) await pressed($, state, act)
    }
    return next(e)
  })
   ```

   In `hooks/pane.ts`, line 1030, the no-Client warning takes its own key:

   ```ts
        if (!bar && got.Svg) logOnce($, state.logged, 'paneClient', 'fankeel pane: tab bar not drawn, the engine has no Client')
   ```

   In `hooks/pane.ts`, line 1087, hand the mark to the tab bar:

   ```ts
        const tabs = bar ? tabsSvg(state.tab, cols, seen.lang, state.mark) : null
   ```

   In `hooks/pane.ts`, line 1090, hand it to the rest of the Pane:

   ```ts
        const parts = paneParts(input, status, { client: bar, spend: seen.spend, mark: state.mark }).flatMap((part) => {
   ```

5. Run it and watch it pass.

   ```
   node --test tests/pane.test.js
   ```

   Expected: every test passes, the three new ones included. Also run `node --test tests/pane-svg.test.js tests/mod.test.js` once: both stay green (their `ui.message` carries no element, and no hook was added).

6. Commit: `git add hooks/pane-tabs.ts hooks/pane.ts tests/pane.test.js` and `git commit -m "fix(pane): hit layers post hover, left press and release; Pane keeps them as the Mark"`.

## Task 2: Open station 的「開啟中…」，Desktop 與終端同一個狀態；終端對等測試；pane-21

**Files:**
- Modify: `hooks/pane.ts` — `OPENING_MS`、`pressStation`、`endOpening`；`State.opening`／`openSeq`；`pressed()` 與 `piece` 的 station Button（:1060）都走 `pressStation`；`input.opening`；`piece` 的 `todo` Button（:1063）不動，照舊直接呼叫 `openStation`（理由見「終端機對等」表的 TODO 狀態鍵一列）
- Modify: `docs/90-agent/todo/pane-21.md` — 四處瑕疵記成已修，Desktop 實機點擊留作 verify 項
- Test: `tests/pane.test.js:1844-2014` — Task 1 之後的行號（1938-2014 是 Task 1 的三個測試）；檔尾新增 helper `openingRig()`（Windows 上的 station、手動回應的 `$.process.run`、記下來手動觸發的 `$.clock.after`）與 `settle()`（等一個 `setImmediate`），再加兩個測試
- Read: `hooks/pane-status.ts` — A 組的 `StatusInput.opening?: boolean`，為 true 時 `stationRows` 的 station 段文字是 `say(lang, 'foot.opening')`
- Read: `hooks/pane-lang.ts` — A 組的 `foot.opening`（zh `開啟中…`，en `Opening…`）；`status.main` 是 `主對話`
- Read: `hooks/pane-svg.ts` — A 組 `paneParts` 的 foot 在 `input.opening` 時畫 `開啟中…`（`footSvg` 的 alt 怎麼組）

**Interfaces:**
- Consumes: `StatusInput.opening?: boolean`（`hooks/pane-status.ts`，A 組）；`say(lang, 'foot.opening')`（`hooks/pane-lang.ts`，A 組）；Task 1 的 `ui.message` 以 `e.element === 'hit-foot'` 收 `{ id: 'foot', at }`
- Produces: 模組層 `async function pressStation($: EngineInterface, state: State, url: string, surface: UiPressArgument['surface']): Promise<void>`；`function endOpening($: EngineInterface, state: State, n: number): void`；`const OPENING_MS = 5000`；`State.opening: number`（0 是沒在開，否則是那次按下的編號）、`State.openSeq: number`

**Flows:** F4

**Dispatch:** implementer, opus, high — class architectural: dispatchFor floor opus, effort high (lib/profile.js:461)

1. Write the failing tests. At the end of `tests/pane.test.js` (after line 2014, the last of the tests Task 1 added), add the two helpers `openingRig` and `settle` and the two tests:

   ```js
// A station on Windows whose browser answers only when the test says so, and timers kept to be fired by hand.
function openingRig() {
    const cfg = 'C:/cfg';
    const files = Object.assign(entryFile(Object.assign({}, live, { configDir: cfg })), { [cfg + '/fankeel/serve.json']: JSON.stringify({ pid: 1, port: 28888, url: STATION, started: 1 }) });
    const rig = fake({ files, env: { OS: 'Windows_NT' } });
    const answers = [];
    rig.$.process = { run: () => new Promise((resolve) => { answers.push(() => resolve({ exitCode: 0, stdout: '', stderr: '' })); }) };
    const afters = [];
    rig.$.clock.after = (ms, fn) => { afters.push({ ms, fn }); return { cancel() {} }; };
    return Object.assign(rig, { answers, afters });
}
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('the terminal Pane carries what Desktop gains where text can: 開啟中… on the station Button until the open ends or 5 s, the fold head and the main row read as before, no Spend words', async () => {
    const hooks = await wired();
    const { $, log, answers, afters } = openingRig();
    log.model = 'claude-opus-5-5';
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const draw = async () => hooks['ui.render']($, { viewport: { columns: 44, rows: 40 } });
    const station = async () => stationButtons(await draw())[0];
    assert.equal((await station()).props.label, '開啟 station');
    // A press says 開啟中… at once, with a 5 s cap, and the browser answering ends it.
    const before = log.invalidated;
    const first = (await station()).props.onPress({ surface: 'terminal' });
    assert.equal(log.invalidated, before + 1);
    assert.equal((await station()).props.label, '開啟中…');
    assert.equal((await station()).props.hotkey, 's');
    assert.deepEqual(afters.map((a) => a.ms), [5000]);
    await settle();
    answers.shift()();
    await first;
    assert.equal((await station()).props.label, '開啟 station');
    assert.equal(log.invalidated, before + 2);
    // A browser that never answers: the cap ends the words, and the first press's timer coming due later changes nothing.
    const second = (await station()).props.onPress({ surface: 'terminal' });
    assert.equal((await station()).props.label, '開啟中…');
    afters[0].fn();
    assert.equal((await station()).props.label, '開啟中…');
    afters[1].fn();
    assert.equal((await station()).props.label, '開啟 station');
    await settle();
    answers.shift()();
    await second;
    // The terminal draws no tab bar, no Client and no Svg: input.tab is undefined off Desktop.
    const tree = await draw();
    assert.ok(!nodes(tree).some((n) => n.tag === 'Client' || n.tag === 'Svg'));
    // Pressed state reads in text: the task head's arrow turns.
    await buttons(tree).find((b) => b.props.key === 'fold-task').props.onPress({ surface: 'terminal' });
    assert.ok(paneLines(await draw()).some((l) => l.startsWith('▌▸ 任務')), paneLines(await draw()).join('\n'));
    await buttons(await draw()).find((b) => b.props.key === 'fold-task').props.onPress({ surface: 'terminal' });
    // The renamed words: the main row is 主對話, and the Spend cards' words are Desktop's alone.
    const lines = paneLines(await draw());
    assert.ok(lines.some((l) => l.includes('主對話 ·')), lines.join('\n'));
    assert.ok(!lines.some((l) => /subagent/i.test(l)), lines.join('\n'));
});

test('a press on the Desktop foot\'s station button draws 開啟中… in the foot until the browser answers', async () => {
    const hooks = await wired();
    const { $, log, answers, afters } = openingRig();
    desktop($);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const foot = async () => {
        const tree = await hooks['ui.render']($, DESK);
        return nodes(tree).find((n) => n.tag === 'Box' && n.props.key === 'foot').children[0].props;
    };
    assert.ok(!(await foot()).alt.includes('開啟中…'));
    const at = layer(await hooks['ui.render']($, DESK), 'foot').props.props.targets.findIndex((t) => t.key === 's');
    const going = hooks['ui.message']($, { element: 'hit-foot', data: { id: 'foot', at } }, async () => 'next');
    assert.ok((await foot()).alt.includes('開啟中…'), (await foot()).alt);
    assert.deepEqual(afters.map((a) => a.ms), [5000]);
    await settle();
    answers.shift()();
    assert.equal(await going, 'next');
    assert.ok(!(await foot()).alt.includes('開啟中…'));
});
   ```

2. Run it and watch it fail.

   ```
   node --test tests/pane.test.js
   ```

   Expected: both new tests fail — the label stays `開啟 station` after the press (nothing sets `opening`) and `afters` is empty.

3. Write the implementation in `hooks/pane.ts`.

   In `hooks/pane.ts`, in `type State` after the `mark: Mark` field Task 1 added, add:

   ```ts
  // The station button's press still opening (StatusInput.opening): that press's number, 0 for none; `openSeq` numbers
  // the presses, so an earlier press's timer coming due during a later one leaves it alone. Memory only.
  opening: number
  openSeq: number
   ```

   In `hooks/pane.ts`, after `openStation` (after line 677), add:

   ```ts
// How long the station button says 開啟中… at most (design F4): a browser that never answers does not leave it saying so.
const OPENING_MS = 5000

// The station button pressed, on Desktop's foot or the terminal's Button: it says 開啟中… until openStation is done
// or OPENING_MS has passed, whichever comes first, on both surfaces through the one StatusInput.opening.
async function pressStation($: EngineInterface, state: State, url: string, surface: UiPressArgument['surface']): Promise<void> {
  state.openSeq += 1
  const n = state.openSeq
  state.opening = n
  $.ui.invalidate('ui.render')
  try {
    $.clock.after(OPENING_MS, () => endOpening($, state, n))
  } catch {
    // A timer the host would not set: the end of openStation below still takes the words off.
  }
  try {
    await openStation($, url, surface, state.seen.lang)
  } finally {
    endOpening($, state, n)
  }
}

// Ends press `n`'s 開啟中…, unless a later press is the one showing.
function endOpening($: EngineInterface, state: State, n: number): void {
  if (state.opening !== n) return
  state.opening = 0
  $.ui.invalidate('ui.render')
}
   ```

   In `hooks/pane.ts`, in `pressed()`, replace the station branch (lines 600-604) with:

   ```ts
  if (act.press === 'station') {
    const url = state.seen.station
    if (url) await pressStation($, state, url + act.to, 'desktop')
    return
  }
   ```

   In `hooks/pane.ts`, in `register`, the state initialiser line Task 1 left ending in `mark: { hover: null, down: null },` becomes:

   ```ts
    folded: {}, shells: [], shellAt: 0, tasksDir: '', tab: 'overview', tabCols: 0, tabLang: 'zh', hits: new Map(), mark: { hover: null, down: null }, opening: 0, openSeq: 0,
   ```

   In `hooks/pane.ts`, in the Pane's `input` (after `tab: bar ? state.tab : undefined,`, line 1053), add:

   ```ts
      opening: state.opening > 0,
   ```

   In `hooks/pane.ts`, in `piece`, replace the station Button line (line 1060) with the line below. Leave the `todo` Button three lines down (line 1063) as it is: it calls `openStation` directly on both surfaces and never says 開啟中… (the parity table's TODO row).

   ```ts
      if (seg.press === 'station' && url) return h(Button, { key: 'station', label: seg.text, hotkey: 's', onPress: (press: UiPressArgument) => pressStation($, state, url + (seg.to ?? ''), press.surface) })
   ```

4. Run it and watch it pass.

   ```
   node --test tests/pane.test.js
   ```

   Expected: every test passes; the station tests at `tests/pane.test.js:1158-1242` stay green (their fake has no `$.clock.after`, which `pressStation` catches).

5. Update the TODO entry. Replace the whole of `docs/90-agent/todo/pane-21.md` with:

   In `docs/90-agent/todo/pane-21.md`, the whole file:

   ```md
---
label: pane
title: Pane tab 選單｜Desktop 實機點擊未驗
description: 現在：四處註解與去重鍵的瑕疵已在 task-20261115T061851 修掉，hit 層也開始送滑過與放開。 缺什麼：在真 Desktop 點過六個 tab、滑過看 hover、不同縮放下格寬對齊與長清單。 不補會怎樣：單元測試只證了訊息與畫法，實機上 move 是否送到透明 hit 層、tab 是否點了就換仍沒人看過。
state: ready
link: hooks/pane.ts
---

來源：task-20261114T160107 的 verify 報告 .fankeel/build/task-20261114T160107/verify.md，對手找到四個輕微問題，另加沒驗過的 Desktop 實機行為。task-20261115T061851 的 B 組 plan（docs/90-agent/plans/2026-11-15-todo-sweep-b-pane-input.md）修掉前四點：
1. 已修：hooks/pane.ts 的 ui.message 核對 e.element 是 `hit-<id>`，別的 Client 的 post 往下傳；註解改成 post 只有本 plugin 看得到。
2. 已修：hooks/pane-tabs.ts 的 down 只收左鍵（button === 'left'），另送 hover 與 up。
3. 已修：ui.message 的註解改寫，x、y 都有用到。
4. 已修：沒有 Client 的警告改用 paneClient 鍵，Svg 錯誤留在 paneSvg，不再互相蓋掉。
5. 還沒驗：真實 Desktop 裡按 tab 後畫面是否換掉、滑過時 hover 是否出現（引擎會不會把 move 送到透明 hit 層）、Open station 按下是否顯示開啟中…、不同縮放下 Client 格寬是否對齊、9 個 agent 或 38 個 tasks 的長清單要不要捲動。
完成條件：Desktop 實機點過六個 tab 切換正確、滑過看得到 hover，由 verify 親手做。
   ```

6. Check the entry and commit.

   ```
   node scripts/todo-check.js
   node --test tests/pane.test.js
   ```

   Then `git add hooks/pane.ts tests/pane.test.js docs/90-agent/todo/pane-21.md` and `git commit -m "feat(pane): Open station says 開啟中… on Desktop and the terminal until the browser answers or 5 s"`.

## Coverage

| promise | task |
|---|---|
| 使用者盲測挑定的那張 mockup 定出 Pane 每個目標的四種狀態；build 照它改 SVG 與 Hit 層，不加設定。 | Task 1（Hit 層送 hover／down／up，Pane 記成 Mark 交給畫法）、Task 2（按完的「開啟中…」）；SVG 的四種畫法是 A 組 |
| hover 由 Hit 層聽 `move`/`enter`/`leave` 記住游標所在目標再重畫；游標形狀不變（引擎沒有這個屬性）。 | Task 1 |
| F2 換到另一個 tab 看細節：滑過的 tab 變亮、按下有壓下樣子、按完該 tab 標成選中 | Task 1 |
| F3 從計數卡跳到對應 tab：滑過的卡浮起、按完跳到對應 tab | Task 1 |
| F4 開完整 session 頁：按下後按鈕顯示「開啟中…」直到瀏覽器開好或 5 秒 | Task 2 |
| hooks/pane-tabs.ts：Hit 層聽 move/enter/leave 記 hover 目標；只收左鍵（button） | Task 1 |
| hooks/pane.ts：ui.message 查 e.element；paneSvg 記錄鍵分開；Open station 按下後「開啟中…」最多 5 秒 | Task 1（element、記錄鍵）、Task 2（開啟中…） |
| tests/pane.test.js：hover 與按下狀態測試 | Task 1 |
| proves it done：hover 測試：Hit 層收到 `move` 後重畫出的 SVG 帶 hover 樣式。 | Task 1 |
| unverified: Desktop 引擎實際會不會把 `move` 送到透明 Hit 層 — 要你在 verify 親手滑過。 | struck — 單元測試證不了實機；Task 2 寫進 pane-21 第 5 點，由 verify 親手做 |
| pane-21：四處修完且測試通過、Desktop 實機點過六個 tab 切換正確 | Task 1（四處）、Task 2（pane-21 更新；實機點擊留 verify） |
| 使用者裁定「CLI 互動上完全相同就好」：終端有對應的互動都要有 | Task 2（終端測試；沒有對應的見「終端機對等」表） |
