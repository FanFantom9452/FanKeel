---
status: design-intent
last_verified: 2026-11-15
---

# 卡頓取證 D 組：land 收尾多關 tune serve Implementation Plan

**Goal:** `land.js clean` 另外關掉指令列帶本任務 build 目錄的 `tune.js serve`，並把只帶外掛根目錄的 node 程序列成 `left`，station 照舊只列不關。
**Architecture:** 只改 `scripts/land.js` 的 `procLines()`：關閉集合從「帶 worktree 或 scratch」擴成「再加上帶 `dirFor(root, data)` 且符合 `/tune\.js"?\s+serve\b/`」；列出集合從「帶 repository 根」擴成「帶 repository 根或外掛根 `path.join(__dirname, '..')`」。外掛根只進列出集合，永遠不進關閉集合。測試在 `tests/land-clean-procs.test.js` 加一條，用 idler 程序模擬 tune serve 與 station。決定頁 `docs/03-decisions/2026-11-11-land-close-residue.md` 補一段 2026-11-15 的修訂，原文不動。
**Tech Stack:** Node.js >=22.13（`package.json` engines），`node:test`、`node:assert/strict`、`node:child_process` 的 `spawn`；`lib/reap.js` 的 `processes()`／`carrying()`，`lib/handoff.js` 的 `dirFor()`／`taskScratch()`。不加相依套件。
**Spec:** [2026-11-15-stall-watch-design.md](2026-11-15-stall-watch-design.md)
**Planned at:** b1d84cc

索引：[2026-11-15-stall-watch-index.md](2026-11-15-stall-watch-index.md)，本組是 D，對外提供 `## 共用介面` 的「land 的新行」，不依賴其他組。`skills/fankeel-land/SKILL.md` 的 **Processes.** 段由 E 組改（那份 skill 離 `tests/skill-size.test.js` 的上限只剩 3 bytes，而那個測試也歸 E），本組不碰。

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`／`AGENTS.md`，慣例寫在 `CONTRIBUTING.md`：`scripts/*.js` 是 `lib/` 的薄包裝，`lib/` 不往 `scripts/` 伸手（`CONTRIBUTING.md:20-21`）；不加新相依（`CONTRIBUTING.md:41`）。
- 測試用 `node --test`；「每個 export 出去的名字都要有人 import」（`CONTRIBUTING.md:24`，`tests/source.test.js:144`）。本組不新增 export：`scripts/land.js` 仍只 export `{ main }`，`dirFor` 原本就由 `lib/handoff.js` export。
- `npm run test:fast` 用 `--test-skip-pattern=@slow`（`package.json:12`）；這個檔的每條測試都在名字結尾帶 ` @slow`，新的一條也要。
- 兩個 JS 檔都是 4 格縮排、檔頭 `'use strict';`，沿用檔內寫法。
- 共用的 station 不關（`docs/03-decisions/2026-11-11-land-close-residue.md:15`、`:27`）：只依指令列路徑認程序，分不出別的 session 的程序就只列不關。
- 決定頁只追加、不改寫：`docs/03-decisions/` 的原決定文字（第 8、15 行）保留，新規則寫成文末一段帶日期的修訂。
- `land.js clean` 現有輸出行不變：`closed <pid> <cmd>`、`left <pid> <age> <cmd>`、` (shared station)`、` (could not close)`、`could not list processes: <why>`（`scripts/land.js:48-51`）；`cut()` 把指令列截到 80 字（`scripts/land.js:32`）。
- `reap.carrying(procs, paths)` 會丟掉 falsy 的路徑、不分大小寫與斜線方向、路徑後要接邊界（`lib/reap.js:63-74`）；`dirFor()` 在 `started` 不合格時回 `null`（`lib/handoff.js:44-49`），丟給 `carrying` 等於沒有這條。
- 實作者只跑自己的測試檔，不跑整套 suite。

## Risks

- 外掛根被誤放進關閉集合，會殺掉使用者正在用的 station 或別的 session 的程序 — Task 1 — 新測試斷言 station idler 在 clean 之後 `alive()` 仍為 true，且 `closed` 只有一行；實作只把 `PLUGIN` 放進 `left` 的 `carrying` 呼叫。
- worktree 任務的 `dirFor()` 落在 worktree 裡（`baseFor` 讀 `data.checkout`，`lib/handoff.js:39-42`），新規則和舊的 `where` 規則重疊 — Task 1 — 用 `Set` 收 pid，同一程序只關一次、只印一行；新測試用 `started('false')`，讓 build 目錄在 repository 根底下，只有新規則能關到 tune idler，測試在改之前會紅。
- 這台機器上真的有 station 或其他帶外掛路徑的 node 在跑（外掛根就是這個 worktree）— Task 1 — 它們只會多出 `left` 行；斷言只認 idler 自己的 pid，`closed` 的計數只會來自 temp repository 底下的路徑，真實程序不會被關。
- Windows 指令列引號：`spawn` 對含空白的參數加引號，`tune.js` 與 `serve` 之間可能是 `"` 加空白 — Task 1 — 正規式用 `/tune\.js"?\s+serve\b/`，和 station 的 `/station\.js"?\s+serve\b/` 同一個寫法。
- 決定頁和程式不一致，讀者照舊規則以為 clean 不碰 build 目錄 — Task 1 — Step 5 在決定頁文末追加修訂段，引用設計 §3。

## Task 1: land clean 關掉本任務 build 目錄的 tune serve，列出外掛根的程序

**Files:**
- Modify: `scripts/land.js` — 第 28 行的 require 加 `dirFor`；第 35-52 行（`procLines` 上方註解加整個函式）換成新版：新註解、模組層的 `PLUGIN`／`TUNE_SERVE`／`STATION_SERVE` 三個常數、加了 tune serve 關閉規則與外掛根列出規則的 `procLines()`
- Modify: `docs/03-decisions/2026-11-11-land-close-residue.md` — 文末追加一段 2026-11-15 的修訂，`last_verified` 改成 2026-11-15；原決定文字不動
- Test: `tests/land-clean-procs.test.js` — 第 2-4 行檔頭註解改寫；第 17 行 require 加 `dirFor`；第 19 行後加 `const PLUGIN`；`idler` 改收多個參數；加一條 `@slow` 測試
- Read: `lib/handoff.js` — `dirFor(root, data)`、`taskScratch(root, data)` 的路徑形狀
- Read: `lib/reap.js` — `processes(list, fail)`、`carrying(procs, paths)` 的比對規則

**Interfaces:**
- Consumes: `require('../lib/handoff.js').dirFor(root, data) → string | null`（`<base>/.fankeel/build/task-<YYYYMMDDTHHMMSS>`，正斜線）；`taskScratch(root, data) → string | null`；`reap.processes(names, fail) → [{ pid, ppid, name, started, cmd, ... }]`；`reap.carrying(procs, paths) → procs 的子集`
- Produces: 「land 的新行」（`## 共用介面`）：`land.js clean` 關掉指令列帶 `dirFor(root, data)` 又符合 `/tune\.js"?\s+serve\b/` 的 node 程序，印 `closed <pid> <cmd>`；只帶外掛根目錄的 node 程序印 `left <pid> <age> <cmd>`，station 加 ` (shared station)`。`scripts/land.js` 的 export 不變（`{ main }`）。

**Dispatch:** implementer, opus, high — architectural class: its floor is opus at high effort; which processes may be killed is a safety rule to reason about.

### Step 1: 寫會紅的測試

在 `tests/land-clean-procs.test.js`，把第 2-4 行的檔頭註解換成：

```js
// Judgement 2026-11-10-land-close-agent-residue: land.js clean closes the node
// processes whose command line names this task's worktree or scratch, and only
// lists one that names the repository alone — it may be another session's.
// Stall-watch design §3 (2026-11-15): it also closes a `tune.js serve` naming
// this task's build dir, and lists one naming only the plugin root, such as
// the shared station, without closing it.
```

在 `tests/land-clean-procs.test.js`，把第 17 行的 require 換成：

```js
const { taskScratch, dirFor } = require('../lib/handoff.js');
```

在 `tests/land-clean-procs.test.js`，第 19 行 `const TASK = ...` 之後加一行：

```js
const PLUGIN = path.join(__dirname, '..');
```

在 `tests/land-clean-procs.test.js`，把第 40-41 行的 `idler` 換成收多個參數的版本（舊的單一參數呼叫照樣能用）：

```js
// A node process that only waits, with `marks` on its command line.
const idler = (...marks) => spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', ...marks], { windowsHide: true, stdio: 'ignore' });
```

在 `tests/land-clean-procs.test.js`，第 94 行（第三條測試的結尾 `});`）之後、`clean says so when the process listing fails` 之前，加這條測試。任務不開 worktree，所以 build 目錄落在 temp repository 底下，tune idler 只能被新規則關到；station idler 的指令列只帶外掛根（這個 worktree），不帶 temp repository：

```js
test('clean closes a tune serve of the task build dir and only lists a station run from the plugin @slow', async () => {
    const { dir } = started('false');
    const build = dirFor(dir, registry.readSession(dir, A));
    const tune = idler(path.join(PLUGIN, 'scripts', 'tune.js'), 'serve', path.join(build, 'mockup'));
    const note = idler(path.join(build, 'report.md'));
    const station = idler(path.join(PLUGIN, 'scripts', 'station.js'), 'serve');
    try {
        await settle();
        const res = land.main(['clean', '--session', A, '--root', dir]);
        assert.equal(res.code, 0, res.text);
        assert.match(res.text, new RegExp('^closed ' + tune.pid + ' ', 'm'));
        assert.match(res.text, new RegExp('^left ' + note.pid + ' \\d+[mh] ', 'm'));
        assert.match(res.text, new RegExp('^left ' + station.pid + ' \\d+[mh] .*\\(shared station\\)$', 'm'));
        assert.equal((res.text.match(/^closed /gm) || []).length, 1, res.text);
        await ended(tune);
        assert.equal(alive(note.pid), true);
        assert.equal(alive(station.pid), true);
    } finally {
        tune.kill();
        note.kill();
        station.kill();
    }
});
```

`note` 是反例：帶 build 目錄但不是 tune serve，只能列成 `left`，不能被關。

### Step 2: 跑測試，看它紅

```
node --test --test-force-exit tests/land-clean-procs.test.js
```

預期：新的那條失敗在 `^closed <tune pid> `（改之前 tune idler 只帶 repository 根，被印成 `left`）；其他四條通過。

### Step 3: 寫實作

在 `scripts/land.js`，把第 28 行換成：

```js
const { taskScratch, dirFor } = require('../lib/handoff.js');
```

在 `scripts/land.js`，把第 35-52 行（註解加 `procLines` 整個函式）換成下面這段：新註解、三個模組層常數、新的 `procLines()`。關閉集合只有三個來源：worktree、scratch、build 目錄裡的 tune serve；`PLUGIN` 只出現在 `left` 那一行：

```js
// Judgement 2026-11-10-land-close-agent-residue: a node process whose command
// line names this task's worktree or scratch is this task's and is closed; one
// that names only the repository may be another session's and is listed.
// docs/90-agent/plans/2026-11-15-stall-watch-design.md §3: a `tune.js serve`
// naming this task's build dir is this task's too and is closed. One naming
// the plugin root is listed, never closed — the shared station runs from there
// (docs/03-decisions/2026-11-11-land-close-residue.md).
const PLUGIN = path.join(__dirname, '..');
const TUNE_SERVE = /tune\.js"?\s+serve\b/;
const STATION_SERVE = /station\.js"?\s+serve\b/;

function procLines(root, data, where) {
    let why = null;
    const procs = reap.processes(NODE, (w) => { why = w; }).filter((p) => p.pid !== process.pid);
    const ours = new Set(reap.carrying(procs, [where, taskScratch(root, data)]).map((p) => p.pid));
    for (const p of reap.carrying(procs, [dirFor(root, data)])) {
        if (TUNE_SERVE.test(p.cmd)) ours.add(p.pid);
    }
    const mine = procs.filter((p) => ours.has(p.pid));
    const stuck = new Set();
    for (const p of mine) {
        try { process.kill(p.pid, 'SIGKILL'); } catch (e) { if (e.code !== 'ESRCH') stuck.add(p.pid); }
    }
    const shut = new Set(mine.filter((p) => !stuck.has(p.pid)).map((p) => p.pid));
    const left = reap.carrying(procs, [root, PLUGIN]).filter((p) => !shut.has(p.pid) && !stuck.has(p.pid));
    const leftLine = (p, note) => 'left ' + p.pid + ' ' + ago(Date.now() - p.started) + ' ' + cut(p.cmd) + note;
    return (why ? ['could not list processes: ' + why] : []).concat(mine.filter((p) => shut.has(p.pid)).map((p) => 'closed ' + p.pid + ' ' + cut(p.cmd))
        .concat(mine.filter((p) => stuck.has(p.pid)).map((p) => leftLine(p, ' (could not close)')))
        .concat(left.map((p) => leftLine(p, STATION_SERVE.test(p.cmd) ? ' (shared station)' : ''))));
}
```

`left` 用的 `carrying(procs, [root, PLUGIN])` 一個程序只回一次，所以同時帶 repository 根和外掛根的程序也只印一行。

### Step 4: 跑測試，看它綠

```
node --test --test-force-exit tests/land-clean-procs.test.js
```

預期：五條全部通過。只跑這個檔，不跑整套 suite。

### Step 5: 決定頁追加修訂

在 `docs/03-decisions/2026-11-11-land-close-residue.md`，把第 3 行換成：

```
last_verified: 2026-11-15
```

在 `docs/03-decisions/2026-11-11-land-close-residue.md` 文末（第 29 行「排除 land.js 的祖先程序」那條之後）空一行，追加下面這段。第 8 行與第 15 行的原決定文字不改：

```markdown
## 修訂（2026-11-15）

2026-11-15 起，`land.js clean` 另外關掉指令列帶本任務 build 目錄的 `tune.js serve`。
只帶外掛根目錄的 node 程序也印成 `left`，不再略過。
共用的 station 仍然只列不關。
依據見 [stall-watch design](../90-agent/plans/2026-11-15-stall-watch-design.md) §3。
```

### Step 6: Commit

```
git add scripts/land.js tests/land-clean-procs.test.js docs/03-decisions/2026-11-11-land-close-residue.md
git commit -m "feat: land clean closes the task's tune serve and lists plugin-root processes"
```

## Coverage

本組只涵蓋 §3 第三點與完成條件裡 `tests/land-clean-procs.test.js` 那一點；其他承諾歸 A、B、C、E 組。

| promise | task |
|---|---|
| `scripts/land.js clean` 多關一類：指令列帶本任務 build 目錄的 `tune.js serve`。共用的 station 照舊不碰（`docs/03-decisions/2026-11-11-land-close-residue.md`）；從外掛路徑啟動、land 原本連 `left` 都不印的 node 程序，改印成 `left`。 | Task 1 |
| `tests/land-clean-procs.test.js` 加一條：指令列帶本任務 build 目錄的 `tune.js serve` 被關，只帶外掛路徑的 station 印 `left … (shared station)` 而不被關。 | Task 1 |
