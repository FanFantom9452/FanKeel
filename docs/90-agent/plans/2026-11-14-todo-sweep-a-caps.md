---
status: design-intent
last_verified: 2026-11-14
---

# TODO 全表盤點 11-14 — A 上限 Implementation Plan

**Goal:** 把 `tests/skill-size.test.js` 的 `CAPS` 先調成共用介面列出的五個值，讓 C、F、G 三組的 skill 改動有固定的上限可對。
**Architecture:** 只改 `CAPS` 物件裡五個 skill 的位元組上限與註解，其餘十一個上限與兩個測試本體不動；這是 ratchet 的一次有記錄的放寬，數字由索引的 `## 共用介面` 定死，不由本組重新量。
**Tech Stack:** Node `>=22.13`（`package.json:8`），`node:test`、`node:assert/strict`；大小由 `scripts/input-check.js` 的 `skillFiles()` 以位元組量。
**Spec:** [2026-11-14-todo-sweep-index.md](2026-11-14-todo-sweep-index.md)
**Planned at:** ce8a70565

## Global Constraints

- 本 repo 沒有 `CLAUDE.md` 也沒有 `AGENTS.md`，`CONTRIBUTING.md` 代替它（`CONTRIBUTING.md:8`）。
- Tests：`tests/*.test.js`，以 `node --test` 執行；每個 export 都要有 importer，新檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。本組不新增檔。
- Skills：「Keep an operation's skill thin.」（`CONTRIBUTING.md:23`）——上限只為已決定的三項規則放寬，不是目標值。
- `CAPS` 是 ratchet：「Slimming lowers the number in the same change; growing past it is a decision, made by raising it here. One per skill」（`tests/skill-size.test.js:14-16`）；每個 skill 都要有自己的上限，`names` 與 `Object.keys(CAPS)` 必須完全相等（`tests/skill-size.test.js:48`）。
- 縮排四個空白、`'use strict';` 開頭，照檔案現狀（`tests/skill-size.test.js:1`、`:18`）。
- 五個新值照抄索引 `## 共用介面`：`'fankeel-plan': 22800`、`'fankeel-build': 44600`、`'fankeel-verify': 19500`、`'fankeel-design': 19400`、`'fankeel-ask': 9400`，其餘不動。
- 版本號只能用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；本任務不動版本，release 在 land 做。
- 測試指令：`npm test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（`package.json:11`）；implementer 只跑自己的測試檔。
- 文件歸檔：`docs/90-agent/plans` 是 plan bucket（`.fankeel/map.md:29`）。

## Risks

- 別組在 A 之前就動了五個 skill 中的某一個，使量到的大小已超過舊上限 — Task 1 — 先跑 `node scripts/input-check.js --skills` 看五個 skill 現在的位元組數，皆應小於新值（11-14 量到：plan 21598、build 43984、verify 18597、design 17773、ask 8605）；若有一個已超過新值，停下回報，不自行加大。
- 誤動其他十一個上限或把某個 key 拼錯，`names` 對 `CAPS` 的 deepEqual 會失敗 — Task 1 — 改完後跑本檔測試，並用 `git diff` 確認只有五行數字與註解改變。

## Task 1: 放寬五個 skill 的位元組上限

**Files:**
- Modify: `tests/skill-size.test.js` — `CAPS` 中 `fankeel-plan`、`fankeel-build`、`fankeel-verify`、`fankeel-design`、`fankeel-ask` 五行的數值與註解，以及 `CAPS` 上方註解加一句本輪說明
- Read: `scripts/input-check.js` — `skillFiles(root)` 如何量位元組，不改

**Interfaces:**
- Consumes: none
- Produces: `tests/skill-size.test.js` 的 `CAPS`：`'fankeel-plan': 22800`、`'fankeel-build': 44600`、`'fankeel-verify': 19500`、`'fankeel-design': 19400`、`'fankeel-ask': 9400`；C、F、G 三組的 skill 改動必須落在這些上限內，且不得再改這個檔

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 先量現況，確認五個 skill 都還在新上限之下：

   ```
   node scripts/input-check.js --skills
   ```

   預期 plan、build、verify、design、ask 五列的 bytes 各小於 22800、44600、19500、19400、9400。

2. 先跑一次現有測試，確認起點是綠的（這是放寬上限，沒有會先紅的新測試；守住的是「改完仍綠、其餘上限不動」）：

   ```
   node --test tests/skill-size.test.js
   ```

   預期 2 tests pass。

3. Write：在 `tests/skill-size.test.js`，把 `CAPS` 上方註解的最後一句之後（`let the smallest skill grow fifteen-fold unnoticed.` 那行之後）補一行註解：

   ```js
   // let the smallest skill grow fifteen-fold unnoticed. 11-14 todo-sweep：plan 版本章、設計走查、sources: 規則 — five caps raised ahead of the skill edits that need them.
   ```

   也就是把原本的 `// let the smallest skill grow fifteen-fold unnoticed.` 整行換成上面這行。

4. Write：在 `tests/skill-size.test.js` 的 `CAPS` 裡，把五行整行換成下列內容（其餘十一行一字不動）：

   第一段，在 `tests/skill-size.test.js` 取代第 19 行：

   ```js
       'fankeel-build': 44600, // raised by the ## 共用介面 table in the split-plan paragraph (11-12 todo-batch C), then the TODO title and description format in the new-ask route (11-13 todo-gap), then design.md handed to the render review (11-14 todo-sweep：設計走查)
   ```

   第二段，在 `tests/skill-size.test.js` 取代第 23 到 25 行：

   ```js
       'fankeel-plan': 22800, // raised by the group caps, owns and ## 共用介面 rules in the split section (11-12 todo-batch C), then the **Planned at:** and **Flows:** rules (11-14 todo-sweep：plan 版本章)
       'fankeel-verify': 19500, // raised by one evidence row per design flow (11-14 todo-sweep：設計走查)
       'fankeel-design': 19400, // raised by the screen kinds and phone-home sentences (11-09 screen-jobs), then the `## Use` block rules (11-12 design-use), then the numbered flow table and first-screen-first rule (11-14 todo-sweep：設計走查)
   ```

   第三段，在 `tests/skill-size.test.js` 取代第 27 行：

   ```js
       'fankeel-ask': 9400, // raised by the open-ended-question paragraph in step 1 (11-08 altitude); +station: line (11-09 patrol); + the sources: rule, seen.js find before fetching an account (11-14 todo-sweep：sources: 規則)
   ```

   第一段取代第 19 行（`'fankeel-build': 44000, …`），第二段取代第 23 到 25 行（`'fankeel-plan': 21600, …`、`'fankeel-verify': 18700,`、`'fankeel-design': 17900, …`），第三段取代第 27 行（`'fankeel-ask': 8750, …`）。

5. 跑本檔測試，看它綠：

   ```
   node --test tests/skill-size.test.js
   ```

   預期 2 tests pass，`every SKILL.md has its own byte cap, and none grows past it` 通過。

6. 確認 diff 只碰五個上限與一行註解：

   ```
   git diff --stat -- tests/skill-size.test.js
   git diff -U0 -- tests/skill-size.test.js
   ```

   預期 1 file changed，6 insertions、6 deletions；`-` 行的數字是 44000、21600、18700、17900、8750，`+` 行是 44600、22800、19500、19400、9400。

7. Commit：

   ```
   git add tests/skill-size.test.js
   git commit -m "test: raise five skill caps for the 11-14 todo sweep"
   ```

## Coverage

| promise | task |
|---|---|
| `tests/skill-size.test.js` 的 `CAPS` 先調成共用介面列出的五個值，註解寫明「11-14 todo-sweep：plan 版本章、設計走查、sources: 規則」，其餘上限不動，測試照舊全綠。 | Task 1 |
