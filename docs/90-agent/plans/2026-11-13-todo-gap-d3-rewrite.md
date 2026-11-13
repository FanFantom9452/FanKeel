---
status: design-intent
last_verified: 2026-11-13
---

# TODO 條目改寫 D3（land 到 render）Implementation Plan

**Goal:** 把 docs/90-agent/todo/ 下 land-16、model-3、notify-3、pane-18、phone-qr-1、phone-qr-2、ponytail-1、quota-4、render-2 九條的 `title:` 與 `description:` 改成「對象｜狀態」與「現在：… 缺什麼：… 不補會怎樣：…」。
**Architecture:** 純文字改寫，每條只換 frontmatter 的兩行，本文與其他欄位不動。兩行的全文已寫在本 plan，照抄即可；驗證用 A 組從 `lib/todo.js` 匯出的 `gapOf` 與 `barTitle`，由一行 `node -e` 對三個檔各跑一次。三個任務各改三條，互不共用檔案。
**Tech Stack:** Node.js（`node -e`，不加相依）；`lib/todo.js` 的 `parse`、`gapOf`、`barTitle`。
**Spec:** [2026-11-13-todo-gap-design.md](2026-11-13-todo-gap-design.md)

索引：[2026-11-13-todo-gap-index.md](2026-11-13-todo-gap-index.md)，本組是 D3，依賴 A 組（`gapOf`、`barTitle`）。

## Global Constraints

- 標題上限 `MAX_TITLE_WIDTH` 28 欄（lib/todo.js:108），CJK 或全形字一字算 2 欄，量法是 `width`（lib/handoff.js，lib/todo.js:21 引入）；全形直線 `｜`（U+FF5C）也算 2 欄。
- commit 訊息符合 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- 只改 `title:` 與 `description:` 兩行；`label`、`state`、`link`、`group`、`timing`、`stamp`、`done` 與本文一個字都不動（索引 `## 改寫規則`）。
- description 是一行，三個標記 `現在：`、`缺什麼：`、`不補會怎樣：` 照順序各出現一次，開頭就是 `現在：`（`gapOf` 的形狀，索引 `## 共用介面`）；結尾不放 ` — markdown 連結`。
- 條目檔由 `lib/todo.js` 的 `parse`（lib/todo.js:349）讀，`serialize`（lib/todo.js:362）寫成 `key: value` 一行一欄；改寫保持一欄一行，不換行。
- 不新增相依（package.json 無 dependencies 可加）。

## Risks

- A 組還沒落地時 `gapOf`、`barTitle` 不存在，檢查指令會丟 `TypeError: t.gapOf is not a function` 而不是預期的 `Error: <path>` — 三個任務都會遇到 — 第 1 步先看錯誤訊息：是 `TypeError` 就停下回報，等 A 組 land 後再做。
- 照抄時把全形 `｜`、`：` 打成半形，`barTitle` 或 `gapOf` 會回 false/null — 三個任務 — 第 5 步的檢查指令就是在抓這個，失敗時逐字比對 fence。
- 某條 description 若含 `: ` 以外的 YAML 特殊開頭字元會被 `docs.frontmatter` 讀錯 — 三個任務 — 本 plan 的九行都以中文 `現在：` 開頭，沒有引號、`#` 或 `|` 開頭，第 5 步的 `parse` 讀回來就是驗證。

## Task 1: 改寫 land-16、model-3、notify-3

**Files:**
- Modify: `docs/90-agent/todo/land-16.md` — `title:`、`description:` 兩行
- Modify: `docs/90-agent/todo/model-3.md` — `title:`、`description:` 兩行
- Modify: `docs/90-agent/todo/notify-3.md` — `title:`、`description:` 兩行
- Read: `lib/todo.js` — `parse`、`gapOf`、`barTitle`（A 組產出），不改

**Interfaces:**
- Consumes: `parse(text: string) → { title: string, description: string, … }`、`gapOf(description: string) → { now, gap, cost } | null`、`barTitle(title: string) → boolean`，皆從 `lib/todo.js` 匯出
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

各條的量測（標題欄數用 `width`；中文字只數漢字，括號內是含標點、英文的全部字元）：

| 條目 | 標題欄數 | description 中文字 |
|---|---|---|
| land-16 | 27 | 120（176） |
| model-3 | 24 | 111（217） |
| notify-3 | 27 | 106（185） |

1. 在 repo 根目錄跑檢查，看它失敗（舊標題沒有 `｜`，應丟 `Error: docs/90-agent/todo/land-16.md`）：

```
node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/land-16.md docs/90-agent/todo/model-3.md docs/90-agent/todo/notify-3.md
```

2. Write these two lines over the existing `title:` and `description:` lines (lines 3-4) of

`docs/90-agent/todo/land-16.md`:

```md
title: 收尾｜worktree 新順序沒走過
description: 現在：任務在獨立工作目錄（worktree）裡做完後的收尾（land）順序，文件已改寫並補上漏掉的兩步，但只靠閱讀和鎖住文字的測試驗過。 缺什麼：一個 fk/<id8> 分支的任務照新順序完整收尾，並留下 `task.js land`（記錄任務已收尾的指令）的紀錄。 不補會怎樣：文件和腳本實際的要求若對不上，要等真的收尾、某一步被腳本拒絕時才會發現。
```

3. Write these two lines over the existing `title:` and `description:` lines (lines 3-4) of

`docs/90-agent/todo/model-3.md`:

```md
title: 主控 agent｜模型沒對照過
description: 現在：`fankeel-brain`（替各階段做主控的 agent）固定用 sonnet，只有 design、plan 改送 opus；同一題用 opus 或 sonnet 當主控，來回次數、花費和缺陷數從沒對照過。 缺什麼：同一份計畫、兩邊只差主控模型、各跑至少三次的對照報告；使用者 2026-10-05 判定對照要花兩份錢、不急，先放著觀察。 不補會怎樣：主控該留 sonnet、改 opus 還是按階段分，只能憑零星印象決定。
```

4. Write these two lines over the existing `title:` and `description:` lines (lines 3-4) of

`docs/90-agent/todo/notify-3.md`:

```md
title: 通知｜gate 開出時手機收不到
description: 現在：2026-10-26 拔掉 ntfy.sh（第三方推播服務）後，程式裡已沒有任何手機推播，gate（等使用者回答的關卡）開出時手機收不到通知。 缺什麼：一條不靠第三方服務的送法，例如經 Tailscale 由本機 station 推給已配對的手機頁；ntfy 自架在 iOS 仍要經 ntfy.sh，不算。 不補會怎樣：人不在電腦前時，不會知道有關卡在等自己回答。
```

5. 再跑一次第 1 步的指令，看它不印任何東西、exit 0；再跑 `git diff --stat -- docs/90-agent/todo/land-16.md docs/90-agent/todo/model-3.md docs/90-agent/todo/notify-3.md`，看每檔正好 2 insertions、2 deletions：

```
node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/land-16.md docs/90-agent/todo/model-3.md docs/90-agent/todo/notify-3.md
```

6. Commit：

```
git add docs/90-agent/todo/land-16.md docs/90-agent/todo/model-3.md docs/90-agent/todo/notify-3.md
git commit -m "docs(todo): rewrite land-16, model-3, notify-3 as 對象｜狀態 with 現在／缺什麼／不補會怎樣"
```

## Task 2: 改寫 pane-18、phone-qr-1、phone-qr-2

**Files:**
- Modify: `docs/90-agent/todo/pane-18.md` — `title:`、`description:` 兩行
- Modify: `docs/90-agent/todo/phone-qr-1.md` — `title:`、`description:` 兩行
- Modify: `docs/90-agent/todo/phone-qr-2.md` — `title:`、`description:` 兩行
- Read: `lib/todo.js` — `parse`、`gapOf`、`barTitle`（A 組產出），不改

**Interfaces:**
- Consumes: `parse(text: string) → { title: string, description: string, … }`、`gapOf(description: string) → { now, gap, cost } | null`、`barTitle(title: string) → boolean`，皆從 `lib/todo.js` 匯出
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

| 條目 | 標題欄數 | description 中文字 |
|---|---|---|
| pane-18 | 28 | 106（206） |
| phone-qr-1 | 27 | 97（200） |
| phone-qr-2 | 28 | 103（186） |

1. 在 repo 根目錄跑檢查，看它失敗（舊標題沒有 `｜`，應丟 `Error: docs/90-agent/todo/pane-18.md`）：

```
node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/pane-18.md docs/90-agent/todo/phone-qr-1.md docs/90-agent/todo/phone-qr-2.md
```

2. Write these two lines over the existing `title:` and `description:` lines (lines 3-4) of

`docs/90-agent/todo/pane-18.md`:

```md
title: Pane｜monitor、workflow 沒列
description: 現在：Pane（hooks/pane.ts 畫的面板）只列背景 shell；monitor 在磁碟上沒有檔，workflow 的紀錄檔沒有狀態欄，唯一來源是每輪結束時的快照。 缺什麼：引擎提供隨時都能查的背景清單 API（程式介面），Pane 才能把兩者併進背景 shell 區。 不補會怎樣：硬做只能顯示每輪結束時的舊資料，半舊半新；不做則 monitor 和 workflow 跑的時候 Pane 上看不到。
```

3. Write these two lines over the existing `title:` and `description:` lines (lines 3-4) of

`docs/90-agent/todo/phone-qr-1.md`:

```md
title: iPhone 配對｜等真機驗證才關
description: 現在：iPhone 的 Safari 預設沒有 BarcodeDetector（瀏覽器內建的條碼辨識），原本只能手動輸入 8 碼配對；2026-11-06 已補上：沒有它時改用 jsQR（網頁用的 QR 解碼程式）讀相機畫面，單元測試過。 缺什麼：在真的 iPhone 上掃過一次，這件事由 phone-qr-2 追。 不補會怎樣：iPhone 相機掃不掃得出配對 QR 沒人確認，這條也一直關不掉。
```

4. Write these two lines over the existing `title:` and `description:` lines (lines 3-4) of

`docs/90-agent/todo/phone-qr-2.md`:

```md
title: iPhone 配對｜真機還沒掃過 QR
description: 現在：iPhone 用 jsQR（網頁用的 QR 解碼程式）掃電腦上配對 QR 的程式碼已落地，單元測試都過，但沒有人在真的 iPhone 上掃過。 缺什麼：用 iPhone Safari 開手機頁對著配對 QR，確認取景框出現、掃得出配對網址並完成配對，手動輸入 8 碼也還能用。 不補會怎樣：iPhone 能不能用相機配對沒人確認，phone-qr-1 也一直不能關。
```

5. 再跑一次第 1 步的指令，看它不印任何東西、exit 0；再跑 `git diff --stat -- docs/90-agent/todo/pane-18.md docs/90-agent/todo/phone-qr-1.md docs/90-agent/todo/phone-qr-2.md`，看每檔正好 2 insertions、2 deletions：

```
node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/pane-18.md docs/90-agent/todo/phone-qr-1.md docs/90-agent/todo/phone-qr-2.md
```

6. Commit：

```
git add docs/90-agent/todo/pane-18.md docs/90-agent/todo/phone-qr-1.md docs/90-agent/todo/phone-qr-2.md
git commit -m "docs(todo): rewrite pane-18, phone-qr-1, phone-qr-2 as 對象｜狀態 with 現在／缺什麼／不補會怎樣"
```

## Task 3: 改寫 ponytail-1、quota-4、render-2

**Files:**
- Modify: `docs/90-agent/todo/ponytail-1.md` — `title:`、`description:` 兩行
- Modify: `docs/90-agent/todo/quota-4.md` — `title:`、`description:` 兩行
- Modify: `docs/90-agent/todo/render-2.md` — `title:`、`description:` 兩行
- Read: `lib/todo.js` — `parse`、`gapOf`、`barTitle`（A 組產出），不改

**Interfaces:**
- Consumes: `parse(text: string) → { title: string, description: string, … }`、`gapOf(description: string) → { now, gap, cost } | null`、`barTitle(title: string) → boolean`，皆從 `lib/todo.js` 匯出
- Produces: none

**Dispatch:** implementer, haiku — 兩行文字已寫在 plan，照抄

| 條目 | 標題欄數 | description 中文字 |
|---|---|---|
| ponytail-1 | 25 | 126（185） |
| quota-4 | 27 | 98（228） |
| render-2 | 26 | 112（196） |

render-2 舊 description 結尾的 ` — [agents/fankeel-render-reviewer.md](agents/fankeel-render-reviewer.md).` 隨整行換掉，不另外保留（`link:` 欄已有同一路徑）。

1. 在 repo 根目錄跑檢查，看它失敗（舊標題沒有 `｜`，應丟 `Error: docs/90-agent/todo/ponytail-1.md`）：

```
node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/ponytail-1.md docs/90-agent/todo/quota-4.md docs/90-agent/todo/render-2.md
```

2. Write these two lines over the existing `title:` and `description:` lines (lines 3-4) of

`docs/90-agent/todo/ponytail-1.md`:

```md
title: Ponytail 借鏡｜兩項還沒收
description: 現在：拿 Ponytail（拿來和 FanKeel 比對的另一套工具）4.9.0 到 5.3.2 做比較，挑出四個可借的做法；跨組編號和解除安裝腳本已做成，符號地圖評估後先不做，成對基準還沒決定。 缺什麼：使用者挑出還要收的項目，各自拆成可以開工的條目。 不補會怎樣：剩下兩項繼續擱著，要等 reviewer 回報難以逐條指認、或解除安裝後有殘留時，才回頭翻這張比較表。
```

3. Write these two lines over the existing `title:` and `description:` lines (lines 3-4) of

`docs/90-agent/todo/quota-4.md`:

```md
title: 額度｜站 agent 新設定待驗收
description: 現在：2026-11-11 因為額度燒得快，`stage.agents`（哪些階段交給獨立 agent 跑）改成 survey、plan、build、verify、audit，判官維持 fable。 缺什麼：一份量測結果，比對 plan 和 audit 站的花費、主對話回合數是否達到改前訂好的門檻，例如 plan 站中位總花費不超過 $3.9。 不補會怎樣：不知道新設定是真的省還是更貴，該留著還是退回 survey、build、verify 沒有依據。
```

4. Write these two lines over the existing `title:` and `description:` lines (lines 3-4) of

`docs/90-agent/todo/render-2.md`:

```md
title: 渲染審查｜UI-TARS 還沒試成
description: 現在：想用本機模型在渲染審查（看截圖判畫面正不正常）前先篩一輪；2026-09-28 試過 moondream，壞圖五張只抓到一張，不夠用；UI-TARS 下載時被擋，一題都沒問到。 缺什麼：換一條拉得到 UI-TARS 的路，並讓試跑腳本 judge.sh 能把模型當參數，現在它寫死 moondream。 不補會怎樣：渲染審查一直全靠 sonnet；花費成瓶頸或要離線跑時，沒有替代可用。
```

5. 再跑一次第 1 步的指令，看它不印任何東西、exit 0；再跑 `git diff --stat -- docs/90-agent/todo/ponytail-1.md docs/90-agent/todo/quota-4.md docs/90-agent/todo/render-2.md`，看每檔正好 2 insertions、2 deletions：

```
node -e "const t=require('./lib/todo.js');for(const f of process.argv.slice(1)){const e=t.parse(require('fs').readFileSync(f,'utf8'));if(!t.gapOf(e.description)||!t.barTitle(e.title))throw new Error(f)}" docs/90-agent/todo/ponytail-1.md docs/90-agent/todo/quota-4.md docs/90-agent/todo/render-2.md
```

6. Commit：

```
git add docs/90-agent/todo/ponytail-1.md docs/90-agent/todo/quota-4.md docs/90-agent/todo/render-2.md
git commit -m "docs(todo): rewrite ponytail-1, quota-4, render-2 as 對象｜狀態 with 現在／缺什麼／不補會怎樣"
```

## Coverage

| promise | task |
|---|---|
| `description` 寫成 `現在：<…> 缺什麼：<…> 不補會怎樣：<…>`，三個標記照這個順序各出現一次，每段至少一句。 | Task 1, Task 2, Task 3（本組九條） |
| 標題寫成 `<對象>｜<狀態>`，全形直線，28 欄上限不變（`MAX_TITLE_WIDTH`，lib/todo.js:108）。 | Task 1, Task 2, Task 3（本組九條） |
| 本文（來源、要做、完成條件：）不變。 | Task 1, Task 2, Task 3（第 5 步 diff 每檔 2+/2-） |
| docs/90-agent/todo/ 下 37 條未完成的條目，標題與 description 全部照 §1 重寫；直接改檔，不加 `edit` 指令。 | Task 1, Task 2, Task 3（本組九條；其餘 28 條在 D1、D2、D4、D5） |
| 改寫只動 title 與 description，本文和其他欄位不動。 | Task 1, Task 2, Task 3 |
