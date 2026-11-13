---
status: design-intent
last_verified: 2026-11-13
---

# TODO 條目讓人看懂缺口 — D2 改寫 entry 到 foreign Implementation Plan

**Goal:** 把 entry-1、entry-4、explain-2、flaky-1、flaky-3、flaky-4、flaky-5、flaky-6、foreign-1 九條條目的 `title:` 與 `description:` 兩行改成「對象｜狀態」與「現在：… 缺什麼：… 不補會怎樣：…」。
**Architecture:** 只動每個條目檔 frontmatter 的兩行，本文與其他欄位不動；九條分三個任務、每個任務三個檔，照索引 owns 欄的順序。檢查用 A 組從 `lib/todo.js` 匯出的 `gapOf` 與 `barTitle`，以一行 `node -e` 指令跑，不另寫測試檔。
**Tech Stack:** Node.js（repo 現有的 `lib/todo.js` 的 `parse`，lib/todo.js:349-360）；不加依賴。
**Spec:** [2026-11-13-todo-gap-design.md](2026-11-13-todo-gap-design.md)

索引：[2026-11-13-todo-gap-index.md](2026-11-13-todo-gap-index.md)，本組 D2，依賴 A。

## Global Constraints

- 標題 28 欄上限，CJK 一字算 2 欄：`MAX_TITLE_WIDTH = 28`（lib/todo.js:108），欄數由 `width`（lib/handoff.js，lib/todo.js:21 引入）計。
- 標題恰好一個全形直線 `｜`（U+FF5C），兩邊都有字（索引 `## 共用介面` 的 `barTitle`）。
- description 開頭是 `現在：`，`現在：`、`缺什麼：`、`不補會怎樣：` 各恰好一次、照順序、三段都不空（索引 `## 共用介面` 的 `gapOf`）。三段合計約 80 到 150 個中文字，白話，程式名詞後面接白話說明，結尾不放 ` — markdown 連結`（索引 `## 改寫規則`）。
- 內容只取自條目本文；只改 `title:` 和 `description:` 兩行，本文和其他欄位一個字都不動（索引 `## 改寫規則`，spec §5）。entry-1 與 entry-4 沒有 `label:` 行，維持沒有。
- frontmatter 每個欄位一行：`serialize` 把值裡的空白壓成一格寫成一行（lib/todo.js:362-367），所以 description 必須是單行。下面九組兩行都已用 `parse` 實際讀回，title 與 description 與寫入的字串完全相同。
- commit 訊息格式：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（.fankeel/profile.json:24 `commit.format`）。

## Risks

- A 組還沒落地時 `lib/todo.js` 沒有 `gapOf`／`barTitle`，檢查指令會因 `t.gapOf is not a function` 失敗，看起來像「改寫前會紅」但原因不同 — Task 1、2、3 — 每個任務第 1 步先跑 `node -e "const t=require('./lib/todo.js');console.log(typeof t.gapOf, typeof t.barTitle)"`，兩個都要印 `function`，否則停下等 A 組。
- description 內文若意外含第二個 `現在：` 之類的標記，`gapOf` 回 `null` — Task 1、2、3 — 下面寫好的九條 description 已用腳本確認三個標記各一次、照順序；照抄，不要改字。
- entry-1 與 entry-4 沒有 `label:` 行，`title:` 在第 2 行、`description:` 在第 3 行，其餘七條在第 3、4 行；照行號換錯會蓋掉 `label:` 或 `state:` — Task 1 — 第 5 步的 `git diff --stat` 每個檔都要是 2 insertions、2 deletions，並目視 diff 只出現 `title:`／`description:` 兩行。

## Task 1: 改寫 entry-1、entry-4、explain-2 的標題與敘述

**Files:**
- Modify: `docs/90-agent/todo/entry-1.md` — 第 2 行 `title:` 與第 3 行 `description:` 換成下面兩行，其餘不動（本檔沒有 `label:`）
- Modify: `docs/90-agent/todo/entry-4.md` — 第 2 行 `title:` 與第 3 行 `description:` 換成下面兩行，其餘不動（本檔沒有 `label:`）
- Modify: `docs/90-agent/todo/explain-2.md` — 第 3 行 `title:` 與第 4 行 `description:` 換成下面兩行，其餘不動
- Read: `lib/todo.js` — `parse`（lib/todo.js:349-360）讀 frontmatter；A 組的 `gapOf`、`barTitle`
- Read: `lib/handoff.js` — `width`，算標題欄數

**Interfaces:**
- Consumes: `gapOf(description: string) → { now: string, gap: string, cost: string } | null` 與 `barTitle(title: string) → boolean`，A 組從 `lib/todo.js` 匯出（索引 `## 共用介面`）；`parse(text: string) → { title, description, ... }`，`lib/todo.js` 既有匯出。
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

欄數與字數（`width` 與 `[一-鿿]` 實算）：

| 條目 | 新標題 | 欄數 | description 中文字 | 全部字元 | 事實出處（本文） |
|---|---|---|---|---|---|
| entry-1 | `多平台交付｜等第二平台再定` | 26 | 129 | 356 | 第 11 行（簡報 §2.7 比較 caveman compile.mjs 與 SEPIA symlink 四平台；hook 對等只查過兩個）、第 13 行（三種走法、Windows symlink 18 bytes） |
| entry-4 | `station 圖｜gate 標記未實測` | 27 | 129 | 214 | 第 10 行（只用假 DOM 測過）、第 12 行（真 station 拍到拖拉前後）、第 20、22 行（第 2 步：真 gate 標記 node、「標記：」行、hooks/gate.js 收到） |
| explain-2 | `講解影片｜等發版需要時再做` | 26 | 124 | 215 | 第 12 行（第四層、3Blue1Brown、本機 TTS、10-05 放 Watch、成本太高、tour-record.js 11-02 移除看 tour-2、記下時間與錢再決定固定流程） |

1. 先確認 A 組已落地，再跑檢查，看它失敗（舊 description 沒有標記，`gapOf` 回 `null`，丟出 `Error: docs/90-agent/todo/entry-1.md`）：

   ```
   node -e "const t=require('./lib/todo.js');console.log(typeof t.gapOf, typeof t.barTitle)"
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/entry-1.md docs/90-agent/todo/entry-4.md docs/90-agent/todo/explain-2.md
   ```

   第一行要印 `function function`；第二行要以 `Error: docs/90-agent/todo/entry-1.md` 結束、exit code 非 0。

2. Write 這兩行，取代 `docs/90-agent/todo/entry-1.md` 的第 2 行（`title: 多目標交付要不要 compiler`）和第 3 行（`description: 多目標交付要不要 compiler：SEPIA…`）；第 1 行、第 4 到 9 行和本文不動：

   In `docs/90-agent/todo/entry-1.md`, lines 2-3 become:

   ```md
   title: 多平台交付｜等第二平台再定
   description: 現在：簡報比較過兩種把 fankeel 交付到多個 host（像 Gemini CLI、Codex CLI 這類跑 agent 的程式）的做法：caveman 用 compile.mjs 編出各平台的檔，SEPIA 用 symlink（檔案捷徑）支援四個平台。 缺什麼：要走 compiler、實體複製加 CI 比對，還是 symlink，還沒決定；hook（在固定時機自動跑的腳本）在別的 host 有沒有對應的，只查過 Gemini CLI 的 BeforeAgent 與 Codex CLI 的 UserPromptSubmit 兩個。 不補會怎樣：第二個 host 的使用者出現時沒有現成做法，而且 Windows 上的 symlink 只會變成 18 bytes 的純文字檔，照搬 SEPIA 行不通。
   ```

3. Write 這兩行，取代 `docs/90-agent/todo/entry-4.md` 的第 2 行（`title: station 圖需要真瀏覽器驗證`）和第 3 行（`description: mermaid 圖與 gate 標記只用假 DOM 測過…`）；第 1 行、第 4 到 8 行和本文不動：

   In `docs/90-agent/todo/entry-4.md`, lines 2-3 become:

   ```md
   title: station 圖｜gate 標記未實測
   description: 現在：docs 閱讀框裡的 mermaid 圖（用文字畫的流程圖）可以拖拉，已在真的 station 上拍到拖拉前後的截圖。 缺什麼：第 2 步還沒做：沒有人在真的 gate 頁（使用者作答的網頁）上標記 node 並送出，看答案檔有沒有「標記：」那一行、hooks/gate.js（收答案的腳本）有沒有收到。 不補會怎樣：gate 頁的標記只在假 DOM（測試用的模擬網頁）上測過，真的標記時答案有沒有送到，目前沒有任何證據。
   ```

4. Write 這兩行，取代 `docs/90-agent/todo/explain-2.md` 的第 3 行（`title: 發版時做講解影片`）和第 4 行（`description: Karpathy 的第四層：…`）；第 1、2 行、第 5 到 10 行和本文不動：

   In `docs/90-agent/todo/explain-2.md`, lines 3-4 become:

   ```md
   title: 講解影片｜等發版需要時再做
   description: 現在：Karpathy 四層做法的第四層，是為題目做 3Blue1Brown 風格的講解影片，旁白用本機免費的 TTS（文字轉語音）；2026-10-05 決定先放 Watch，因為每個任務都做一條成本太高。 缺什麼：還沒真的做過一條；原本的錄影腳本 tour-record.js 已在 11-02 移除，要用時先看 tour-2 那一條。 不補會怎樣：不知道做一條影片要花多少時間與錢，就沒辦法決定要不要把它變成發版的固定流程。
   ```

5. 再跑同一條檢查，看它通過（沒有輸出、exit code 0），並確認每個檔只有這兩行變了：

   ```
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/entry-1.md docs/90-agent/todo/entry-4.md docs/90-agent/todo/explain-2.md
   git diff --stat docs/90-agent/todo/entry-1.md docs/90-agent/todo/entry-4.md docs/90-agent/todo/explain-2.md
   ```

   `git diff --stat` 要是 `3 files changed, 6 insertions(+), 6 deletions(-)`，每個檔 `2 +-`。

6. Commit：

   ```
   git add docs/90-agent/todo/entry-1.md docs/90-agent/todo/entry-4.md docs/90-agent/todo/explain-2.md
   git commit -m "docs(todo): entry-1, entry-4, explain-2 title and description in 現在／缺什麼／不補會怎樣 form"
   ```

## Task 2: 改寫 flaky-1、flaky-3、flaky-4 的標題與敘述

**Files:**
- Modify: `docs/90-agent/todo/flaky-1.md` — 第 3 行 `title:` 與第 4 行 `description:` 換成下面兩行，其餘不動
- Modify: `docs/90-agent/todo/flaky-3.md` — 第 3 行 `title:` 與第 4 行 `description:` 換成下面兩行，其餘不動
- Modify: `docs/90-agent/todo/flaky-4.md` — 第 3 行 `title:` 與第 4 行 `description:` 換成下面兩行，其餘不動
- Read: `lib/todo.js` — `parse`（lib/todo.js:349-360）讀 frontmatter；A 組的 `gapOf`、`barTitle`
- Read: `lib/handoff.js` — `width`，算標題欄數

**Interfaces:**
- Consumes: `gapOf(description: string) → { now: string, gap: string, cost: string } | null` 與 `barTitle(title: string) → boolean`，A 組從 `lib/todo.js` 匯出（索引 `## 共用介面`）；`parse(text: string) → { title, description, ... }`，`lib/todo.js` 既有匯出。
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

欄數與字數（`width` 與 `[一-鿿]` 實算）。flaky-1 的標題沿用示意頁 `data-rows` 的草稿，description 由草稿加上本文的 10-16 重跑結果改寫：

| 條目 | 新標題 | 欄數 | description 中文字 | 全部字元 | 事實出處（本文） |
|---|---|---|---|---|---|
| flaky-1 | `測試｜reviewcheck 偶發紅` | 24 | 129 | 190 | 第 4 行（「the three tables…」整套失敗一次、單跑綠）、第 12 行（沒留錯誤訊息、時間假設太緊）、第 14 行（10-16 安靜機器連跑三次沒重現、紅燈都在並行負載下） |
| flaky-3 | `測試｜inject 髒檔偶發紅` | 23 | 124 | 220 | 第 4 行（測試名、git 逾時會讓它通過所以不是逾時）、第 12 行（單跑綠、沒留錯誤訊息）、第 14 行（10-16 連跑三次沒重現） |
| flaky-4 | `測試｜task-worktree 偶發紅` | 26 | 116 | 210 | 第 4 行（測試名、沒有時間上限）、第 12 行（單跑綠、沒留錯誤訊息）、第 14 行（10-16 連跑三次沒重現） |

1. 先確認 A 組已落地，再跑檢查，看它失敗（舊 description 沒有標記，`gapOf` 回 `null`，丟出 `Error: docs/90-agent/todo/flaky-1.md`）：

   ```
   node -e "const t=require('./lib/todo.js');console.log(typeof t.gapOf, typeof t.barTitle)"
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/flaky-1.md docs/90-agent/todo/flaky-3.md docs/90-agent/todo/flaky-4.md
   ```

   第一行要印 `function function`；第二行要以 `Error: docs/90-agent/todo/flaky-1.md` 結束、exit code 非 0。

2. Write 這兩行，取代 `docs/90-agent/todo/flaky-1.md` 的第 3 行（`title: reviewcheck 偶發失敗`）和第 4 行（`description: reviewcheck.test.js「the three tables…」…`）；第 1、2 行、第 5 到 10 行和本文不動：

   In `docs/90-agent/todo/flaky-1.md`, lines 3-4 become:

   ```md
   title: 測試｜reviewcheck 偶發紅
   description: 現在：reviewcheck.test.js 的「the three tables…」在整套測試（全部測試一起跑）裡失敗過一次，單獨跑都是綠的；10-16 在安靜的機器上連跑整套三次也沒重現。 缺什麼：失敗那次沒留下錯誤訊息，原因查不到；幾次紅燈都出在好幾套測試同時跑的時候。 不補會怎樣：整套偶爾會紅，每次都得重跑才知道是不是真的壞了，測試的時間假設太緊這類問題也一直找不出來。
   ```

3. Write 這兩行，取代 `docs/90-agent/todo/flaky-3.md` 的第 3 行（`title: inject 髒檔測試偶發失敗`）和第 4 行（`description: inject.test.js「a file dirty before…」…`）；第 1、2 行、第 5 到 10 行和本文不動：

   In `docs/90-agent/todo/flaky-3.md`, lines 3-4 become:

   ```md
   title: 測試｜inject 髒檔偶發紅
   description: 現在：inject.test.js 的「a file dirty before the task started is not claimed」（任務開始前就改過的檔，不算進這個任務）在整套測試裡失敗過一次，單獨跑都是綠的；git 逾時會讓它通過，所以不是逾時造成的。 缺什麼：那次沒留下錯誤訊息，原因查不到；10-16 在安靜的機器上連跑整套三次也沒重現。 不補會怎樣：整套偶爾會紅，每次都得重跑才知道是不是真的壞了，真正的原因一直藏著。
   ```

4. Write 這兩行，取代 `docs/90-agent/todo/flaky-4.md` 的第 3 行（`title: task-worktree 偶發失敗`）和第 4 行（`description: task-worktree.test.js「without the key…」…`）；第 1、2 行、第 5 到 10 行和本文不動：

   In `docs/90-agent/todo/flaky-4.md`, lines 3-4 become:

   ```md
   title: 測試｜task-worktree 偶發紅
   description: 現在：task-worktree.test.js 的「without the key, start opens no worktree」在整套測試裡失敗過一次，單獨跑都是綠的；worktree 是任務專用的獨立工作目錄，這個測試沒有自己的時間上限。 缺什麼：那次沒留下錯誤訊息，原因查不到；10-16 在安靜的機器上連跑整套三次也沒重現。 不補會怎樣：整套偶爾會紅，每次都得重跑才知道是不是真的壞了，真正的原因一直藏著。
   ```

5. 再跑同一條檢查，看它通過（沒有輸出、exit code 0），並確認每個檔只有這兩行變了：

   ```
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/flaky-1.md docs/90-agent/todo/flaky-3.md docs/90-agent/todo/flaky-4.md
   git diff --stat docs/90-agent/todo/flaky-1.md docs/90-agent/todo/flaky-3.md docs/90-agent/todo/flaky-4.md
   ```

   `git diff --stat` 要是 `3 files changed, 6 insertions(+), 6 deletions(-)`，每個檔 `2 +-`。

6. Commit：

   ```
   git add docs/90-agent/todo/flaky-1.md docs/90-agent/todo/flaky-3.md docs/90-agent/todo/flaky-4.md
   git commit -m "docs(todo): flaky-1, flaky-3, flaky-4 title and description in 現在／缺什麼／不補會怎樣 form"
   ```

## Task 3: 改寫 flaky-5、flaky-6、foreign-1 的標題與敘述

**Files:**
- Modify: `docs/90-agent/todo/flaky-5.md` — 第 3 行 `title:` 與第 4 行 `description:` 換成下面兩行，其餘不動
- Modify: `docs/90-agent/todo/flaky-6.md` — 第 3 行 `title:` 與第 4 行 `description:` 換成下面兩行，其餘不動
- Modify: `docs/90-agent/todo/foreign-1.md` — 第 3 行 `title:` 與第 4 行 `description:` 換成下面兩行，其餘不動（舊 description 結尾的 ` — [sessions.js](scripts/sessions.js).` 一併拿掉，`link:` 欄已有）
- Read: `lib/todo.js` — `parse`（lib/todo.js:349-360）讀 frontmatter；A 組的 `gapOf`、`barTitle`
- Read: `lib/handoff.js` — `width`，算標題欄數

**Interfaces:**
- Consumes: `gapOf(description: string) → { now: string, gap: string, cost: string } | null` 與 `barTitle(title: string) → boolean`，A 組從 `lib/todo.js` 匯出（索引 `## 共用介面`）；`parse(text: string) → { title, description, ... }`，`lib/todo.js` 既有匯出。
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

欄數與字數（`width` 與 `[一-鿿]` 實算）：

| 條目 | 新標題 | 欄數 | description 中文字 | 全部字元 | 事實出處（本文） |
|---|---|---|---|---|---|
| flaky-5 | `測試｜serve 整套下偶發紅` | 24 | 126 | 227 | 第 4 行（probe 與 health、10-16 紅三次、單跑 13/13）、第 12 行（測試名、300 到 500 毫秒 HTTP 逾時、計時太緊或和 127.0.0.1:28888 監控站撞到） |
| flaky-6 | `station｜加入測試偶發紅` | 23 | 115 | 277 | 第 4 行（10-22 紅一次、單檔連跑 8 次綠）、第 12 行（測試名、500ms health 探測判成 dead 或 catch 吞掉寫 roots.json 的錯、斷言訊息已改成印細節） |
| foreign-1 | `別專案試跑｜等 RH 環境備妥` | 26 | 113 | 272 | 第 4 行（證據幾乎全來自這一個 repo）、第 12 行（sessions.js --breakdowns 數的四種）、第 16 行（11-01 改 RH、clone、Lumos X 與 Remote X、Datapath、NAS、跑滿一週）、第 12 行完成條件（崩了幾次、哪一種最多） |

1. 先確認 A 組已落地，再跑檢查，看它失敗（舊 description 沒有標記，`gapOf` 回 `null`，丟出 `Error: docs/90-agent/todo/flaky-5.md`）：

   ```
   node -e "const t=require('./lib/todo.js');console.log(typeof t.gapOf, typeof t.barTitle)"
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/flaky-5.md docs/90-agent/todo/flaky-6.md docs/90-agent/todo/foreign-1.md
   ```

   第一行要印 `function function`；第二行要以 `Error: docs/90-agent/todo/flaky-5.md` 結束、exit code 非 0。

2. Write 這兩行，取代 `docs/90-agent/todo/flaky-5.md` 的第 3 行（`title: serve 測試整套負載下偶發失敗`）和第 4 行（`description: serve.test.js 的 probe 與 health 測試…`）；第 1、2 行、第 5 到 10 行和本文不動：

   In `docs/90-agent/todo/flaky-5.md`, lines 3-4 become:

   ```md
   title: 測試｜serve 整套下偶發紅
   description: 現在：serve.test.js 的 probe 與 health 測試（檢查 station 伺服器有沒有在跑、有沒有回應）10-16 在整套測試裡紅了三次，同一個檔單獨跑每次都是 13 過 0 失敗。 缺什麼：還不知道原因；這些測試用 300 到 500 毫秒的 HTTP 逾時，比較像整套負載下計時太緊，或和當時開著的監控站（127.0.0.1:28888）撞到。 不補會怎樣：整套偶爾會紅，每次都得重跑才知道是不是真的壞了，計時的問題也一直沒修。
   ```

3. Write 這兩行，取代 `docs/90-agent/todo/flaky-6.md` 的第 3 行（`title: station 加入測試偶發失敗`）和第 4 行（`description: joining serve() 的 roots.json 測試…`）；第 1、2 行、第 5 到 10 行和本文不動：

   In `docs/90-agent/todo/flaky-6.md`, lines 3-4 become:

   ```md
   title: station｜加入測試偶發紅
   description: 現在：station-serve.test.js 的「a joining serve() writes its own leads into roots.json」（第二個 station 加入時，要把自己的資料寫進 roots.json）10-22 在整套測試紅過一次，單檔連跑 8 次都綠。 缺什麼：原因只有兩個推測：500ms 的 health 探測（問 station 還活著沒）在負載下拿到錯誤、被判成死掉，或寫 roots.json 的錯誤被吞掉；斷言訊息已改成會印出細節，等下次再紅時讀。 不補會怎樣：整套偶爾會紅，兩種可能的原因都還沒修。
   ```

4. Write 這兩行，取代 `docs/90-agent/todo/foreign-1.md` 的第 3 行（`title: 在別的專案跑一週，數崩壞`）和第 4 行（`description: 評審第六條：…`）；第 1、2 行、第 5 到 10 行和本文不動：

   In `docs/90-agent/todo/foreign-1.md`, lines 3-4 become:

   ```md
   title: 別專案試跑｜等 RH 環境備妥
   description: 現在：fankeel 好不好用的證據幾乎全來自這一個 repo；數崩壞的量具已經有了，scripts/sessions.js --breakdowns 會數 verify 退回 build、沒到 land 就停下、hook 拒絕的操作、hook 逾時或出錯各幾次。 缺什麼：還沒有別的專案用 fankeel 跑滿一週；11-01 改選 RH（教授的專案），要先 clone、裝好 Lumos X 與 Remote X、設好 Datapath、從 NAS 同步資料才跑得起來。 不補會怎樣：不知道這套設計在別的 repo 上會崩幾次、哪一種最多。
   ```

5. 再跑同一條檢查，看它通過（沒有輸出、exit code 0），並確認每個檔只有這兩行變了：

   ```
   node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/flaky-5.md docs/90-agent/todo/flaky-6.md docs/90-agent/todo/foreign-1.md
   git diff --stat docs/90-agent/todo/flaky-5.md docs/90-agent/todo/flaky-6.md docs/90-agent/todo/foreign-1.md
   ```

   `git diff --stat` 要是 `3 files changed, 6 insertions(+), 6 deletions(-)`，每個檔 `2 +-`。

6. Commit：

   ```
   git add docs/90-agent/todo/flaky-5.md docs/90-agent/todo/flaky-6.md docs/90-agent/todo/foreign-1.md
   git commit -m "docs(todo): flaky-5, flaky-6, foreign-1 title and description in 現在／缺什麼／不補會怎樣 form"
   ```

## Coverage

| promise | task |
|---|---|
| `description` 寫成 `現在：<…> 缺什麼：<…> 不補會怎樣：<…>`，三個標記照這個順序各出現一次，每段至少一句。 | Task 1, Task 2, Task 3 |
| 標題寫成 `<對象>｜<狀態>`，全形直線，28 欄上限不變（`MAX_TITLE_WIDTH`，lib/todo.js:108）。 | Task 1, Task 2, Task 3 |
| 本文（來源、要做、完成條件：）不變。 | Task 1, Task 2, Task 3 |
| docs/90-agent/todo/ 下 37 條未完成的條目，標題與 description 全部照 §1 重寫；直接改檔，不加 `edit` 指令。 | Task 1, Task 2, Task 3（本組負責 entry-1 到 foreign-1 九條；其餘 28 條在 D1、D3、D4、D5） |
| 改寫只動 title 與 description，本文和其他欄位不動。 | Task 1, Task 2, Task 3 |
