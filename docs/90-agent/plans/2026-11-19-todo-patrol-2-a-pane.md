---
status: design-intent
---

# TODO 全表盤點（第二輪）A 組 Pane Implementation Plan

**Goal:** Desktop Pane 拿掉 main 列（CLI 留著），遠端 chip 被拒時在畫面說原因，再由使用者在 Desktop 實機按 chip 三種狀態、點六個 tab，並記下結果。
**Architecture:** `StatusInput` 多一個 `desktop` 旗標，`statusRows` 見到它就不畫 `mainRow`，`hooks/pane.ts` 依 `e.surface` 填它；overview 的花費列照舊從 `input.main` 算主對話花費。`pressRemote` 在 `$.command.run` 被拒或不存在時，除了原本的 logOnce，每次按都 `$.ui.toast` 一句原因。最後一步是使用者親手做的 Desktop 實測。
**Tech Stack:** Node >= 22.13（`package.json` engines），`node:test`；hooks 是 Claude Code engine 的 TypeScript 模組（`import type ... from 'claude-code'`），測試以 `import()` 直接載入 `.ts`。
**Spec:** [../records/task-20261119T011018/survey.md](../records/task-20261119T011018/survey.md)
**Planned at:** 7242569bf

使用者在 survey 關卡的決定（index 標頭）：main 列只在 Desktop Pane 拿掉，CLI statusline 保留；遠端 chip 被拒時顯示原因；Desktop 實測按 chip 三種狀態（閒置/停下、跑 turn 中、卡在 AskUserQuestion），停下與 ask 也被拒時，後續把 chip 改成只顯示 Remote Control 是否已連線——那是 Task 3 的分支結果，這輪不寫程式。

## Global Constraints

- 版本 0.243.0（`package.json`），engines `node >=22.13`；這組不加任何相依套件。
- 測試指令：`npm test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`；dispatched implementer 只跑自己的測試檔（`node --test tests/<file>.test.js`），不跑整套。
- 測試檔是 CommonJS：首行 `'use strict';`、四格縮排、分號、`require('node:test')` 與 `node:assert/strict`；hooks 的 `.ts` 是兩格縮排、無分號、單引號。照檔案既有寫法。
- engine 規則（照抄自程式註解）：「Declared up here, not inside register: the engine refuses a module that hands $ to a closure.」（`hooks/pane.ts:978`）；「the engine refuses $ passed to an imported function」（`hooks/pane-lang.ts:320`）。所以 `$` 只在 `hooks/pane.ts` 頂層函式裡用，不傳進 pane-status 或 pane-lang。
- `hooks/pane.ts` 1213 行、`hooks/pane-status.ts` 854 行，都在 `READ_CAP`（1500）以下，整檔寫入。
- `StatusInput.remote` 的註解：「statusRows does not read it; only paneParts (pane-svg.ts) does」（`hooks/pane-status.ts:178`）——新加的 `desktop` 也只給 `statusRows` 用。
- `tests/pane-main-spend.test.js:44` 以正規式鎖住 `main: { model: seen.model, effort: seen.effort, spend: seen.main ?? null }` 這行，不可改寫它。
- `tests/pane-status.test.js:958` 鎖住終端（沒有 `desktop`）的 main 列是 `主對話 · opus 5.5 · medium`；CLI 保留 main 列，這條必須照舊通過。
- `hooks/pane-svg.ts`、`hooks/pane-lang.ts` 不在本組 owns，只讀。
- 中文直接寫進檔案，不用跳脫碼。

## Risks

- overview 花費列的「主對話 $x」也讀 `input.main`；若把 `main` 整個在 pane.ts 拿掉會連花費一起掉 — Task 1 — 只在 `statusRows` 的 task block 跳過 `mainRow`，並由測試斷言 desktop overview 的 spend 列仍有 `主對話 $2.50`。
- Desktop 非 overview 分頁上 main 列原本帶主對話的 ctx 與 $；拿掉後這兩個數字在那些分頁不再出現 — Task 1 — 這是使用者決定的範圍（整列拿掉）；花費分頁的 donut 與 overview 花費列仍有主對話花費。
- 原因畫在 chip 本身要改 `hooks/pane-svg.ts` 的 `askSvg`（`AskIn.remote` 加一態）與 `hooks/pane-lang.ts` 的字，兩檔都不歸本組 — Task 2 — 改用 `$.ui.toast`（`openStation` 已用同一路，`hooks/pane.ts:719`），字表放在 `hooks/pane.ts`；畫在 chip 上的做法記在 notes。
- 真正被拒的情境可能不只「跑 turn 中」 — Task 3 — 實測三態各記一次 debug log 的 `Remote Control not opened, <err>` 原文，依結果走分支。

## Task 1: Desktop Pane 不畫 main 列

**Files:**
- Modify: `hooks/pane-status.ts:177-762` — `StatusInput` 加 `desktop?: boolean`；`statusRows` 在 `input.desktop` 時不接 `mainRow`；`mainRow` 上方註解改寫
- Modify: `hooks/pane.ts:1137-1161` — `ui.render` 裡組 `input` 時加 `desktop: e.surface === 'desktop'`
- Test: `tests/pane-main-spend.test.js`
- Read: `hooks/pane-svg.ts` — `paneParts` 的 task 分支（約 1154 行）把 route 之後的列當文字列保留；main 列不在時那段是空的，不需改
- Read: `tests/pane-status.test.js` — 958 行終端 main 列的斷言要照舊通過

**Interfaces:**
- Consumes: none
- Produces: `StatusInput.desktop?: boolean` — true 時 `statusRows` 的 task block 沒有 main 列；absent/false 照舊

**Flows:** none

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡，照抄加跑測試。

1. Write the failing test. 在 `tests/pane-main-spend.test.js`，把最後一個 test（`hooks/pane.ts reads the main transcript ...`）整段換成下面兩個 test：

In `tests/pane-main-spend.test.js`, replace the last test with:

```js
test('pane-29: on Claude Desktop the task block has no main row; the terminal keeps it, and the overview spend row still counts the main session', async () => {
    const { statusRows } = await load('pane-status.ts');
    const spend = { peak: 214000, usd: 2.5, written: 1000000 };
    const main = { model: 'opus 5.5', effort: 'medium', spend };
    for (const tab of [undefined, 'overview', 'agents']) {
        const rows = statusRows({ ...base, main, tab, desktop: true }).filter((r) => r.block === 'task').map(text);
        assert.ok(!rows.some((r) => r.includes('主對話 ·')), String(tab) + '\n' + rows.join('\n'));
    }
    const cli = statusRows({ ...base, main }).filter((r) => r.block === 'task').map(text);
    assert.ok(cli.some((r) => r.includes('主對話 · opus 5.5 · medium')), cli.join('\n'));
    const cliFalse = statusRows({ ...base, main, desktop: false }).filter((r) => r.block === 'task').map(text);
    assert.ok(cliFalse.some((r) => r.includes('主對話 · opus 5.5 · medium')), cliFalse.join('\n'));
    const spendRows = statusRows({ ...base, main, tab: 'overview', desktop: true }).filter((r) => r.block === 'spend').map(text);
    assert.ok(spendRows.some((r) => r.includes('主對話 $2.50')), spendRows.join('\n'));
});

test('hooks/pane.ts reads the main transcript with the sidechain left out and hands the Pane its main row, and says when the surface is Desktop', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'hooks', 'pane.ts'), 'utf8');
    assert.match(src, /const text = String\(await \$\.fs\.read\(file\)\)\r?\n\s*const value: Main = \{ spend: agentSpend\(text, true\), calls: mainCalls\(text\) \}/);
    assert.match(src, /main: \{ model: seen\.model, effort: seen\.effort, spend: seen\.main \?\? null \}/);
    assert.match(src, /const MAIN_POLL_MS = 3000/);
    assert.match(src, /desktop: e\.surface === 'desktop',/);
});
```

2. Run it and watch it fail:

```
node --test tests/pane-main-spend.test.js
```

預期：`pane-29: ...` 在 `String(tab)` 為 `undefined` 時就失敗（task block 仍有 `主對話 ·`），源碼斷言找不到 `desktop: e.surface === 'desktop',`。

3. Write the minimal implementation. In `hooks/pane-status.ts`, in `type StatusInput`, right after the `remote?: boolean | null` field (line 179), add:

```ts
  // pane-29: Claude Desktop draws this Pane (hooks/pane.ts, e.surface). Its chat already shows the model and effort, so
  // the task block has no main row there; the terminal keeps it. The overview's spend row still reads `main`. Absent or false draws it.
  desktop?: boolean
```

4. In `hooks/pane-status.ts`, replace the comment above `function mainRow` (lines 340–342) with:

```ts
// spend-7: the main session's row, last in the task block — `main · opus 5.5 · medium · ctx 214k · $2.50` — ending
// in the label an agent row ends with (spendLabel), so the main session and its agents read alike. Remote Control is
// not on it (design §4): a Client's overview draws it as the ask row's chip (hooks/pane-svg.ts askSvg). pane-29: the
// terminal alone draws it; on Claude Desktop (StatusInput.desktop) statusRows leaves it out.
```

5. In `hooks/pane-status.ts`, in `statusRows`, replace line 762:

```ts
  const blocks: Row[][] = [[...taskBlock(entry, inner, folded, lang), ...(folded.task || input.desktop ? [] : mainRow(main, inner, lang))]]
```

6. In `hooks/pane.ts`, in the `ui.render` handler's `const input: StatusInput = {`, right after the line `main: { model: seen.model, effort: seen.effort, spend: seen.main ?? null },` (line 1156), add:

```ts
      desktop: e.surface === 'desktop',
```

7. Run it and watch it pass:

```
node --test tests/pane-main-spend.test.js
node --test tests/pane-status.test.js
```

兩檔全綠；`pane-status.test.js` 是確認終端的 main 列斷言（958 行）沒被動到，本 task 不寫它。

8. Commit:

```
git add hooks/pane-status.ts hooks/pane.ts tests/pane-main-spend.test.js
git commit -m "fix(pane): Desktop Pane drops the main row, the terminal keeps it (pane-29)"
```

## Task 2: 遠端 chip 被拒時畫面說原因

**Files:**
- Modify: `hooks/pane.ts` — `pressRemote` 的 catch 加 `$.ui.toast`；新增 `REMOTE_BUSY`、`REMOTE_NONE` 兩張字表
- Test: `tests/pane-remote-press.test.js`
- Read: `hooks/pane-lang.ts` — `Lang` 型別（`zh` / `en` / `both`，`STRINGS` 於 311 行），已由 `hooks/pane.ts:18` 匯入

**Interfaces:**
- Consumes: none（與 Task 1 同改 `hooks/pane.ts`，排在它之後）
- Produces: `REMOTE_BUSY: Record<Lang, string>`、`REMOTE_NONE: Record<Lang, string>`（`hooks/pane.ts` 模組內，不 export）；Task 3 實測時畫面上看到的就是這兩句

**Flows:** none

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡，照抄加跑測試。

1. Write the failing test. In `tests/pane-remote-press.test.js`, in `rig()`, add `const toasts = [];` after `const afters = [];`, change `toast() {}` in the `ui:` object to:

```js
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [], toast: (text) => { toasts.push(String(text)); }, invalidate() {}, log: (text) => { logs.push(String(text)); }, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
```

and, in `tests/pane-remote-press.test.js`, the rig's last line to:

```js
    return { $, send, chip, chipSvg, runs, logs, afters, toasts };
```

Then, in `tests/pane-remote-press.test.js`, append at the end of the file:

```js
test('pane-30: a refused run says why on the screen at every press, while the debug log says it once', async (t) => {
    const { send, chip, logs, toasts } = await rig(t, () => { throw new Error('turn is waiting'); });
    const c = await chip();
    await send(c);
    await send(c);
    assert.equal(toasts.length, 2, 'one toast per press');
    for (const s of toasts) assert.match(s, /遠端沒打開：session 在跑，等它停下或打 \/remote-control/);
    assert.equal(logs.filter((l) => /Remote Control not opened/.test(l)).length, 1);
});

test('pane-30: a host with no command.run says to type /remote-control', async (t) => {
    const { $, send, chip, toasts } = await rig(t);
    delete $.command.run;
    const c = await chip();
    await send(c);
    assert.equal(toasts.length, 1);
    assert.match(toasts[0], /遠端沒打開：這裡不能代打指令，請打 \/remote-control/);
});

test('pane-30: a run that goes through shows no toast', async (t) => {
    const { send, chip, runs, toasts } = await rig(t);
    const c = await chip();
    await send(c);
    assert.equal(runs.length, 1);
    assert.deepEqual(toasts, []);
});

test('pane-30: a toast the host refuses leaves the press settled, and the next press runs', async (t) => {
    const { $, send, chip, runs } = await rig(t, () => { throw new Error('turn is waiting'); });
    $.ui.toast = () => { throw new Error('no toast here'); };
    const c = await chip();
    await send(c);
    await send(c);
    assert.equal(runs.length, 2);
});
```

2. Run it and watch it fail:

```
node --test tests/pane-remote-press.test.js
```

預期：前兩個 `pane-30` test 失敗（`toasts.length` 是 0）；後兩個已經會過。

3. Write the minimal implementation. In `hooks/pane.ts`, right after `const REMOTE_COMMAND = 'remote-control'` (line 754), add:

```ts
// pane-30: why a press opened nothing, on the screen at every press as well as once in the debug log. The chip has no
// state of its own for it (hooks/pane-svg.ts askSvg), so a toast says it, as openStation's does.
const REMOTE_BUSY: Record<Lang, string> = {
  zh: '遠端沒打開：session 在跑，等它停下或打 /remote-control',
  en: 'Remote Control not opened: the session is busy. Wait for it to stop, or type /remote-control',
  both: '遠端沒打開(Remote Control not opened)：session 在跑，等它停下或打 /remote-control',
}
const REMOTE_NONE: Record<Lang, string> = {
  zh: '遠端沒打開：這裡不能代打指令，請打 /remote-control',
  en: 'Remote Control not opened: this surface cannot run the command. Type /remote-control',
  both: '遠端沒打開(Remote Control not opened)：這裡不能代打指令，請打 /remote-control',
}
```

4. In `hooks/pane.ts`, replace the second `try … catch … finally` of `pressRemote` (lines 766–774) with:

```ts
  // No command.run on this host is its own reason: the user has to type the command, not wait.
  const none = typeof $.command.run !== 'function'
  try {
    await $.command.run({ command: REMOTE_COMMAND })
    state.logged.remoteRun = ''
  } catch (err) {
    // Rejected inside a hook the turn waits on, or no command.run on this host.
    logOnce($, state.logged, 'remoteRun', `fankeel pane: Remote Control not opened, ${String(err)}`)
    try {
      $.ui.toast((none ? REMOTE_NONE : REMOTE_BUSY)[state.seen.lang] ?? REMOTE_BUSY.zh)
    } catch {
      // A surface with no toast: the debug log line above is what is left.
    }
  } finally {
    endRemote($, state, n)
  }
```

5. Run it and watch it pass:

```
node --test tests/pane-remote-press.test.js
```

全部 10 個 test 綠，包括原本的 `a run the host refuses is said once in the debug log` 與 `a host with no command.run: logged, nothing thrown`。

6. Commit:

```
git add hooks/pane.ts tests/pane-remote-press.test.js
git commit -m "fix(pane): remote chip says why when /remote-control is refused (pane-30)"
```

## Task 3: Desktop 實機——遠端 chip 三態與六個 tab

**Files:**
- Modify: `.fankeel/build/task-20261119T011018/pane-desktop.md` — 實測紀錄（build 產物，不進 commit）
- Read: `hooks/pane-tabs.ts` — hit 層送 down（只收左鍵）、hover、up
- Read: `docs/90-agent/todo/pane-21.md` — 第 5 點列的實機要看的事
- Read: `docs/90-agent/todo/pane-30.md` — 完成條件

pane-21、pane-30 兩條 TODO 的關閉或改寫不在本 task：land 讀 `pane-desktop.md` 的 `branch:` 行，照它關掉或改寫兩條（`todo.js done`／改寫條目），本 task 只寫紀錄。

**Interfaces:**
- Consumes: Task 1 的 `StatusInput.desktop`（Desktop 上不再有 main 列）；Task 2 的 `REMOTE_BUSY`、`REMOTE_NONE` 兩句 toast
- Produces: `.fankeel/build/task-20261119T011018/pane-desktop.md`，每項一列 `<項目> — <看到什麼> — <debug log 原文或 none>`，以及一行 `branch: reason-stays | status-only`

**Flows:** none

**Dispatch:** user — 要在 Claude Desktop 上親手按 chip 與 tab、看 hover 與縮放；agent 沒有手，也開不了 Desktop。

Task 1、2 都 complete 並 `plugin update` 後才做，Desktop 跑的才是新版。

1. 在 Claude Desktop 開一個有 fankeel 任務的 session，打開 Pane（overview 分頁）。先確認 route 下面已經沒有 `主對話 · <model> · <effort>` 那一列；同一個任務在 CLI 終端的 Pane 仍有。記一列。
2. 遠端 chip，三種狀態各按一次，每次記畫面（chip 是否顯示 開啟中…、Remote Control 有沒有打開、有沒有跳 toast、toast 寫什麼）與 debug log 的 `fankeel pane: Remote Control not opened, …` 原文（Task 2 留著的那行）：
   - 閒置／停下：session 沒在跑 turn，提示列空著。
   - 跑 turn 中：送一個要跑一陣子的請求，趁它在跑時按。
   - 卡在 ask：讓 session 開出一個 AskUserQuestion，問題還沒答時按。
3. 六個 tab 逐一點：每個都要換到對的畫面；滑過時看得到 hover；按 Open station 時顯示 開啟中…；把 Desktop 縮放調到 90% 與 125% 各看一次格寬是否對齊；有長清單（例如 9 個 agent 或 38 個 tasks）時看要不要捲動、捲不捲得到。每項記一列。
4. 寫進 `.fankeel/build/task-20261119T011018/pane-desktop.md`，照下面的格式：

In `.fankeel/build/task-20261119T011018/pane-desktop.md`, write:

```md
# Pane Desktop 實測 — task-20261119T011018

- main 列 — <Desktop 有沒有 / CLI 有沒有> — none
- chip 閒置／停下 — <看到什麼> — <log 原文或 none>
- chip 跑 turn 中 — <看到什麼> — <log 原文或 none>
- chip 卡在 ask — <看到什麼> — <log 原文或 none>
- tab 切換（六個） — <每個是否換對> — none
- hover — <有沒有出現> — none
- Open station — <是否顯示 開啟中…> — none
- 縮放 90% / 125% — <格寬是否對齊> — none
- 長清單 — <要不要捲、捲不捲得到> — none

branch: <reason-stays | status-only>
```

5. 分支結果，依第 2 步：
   - 閒置／停下或卡在 ask 至少一種能打開 Remote Control：`branch: reason-stays`。chip 保留按鈕，被拒時 Task 2 的 toast 說原因；land 時關 pane-30，pane-21 依第 3 步結果關或留下沒過的項目。
   - 閒置／停下與卡在 ask 也都被拒：`branch: status-only`。這輪不改程式；land 時把 pane-30 改寫成新條目內容「把遠端 chip 改成只顯示 Remote Control 是否已連線（`hooks/pane-svg.ts` askSvg 拿掉 press 與 `Act { press: 'remote' }`，`hooks/pane.ts` 拿掉 `pressRemote`），使用者改打 /remote-control」，state 留 ready，交下一輪做。

## Coverage

| promise | task |
|---|---|
| pane-29 Pane｜main 列多餘 — `hooks/pane-status.ts:343` 的 mainRow 還在畫 main 列 — do now | Task 1 |
| pane-30 Pane｜遠端 chip 沒反應 — `hooks/pane.ts:771` 被拒只寫 logOnce — needs the user | Task 2（被拒時說原因）、Task 3（三態實測與分支） |
| pane-21 Pane｜Desktop 實機沒點過 — 要人在 Desktop 上點六個 tab，agent 做不到；plan 排成你親手做的一步 — do now | Task 3 |
| modules: docs/01-guide/profile.md — touched — 它描述 Pane 各列，拿掉 main 列時要一起改 | struck — `docs/01-guide/profile.md` 沒有寫 main 列（grep `主對話`、`main 列` 只中 dispatch 與 compact 的列），不需改 |
