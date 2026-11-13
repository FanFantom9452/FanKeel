---
status: design-intent
last_verified: 2026-11-13
---

# TODO 條目改寫 D4（security 到 test）Implementation Plan

**Goal:** 把 docs/90-agent/todo/ 下 security-1 到 test-8 這九條條目的 `title:` 與 `description:` 改成「對象｜狀態」與三段式「現在：… 缺什麼：… 不補會怎樣：…」。
**Architecture:** 純文字改寫，每條只換 frontmatter 的兩行，新文字整段寫在本 plan 的 fence 裡照抄。檢查用 A 組從 `lib/todo.js` 匯出的 `gapOf` 與 `barTitle`，以一行 `node -e` 讀檔驗證，不寫測試檔。三個任務各改三條，照 index 的 owns 欄順序。
**Tech Stack:** Node 24（`node -e`），`lib/todo.js` 的 `parse`（lib/todo.js:349）、A 組的 `gapOf`、`barTitle`。
**Spec:** [2026-11-13-todo-gap-design.md](2026-11-13-todo-gap-design.md)

Index: [2026-11-13-todo-gap-index.md](2026-11-13-todo-gap-index.md)，本組是 D4，依賴 A。

## Global Constraints

- 標題上限 `MAX_TITLE_WIDTH` = 28 欄（lib/todo.js:108），用 `width`（lib/handoff.js，lib/todo.js:21 引入、:513 檢查）量，CJK 與全形字一字 2 欄；全形直線 `｜`（U+FF5C）也算 2 欄。
- commit 訊息格式：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- 只改 `title:` 和 `description:` 兩行；`label`、`state`、`link`、`group`、`timing`、`stamp` 與本文一個字都不動（index `## 改寫規則`）。
- description 是一行，三個標記 `現在：`、`缺什麼：`、`不補會怎樣：` 照順序各一次（`GAP_MARKERS`，A 組）；結尾不加 ` — markdown 連結`，連結已在 `link` 欄。
- frontmatter 讀值時會剝掉開頭與結尾的 `"`、`'`（lib/docs.js:421），所以新的兩行都不以引號開頭或結尾。
- 內容只取自條目自己的本文；本文沒說的不寫。

## Risks

- A 組還沒 land 時 `gapOf`、`barTitle` 不存在，檢查指令會丟 `TypeError: t.gapOf is not a function` 而不是 `Error(<path>)` — Task 1、2、3 — 第一步先跑 `node -e "const t=require('./lib/todo.js');console.log(typeof t.gapOf, typeof t.barTitle)"`，要印 `function function` 才往下做；不是就停，回報 A 組未完成。
- 新 description 若和本文事實不符，讀的人會被誤導 — Task 1、2、3 — 每段文字已對過該條本文（各條下方列出出處段落），照抄不改寫。
- 用 `Write` 整檔重寫時把本文或其他欄位弄丟 — Task 1、2、3 — 只換第 3、4 行（每條的 `title:`、`description:` 都在第 3、4 行）；改完 `git diff --stat` 每個檔應是 `2 insertions, 2 deletions`。

## Task 1: 改寫 security-1、stage-agents-10、station-96

**Files:**
- Modify: `docs/90-agent/todo/security-1.md` — 第 3 行 `title:`、第 4 行 `description:`
- Modify: `docs/90-agent/todo/stage-agents-10.md` — 第 3 行 `title:`、第 4 行 `description:`
- Modify: `docs/90-agent/todo/station-96.md` — 第 3 行 `title:`、第 4 行 `description:`
- Read: `.fankeel/render.json` — 只是 station-96 新 description 裡提到的檔名，不必打開、不改
- Read: `lib/todo.js` — `parse`（:349）、`gapOf`、`barTitle`（A 組）

**Interfaces:**
- Consumes: `gapOf(description: string) → { now, gap, cost } | null`、`barTitle(title: string) → boolean`，都從 `lib/todo.js` 匯出（A 組）；`parse(text) → { title, description, … }`（lib/todo.js:349）
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

1. Run the check from the repository root and watch it fail (it throws `Error: docs/90-agent/todo/security-1.md`):

```
node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/security-1.md docs/90-agent/todo/stage-agents-10.md docs/90-agent/todo/station-96.md
```

2. Write lines 3–4 of `docs/90-agent/todo/security-1.md`, replacing the old `title:` and `description:` lines with these two (title 28 欄，description 111 個中文字、全長 211 字；出處：本文「來源」「要做成」與 2026-10-16 盤點段):

```md
title: 資安審查｜清單等另一專案定案
description: 現在：verify 會先讓本地模型篩一輪資安問題（`security.local`，在自己電腦上跑的小模型），reviewer 的 `## Security` lens（審查時照著查的資安清單）分成四類。缺什麼：這四類還沒和另一個專案 AI CODING SECURITY 的共用漏洞清單對齊，10-16 去查時那邊也還沒定案。不補會怎樣：fankeel 的資安審查和那個專案各用一份清單，同一類漏洞可能這邊查、那邊不查。
```

3. Write lines 3–4 of `docs/90-agent/todo/stage-agents-10.md`, replacing the old `title:` and `description:` lines with these two (title 27 欄，description 100 個中文字、全長 236 字；出處：本文 10-08、10-10、10-14 三段。示意頁的草稿說「無人值守時 build 會停住」，本文沒有這句，改用本文的「切到 accept edits 之後同樣的寫入都成功」):

```md
title: 權限｜auto 模式偶爾擋下寫檔
description: 現在：寫 .fankeel/build/ 的放行規則 Edit(/.fankeel/build/**) 已在設定檔裡，10-10 用 `claude --debug`（印出內部判定過程的除錯模式）實測，規則有讀到、寫入成功。缺什麼：10-08、10-14 auto 模式仍回 no verdict（判定器沒給答案，寫入被擋），10-14 那次沒開 debug，不知道卡在哪一步。不補會怎樣：寫入會一直被擋到使用者手動切成 accept edits，下次再發生也查不出原因。
```

4. Write lines 3–4 of `docs/90-agent/todo/station-96.md`, replacing the old `title:` and `description:` lines with these two (title 27 欄，description 123 個中文字、全長 206 字；出處：本文「來源」與 2026-11-13 盤點段):

```md
title: station｜四項沒在瀏覽器看過
description: 現在：station 的任務卡分頁、按 Esc 退出鑽入（點進細節後回上一層）、412 寬手機畫面的麵包屑（頂端的路徑列）、pele 拖曳平移關掉後的還原，都只用假 DOM（測試裡模擬的網頁）測過。缺什麼：拍圖的格子已加進 `.fankeel/render.json`，但 verify 不跑 @slow 的真瀏覽器格，四項都還沒有截圖。不補會怎樣：這幾處在真瀏覽器上壞了不會有人知道，要等使用者自己點到才發現。
```

5. Run the check from step 1 again and watch it pass (exit 0, no output). Then `git diff --stat` shows each of the three files with `2 insertions(+), 2 deletions(-)`.

6. Commit:

```
git add docs/90-agent/todo/security-1.md docs/90-agent/todo/stage-agents-10.md docs/90-agent/todo/station-96.md
git commit -m "docs(todo): security-1, stage-agents-10, station-96 改寫成 對象｜狀態 與三段式"
```

## Task 2: 改寫 survey-1、survey-2、test-1

**Files:**
- Modify: `docs/90-agent/todo/survey-1.md` — 第 3 行 `title:`、第 4 行 `description:`
- Modify: `docs/90-agent/todo/survey-2.md` — 第 3 行 `title:`、第 4 行 `description:`
- Modify: `docs/90-agent/todo/test-1.md` — 第 3 行 `title:`、第 4 行 `description:`
- Read: `scripts/survey.js` — survey-1 的 description 照原樣寫出這個路徑，不改
- Read: `tests/station-cli.test.js` — test-1 的 description 照原樣寫出這個路徑，不改
- Read: `lib/todo.js` — `parse`（:349）、`gapOf`、`barTitle`（A 組）

**Interfaces:**
- Consumes: `gapOf(description: string) → { now, gap, cost } | null`、`barTitle(title: string) → boolean`，都從 `lib/todo.js` 匯出（A 組）；`parse(text) → { title, description, … }`（lib/todo.js:349）
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

1. Run the check from the repository root and watch it fail (it throws `Error: docs/90-agent/todo/survey-1.md`):

```
node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/survey-1.md docs/90-agent/todo/survey-2.md docs/90-agent/todo/test-1.md
```

2. Write lines 3–4 of `docs/90-agent/todo/survey-1.md`, replacing the old `title:` and `description:` lines with these two (title 22 欄，description 120 個中文字、全長 183 字；出處：本文「來源」「要做成」「完成條件」):

```md
title: survey｜只認得十種語言
description: 現在：`scripts/survey.js`（開工前掃描專案、讀出符號和引用的腳本）認得十種程式語言，其他語言的檔案只比對檔名，列進 `skipped.noPattern`（沒有規則可讀、留給人看的清單）。缺什麼：第十一種語言的讀法還沒寫，要等真的有專案用到才補一列。不補會怎樣：遇到那種語言的專案，它檔案裡的符號和引用都讀不到，survey 對那部分程式等於沒看。
```

3. Write lines 3–4 of `docs/90-agent/todo/survey-2.md`, replacing the old `title:` and `description:` lines with these two (title 25 欄，description 104 個中文字、全長 212 字；出處：本文「來源」「要做成」):

```md
title: survey｜graphify 還不能接
description: 現在：graphify（把程式碼建成關係圖來查的外部工具）可以接成 survey 的查詢工具，但獨立實測沒有穩定省錢。缺什麼：它的 PreToolUse hook（工具執行前先跑的檢查）會擋 Read，和 fankeel 的 guard 衝突；在 Windows 上它的 hook 還會靜默失效（它的 issue #140），兩件都還沒解決。不補會怎樣：專案大到 grep 加 read 找不到跨檔關係時，沒有別的查法可用。
```

4. Write lines 3–4 of `docs/90-agent/todo/test-1.md`, replacing the old `title:` and `description:` lines with these two (title 26 欄，description 120 個中文字、全長 184 字；出處：本文 10-15、10-16、10-20、10-21 四段):

```md
title: 測試｜整套偶有重跑就好的紅
description: 現在：整套測試偶爾紅一條、重跑就消失，到 10-21 已有八個不同的測試紅過；最常紅的是 `tests/station-cli.test.js` 首次掃描那條，它的計時斷言（檢查跑多久的那幾行）10-16 到 10-21 已改過三次。缺什麼：其他紅過的測試沒查出原因，機器忙是候選，但沒證實。不補會怎樣：發版前整套可能要多跑幾輪才綠，真的程式錯誤也可能被當成偶發放過。
```

5. Run the check from step 1 again and watch it pass (exit 0, no output). Then `git diff --stat` shows each of the three files with `2 insertions(+), 2 deletions(-)`.

6. Commit:

```
git add docs/90-agent/todo/survey-1.md docs/90-agent/todo/survey-2.md docs/90-agent/todo/test-1.md
git commit -m "docs(todo): survey-1, survey-2, test-1 改寫成 對象｜狀態 與三段式"
```

## Task 3: 改寫 test-14、test-19、test-8

**Files:**
- Modify: `docs/90-agent/todo/test-14.md` — 第 3 行 `title:`、第 4 行 `description:`
- Modify: `docs/90-agent/todo/test-19.md` — 第 3 行 `title:`、第 4 行 `description:`
- Modify: `docs/90-agent/todo/test-8.md` — 第 3 行 `title:`、第 4 行 `description:`
- Read: `tests/station-chartroom.test.js` — test-14 的 description 照原樣寫出這個路徑，不改
- Read: `tests/station-cli.test.js` — test-14 的 description 照原樣寫出這個路徑，不改
- Read: `lib/todo.js` — `parse`（:349）、`gapOf`、`barTitle`（A 組）

**Interfaces:**
- Consumes: `gapOf(description: string) → { now, gap, cost } | null`、`barTitle(title: string) → boolean`，都從 `lib/todo.js` 匯出（A 組）；`parse(text) → { title, description, … }`（lib/todo.js:349）
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

1. Run the check from the repository root and watch it fail (it throws `Error: docs/90-agent/todo/test-14.md`):

```
node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/test-14.md docs/90-agent/todo/test-19.md docs/90-agent/todo/test-8.md
```

2. Write lines 3–4 of `docs/90-agent/todo/test-14.md`, replacing the old `title:` and `description:` lines with these two (title 28 欄，description 115 個中文字、全長 247 字；出處：本文第二段與「為什麼還開著」。標題沿用示意頁；示意頁的 description 草稿寫 await 測試檔與「連跑一百二十七次」，本文沒有，改用本文的 chartroom:114 與 station-cli:248):

```md
title: 測試｜整套才紅的兩個測試偶發
description: 現在：0.111.50 發版後整套連紅兩次，一次是 `tests/station-chartroom.test.js:114` 連不上伺服器（fetch failed），一次是 `tests/station-cli.test.js:248` 首次掃描 3377ms 超過門檻；兩個單獨跑都過，第三次整套才綠。缺什麼：只見過一次，分不出是測試寫法還是程式本身的問題，要等再紅時讀 TAP（測試的輸出紀錄）找原因。不補會怎樣：發版前整套可能又要多跑幾輪，chartroom 那條也沒有別的條目在追。
```

3. Write lines 3–4 of `docs/90-agent/todo/test-19.md`, replacing the old `title:` and `description:` lines with these two (title 26 欄，description 110 個中文字、全長 188 字；出處：本文 2026-11-04 來源、2026-11-08 E 拆檔與 2026-11-09 段):

```md
title: 測試｜整套太慢，等閒時重量
description: 現在：整套測試已照 CPU 數並行（63 個 worker，同時跑測試的行程），超過 90 秒的檔也拆過；11-08 連量三次是 711 到 841 秒，但當時機器上另有 39 到 86 個 node 行程。缺什麼：目標是 4 分鐘以下、連三次全綠，要在主目錄、機器上沒有別的 session 時重量，還沒量到。不補會怎樣：拆檔到底有沒有讓整套變快一直不知道，這條也結不了案。
```

4. Write lines 3–4 of `docs/90-agent/todo/test-8.md`, replacing the old `title:` and `description:` lines with these two (title 24 欄，description 105 個中文字、全長 221 字；出處：本文「來源」、30 項失敗的分類、2026-10-18 與「要做成」):

```md
title: 測試｜三個失敗原因未查明
description: 現在：兩組完整測試同時跑會用光 Windows 的認可量（系統能承諾的虛擬記憶體總量），崩潰特徵 `VirtualAlloc failed`、0xC0000409、0xC000012D 已寫進 README.md。缺什麼：另有三項失敗沒留下錯誤輸出（stderr），在 docs-audit、render-cli、tracked 三個測試檔，多半也是記憶體不足，但沒證實。不補會怎樣：這三項之後單跑整套時再紅，分不出是記憶體還是程式真的有錯。
```

5. Run the check from step 1 again and watch it pass (exit 0, no output). Then `git diff --stat` shows each of the three files with `2 insertions(+), 2 deletions(-)`.

6. Commit:

```
git add docs/90-agent/todo/test-14.md docs/90-agent/todo/test-19.md docs/90-agent/todo/test-8.md
git commit -m "docs(todo): test-14, test-19, test-8 改寫成 對象｜狀態 與三段式"
```

## Coverage

| promise | task |
|---|---|
| `description` 寫成 `現在：<…> 缺什麼：<…> 不補會怎樣：<…>`，三個標記照這個順序各出現一次，每段至少一句。 | Task 1, Task 2, Task 3 |
| 標題寫成 `<對象>｜<狀態>`，全形直線，28 欄上限不變（`MAX_TITLE_WIDTH`，lib/todo.js:108）。 | Task 1, Task 2, Task 3 |
| 本文（來源、要做、完成條件：）不變。 | Task 1, Task 2, Task 3 |
| docs/90-agent/todo/ 下 37 條未完成的條目，標題與 description 全部照 §1 重寫；直接改檔，不加 `edit` 指令。 | Task 1, Task 2, Task 3（本組九條：security-1、stage-agents-10、station-96、survey-1、survey-2、test-1、test-14、test-19、test-8；其餘 28 條在 D1、D2、D3、D5） |
| 改寫只動 title 與 description，本文和其他欄位不動。 | Task 1, Task 2, Task 3 |
