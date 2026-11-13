---
status: design-intent
last_verified: 2026-11-13
---

# TODO 條目改寫 D1（agent 到 design）Implementation Plan

**Goal:** 把 docs/90-agent/todo/ 下 agent-2、audit-1、audit-10、await-15、away-5、away-6、build-17、chartroom-1、design-16 九條條目的 `title:` 與 `description:` 改寫成「對象｜狀態」標題與「現在／缺什麼／不補會怎樣」三段式敘述。
**Architecture:** 每條條目只換 frontmatter 的兩行，新文字已逐字寫在本 plan，照抄即可。檢查用 A 組匯出的 `gapOf` 與 `barTitle`（lib/todo.js），以 `parse` 讀檔後判斷；不寫測試檔。三個任務各改三條，照索引 owns 欄的順序。
**Tech Stack:** Node（`node -e`），lib/todo.js 的 `parse`、`gapOf`、`barTitle`；無新依賴。
**Spec:** [2026-11-13-todo-gap-design.md](2026-11-13-todo-gap-design.md)

索引：[2026-11-13-todo-gap-index.md](2026-11-13-todo-gap-index.md)，本組是 D1，依賴 A 組。

## Global Constraints

- 標題上限 `MAX_TITLE_WIDTH = 28` 欄（lib/todo.js:108），寬度由 lib/handoff.js 的 `width` 計算，CJK 與全形字元（含 `｜`、`，`）一字算 2 欄。
- 標題恰好一個全形直線 `｜`（U+FF5C），兩邊都有字（`barTitle`，索引 `## 共用介面`）。
- description 是一行 `現在：… 缺什麼：… 不補會怎樣：…`，三個標記各出現一次、照順序、每段非空（`gapOf`，索引 `## 共用介面`）；三段合計約 80 到 150 個中文字；結尾不放 ` — markdown 連結`。
- 只改 `title:` 與 `description:` 兩行；`label`、`state`、`link`、`group`、`timing`、`stamp` 與本文一個字都不動，行尾格式照原檔。
- commit 訊息符合 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- implementer 只跑本任務的檢查指令，不跑全套測試。

## Risks

- A 組的 `gapOf`、`barTitle` 尚未落地時，檢查指令會丟 `TypeError: t.gapOf is not a function`，看起來也是「失敗」 — Task 1、2、3 — 每個任務的第 1 步確認失敗訊息是 `Error: docs/90-agent/todo/<id>.md`；是 TypeError 就停下回報，A 組還沒做完。
- 條目檔在 plan 寫完後被別人改過（例如重蓋 `stamp`、改了標題） — Task 1、2、3 — 換行前先比對第 3 行是不是步驟裡寫的舊標題、第 4 行是不是 `description:` 開頭；不一致就停下回報，不要硬蓋。
- 編輯器改掉行尾或加上 BOM，造成整檔 diff — Task 1、2、3 — commit 前跑 `git diff --stat`，每個檔必須是 `2 insertions(+), 2 deletions(-)`。

## Task 1: 改寫 agent-2、audit-1、audit-10

**Files:**
- Modify: `docs/90-agent/todo/agent-2.md` — 第 3、4 行（title、description）
- Modify: `docs/90-agent/todo/audit-1.md` — 第 3、4 行（title、description）
- Modify: `docs/90-agent/todo/audit-10.md` — 第 3、4 行（title、description）
- Read: `lib/todo.js` — `parse`（既有匯出，lib/todo.js:349-360）、`gapOf`、`barTitle`（A 組匯出），只在檢查指令裡呼叫，不改
- Read: `.fankeel/docs.json` — 只是 audit-1 新 description 裡提到的檔名，不必打開、不改
- Read: `scripts/docs-move.js` — 只是 audit-1 新 description 裡提到的檔名，不必打開、不改
- Read: `tests/serve.test.js` — 只是 audit-10 新 description 裡提到的檔名，不必打開、不改

**Interfaces:**
- Consumes: `parse(text: string) → { title, description, … }`（lib/todo.js）；`gapOf(description: string) → { now, gap, cost } | null`、`barTitle(title: string) → boolean`（A 組，索引 `## 共用介面`）
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

1. Run the check from the repository root and watch it fail with `Error: docs/90-agent/todo/agent-2.md` (a `TypeError` means group A has not landed — stop):

   ```sh
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/agent-2.md docs/90-agent/todo/audit-1.md docs/90-agent/todo/audit-10.md
   ```

2. Write lines 3-4 of `docs/90-agent/todo/agent-2.md`, replacing `title: Agent Teams 能不能進 fankeel` and the `description:` line below it (title 25 欄，description 136 個中文字):

   ```md
   title: Agent Teams｜判定暫不採用
   description: 現在：Agent Teams 是 Claude Code 的實驗功能，讓幾個 agent 當隊友互相溝通；2026-11-09 的判決認為 fankeel 暫不採用。 缺什麼：它的開關是整個 session 一起開，不能只開一站；隊友的 transcript（對話紀錄檔）放在哪裡沒有文件；fankeel 也沒有需要兩個 agent 中途商量的站。 不補會怎樣：條件沒到就硬接，station 和用量統計讀不到隊友的紀錄，審查者也會和被審查者對話、失去獨立性；所以先放觀察，三個條件都成立再重新判一次。
   ```

3. Write lines 3-4 of `docs/90-agent/todo/audit-1.md`, replacing `title: Trovara 的 docs 搬到 preset` and the `description:` line below it (title 26 欄，description 129 個中文字):

   ```md
   title: Trovara 文件｜等新機器再搬
   description: 現在：Trovara 這個專案的文件還放在舊的 preset（文件分類範本）裡；搬移工具 `docs-move.js` 已經寫好，能先列出搬移表，核可後再照表搬。 缺什麼：要在新機器的 Trovara 上實際跑一次搬移，再分批跑 `/fankeel-audit`（文件審查），確認沒有斷掉的引用。 不補會怎樣：Trovara 的 `.fankeel/docs.json`（記錄文件放在哪的設定檔）一直指向舊 preset，文件停在舊的分類；這是使用者決定延後的，等他換到新機器測試時才動。
   ```

4. Write lines 3-4 of `docs/90-agent/todo/audit-10.md`, replacing `title: serve.test 377-411 不穩` and the `description:` line below it (title 26 欄，description 116 個中文字):

   ```md
   title: 測試｜serve 重啟測試偶發紅
   description: 現在：`tests/serve.test.js` 第 377 到 411 行測的是 station 程式換過版本、fingerprint（程式檔的指紋）對不上時，serve 會把舊的停掉重開；2026-11-12 的 audit 中，verify 標出這段偶爾會紅。 缺什麼：還不知道是哪裡的競態（兩件事搶先後順序）造成的。 不補會怎樣：全套測試偶爾無故變紅，分不清是真壞還是運氣差；下次再紅時要查出原因並修好，修完連跑 20 次全綠才算完成。
   ```

5. Run the same check again and watch it pass (no output, exit 0), then confirm each file shows `2 insertions(+), 2 deletions(-)`:

   ```sh
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/agent-2.md docs/90-agent/todo/audit-1.md docs/90-agent/todo/audit-10.md
   git diff --stat -- docs/90-agent/todo/agent-2.md docs/90-agent/todo/audit-1.md docs/90-agent/todo/audit-10.md
   ```

6. Commit:

   ```sh
   git add docs/90-agent/todo/agent-2.md docs/90-agent/todo/audit-1.md docs/90-agent/todo/audit-10.md
   git commit -m "docs(todo): rewrite agent-2, audit-1, audit-10 as 對象｜狀態 with 現在／缺什麼／不補會怎樣"
   ```

## Task 2: 改寫 await-15、away-5、away-6

**Files:**
- Modify: `docs/90-agent/todo/await-15.md` — 第 3、4 行（title、description）
- Modify: `docs/90-agent/todo/away-5.md` — 第 3、4 行（title、description）
- Modify: `docs/90-agent/todo/away-6.md` — 第 3、4 行（title、description）
- Read: `lib/todo.js` — `parse`（既有匯出，lib/todo.js:349-360）、`gapOf`、`barTitle`（A 組匯出），只在檢查指令裡呼叫，不改
- Read: `lib/guard.js` — 只是 away-5 新 description 裡提到的檔名，不必打開、不改

**Interfaces:**
- Consumes: `parse(text: string) → { title, description, … }`（lib/todo.js）；`gapOf(description: string) → { now, gap, cost } | null`、`barTitle(title: string) → boolean`（A 組，索引 `## 共用介面`）
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

1. Run the check from the repository root and watch it fail with `Error: docs/90-agent/todo/await-15.md` (a `TypeError` means group A has not landed — stop):

   ```sh
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/await-15.md docs/90-agent/todo/away-5.md docs/90-agent/todo/away-6.md
   ```

2. Write lines 3-4 of `docs/90-agent/todo/await-15.md`, replacing `title: await 測試偶發紅` and the `description:` line below it (title 24 欄，description 125 個中文字):

   ```md
   title: 測試｜await 閘門頁偶發紅
   description: 現在：await 測試檔裡檢查 land（收尾）階段交接時會印出閘門分頁的那條測試，2026-10-25 在全套測試中紅過一次，單獨重跑是綠的，之後連跑 127 次也都綠。 缺什麼：原因不明，當時的錯誤輸出已經被覆蓋，沒有留下可查的訊息。 不補會怎樣：它可能哪天又紅，讓全套結果不可信；再紅時要先存下 suite.tap（全套測試的結果檔）裡的錯誤訊息，再找原因。
   ```

3. Write lines 3-4 of `docs/90-agent/todo/away-5.md`, replacing `title: 確認 auto mode 硬停實測` and the `description:` line below it (title 26 欄，description 122 個中文字):

   ```md
   title: auto mode 硬停｜沒實測紀錄
   description: 現在：在 auto mode（不必每步確認的自動模式）下，`lib/guard.js` 的 decider（決定要不要硬停、等人回答的判斷）有沒有真的實測過，目前不確定；使用者已決定不主動去跑。 缺什麼：一份實測紀錄，可能在 task-20261104T200130 的紀錄或 away-1 那張條目裡，找不到就要實跑一次。 不補會怎樣：沒辦法確定真實 auto mode 下硬停會照設計發生；等有人真的遇到硬停，再拿那次紀錄對照 decider。
   ```

4. Write lines 3-4 of `docs/90-agent/todo/away-6.md`, replacing `title: 外部事件叫醒、無人值守開工` and the `description:` line below it (title 26 欄，description 145 個中文字):

   ```md
   title: 外部事件叫醒｜五前提未成立
   description: 現在：這是觀察中的方向，想讓 GitHub issue、飛書訊息這類外部事件叫醒 fankeel，沒人在旁邊也能自己開工。 缺什麼：五個前提都還沒成立：誰能下令的委託人模型、task 結束後還留著的狀態與佇列、對外訊息只送一次、host 能以伺服器模式常駐、無人在座時的硬性花費上限。 不補會怎樣：前提不到就先建，可能沒人授權就開工、重複送信、花費沒有上限；五個都成立後再另開判決決定建不建。
   ```

5. Run the same check again and watch it pass (no output, exit 0), then confirm each file shows `2 insertions(+), 2 deletions(-)`:

   ```sh
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/await-15.md docs/90-agent/todo/away-5.md docs/90-agent/todo/away-6.md
   git diff --stat -- docs/90-agent/todo/await-15.md docs/90-agent/todo/away-5.md docs/90-agent/todo/away-6.md
   ```

6. Commit:

   ```sh
   git add docs/90-agent/todo/await-15.md docs/90-agent/todo/away-5.md docs/90-agent/todo/away-6.md
   git commit -m "docs(todo): rewrite await-15, away-5, away-6 as 對象｜狀態 with 現在／缺什麼／不補會怎樣"
   ```

## Task 3: 改寫 build-17、chartroom-1、design-16

**Files:**
- Modify: `docs/90-agent/todo/build-17.md` — 第 3、4 行（title、description）
- Modify: `docs/90-agent/todo/chartroom-1.md` — 第 3、4 行（title、description）
- Modify: `docs/90-agent/todo/design-16.md` — 第 3、4 行（title、description）
- Read: `lib/todo.js` — `parse`（既有匯出，lib/todo.js:349-360）、`gapOf`、`barTitle`（A 組匯出），只在檢查指令裡呼叫，不改

**Interfaces:**
- Consumes: `parse(text: string) → { title, description, … }`（lib/todo.js）；`gapOf(description: string) → { now, gap, cost } | null`、`barTitle(title: string) → boolean`（A 組，索引 `## 共用介面`）
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

1. Run the check from the repository root and watch it fail with `Error: docs/90-agent/todo/build-17.md` (a `TypeError` means group A has not landed — stop):

   ```sh
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/build-17.md docs/90-agent/todo/chartroom-1.md docs/90-agent/todo/design-16.md
   ```

2. Write lines 3-4 of `docs/90-agent/todo/build-17.md`, replacing `title: knip unused exports 未開` and the `description:` line below it (title 26 欄，description 117 個中文字):

   ```md
   title: knip｜未用 export 檢查關著
   description: 現在：knip（找出沒被用到的程式碼的工具）的「未用 export」這一格檢查關著，因為它認不得 CommonJS 用 namespace 取用函式的寫法；2026-11-11 用 6.45.1 重量，仍追不到 clearBadge。 缺什麼：要等 knip 出新版認得這種寫法，再把 knip.json 的這一格打開。 不補會怎樣：這格關著，真正沒用到的 export（對外匯出的函式）不會被抓出來；現在打開則會報出 500 多個、混著大量誤報，分不出真假。
   ```

3. Write lines 3-4 of `docs/90-agent/todo/chartroom-1.md`, replacing `title: chartroom 改動補回上游` and the `description:` line below it (title 27 欄，description 119 個中文字):

   ```md
   title: chartroom｜改動還沒補回上游
   description: 現在：fankeel 裡的 chartroom（排節點與連線版面的程式）副本已經比上游 Chartroom repo（77bef70）新，多了置中、lane、fork 等改動；使用者決定外部 repo 先不動，等這份用好再獨立拉出去。 缺什麼：要把 12 個檔的改動移植回上游，並改上游測試的 12 處預期、補一個 lane-fork 測試。 不補會怎樣：兩份程式一直對不上，日後把 chartroom 獨立拉出去時，上游少了這些改動，也沒有測試保護。
   ```

4. Write lines 3-4 of `docs/90-agent/todo/design-16.md`, replacing `title: 三種設定並排畫同一張示意頁` and the `description:` line below it (title 27 欄，description 104 個中文字):

   ```md
   title: design 模型｜等用量重置比較
   description: 現在：design 關（畫示意頁的階段）目前用 Opus 5.5 medium；使用者選了做一次並排比較，但要等 design 規則改完，而且每週用量重置（11-12 時七天額度已用 91%）。 缺什麼：用 Opus 5.5 medium、Opus 5.5 high、Fable 5.2 medium 各畫同一個畫面的示意頁，並排給使用者挑。 不補會怎樣：無從判斷 design 關該不該長期調高 effort（思考力度）或換模型，示意頁的品質停在現況。
   ```

5. Run the same check again and watch it pass (no output, exit 0), then confirm each file shows `2 insertions(+), 2 deletions(-)`:

   ```sh
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/build-17.md docs/90-agent/todo/chartroom-1.md docs/90-agent/todo/design-16.md
   git diff --stat -- docs/90-agent/todo/build-17.md docs/90-agent/todo/chartroom-1.md docs/90-agent/todo/design-16.md
   ```

6. Commit:

   ```sh
   git add docs/90-agent/todo/build-17.md docs/90-agent/todo/chartroom-1.md docs/90-agent/todo/design-16.md
   git commit -m "docs(todo): rewrite build-17, chartroom-1, design-16 as 對象｜狀態 with 現在／缺什麼／不補會怎樣"
   ```

## Coverage

| promise | task |
|---|---|
| `description` 寫成 `現在：<…> 缺什麼：<…> 不補會怎樣：<…>`，三個標記照這個順序各出現一次，每段至少一句。 | Task 1, Task 2, Task 3（本組九條；`gapOf` 檢查） |
| 標題寫成 `<對象>｜<狀態>`，全形直線，28 欄上限不變（`MAX_TITLE_WIDTH`，lib/todo.js:108）。 | Task 1, Task 2, Task 3（本組九條；`barTitle` 檢查，每條欄數寫在步驟裡） |
| 本文（來源、要做、完成條件：）不變。 | Task 1, Task 2, Task 3（只換第 3、4 行，`git diff --stat` 確認） |
| docs/90-agent/todo/ 下 37 條未完成的條目，標題與 description 全部照 §1 重寫；直接改檔，不加 `edit` 指令。 | Task 1, Task 2, Task 3（本組九條；其餘 28 條在 D2 到 D5 組） |
| 改寫只動 title 與 description，本文和其他欄位不動。 | Task 1, Task 2, Task 3 |
