---
status: design-intent
last_verified: 2026-11-13
---

# TODO 條目讓人看懂缺口 — D5 改寫 tour Implementation Plan

**Goal:** 把 `docs/90-agent/todo/tour-2.md` 的 `title:` 與 `description:` 兩行改成「對象｜狀態」與「現在：… 缺什麼：… 不補會怎樣：…」。
**Architecture:** 只動條目檔 frontmatter 的兩行，本文與其他欄位不動。檢查用 A 組從 `lib/todo.js` 匯出的 `gapOf` 與 `barTitle`，以一行 `node -e` 指令跑，不另寫測試檔。
**Tech Stack:** Node.js（repo 現有的 `lib/todo.js` 的 `parse`，lib/todo.js:349-360）；不加依賴。
**Spec:** [2026-11-13-todo-gap-design.md](2026-11-13-todo-gap-design.md)

索引：[2026-11-13-todo-gap-index.md](2026-11-13-todo-gap-index.md)，本組 D5，依賴 A。

## Global Constraints

- 標題 28 欄上限，CJK 一字算 2 欄：`MAX_TITLE_WIDTH = 28`（lib/todo.js:108），欄數由 `width`（lib/handoff.js，lib/todo.js:21 引入）計。
- 標題恰好一個全形直線 `｜`（U+FF5C），兩邊都有字（索引 `## 共用介面` 的 `barTitle`）。
- description 開頭是 `現在：`，`現在：`、`缺什麼：`、`不補會怎樣：` 各恰好一次、照順序、三段都不空（索引 `## 共用介面` 的 `gapOf`）。三段合計約 80 到 150 個中文字，白話，程式名詞後面接白話說明，結尾不放 ` — markdown 連結`（索引 `## 改寫規則`）。
- 內容只取自條目本文；只改 `title:` 和 `description:` 兩行，本文和其他欄位一個字都不動（索引 `## 改寫規則`，spec §5）。
- frontmatter 每個欄位一行：`serialize` 把值裡的空白壓成一格寫成一行（lib/todo.js:362-367），所以 description 必須是單行。
- commit 訊息格式：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。

## Risks

- A 組還沒落地時 `lib/todo.js` 沒有 `gapOf`／`barTitle`，檢查指令會因 `t.gapOf is not a function` 失敗，看起來像「改寫前會紅」但原因不同 — Task 1 — 第 1 步先跑 `node -e "const t=require('./lib/todo.js');console.log(typeof t.gapOf, typeof t.barTitle)"`，兩個都要印 `function`，否則停下等 A 組。
- description 內文若意外含第二個 `現在：` 之類的標記，`gapOf` 回 `null` — Task 1 — 下面寫好的 description 已確認三個標記各一次；照抄，不要改字。

## Task 1: 改寫 tour-2 的標題與敘述

**Files:**
- Modify: `docs/90-agent/todo/tour-2.md` — 第 3 行 `title:` 與第 4 行 `description:` 換成下面兩行，其餘不動
- Read: `lib/todo.js` — `parse`（lib/todo.js:349-360）讀 frontmatter；A 組的 `gapOf`、`barTitle`
- Read: `lib/handoff.js` — `width`，算標題欄數

**Interfaces:**
- Consumes: `gapOf(description: string) → { now: string, gap: string, cost: string } | null` 與 `barTitle(title: string) → boolean`，A 組從 `lib/todo.js` 匯出（索引 `## 共用介面`）；`parse(text: string) → { title, description, ... }`，`lib/todo.js` 既有匯出。
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

新標題 `station 導覽｜已移除待重做` 是 26 欄（`width` 實算；`station ` 8 欄、`導覽` 4、`｜` 2、`已移除待重做` 12），在 28 欄內。新 description 共 139 個中文字（全部 229 個字元），在 80 到 150 之間。每個事實的出處都在本文第 12 到 16 行：導覽 2026-11-02 整組移除（promo 影片、錄影腳本、測試）、只留決定紀錄與封存頁、使用者選 Watch；做完的標準（左側列入口、serve 開得出來、有測試、docs/01-guide/station.md 與 docs/90-agent/reference/station.md 寫著）；事件是要對外展示或錄導覽。

1. 先確認 A 組已落地，再跑檢查，看它失敗（舊 description 沒有標記，`gapOf` 回 `null`，丟出 `Error: docs/90-agent/todo/tour-2.md`）：

   ```
   node -e "const t=require('./lib/todo.js');console.log(typeof t.gapOf, typeof t.barTitle)"
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/tour-2.md
   ```

   第一行要印 `function function`；第二行要以 `Error: docs/90-agent/todo/tour-2.md` 結束、exit code 非 0。

2. Write 這兩行，取代 `docs/90-agent/todo/tour-2.md` 的第 3 行（`title: station 導覽之後做回來`）和第 4 行（`description: 2026-11-02 station 的導覽…`）；第 1、2、5 到 10 行和本文不動：

   In `docs/90-agent/todo/tour-2.md`, lines 3-4 become:

   ```md
   title: station 導覽｜已移除待重做
   description: 現在：2026-11-02 station 的導覽頁（介紹 station 的那一頁）連同宣傳影片、錄影腳本和測試整組刪掉了，只留下當初的決定紀錄和封存頁；使用者決定先觀察不做。 缺什麼：一頁更小的新導覽：station 左側列有入口、從 serve（在本機開 station 網頁的指令）開得出來、有測試守著、兩份 station 說明文件寫著它做什麼。 不補會怎樣：使用者要對外展示 station 或錄講解影片時，沒有導覽頁可用，只能到那時才從頭重做。
   ```

3. 再跑同一條檢查，看它通過（沒有輸出、exit code 0），並確認只有這兩行變了：

   ```
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/tour-2.md
   git diff --stat docs/90-agent/todo/tour-2.md
   ```

   `git diff --stat` 要是 `1 file changed, 2 insertions(+), 2 deletions(-)`。

4. Commit：

   ```
   git add docs/90-agent/todo/tour-2.md
   git commit -m "docs(todo): tour-2 title and description in 現在／缺什麼／不補會怎樣 form"
   ```

## Coverage

| promise | task |
|---|---|
| `description` 寫成 `現在：<…> 缺什麼：<…> 不補會怎樣：<…>`，三個標記照這個順序各出現一次，每段至少一句。 | Task 1 |
| 標題寫成 `<對象>｜<狀態>`，全形直線，28 欄上限不變（`MAX_TITLE_WIDTH`，lib/todo.js:108）。 | Task 1 |
| 本文（來源、要做、完成條件：）不變。 | Task 1 |
| docs/90-agent/todo/ 下 37 條未完成的條目，標題與 description 全部照 §1 重寫；直接改檔，不加 `edit` 指令。 | Task 1（本組只負責 tour-2 一條；其餘 36 條在 D1 到 D4） |
| 改寫只動 title 與 description，本文和其他欄位不動。 | Task 1 |
