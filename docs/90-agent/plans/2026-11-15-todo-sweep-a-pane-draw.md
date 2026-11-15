---
status: design-intent
last_verified: 2026-11-15
---

# TODO 全表盤點 A 組：Pane 畫法 Implementation Plan

**Goal:** Desktop 的 Pane 畫出路線圓盤（主對話列在下也一樣）、花費卡用一致的叫法、每個可按目標照 mockup A 畫出平常／滑過／按下／按完四種狀態，並給終端與 Desktop 共用的「開啟中…」與空 tab 文字。
**Architecture:** 畫法全在 `hooks/pane-svg.ts`：`paneParts` 找 route 列改成跟著 route 的摺疊標頭走，`Mark`（hover／down 各一個 hit 層 id 加索引）由呼叫端傳入，`tabsSvg`、`cardsSvg`、`footSvg`、`headSvg` 依它畫狀態。字串在 `hooks/pane-lang.ts`；`StatusInput.opening` 與空 tab 文字在 `hooks/pane-status.ts` 的 `statusRows`，所以終端的文字列與 Desktop 的 Svg 讀同一份。記住游標、按下計時 5 秒、把 `Mark` 交進來，是 B 組（`hooks/pane-tabs.ts`、`hooks/pane.ts`）的事。
**Tech Stack:** Node `>=22.13`（`package.json` engines；本機 v24.21.0），`node:test`；`hooks/*.ts` 由測試直接以 `.ts` 匯入（`tests/pane-svg.test.js:7`），沒有建置步驟；沒有任何 npm 依賴。
**Spec:** [../../../.fankeel/build/task-20261115T061851/design.md](../../../.fankeel/build/task-20261115T061851/design.md)
**Planned at:** 419faee58

索引：[2026-11-15-todo-sweep-index.md](2026-11-15-todo-sweep-index.md)，本組是「A Pane 畫法」，產出 `## 共用介面` 的 `Mark`、`paneParts`、`tabsSvg`、`StatusInput.opening`、`foot.opening` 五項，形狀照該表一字不差。核准的樣子：`.fankeel/build/2026-11-15-pane-states/mockup-a.html`；三張共同的審查修正：`.fankeel/build/task-20261115T061851/mockup-review.md`。

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`／`AGENTS.md`，`CONTRIBUTING.md` 代替它們（`.fankeel/map.md` tree 第 90 列）。
- 不加依賴：`package.json` 沒有 `dependencies`，`CONTRIBUTING.md` 的 Issue first「Maintenance — no new dependency, no new file under `hooks/`」。本組不新增 `hooks/` 檔。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md` Version numbers）；本組 task 不碰版本，發版在 land。
- `hooks/*.ts` 只用能被剝掉的型別語法（型別註記、`type`），不用 `enum`／`namespace`／參數屬性：測試在純 node 下直接 `import()` `.ts`（`tests/pane-svg.test.js:7`、`tests/pane-status.test.js:9`）。
- `hooks/pane-*.ts` 不呼叫引擎（各檔開頭註解，如 `hooks/pane-svg.ts:1-5`）；縮排 2 格、無分號、單引號。測試檔 `'use strict'`、4 格縮排、有分號。
- `SVG_MAX = 131072`（`hooks/pane-svg.ts:18`）：每張 Svg 的 source 要短於它，`tests/pane-svg.test.js:463`、`:788` 檢查。
- 帶 hit 層的 Svg 高度是 `ROW_PX`（16）的整數倍，寬是 `cols * 8`（`tests/pane-svg.test.js:742-744`）；畫狀態時只能在原本的框裡上下移 1px，不能改 Svg 高度。
- 字串表：每個鍵兩種語言都有、英文不含 CJK（只有 `foot.lang` 例外）、`{vars}` 三種語言相同（`tests/pane-lang.test.js:15-25`）；`hooks/pane-svg.ts` 不留自己的字表（`tests/pane-lang.test.js:57-64`）。
- 路線圓盤的掃描線只有一個 `<animate`，減少動態時停住（`tests/pane-svg.test.js:211-229`、`:633-642`）；Pane 的 Svg 不設 `isInteractive`（`:641`）。
- 終端（`StatusInput.tab` 為 `undefined`）的畫法除了本組明說的字串外不變：`tests/pane-status.test.js:788-793`。
- 實作者只跑自己的測試檔：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/<file>.test.js`；整套 `scripts/suite.js --fast` 由主控在 commit 一組前跑（`skills/fankeel-plan/SKILL.md` Steps）。
- TODO 條目只用 `scripts/todo.js` 開關（`CONTRIBUTING.md` TODO entries；`docs/90-agent/reference/todo.md:92-113`）：`--title` 至多 28 欄、恰一個全形 ｜；`--description` 依序含 `現在：`、`缺什麼：`、`不補會怎樣：` 各一次；ready 條目的 `--body` 要有一行以「完成條件：」開頭；在你正在建置的那份 checkout 裡跑 `node scripts/todo.js`，不加 `--root`。
- commit 訊息照 repo 慣例 `fix:`／`feat:` 開頭，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`；新檔 commit 前要 `git add`（`CONTRIBUTING.md` Tests 列）。
- `tests/pane.test.js` 屬 B 組（索引 owns）；本組不改它，但每個 task 收尾都跑一次它，失敗就在回報寫出哪一條、因為哪個字串或顏色，不去改它。

## Risks

- `tests/pane.test.js`（B 組的檔）若斷言舊字樣（`主 session`、`subagent`、`workflow`）或舊顏色（`#585858` 外框、實心選中 tab），Task 1、Task 3 會讓它紅 — Task 1、Task 3 — 收尾時跑 `node --test ... tests/pane.test.js`；我在 plan 時 grep 過 `主 session|Subagent|#585858|split('rx` 在該檔沒有命中，`'花費 已知 $1.50'`（`tests/pane.test.js:1935`）在新的四捨五入下不變，紅了就照實回報。
- `paneParts` 改找 route 標頭後，手做、沒有 route 標頭的列（`tests/pane-svg.test.js:585-599` 那種）找不到圓盤 — Task 2 — 保留「從尾端往回找最後一段 route 列」的退路，先跑既有的 `:572`、`:585` 兩條確認仍過。
- Svg 內 `<style>` 的 `prefers-color-scheme` 在 Desktop 把 Svg 當圖片畫時會不會生效，沒驗過 — Task 3 — 深色底不靠它（所有顏色在深底本身就過 3:1／4.5:1），淺色才靠它；verify 要在 Desktop 淺色主題親眼看。
- Desktop 引擎會不會把 `move` 送到透明 hit 層（design 的 unverified）— 不在本組；本組只保證 `Mark` 給了就畫得出，`Mark` 缺省時沒有任何 hover／按下樣式。

## Task 1: 叫法統一、「開啟中…」與空 tab 文字（終端與 Desktop 共用）

TODO pane-23（Pane 花費卡｜Subagent 改名）在這個 task 開、修、關。使用者在 plan 期間裁定「CLI 互動上完全相同就好」，所以「開啟中…」與空 tab 文字放在 `statusRows`：終端的 Button 標籤與 Desktop 的 foot Svg 讀同一個 Seg 文字。

**Files:**
- Modify: `hooks/pane-lang.ts` — `spend.main`／`spend.foreground`／`spend.workflow` 改字；新鍵 `foot.opening` 與五個 `view.<tab>`
- Modify: `hooks/pane-status.ts` — `StatusInput.opening`；`stationRows` 讀它；有 tab 卻沒有自己內容時加一個 `view` 區塊
- Modify: `docs/90-agent/todo/pane-23.md` — 新開，修完關掉
- Test: `tests/pane-lang.test.js`
- Test: `tests/pane-status.test.js`

**Interfaces:**
- Consumes: none
- Produces: `statusRows(input: StatusInput): Row[]` — 簽名不變，task 區塊（主對話列在最後）不變，多讀 `opening`、多畫 `view` 列；`StatusInput.opening?: boolean` — 為 true 時 `statusRows` 的 station 段（`press: 'station'`，`to` 不變）文字是 `say(lang, 'foot.opening')`；`say(lang, 'foot.opening')` — zh `開啟中…`，en `Opening…`（both 同 zh）；`Row` 的新區塊名 `'view'`：有 `tab`、且該 tab 沒有自己的區塊時的一到數列灰字（Away 的「自己的區塊」是 away 區塊）；字串鍵 `view.agents`、`view.tasks`、`view.away`、`view.notes`、`view.todo`

**Flows:** F2, F4, F5

**Dispatch:** implementer, opus, high — class architectural: dispatchFor floor opus, effort high (lib/profile.js:461)

1. 開 TODO 條目：

```sh
node scripts/todo.js new --id pane-23 --label pane --state ready --link hooks/pane-lang.ts \
  --title "Pane 花費卡｜Subagent 改名" \
  --description "現在：Pane 花費區有一張卡叫 Subagent，可是它只算前景 agent，背景 agent 也是 subagent，兩張卡讀起來重疊；主對話在不同地方叫主對話或主 session。 缺什麼：卡名改成前景 agent，叫法統一為主對話、前景 agent、背景 agent、Workflow。 不補會怎樣：使用者看花費時分不出錢花在前景還是背景，同一個東西兩種叫法也讓人以為是兩回事。" \
  --body "來源：task-20261115T061851 的 survey gate，使用者要求把 Subagent 卡改名為 Foreground agent（中文前景 agent）；mockup 審查另指出主 session／主對話、workflow／Workflow 兩種寫法。花費分類本身照舊：只有非同步派出的 agent 算背景，其餘算前景。
要變成：字串表裡花費卡的四個名字改成主對話、前景 agent、背景 agent、Workflow，英文 Main session、Foreground agent、Background agent、Workflow。
完成條件：tests/pane-lang.test.js 新增的叫法測試通過，三種語言的花費卡名字都不含 subagent。"
```

2. Write the failing tests. In `tests/pane-lang.test.js`, change line 54 from `assert.equal(say('both', 'spend.main'), '主 session');` to:

```js
    assert.equal(say('both', 'spend.main'), '主對話');
```

and at the end of `tests/pane-lang.test.js` add:

```js
test('the spend cards and the main row share one naming, and Open station reads 開啟中… while it opens', async () => {
    const { say } = await load();
    const keys = ['main', 'foreground', 'background', 'workflow'];
    assert.equal(say('zh', 'spend.main'), say('zh', 'status.main'));
    assert.deepEqual(keys.map((k) => say('zh', 'spend.' + k)), ['主對話', '前景 agent', '背景 agent', 'Workflow']);
    assert.deepEqual(keys.map((k) => say('en', 'spend.' + k)), ['Main session', 'Foreground agent', 'Background agent', 'Workflow']);
    for (const lang of ['zh', 'en', 'both']) for (const k of keys) assert.doesNotMatch(say(lang, 'spend.' + k), /subagent/i, lang + ' ' + k);
    assert.equal(say('zh', 'foot.opening'), '開啟中…');
    assert.equal(say('en', 'foot.opening'), 'Opening…');
    assert.equal(say('both', 'foot.opening'), '開啟中…');
    for (const tab of ['agents', 'tasks', 'away', 'notes', 'todo']) assert.ok(say('en', 'view.' + tab).length > 0, tab);
});
```

In `tests/pane-status.test.js`, after the test `'the main row is cut at the model name first: ...'` (ends at :832), add:

```js
test('opening: the station button reads 開啟中… and keeps its press and page, in the foot and in the no-task view; absent or false it reads 開啟 station', async () => {
    const m = await load();
    const url = 'http://127.0.0.1:28888/';
    const seg = (rows) => rows.flatMap((r) => r.segs).find((s) => s.press === 'station');
    assert.equal(seg(status(m, { station: url, opening: true })).text, '開啟中…');
    assert.equal(seg(status(m, { station: url, opening: true })).to, '#/s/' + ID);
    assert.equal(seg(status(m, { station: url, opening: true, lang: 'en' })).text, 'Opening…');
    assert.equal(seg(status(m, { station: url, opening: false })).text, '開啟 station');
    assert.equal(seg(status(m, { station: url })).text, '開啟 station');
    assert.equal(seg(status(m, { entry: null, station: url, opening: true })).text, '開啟中…');
});

test('a tab with nothing of its own draws grey lines saying what fills it; Away with an away block, the overview and the terminal draw none', async () => {
    const m = await load();
    const view = (over) => text(status(m, over), 'view');
    const away = view({ tab: 'away' });
    assert.ok(away.length >= 1 && away.join('').includes('離開'), away.join('|'));
    assert.deepEqual(view({ tab: 'away', entry: tabAway }), []);
    assert.deepEqual(view({ tab: 'overview' }), []);
    // The entry has two notes, so the notes tab has its own block.
    assert.deepEqual(view({ tab: 'notes' }), []);
    assert.ok(view({ tab: 'notes', entry: { ...entry, notes: [] } }).length >= 1);
    assert.ok(view({ tab: 'tasks' }).length >= 1);
    assert.ok(view({ tab: 'agents', lang: 'en' })[0].startsWith('▌No agents'));
    assert.deepEqual(view({}), []);
    for (const r of drawn(status(m, { tab: 'away' }), 'view')) {
        assert.ok(m.width(line(r)) <= 41, line(r));
        assert.equal(r.segs[1].color, SECOND);
    }
});
```

3. Run both files and watch the new tests fail (`主 session` vs `主對話`, `foot.opening` undefined, no `view` rows):

```sh
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/pane-lang.test.js tests/pane-status.test.js
```

4. Write the strings. In `hooks/pane-lang.ts`, in `ZH`, replace lines 40-43 (`'spend.main'` through `'spend.workflow'`) with:

```ts
  'spend.main': '主對話',
  'spend.foreground': '前景 agent',
  'spend.background': '背景 agent',
  'spend.workflow': 'Workflow',
```

In `hooks/pane-lang.ts`, in `ZH`, after `'status.noRoom': ' · 列數不夠',` (:66), add:

```ts
  // hooks/pane-status.ts statusRows: a tab with nothing of its own to list says what fills it
  'view.agents': '目前沒有代理或背景終端。派出代理或開背景指令後，這裡會列出來。',
  'view.tasks': '還沒有計畫步驟。plan 站寫好計畫後，這裡列出每一步和誰在做。',
  'view.away': '目前沒有離開紀錄。說一句「我要離開」，這裡就會列出離開多久、代答了哪幾站。',
  'view.notes': '這個任務還沒有筆記。',
  'view.todo': '沒有待辦，或 station 未啟動。',
```

In `hooks/pane-lang.ts`, in `ZH`, after `'foot.lang': '換語言：中→EN',` (:92), add:

```ts
  // hooks/pane.ts: Open station pressed, the browser not open yet (at most 5 s)
  'foot.opening': '開啟中…',
```

In `hooks/pane-lang.ts`, in `EN`, change `'spend.foreground': 'Subagent',` (:133) to `'spend.foreground': 'Foreground agent',`, and after `'status.noRoom': ' · out of rows',` (:157) add:

```ts
    'view.agents': 'No agents or background shells yet. They are listed here once one is sent or started.',
    'view.tasks': 'No plan steps yet. Once the plan stage writes a plan, each step and who works on it is listed here.',
    'view.away': 'No time away yet. Say you are leaving, and this lists how long you were away and which gates were answered for you.',
    'view.notes': 'This task has no notes yet.',
    'view.todo': 'No TODO entries, or the station is not running.',
```

In `hooks/pane-lang.ts`, in `EN`, after `'foot.lang': 'Lang: EN→雙語',` (:182) add:

```ts
    'foot.opening': 'Opening…',
```

5. Write the status side. In `hooks/pane-status.ts`, in `StatusInput`, after the `tab?: Tab` line (:71), add:

```ts
  // Open station was pressed and the browser has not opened yet (hooks/pane.ts, at most 5 s): the station's button
  // reads foot.opening, on the terminal's Button and the Desktop foot alike. Absent or false is foot.station.
  opening?: boolean
```

In `hooks/pane-status.ts`, replace the first two lines of `stationRows` (:370-371) with:

```ts
function stationRows(url: string | null | undefined, inner: number, id: string, lang?: Lang, opening = false): Row[] {
  const station: Seg = { text: say(lang, opening ? 'foot.opening' : 'foot.station'), press: 'station', to: `#/s/${encodeURIComponent(id)}` }
```

In `statusRows`, change the no-task call (:515) from `...stationRows(input.station, cols, id, lang).map(` to `...stationRows(input.station, cols, id, lang, !!input.opening).map(`, and in the foot (:566) change `...stationRows(input.station, inner, id, lang)])` to `...stationRows(input.station, inner, id, lang, !!input.opening)])`.

In `hooks/pane-status.ts` `statusRows`, inside `if (tab) {`, right after `blocks.push(...kept)` (:550), add:

```ts
    // A tab with nothing of its own says what fills it, so a press on it shows it changed. Away's own is the away block.
    const own = tab === 'away' ? ['away'] : VIEW[tab]
    if (tab !== 'overview' && !kept.some((block) => own.includes(block[0].block))) {
      blocks.push(wrap(say(lang, `view.${tab}` as Word), inner).map((t) => row('view', dim(t))))
    }
```

6. Run the two files again and watch them pass; then run `tests/pane-svg.test.js` and `tests/pane.test.js` the same way (the spend alt at `tests/pane-svg.test.js:828` stays `Main session`) and note any `tests/pane.test.js` failure without editing it.

7. Commit with the entry, then close it:

```sh
git add hooks/pane-lang.ts hooks/pane-status.ts tests/pane-lang.test.js tests/pane-status.test.js docs/90-agent/todo/pane-23.md
git commit -m "feat: Pane 叫法統一為主對話／前景 agent／Workflow，加開啟中與空 tab 文字 (pane-23)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
node scripts/todo.js done pane-23 --sha "$(git rev-parse --short HEAD)"
git add docs/90-agent/todo/pane-23.md
git commit -m "docs: todo pane-23 done" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: 路線圓盤不論 route 列在區塊哪裡都畫出，主對話列留在下面

TODO pane-22（Pane 圓盤｜Desktop 沒畫出）在這個 task 開、修、關。原因：`hooks/pane-status.ts:521` 把 `mainRow` 接在 task 區塊最後，而 `hooks/pane-svg.ts:930-934` 只從區塊尾端往上找 route 列，最後一列是主對話列，於是 `from` 停在 `rest.length`，`draw()` 收到空陣列（`:877`），不畫 Svg。

**Files:**
- Modify: `hooks/pane-svg.ts` — `paneParts` 的 task 分支（:929-936）：route 列跟著 route 摺疊標頭找，圓盤取代它們，之後的列（主對話列）接在圓盤下
- Modify: `docs/90-agent/todo/pane-22.md` — 新開，修完關掉
- Read: `hooks/pane-status.ts` — `statusRows`、`mainRow`（:229-240）產出的 task 區塊列，測試用它組輸入
- Test: `tests/pane-svg.test.js`

**Interfaces:**
- Consumes: `statusRows(input: StatusInput): Row[]`（`hooks/pane-status.ts:507`，Task 1 之後的樣子），`StatusInput.main: { model: string | null; effort: string | null; spend: Spend | null }`（:69）
- Produces: none — `paneParts` 的簽名不變；行為上 task 區塊的 route 列不論後面跟什麼都變成一張 route Svg

**Flows:** F1

**Dispatch:** implementer, opus, high — class architectural: dispatchFor floor opus, effort high (lib/profile.js:461)

1. 開 TODO 條目（在建置用的 checkout 根目錄）：

```sh
node scripts/todo.js new --id pane-22 --label pane --state ready --link hooks/pane-svg.ts \
  --title "Pane 圓盤｜Desktop 沒畫出" \
  --description "現在：Desktop 的 Pane 在任務區塊最後有主對話那一列時，路線雙環圓盤整個不畫，只剩一行行站名文字。 缺什麼：找路線列時要跟著路線的摺疊標頭走，不論它在區塊哪個位置，圓盤取代那幾列，主對話列留在圓盤下方。 不補會怎樣：使用者在 Desktop 一直看不到 11-15 做好的路線圓盤，以為圓盤功能壞了或從沒上線。" \
  --body "來源：task-20261115T061851 的 survey。11-14 加入的主對話列接在任務區塊最後，而 Pane 的畫法只從區塊尾端往上找路線列，最後一列不是路線列就一列都找不到，所以 Desktop 從沒畫出圓盤；Pane 畫法的測試都沒給主對話資料，所以沒抓到。
要變成：路線列跟著路線的摺疊標頭找，前面的列照留，圓盤取代路線列，後面的主對話列接在圓盤下；補一條帶主對話列的測試。
完成條件：tests/pane-svg.test.js 新增的「帶主對話列仍畫出路線圓盤」那條修前失敗、修後通過，整個 pane-svg 測試檔通過。"
```

2. Write the failing test. In `tests/pane-svg.test.js`, after the test `'paneParts passes input.lang to the route graph: en draws no Chinese, zh and unset do'` (ends at :599), add:

```js
test('paneParts draws the route ring when the main row closes the task block, and keeps the main row as rows under it', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const main = { model: 'opus 5.5', effort: 'medium', spend: { peak: 78000, usd: 0.5, written: 1000 } };
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, main };
    const rows = statusRows(input);
    // hooks/pane-status.ts puts the main row last in the task block, under the route rows.
    const task = rows.filter((r) => r.block === 'task' && r.segs.length);
    assert.match(task[task.length - 1].segs.map((s) => s.text).join(''), /主對話 · opus 5\.5/);
    for (const client of [false, true]) {
        const parts = paneParts(input, rows, { client });
        const at = parts.findIndex((p) => 'source' in p && p.alt.startsWith('survey'));
        assert.ok(at >= 0, `client ${client}: no route ring`);
        assert.equal(parts[at].alt, 'survey › design › plan › build › verify\nland');
        // The ring keeps its still scan line for reduced motion.
        assert.match(parts[at].source, /<g class="ro-still" display="none">/);
        const next = parts[at + 1];
        assert.ok(next && 'rows' in next, `client ${client}: nothing under the ring`);
        assert.match(next.rows[0].segs.map((s) => s.text).join(''), /主對話 · opus 5\.5/);
    }
});
```

3. Run it and watch it fail with `client false: no route ring`:

```sh
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/pane-svg.test.js
```

4. Write the fix. In `hooks/pane-svg.ts`, in `paneParts`, replace the task branch (lines 929-936, from `if (name === 'task') {` through `draw(routeSvg(entry, now, cols, lang), rest.slice(from))`) with:

```ts
    if (name === 'task') {
      // The route rows sit right under the route's fold head, wherever that head is in the block: the main row
      // (hooks/pane-status.ts mainRow) comes after them. Each holds only station names and ` › `.
      const route = list(entry.route)
      const isRoute = (r: Row): boolean => r.segs.length > 1 && r.segs.slice(1).every((seg) => route.includes(seg.text) || seg.text === ' › ')
      const top = rest.findIndex((r) => r.segs[1]?.press === 'fold' && r.segs[1]?.fold === 'route')
      let from = top + 1
      let to = from
      if (top >= 0) {
        while (to < rest.length && isRoute(rest[to])) to++
      } else {
        // Rows with no route head, as a caller may hand them: the last run of route rows in the block.
        to = rest.length
        while (to > 0 && !isRoute(rest[to - 1])) to--
        from = to
        while (from > 0 && isRoute(rest[from - 1])) from--
      }
      for (const r of rest.slice(0, from)) if (!head(r, false)) keep([r])
      draw(routeSvg(entry, now, cols, lang), rest.slice(from, to))
      for (const r of rest.slice(to)) if (!head(r, false)) keep([r])
```

The `} else if (name === 'clash')` line after it stays as it is. Also in the comment above `paneParts` (:861), change `The route rows and the clash become one Svg each` to `The route rows, wherever they sit in the task block, and the clash become one Svg each`.

5. Run the same command and watch the whole file pass, the tests at :572 (`a task titled like a station`) and :585 (`passes input.lang`) included. Then run `tests/pane.test.js` the same way and note any failure without editing it.

6. Commit the fix with the entry:

```sh
git add hooks/pane-svg.ts tests/pane-svg.test.js docs/90-agent/todo/pane-22.md
git commit -m "fix: Pane 路線圓盤在主對話列之上也畫出 (pane-22)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

7. Close the entry with that commit and commit the closed entry:

```sh
node scripts/todo.js done pane-22 --sha "$(git rev-parse --short HEAD)"
git add docs/90-agent/todo/pane-22.md
git commit -m "docs: todo pane-22 done" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 3: 四種狀態照 mockup A 畫進 tab、計數卡、摺疊標頭與 foot

TODO pane-24（Pane 按鈕｜四種狀態沒畫）在這個 task 開、修、關。樣子照 mockup A（`.fankeel/build/2026-11-15-pane-states/mockup-a.html:66-140` 的 `.tab`／`.card`／`.head`／`.lang`／`.station` 規則），加三張共同的審查修正：外框 ≥3:1、灰字 ≥4.5:1、選中的 tab 改成外框加底線（只有 Open station 是實心）、Spend 標頭總額與卡片同一個四捨五入。Svg 是靜態重畫，滑過／按下由 B 組換一個 `Mark` 重畫，所以沒有新的動畫；掃描線在減少動態時停住已由 `MOTION`（`hooks/pane-svg.ts:427-428`、`:523`）做到，Task 2 的測試再鎖一次。

**Files:**
- Modify: `hooks/pane-svg.ts` — `Mark`、`stateOf` 與狀態顏色；`svgDoc` 帶淺色主題的 `<style>`；`headSvg`、`cardsSvg`、`footSvg`、`tabsSvg` 畫四種狀態；`spendSvg` 標頭總額與空（沒有資料）卡的虛線框；`paneParts` 接 `more.mark` 與 `input.opening`
- Modify: `docs/90-agent/todo/pane-24.md` — 新開，修完關掉
- Read: `hooks/pane-status.ts` — `StatusInput.opening` 與 `statusRows` 的 station 段文字（Task 1）
- Read: `hooks/pane-band.ts` — `WHERE`、`INK` 的值（:53、:55）
- Read: `.fankeel/build/2026-11-15-pane-states/mockup-a.html` — 核准的四種狀態
- Test: `tests/pane-svg.test.js`

**Interfaces:**
- Consumes: `StatusInput.opening?: boolean` 與 `say(lang, 'foot.opening')` from Task 1；`statusRows(input)` 在 `opening` 為 true 時 station 段文字是 `開啟中…`
- Produces: `export type Mark = { hover: { id: string; at: number } | null; down: { id: string; at: number } | null }`（`id` 是 hit 層 id：`'tabs'`、`'cards'`、`'foot'`、`` `fold-${fold}` ``；`at` 是該層 `hits` 的索引）；`paneParts(input: StatusInput, rows: Row[], more: { client?: boolean; spend?: SpendCats | null; mark?: Mark } = {}): Part[]`；`tabsSvg(active: Tab, cols: number, lang?: Lang, mark?: Mark): { source: string; alt: string; rows: number; hits: Hit[] }`。`mark` 缺省時沒有任何滑過或按下樣式；hit 的座標不因狀態改變（只有 foot 的寬度隨 `開啟中…` 的字寬變）

**Flows:** F2, F3, F4, F5

**Dispatch:** implementer, opus, high — class architectural: dispatchFor floor opus, effort high (lib/profile.js:461)

1. 開 TODO 條目：

```sh
node scripts/todo.js new --id pane-24 --label pane --state ready --link hooks/pane-svg.ts \
  --title "Pane 按鈕｜四種狀態沒畫" \
  --description "現在：Pane 上的 tab、計數卡、摺疊標頭和兩顆按鈕只有一種樣子，滑過沒反應，按下看不出壓下，選中的 tab 和 Open station 都是實心灰底，外框和灰字在深淺底對比不夠。 缺什麼：照使用者挑定的 mockup A 畫出平常、滑過、按下、按完四種樣子，只留 Open station 一個實心按鈕，外框至少 3:1、灰字至少 4.5:1。 不補會怎樣：使用者按了不確定有沒有按到，分不清哪顆是主要按鈕，視力較弱的人看不清外框和灰字。" \
  --body "來源：task-20261115T061851 的 design，使用者在盲測裡挑了 mockup A；三張共同的審查問題寫在 .fankeel/build/task-20261115T061851/mockup-review.md。開啟中的文字與空 tab 的文字在同一輪的 pane-23 那個 commit 已進字串表與文字列。
要變成：Pane 的 Svg 依呼叫端傳來的游標與按下位置畫出狀態；選中的 tab 用外框加底線；外框改用 #7a7a7a；淺色主題時灰字轉深；花費標頭的總額等於卡片金額相加。
完成條件：tests/pane-svg.test.js 新增的四種狀態、對比與花費總額測試通過，整個 pane-svg 測試檔通過；Desktop 實機滑過與按下由 verify 親手看。"
```

2. Write the failing tests. In `tests/pane-svg.test.js`, replace the whole test `'tabsSvg marks the active pill in the band palette, labels all six tabs in each language and stays under SVG_MAX'` (:778-797) with:

```js
test('tabsSvg: the active pill is an outline with an underline and lit bold words, never filled; the five others a LINE outline; six labels in each language, under SVG_MAX', async () => {
    const { tabsSvg, SVG_MAX } = await load('pane-svg');
    const { WHERE } = await load('pane-band');
    const zh = tabsSvg('agents', 41);
    assert.equal(zh.rows, 3);
    assert.ok(!/#d97757|#3a3a3a/.test(zh.source));
    // Open station is the Pane's one solid button: no pill is filled, and no border is the 2.2:1 DIM.
    assert.equal(zh.source.split(`rx="3" fill="${WHERE}"/>`).length - 1, 0);
    assert.ok(!zh.source.includes('stroke="#585858"'));
    assert.equal(zh.source.split('fill-opacity="0" stroke="#7a7a7a" stroke-width="1"/>').length - 1, 5);
    assert.equal(zh.source.split(`fill-opacity="0.12" stroke="${WHERE}" stroke-width="1.5"/>`).length - 1, 1);
    assert.equal(zh.source.split(`height="2" rx="1" fill="${WHERE}"/>`).length - 1, 1);
    assert.ok(zh.source.includes('fill="#e4e4e4" font-weight="700">代理<'));
    assert.ok(zh.source.length < SVG_MAX);
    assert.ok(zh.source.includes('height="48"'));
    for (const word of ['總覽', '代理', '任務', '離開', '筆記', 'TODO']) assert.ok(zh.source.includes('>' + word + '<'), word);
    assert.match(zh.alt, /^總覽 \/ ▸代理 \/ 任務/);
    assert.ok(tabsSvg('overview', 41, 'en').source.includes('>Overview<'));
    const both = tabsSvg('agents', 41, 'both');
    assert.ok(both.source.includes('>代理(Agents)<'));
    assert.equal(both.rows, 5);
    assert.ok(both.source.includes('height="80"'));
});

test('tabsSvg draws the pill a mark names: under the pointer tinted 0.2 and 1px up, held down tinted 0.5 with a lit border and 1px down; another layer\'s mark, or none, changes nothing', async () => {
    const { tabsSvg } = await load('pane-svg');
    const plain = tabsSvg('agents', 41).source;
    const at = (hover, down) => tabsSvg('agents', 41, 'zh', { hover, down }).source;
    // Pill 0 (總覽) rests at x 3, y 8: its outline is drawn half a pixel in.
    assert.match(plain, /<rect x="3.5" y="8.5" [^>]*fill-opacity="0" stroke="#7a7a7a" stroke-width="1"\/>/);
    const hov = at({ id: 'tabs', at: 0 }, null);
    assert.match(hov, /<rect x="3.5" y="7.5" [^>]*fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1"\/>/);
    assert.ok(hov.includes('fill="#e4e4e4">總覽<'));
    assert.match(at({ id: 'tabs', at: 0 }, { id: 'tabs', at: 0 }), /<rect x="3.5" y="9.5" [^>]*fill-opacity="0.5" stroke="#e4e4e4" stroke-width="1"\/>/);
    assert.equal(at({ id: 'cards', at: 0 }, { id: 'foot', at: 0 }), plain);
    assert.equal(tabsSvg('agents', 41, undefined, undefined).source, plain);
    assert.deepEqual(tabsSvg('agents', 41, 'zh', { hover: { id: 'tabs', at: 2 }, down: null }).hits, tabsSvg('agents', 41).hits);
    // The selected pill under the pointer keeps its 1.5px border and its underline.
    const onHover = at({ id: 'tabs', at: 1 }, null);
    assert.match(onHover, /fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1.5"\/>/);
    assert.equal(onHover.split('height="2" rx="1" fill="#8a8a8a"/>').length - 1, 1);
});

test('a count card rests tinted with a LINE border, apart from the borderless spend cards; the mark lights it under the pointer and darkens it held down', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, tab: 'overview' };
    const cards = (mark) => paneParts(input, statusRows(input), { client: true, mark }).find((p) => p.id === 'cards');
    const rest = cards();
    assert.ok(rest, 'no cards');
    assert.match(rest.source, /rx="3" fill="#8a8a8a" fill-opacity="0.12" stroke="#7a7a7a" stroke-width="1"\/>/);
    const hov = cards({ hover: { id: 'cards', at: 0 }, down: null });
    assert.match(hov.source, /fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1"\/>/);
    assert.match(cards({ hover: null, down: { id: 'cards', at: 0 } }).source, /fill-opacity="0.5" stroke="#e4e4e4" stroke-width="1"\/>/);
    assert.deepEqual(hov.hits, rest.hits);
});

test('a fold head under the pointer is tinted across its row with lit words, held down darker with its chevron 1px lower; another head\'s mark changes nothing', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    const route = (mark) => paneParts(input, statusRows(input), { client: true, mark }).find((p) => p.id === 'fold-route').source;
    const rest = route();
    assert.ok(!rest.includes('fill-opacity'));
    const hov = route({ hover: { id: 'fold-route', at: 0 }, down: null });
    assert.match(hov, /<rect x="0" y="2" width="328" height="28" rx="3" fill="#8a8a8a" fill-opacity="0.2"\/>/);
    assert.match(hov, /<polyline points="12,14 16,18 20,14" fill="none" stroke="#e4e4e4"/);
    const down = route({ hover: null, down: { id: 'fold-route', at: 0 } });
    assert.match(down, /fill-opacity="0.5"\/>/);
    assert.match(down, /<polyline points="12,15 16,19 20,15"/);
    assert.equal(route({ hover: { id: 'fold-task', at: 0 }, down: null }), rest);
});

test('the foot: Open station is the one solid fill, brighter under the pointer and darker held down; opening it reads 開啟中…, darker, no arrow, no hover; the language button is a LINE outline', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, station: 'http://127.0.0.1:28888/' };
    const foot = (over, mark) => {
        const input = Object.assign({}, base, over);
        return paneParts(input, statusRows(input), { client: true, mark }).find((p) => p.id === 'foot');
    };
    const rest = foot({});
    assert.match(rest.source, /<rect class="solid" x="8" y="2" [^>]*fill="#8a8a8a"\/>/);
    assert.match(rest.source, /fill-opacity="0" stroke="#7a7a7a" stroke-width="1"\/>/);
    assert.ok(!rest.source.includes('stroke="#585858"'));
    assert.ok(rest.source.includes('<path d="M7 7h10v10"/>'));
    assert.match(foot({}, { hover: { id: 'foot', at: 0 }, down: null }).source, /<rect class="solid" x="8" y="1" [^>]*fill="#a8a8a8"\/>/);
    assert.match(foot({}, { hover: null, down: { id: 'foot', at: 0 } }).source, /<rect class="solid" x="8" y="3" [^>]*fill="#767676"\/>/);
    const open = foot({ opening: true }, { hover: { id: 'foot', at: 0 }, down: null });
    assert.ok(words(open.source).includes('開啟中…'));
    assert.match(open.source, /<rect class="solid" x="8" y="2" [^>]*fill="#767676"\/>/);
    assert.ok(!open.source.includes('<path d="M7 7h10v10"/>'), 'the arrow stays while opening');
    assert.match(foot({}, { hover: { id: 'foot', at: 1 }, down: null }).source, /fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1"\/>/);
});

// WCAG 2 relative luminance and contrast of two #rrggbb colours.
const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (hi + 0.05) / (lo + 0.05);
};

test('borders are 3:1 and grey words 4.5:1 on the dark and the light Pane ground, the light ground through each Svg\'s own colour-scheme style', async () => {
    const { tabsSvg, routeSvg, bandRow1Svg, spendSvg } = await load('pane-svg');
    const DARK = '#1f1e1d';
    const LIGHT = '#faf9f5';
    for (const ground of [DARK, LIGHT]) assert.ok(contrast('#7a7a7a', ground) >= 3, 'LINE on ' + ground);
    assert.ok(contrast('#8a8a8a', DARK) >= 4.5);
    assert.ok(contrast('#616161', LIGHT) >= 4.5);
    assert.ok(contrast('#e4e4e4', DARK) >= 4.5 && contrast('#1f1e1d', LIGHT) >= 4.5);
    // Open station's black words on each of its three fills.
    for (const fill of ['#8a8a8a', '#a8a8a8', '#767676']) assert.ok(contrast('#000000', fill) >= 4.5, fill);
    const THEME = '@media (prefers-color-scheme: light) { [fill="#8a8a8a"]:not(.solid) { fill: #616161; }';
    for (const s of [tabsSvg('overview', 41).source, routeSvg(entry, NOW, 41), bandRow1Svg(bandInput())]) assert.ok(s.includes(THEME));
    // The empty ("No data") spend card: a LINE dashed border, and its #878787 words 4.63:1 on dark, 3.41:1 on light,
    // so the style darkens them to #616161 (5.88:1) there.
    const empty = spendSvg({ main: { usd: 0.5, share: 100, reports: 0 }, foreground: null, background: null, workflow: null, total: 0.5 }, 41).source;
    assert.match(empty, /fill="none" stroke="#7a7a7a" stroke-width="1" stroke-dasharray="3 3"\/>/);
    assert.ok(!empty.includes('#585858'), 'the empty card keeps a DIM border or icon');
    assert.match(empty, /fill="#878787" font-size="20" font-weight="700">/);
    assert.ok(contrast('#878787', DARK) >= 4.5);
    assert.ok(contrast('#878787', LIGHT) < 4.5);
    assert.ok(empty.includes('[fill="#878787"] { fill: #616161; }'));
});

test('the spend head adds up the cards as drawn: $0.50 and $0.33 head $0.83, not the unrounded total\'s $0.84', async () => {
    const { spendSvg } = await load('pane-svg');
    const cats = { main: { usd: 0.504, share: 60, reports: 0 }, foreground: null, background: { usd: 0.334, share: 40, reports: 0 }, workflow: null, total: 0.838 };
    const s = spendSvg(cats, 41);
    assert.ok(words(s.source).includes('$0.50') && words(s.source).includes('$0.33'));
    assert.equal(s.head, '已知 $0.83');
    assert.match(s.alt, /^花費 已知 \$0\.83：/);
});
```

3. Run the file and watch the new tests fail (solid active pill, `#585858` borders on the pills, the language button and the empty spend card, no `#878787` light rule, `Mark` ignored, head `$0.84`):

```sh
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/pane-svg.test.js
```

4. Write the state vocabulary. In `hooks/pane-svg.ts`, after the `record` line (:29), add:

```ts
// The Pane's pressable targets in four states (.fankeel/build/2026-11-15-pane-states/mockup-a.html, the approved look):
// at rest, under the pointer, held down, and selected. LINE is a target's border: 3.9:1 on the dark Pane ground
// #1f1e1d and 4.1:1 on the light #faf9f5, where DIM was 2.2:1. LIT is the words and border of a target under the
// pointer or held down. Open station, the one filled button, is WHERE_HI under the pointer and WHERE_LO held down or opening.
const LINE = '#7a7a7a'
const LIT = '#e4e4e4'
const WHERE_HI = '#a8a8a8'
const WHERE_LO = '#767676'
// An Svg is drawn as an image and cannot read the theme's colours, but its own <style> sees the colour scheme: on a
// light ground the grey words darken to #616161 (5.9:1) and the lit ones to near-black. `.solid` is Open station's fill, kept.
// TODO (#878787, an empty spend card's words) is 4.6:1 on the dark ground but 3.4:1 on the light, so it darkens too.
const THEME = `<style>@media (prefers-color-scheme: light) { [fill="${WHERE}"]:not(.solid) { fill: #616161; } [stroke="${WHERE}"] { stroke: #616161; } [fill="${TODO}"] { fill: #616161; } [fill="${LIT}"] { fill: #1f1e1d; } [stroke="${LIT}"] { stroke: #1f1e1d; } }</style>`

// The target the pointer is over and the one held down, each as its hit layer's id ('tabs', 'cards', 'foot',
// `fold-${fold}`) and its index in that layer's hits (hooks/pane-tabs.ts reports them, hooks/pane.ts keeps them).
export type Mark = { hover: { id: string; at: number } | null; down: { id: string; at: number } | null }
type State = 'hover' | 'down' | null
// Held down wins over under the pointer: the press is what the user is doing.
const stateOf = (mark: Mark | undefined, id: string, at: number): State =>
  mark?.down && mark.down.id === id && mark.down.at === at ? 'down' : mark?.hover && mark.hover.id === id && mark.hover.at === at ? 'hover' : null
// A target's tint over WHERE: `rest` at rest, 0.2 under the pointer, 0.5 held down; its border `rest`, then WHERE, then LIT.
const tintOf = (state: State, rest: number): number => (state === 'down' ? 0.5 : state === 'hover' ? 0.2 : rest)
const edgeOf = (state: State, rest: string): string => (state === 'down' ? LIT : state === 'hover' ? WHERE : rest)
// Under the pointer a button rides 1px higher, held down 1px lower.
const lift = (state: State): number => (state === 'hover' ? -1 : state === 'down' ? 1 : 0)
```

In `hooks/pane-svg.ts`, replace `svgDoc` (:53-55) with:

```ts
function svgDoc(w: number, h: number, body: string, extra = ''): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${r1(w)}" height="${r1(h)}" viewBox="0 0 ${r1(w)} ${r1(h)}" font-family="${FONT}" font-size="12"${extra}>${THEME}${body}</svg>`
}
```

5. Write the head. In `hooks/pane-svg.ts`, replace `headSvg` (:365-385) with:

```ts
// Under the pointer or held down the whole row is the target: a tint across it, the words and chevron LIT, and held
// down the chevron 1px lower. `state` is only ever set on a fold head, the one head with a hit layer.
function headSvg(o: Head, cols: number, state: State = null): string {
  const W = paneW(cols)
  let b = state ? `<rect x="0" y="2" width="${W}" height="28" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}"/>` : ''
  const ink = state ? LIT : o.ink
  const dy = state === 'down' ? 1 : 0
  if (o.rail) b += `<rect x="0" y="6" width="3" height="20" fill="${o.rail}"/>`
  if (o.folded !== null) b += `<polyline points="${o.folded ? `14,${12 + dy} 18,${16 + dy} 14,${20 + dy}` : `12,${14 + dy} 16,${18 + dy} 20,${14 + dy}`}" fill="none" stroke="${ink}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`
  let x = o.folded === null ? 10 : 28
  if (o.flag) {
    b += `<text x="${x}" y="20.5" fill="${ink}" font-size="13" font-weight="700">⚑</text>`
    x += 16
  }
  const cw = o.count ? px(o.count) : 0
  const t = fitPx(o.label, (W - 4 - cw - (o.count ? 24 : 0) - x) * (12 / 13))
  b += `<text x="${r1(x)}" y="20.5" fill="${ink}" font-size="13" font-weight="700">${t !== o.label ? `<title>${esc(o.label)}</title>` : ''}${esc(t)}</text>`
  if (o.count) {
    const x1 = x + px(t, 13) + 8
    const x2 = W - 4 - cw - 8
    if (x2 - x1 > 8) b += `<line x1="${r1(x1)}" y1="16.5" x2="${r1(x2)}" y2="16.5" stroke="${TODO}" stroke-width="1" stroke-dasharray="1 3"/>`
    b += text(W - 4, 20, o.count, { fill: ink, anchor: 'end' })
  }
  return svgDoc(W, HEAD_H, b)
}
```

6. Write the cards. In `hooks/pane-svg.ts` `cardsSvg`, change the signature (:626) to:

```ts
function cardsSvg(cards: Card[], cols: number, lang?: Lang, mark?: Mark): { source: string; hits: Hit[] } | null {
```

rename the local legend type so it does not shadow the exported `Mark`: line 633 `type Mark = { c: string; ...` becomes `type Legend = { c: string; shape: 'ring' | 'dot' | 'sq'; t: string; iw: number }`, and in lines 637-638 `Mark[][]` and `Mark[]` become `Legend[][]` and `Legend[]`. 
Then in `hooks/pane-svg.ts` `cardsSvg`, replace the five drawing lines at the top of the card loop (:663-667: the tinted card `<rect>`, the two icons, the label and the `font-size="20"` count) with:

```ts
      // A card at rest is tinted with a LINE border, which a spend card (no press) has not; under the pointer it is lit
      // and its chevron moves 2px right, held down darker. Cards do not move: the first row starts at the Svg's top.
      const state = stateOf(mark, 'cards', hits.length)
      const ink = state ? LIT : WHERE
      b += `<rect x="${r1(x + 0.5)}" y="${y + 0.5}" width="${r1(c.cw - 1)}" height="${rh - 1}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0.12)}" stroke="${edgeOf(state, LINE)}" stroke-width="1"/>`
      b += icon(c.k, x + PADX, y + 7, ink)
      b += text(x + PADX + 20, y + 18, label, { fill: ink })
      b += icon('go', x + PADX + 20 + px(label) + 2 + (state === 'hover' ? 2 : 0), y + 8, ink, 12)
      b += `<text x="${r1(x + c.cw - PADX)}" y="${y + 22}" fill="${ink}" font-size="20" font-weight="700" text-anchor="end">${c.n}</text>`
```

7. Write the spend cards' border and the head's total. In `hooks/pane-svg.ts` `spendSvg`, the empty ("No data") card is drawn with the others' LINE border and icon, not the 2.2:1 DIM: replace line 755 (`const ink = ...`) with

```ts
      const ink = c.v ? SPEND_INK[c.k] : LINE
```

and in `hooks/pane-svg.ts` `spendSvg` line 758 with

```ts
        : `<rect x="${r1(x + 0.5)}" y="${y + 0.5}" width="${r1(half - 1)}" height="${rh - 1}" rx="3" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="3 3"/>`
```

The empty card's percentage and words at :748-:749 and :760 stay `TODO` (#878787): 4.63:1 on the dark ground #1f1e1d, and on the light #faf9f5, where it is 3.41:1, `THEME` turns `[fill="#878787"]` into #616161, 5.88:1. Then in `hooks/pane-svg.ts` `spendSvg`, replace the `const head = ...` line (:769) with:

```ts
  // The head's total is the cards' dollars added up as drawn, so $0.50 and $0.33 head $0.83, never the unrounded $0.84.
  const shown = known.reduce((n, [k]) => n + Math.round((cats[k] as SpendCat).usd * 100), 0) / 100
  const head = known.length < SPEND_KEYS.length ? say(lang, 'spend.known', { t: usd(shown) }) : usd(shown)
```

8. Write the foot. In `hooks/pane-svg.ts`, replace the comment above `footSvg` and `footSvg` itself (:773-803) with:

```ts
// The foot's buttons, two rows tall each: Open station filled — the Pane's one solid button — with a globe and an arrow,
// the language a LINE outline with its icon, on one row while they fit and one to a row when they do not. Under the
// pointer a button is lit and 1px higher, held down darker and 1px lower. While the station opens (`opening`) its
// button is the darker fill with a still bar along its foot in place of the arrow, and shows no hover or press. With no
// station up, its grey words stand where the station's button would be.
function footSvg(station: Seg | null, next: Seg | null, idle: string, cols: number, mark?: Mark, opening = false): { source: string; hits: Hit[] } {
  const W = paneW(cols)
  const H = 2 * ROW_PX
  const t13 = (x: number, y: number, t: string, fill: string): string => `<text x="${r1(x)}" y="${y}" fill="${fill}" font-size="13" font-weight="700">${esc(t)}</text>`
  let b = ''
  const hits: Hit[] = []
  let x = 8
  let y = 0
  if (station && station.to !== undefined) {
    const state = opening ? null : stateOf(mark, 'foot', hits.length)
    const dy = lift(state)
    const w = 8 + 14 + 6 + px(station.text, 13) + 6 + 12 + 8
    const fill = opening || state === 'down' ? WHERE_LO : state === 'hover' ? WHERE_HI : WHERE
    b += `<rect class="solid" x="${x}" y="${y + 2 + dy}" width="${r1(w)}" height="28" rx="3" fill="${fill}"/>` + icon('globe', x + 8, y + 9 + dy, INK) + t13(x + 28, y + 21 + dy, station.text, INK)
    b += opening ? `<rect x="${x + 4}" y="${y + 26}" width="${r1((w - 8) * 0.4)}" height="2" fill="${INK}" opacity="0.6"/>` : icon('arrow', x + w - 20, y + 10 + dy, INK, 12)
    hits.push({ x, y: y + 2, w, h: 28, act: { press: 'station', to: station.to }, name: `${station.text}（s）`, key: 's' })
    x += w + 8
  } else if (idle) {
    b += text(x, y + 20, idle)
    x += px(idle) + 12
  }
  if (next) {
    const w = 8 + 14 + 6 + px(next.text, 13) + 8
    if (x > 8 && x + w > W - 4) {
      x = 8
      y += H
    }
    const state = stateOf(mark, 'foot', hits.length)
    const dy = lift(state)
    const ink = state ? LIT : WHERE
    b += `<rect x="${r1(x + 0.5)}" y="${y + 2.5 + dy}" width="${r1(w - 1)}" height="27" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}" stroke="${edgeOf(state, LINE)}" stroke-width="1"/>` + icon('lang', x + 8, y + 9 + dy, ink) + t13(x + 28, y + 21 + dy, next.text, ink)
    hits.push({ x, y: y + 2, w, h: 28, act: { press: 'lang' }, name: `${next.text}（l）`, key: 'l' })
  }
  return { source: svgDoc(W, y + H, b), hits }
}
```

9. Write the tab bar. In `hooks/pane-svg.ts`, replace the comment above `tabsSvg` and `tabsSvg` itself (:833-849) with:

```ts
// The tab bar. A pill at rest is a LINE outline with grey words; the selected one a WHERE outline 1.5px wide, tinted
// 0.12, with a 2px underline and bold LIT words — never filled, so Open station stays the Pane's one solid button.
// Under the pointer a pill is tinted 0.2 with a WHERE border and LIT words, 1px higher; held down tinted 0.5 with a
// LIT border, 1px lower. Its hits are the pills where they rest.
export function tabsSvg(active: Tab, cols: number, lang?: Lang, mark?: Mark): { source: string; alt: string; rows: number; hits: Hit[] } {
  const { rows, pills } = tabPills(cols, lang)
  let body = ''
  const hits = TABS.map((name, i): Hit => {
    const on = name === active
    const state = stateOf(mark, 'tabs', i)
    const label = say(lang, `tab.${name}`)
    const p = pills[i]
    const y = p.y + lift(state)
    body += `<rect x="${r1(p.x + 0.5)}" y="${r1(y + 0.5)}" width="${r1(p.w - 1)}" height="${p.h - 1}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, on ? 0.12 : 0)}" stroke="${edgeOf(state, on ? WHERE : LINE)}" stroke-width="${on ? 1.5 : 1}"/>`
    if (on) body += `<rect x="${r1(p.x + 8)}" y="${y + p.h - 5}" width="${r1(p.w - 16)}" height="2" rx="1" fill="${WHERE}"/>`
    const ink = on || state ? LIT : WHERE
    const lx = p.x + p.w / 2 - (px(label) + 16) / 2
    body += icon(name, lx, y + p.h / 2 - 6, ink, 12)
    body += text(lx + 16, y + p.h / 2 + 4, label, { fill: ink, bold: on })
    return { ...p, act: { press: 'tab', tab: name }, name: label }
  })
  return { source: svgDoc(paneW(cols), rows * ROW_PX, body), alt: TABS.map((name) => `${name === active ? '▸' : ''}${say(lang, `tab.${name}`)}`).join(' / '), rows, hits }
}
```

10. Wire the mark through `paneParts`. In `hooks/pane-svg.ts`, change its signature (:866) to:

```ts
export function paneParts(input: StatusInput, rows: Row[], more: { client?: boolean; spend?: SpendCats | null; mark?: Mark } = {}): Part[] {
```

add one line to the comment above it (:865): `// more.mark (hooks/pane.ts) draws the target under the pointer and the one held down; absent, none is.`

In `hooks/pane-svg.ts` `paneParts`, in `head` (:888) change `draw(headSvg(hd, cols), [r], fold ? {` to:

```ts
    draw(headSvg(hd, cols, fold ? stateOf(more.mark, `fold-${fold}`, 0) : null), [r], fold ? { id: `fold-${fold}`, cells: HEAD_ROWS, hits: [{ x: 0, y: 0, w: paneW(cols), h: HEAD_H, act: { press: 'fold', fold }, name: altOf([r.segs]) }] } : {})
```

In `foot` (:898) change the `footSvg(...)` call's last argument `idle, cols)` to `idle, cols, more.mark, !!input.opening)`, and in the summary branch (:940) change `cardsSvg(cardsOf(input), cols, lang)` to `cardsSvg(cardsOf(input), cols, lang, more.mark)`.

11. Run `tests/pane-svg.test.js` and watch the whole file pass (the band tests at :39-:700 see one more `<style>` and no other change); then run `tests/pane.test.js` the same way and note any failure without editing it.

12. Commit with the entry, then close it:

```sh
git add hooks/pane-svg.ts tests/pane-svg.test.js docs/90-agent/todo/pane-24.md
git commit -m "feat: Pane 可按目標畫出平常、滑過、按下、按完四種狀態 (pane-24)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
node scripts/todo.js done pane-24 --sha "$(git rev-parse --short HEAD)"
git add docs/90-agent/todo/pane-24.md
git commit -m "docs: todo pane-24 done" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| 使用者盲測挑定的那張 mockup 定出 Pane 每個目標的四種狀態；build 照它改 SVG 與 Hit 層，不加設定。 | Task 3（SVG 畫法照 mockup A）；Hit 層那半屬 B 組 [2026-11-15-todo-sweep-b-pane-input.md](2026-11-15-todo-sweep-b-pane-input.md) |
| 三張共同的審查問題不論挑哪張都修：邊框對比 ≥3:1、灰字 ≥4.5:1、只有 Open station 一個實心按鈕（選中的 tab 改用外框或底線）、圓盤掃描線在減少動態時停住、叫法統一為「主對話／前景 agent／Workflow」、Spend 標頭總額與卡片同一個四捨五入。 | Task 3（對比：tab、計數卡、語言按鈕與空 Spend 卡的外框 `#7a7a7a`，空 Spend 卡的 `#878787` 字在淺色轉 `#616161`；單一實心、Spend 總額；掃描線停住沿用 `MOTION`）；Task 1（叫法）；Task 2（掃描線靜止版的斷言） |
| hover 由 Hit 層聽 `move`/`enter`/`leave` 記住游標所在目標再重畫；游標形狀不變（引擎沒有這個屬性）。 | B 組 [2026-11-15-todo-sweep-b-pane-input.md](2026-11-15-todo-sweep-b-pane-input.md)；本組 Task 3 提供重畫用的 `Mark` |
| 圓盤：paneParts 在 task 區塊任何位置找 route 列，圓盤取代它們，main 列留在圓盤下。 | Task 2 |
| Spend「Subagent」改為「前景 agent／Foreground agent」。 | Task 1 |
| 其餘七條照 survey 報告（survey.md 的 do now）各自修，plan 分組。 | C 組、D 組與索引的「不在任何組」段；不在本組 |
| proves it done: tests/pane-svg.test.js 新增「paneParts 帶 main 列仍畫出 route 圓盤」，現在失敗（沒有圓盤 part），修完通過 | Task 2 |
| proves it done: hover 測試：Hit 層收到 `move` 後重畫出的 SVG 帶 hover 樣式。 | Task 3（給 `Mark` 重畫出 hover 樣式）；收到 `move` 那半屬 B 組 |
| 表「Pane 每個可按目標的四種狀態」：六個 tab — 選中樣子；Away 空內容要有空狀態文字 | Task 3（選中樣子）；Task 1（Away 與其他空 tab 的文字） |
| 表：計數卡 — 跳到的 tab 選中 | Task 3（卡片四種狀態；跳到的 tab 用選中樣子） |
| 表：摺疊標頭 — 箭頭轉向（現況） | Task 3（滑過、按下）；按完沿用現況 |
| 表：語言按鈕 — 全部字換掉（現況） | Task 3（滑過、按下）；按完沿用現況 |
| 表：Open station — 「開啟中…」最多 5 秒 | Task 1（字串與 `StatusInput.opening`）；Task 3（foot 畫開啟中）；5 秒計時屬 B 組 |
