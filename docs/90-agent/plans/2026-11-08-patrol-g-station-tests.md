---
status: design-intent
last_verified: 2026-11-08
---

# 整套裡紅的三個 station 測試（test-20）Implementation Plan

**Goal:** 讓 `station-focus-page`、`station-focus-route`、`station-serve-docs-settings` 在整套並行時不再紅，單跑時 200 ms 的檢查照舊有效。
**Architecture:** 病根不是 port 也不是計時上限，而是 `serve()` 沒給 `cwd`：`scripts/station.js:331` 的 `gatherOpts.cwd` 取 `process.cwd()`，測試的 server 於是每次 `gather()` 都把整個 fankeel repo 掃進去。單跑 `station-serve-docs-settings` 要 61.8 秒（docs-health 一條 30 s），在別的目錄跑只要 0.75 秒。同步掃描卡住 event loop，整套並行時被卡的連線就被重設（ECONNRESET），focus 兩條的 200 ms 也是被同一個掃描吃掉。修法只在測試端：三個檔在 `serve()` 前 `process.chdir()` 到自己的 fixture 根，`finally` 還原。`scripts/station.js` 不動（那是 B 的檔）。
**Tech Stack:** Node >=22.13（`package.json` `engines.node`），`node:test`，無第三方依賴。
**Spec:** `../records/task-20261107T175528/survey.md`

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js` 重產 `.fankeel/map.md`（HEAD cbe611029）、`CONTRIBUTING.md` 與 `package.json` 取出：

- 這個 repo 沒有 `CLAUDE.md` 也沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md`。
- 測試：`node --test`；「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」本計畫不新增檔、不新增 export。
- `package.json`：`"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`，`"test:fast"` 另加 `--test-skip-pattern=@slow`；implementer 只跑自己的測試檔，不跑整套。
- 無新依賴：`package.json` 沒有 `dependencies`，不得加。
- 程式風格照這三個測試檔現狀：4 空白縮排、單引號、`'use strict';`、分號。
- 只改 `tests/` 下這三個檔；`scripts/station.js`、`tests/timing.js` 不動（前者是 B 的檔，後者已經由 `d080dd9ac` 落地：`ceilingFor(controlMs) = max(200, 25 * controlMs)`）。
- 單跑時 200 ms 的檢查必須仍然有效：`ceilingFor` 的下限 `SOLO_CEILING_MS = 200` 不降、不刪該斷言。
- 版本號只能由 `scripts/version.js` 動，不手改；版本與 commit 由 controller 在 land 處理，不在本計畫。
- 讀檔上限：`READ_CAP` 1500 行、`FILE_CAP` 3 個 `Modify:`（`lib/plantasks.js`）。
- TODO 以 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>` 結案。

## Risks

- chdir 到 fixture 根後，`docs-health` 的 `files` 計數與 `suggest` 的 404 判斷可能跟 cwd 有關 — Task 1 — 先單跑改前改後各一次，六條都要綠（在 `/tmp` 的 cwd 下已量過六條全綠、0.75 秒）。
- `process.chdir` 是整個 process 的狀態 — Task 1、2、3 — `node --test` 每個檔一個 process、檔內測試依序跑；仍在 `finally` 還原，並且 chdir 放在 `try` 裡，`serve()` 丟錯也還原。
- Windows 上 cwd 站在 `tmp()` 目錄裡會讓之後的清除 EBUSY — Task 1、2、3 — `finally` 先還原 cwd 再結束，不依賴 tmp 清除的順序。
- 不是所有 ECONNRESET 都出自掃描；若 Task 3 的負載實測仍紅 — Task 3 — 紅了就停，把錯誤與哪個檔回報，不加重試去蓋；病根若在 `scripts/station.js` 則記為 B 的工作，本計畫不改它。

## Task 1: station-serve-docs-settings 不再掃整個 repo

**Files:**
- Modify: `tests/station-serve-docs-settings.test.js:49-63` — `served()` 在 `serve()` 前 chdir 到 `f.r1`，`finally` 還原

**Interfaces:**
- Consumes: `serve(opts) → Promise<{ url, close() }>`（`scripts/station.js` 既有 export，不改）；同檔 `fixture() → { cfg, r1 }`
- Produces: none（`served(fn)` 簽名不變）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 量改前基準**

  ```
  node --test tests/station-serve-docs-settings.test.js
  ```

  記下 `duration_ms`（目前約 61800）與六條是否全綠。

- [ ] **Step 1b: 看是誰關了連線（改前）**

  把 repo 根當 cwd、四個檔並行，記下 http／net 的除錯輸出（不改任何檔）：

  ```
  NODE_DEBUG=http,net node --test tests/station-serve-docs-settings.test.js tests/station-focus-page.test.js tests/station-focus-route.test.js 2> /tmp/g-before.log; grep -nE "ECONNRESET|destroy|timeout|socket close" /tmp/g-before.log | head -40
  ```

  記下 ECONNRESET 前一個事件是誰關的（server 端 `destroy`／headers timeout、還是 client 端）。同步掃描卡住 event loop 時，server 會在解鎖後把等太久的連線砍掉，這是要確認的假設；若 log 指向別的原因（例如 `s.close()` 先於請求），就停下回報，不要套 Step 2。

- [ ] **Step 2: 改 `served()`**

  In `tests/station-serve-docs-settings.test.js`, replace the whole `served` function (the block beginning `async function served(fn) {`) with:

  ```js
  async function served(fn) {
      const f = fixture();
      const { serve } = require('../scripts/station.js');
      // serve() gathers from process.cwd(); left at the repo root every request
      // walks the whole checkout (60 s for this file alone), which stalls the
      // event loop long enough to reset connections once the suite runs in parallel.
      const prev = process.cwd();
      let s = null;
      try {
          process.chdir(f.r1);
          s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false });
          await fn(f, (p) => request(s.url + p, { method: 'GET' }), (body) => request(s.url + 'profile', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' } }, body),
              (where, body) => request(s.url + where, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' } }, body));
      } finally {
          if (s) s.close();
          process.chdir(prev);
      }
  }
  ```

- [ ] **Step 3: 跑測試，確認全綠且變快**

  ```
  node --test tests/station-serve-docs-settings.test.js
  ```

  預期六條全綠，`duration_ms` 在數秒以內（在 `/tmp` 的 cwd 量到 752 ms）。

  再跑一次 Step 1b 的同一條指令，輸出到 `/tmp/g-after.log`，`grep` 同樣的字樣：改前出現的關閉／重設事件改後應不再出現。

## Task 2: station-focus-route 不再掃整個 repo

**Files:**
- Modify: `tests/station-focus-route.test.js:42-80` — 兩條會 `serve()` 的測試在 `serve()` 前 chdir 到 `f.root`，`finally` 還原
- Read: `tests/timing.js` — `control`、`ceilingFor`，不改

**Interfaces:**
- Consumes: `serve(opts)`（`scripts/station.js`）；`control(base) → Promise<ms>`、`ceilingFor(ms) → ms`（`tests/timing.js`）；同檔 `fixture() → { cfg, root }`
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 量改前基準**

  ```
  node --test tests/station-focus-route.test.js
  ```

- [ ] **Step 2: 第一條（200 ms 那條）加 chdir**

  In `tests/station-focus-route.test.js`, in the test `/f/<id>/plan and its focus script answer inside 200 ms…`, replace these lines at its start:

  ```js
      const f = fixture();
      const s = await serve({ configDir: f.cfg, roots: [f.root], port: 0, idleMs: 60e3, open: false });
      try {
          const idle = await control(s.url);
  ```

  with, in `tests/station-focus-route.test.js`:

  ```js
      const f = fixture();
      const prev = process.cwd();
      process.chdir(f.root);
      const s = await serve({ configDir: f.cfg, roots: [f.root], port: 0, idleMs: 60e3, open: false });
      try {
          const idle = await control(s.url);
  ```

  and in `tests/station-focus-route.test.js`, replace the `finally` of that test, which reads `s.close();` alone, with:

  ```js
      } finally {
          s.close();
          process.chdir(prev);
      }
  ```

  `ceilingFor` 與 `ms < ceilingFor(idle)` 那行不動。

- [ ] **Step 3: 第二條（404／303 那條）同樣包起來**

  In the test `a session with no entry is 404; a tab the focus page does not draw…`, replace, in `tests/station-focus-route.test.js`:

  ```js
      const f = fixture();
      const s = await serve({ configDir: f.cfg, roots: [f.root], port: 0, idleMs: 60e3, open: false });
  ```

  with, in `tests/station-focus-route.test.js`:

  ```js
      const f = fixture();
      const prev = process.cwd();
      process.chdir(f.root);
      const s = await serve({ configDir: f.cfg, roots: [f.root], port: 0, idleMs: 60e3, open: false });
  ```

  and make its `finally` end with `process.chdir(prev);` after `s.close();`.

- [ ] **Step 4: 跑測試，確認通過**

  ```
  node --test tests/station-focus-route.test.js
  ```

- [ ] **Step 5: 單跑時 200 ms 的檢查仍有效（突變）**

  暫時把 `tests/station-focus-route.test.js` 第一條的 `ceilingFor(idle)` 兩處（斷言與訊息）換成 `1`，跑 `node --test tests/station-focus-route.test.js`，預期那一條紅，訊息裡看到 `ceiling 1`；然後還原，`git diff --stat` 只剩 Step 2、3 的改動。

## Task 3: station-focus-page 不再掃整個 repo，，結案條件交 verify

**Files:**
- Modify: `tests/station-focus-page.test.js:166-249` — `done line` 那條在 `serve()` 前 chdir 到 `root`，`finally` 還原
- Read: `tests/timing.js` — `control`、`ceilingFor`，不改

**Interfaces:**
- Consumes: `serve(opts)`（`scripts/station.js`）；`control`、`ceilingFor`（`tests/timing.js`）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests, then three measured runs.

- [ ] **Step 1: 加 chdir**

  In `tests/station-focus-page.test.js`, in the test `done line: /f/<id>/plan answers under 200 ms…`, replace:

  ```js
      const s = await serve({ configDir: cfg, roots: [root], port: 0, idleMs: 60e3, open: false });
      try {
          const idle = await control(s.url);
  ```

  with, in `tests/station-focus-page.test.js`:

  ```js
      const prev = process.cwd();
      process.chdir(root);
      const s = await serve({ configDir: cfg, roots: [root], port: 0, idleMs: 60e3, open: false });
      try {
          const idle = await control(s.url);
  ```

  and in `tests/station-focus-page.test.js`, replace the `finally` of that test, `s.close();` alone, with:

  ```js
      } finally {
          s.close();
          process.chdir(prev);
      }
  ```

- [ ] **Step 2: 單跑三個檔**

  ```
  node --test tests/station-focus-page.test.js tests/station-focus-route.test.js tests/station-serve-docs-settings.test.js
  ```

  預期全綠、總時間數秒。

- [ ] **Step 3: 單跑時 200 ms 的檢查仍有效（突變）**

  暫時把 `tests/station-focus-page.test.js` 的 `done line` 那條裡 `ceilingFor(idle)` 兩處（斷言與訊息）換成 `1`，跑 `node --test tests/station-focus-page.test.js`，預期那一條紅，訊息裡看到 `ceiling 1`；然後還原，`git diff --stat` 只剩 Step 1 的改動。這證明斷言還在咬。

- [ ] **Step 4: 整套三次連跑不在本任務**

  三次整套連跑由 verify 階段執行，本任務不產生它，也不宣稱它綠。結果讀 verify 的紀錄（`docs/90-agent/records/<task>/` 下 verify 寫的 evidence），三次裡這三個檔任何一條紅，就停，不加重試，回報錯誤原文與檔名（見 Risks 最後一條）。

- [ ] **Step 5: 結案，以 verify 的三次整套全綠為前提**

  只有 verify 紀錄顯示三次整套都沒有這三條紅、且 `scripts/station.js` 未被改，才由 controller 在 build 迴圈 commit 後執行下列指令（本任務不 commit）：

  ```
  node F:/ymlab/fankeel-dist/scripts/todo.js done test-20 --sha <landed sha>
  ```

## Coverage

| promise | task |
|---|---|
| test-20 整套裡三個 station 測試會紅 — 上輪 docs-health 那條在 land 整套仍紅，tests/station-serve-docs-settings.test.js 仍在；do now | Task 1、Task 2、Task 3 |
| tests/station-serve-docs-settings.test.js:64 — test-20 仍紅的那一條 | Task 1 |
