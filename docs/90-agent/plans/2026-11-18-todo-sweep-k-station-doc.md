---
status: design-intent
last_verified: 2026-11-18
---

# station 參考頁照 station-ui 現況重寫 Implementation Plan

**Goal:** `docs/90-agent/reference/station.md` 每一節照 `station-ui/src` 的元件與 lib 現在的行為重寫，每條程式引用帶 `:行號` 與同一行的引文，讓 docs-check 看得到。
**Architecture:** 頁面 1731 行，依 Planned at 時的 `### Filtering, and the two views`（:889）切成兩段，各一個任務、各自在 READ_CAP 之內；兩個任務都寫同一個檔，所以依序執行，第二個任務用標題而不是行號找自己的起點。兩段的驗收都是 docs-check 在該段沒有 `gone` 與 `moved`、該段沒有不帶行號的程式路徑、`cite-check.js` 在該段 0 條不符，再加各 10 條人工抽查（合計 20 條）。
**Tech Stack:** Markdown；檢查工具是 `scripts/docs-check.js`、`scripts/cite-check.js`（Node >=22.13，`package.json:8`）；被描述的程式是 `station-ui/src`（React + TypeScript）與 `lib/station.js`、`scripts/station.js`。
**Spec:** [../todo/docs-18.md](../todo/docs-18.md)
**Planned at:** 20fa06391

## Global Constraints

- 頁面本文維持英文（現有頁面與釘住它的測試都是英文句子，例如 `tests/station-doc.test.js:46` 的 `newest three`）；介面上的中文標籤照元件原樣引用。
- 引用的形狀是 docs-check 讀得到的那一種：反引號裡的 `path:N`，同一實體行上緊接一個反引號引文，引文是第 N 行的逐字子字串（空白壓平後比對，`scripts/docs-check.js:378`），2 到 120 字元、不含反引號、不能本身是路徑（`lib/refs.js:54-60`）。區間 `path:N-M` 只要引文落在區間內任一行（`scripts/docs-check.js:386-392`）。引用與引文之間不可換行。
- 這一頁的角色是 `reference`（`.fankeel/docs.json` 的 `docs/90-agent/reference` bucket，audience `agent`），所以 docs-check 會檢 `gone`、`past-end`、`moved`、`unquoted` 與符號；`long-sentence`／`bare-code` 只對 human audience 生效（`lib/plain.js:151-152`），這頁不受它們管。
- 所有 `##` 與 `###` 標題原字不動：`tests/station-token-docs.test.js:12-13` 以 `### The session page` 到下一個 `\n### ` 切段，`tests/record-docs.test.js:20` 以 `## What each row holds` 到第一個 `\n### ` 切段，第二個任務以 `### Filtering, and the two views` 找起點。
- 測試釘住的字串必須留在頁上（這些測試不歸本組，不能改）。現在的元件裡沒有對應物的，用一句「the old page's X is now Y（`path:N`, `quote`）」或「X is gone since the v2 cutover」保留字串並說明去向：
  - `tests/record-docs.test.js:21-22`：`## What each row holds` 到第一個 `###` 之間要有 `` `record` ``、`` `record-page` ``、`` `list-ask` `` 與 `docs/90-agent/records`；`:24` 要 `last_verified` ≥ 2026-10-19。
  - `tests/station-token-docs.test.js:15`：`### The session page` 段內要有 `` `turn-cost` ``、`` `points[].usd` ``、`` `compacts` ``、`` `.sv-disp` ``、`VERSION 12`；`:19` 全頁要有 `` `token-vs-usd` ``、`` `days` rows ``、`` `station.accounts` ``、`` `scope=machine` ``、`` `tokenUsd` ``。
  - `tests/station-doc.test.js:42-46`：不可出現 `newest ten|station\.style|style-classic|foot of the sidenav|dash-chooser`；要有 `` `data-block="sessions-head"` ``、`` `data-block="live-head"` ``、`` `data-block="session-head"` ``、`` `data-block="session-tabs"` `` 與 `newest three`。
  - `tests/station-doc.test.js:22-24` 與 `:35`：`scripts/station.js` 解析的每個旗標（Planned at 時：`--detach --open --port --root --scan --forget --idle --json`）與每條 `url.pathname === '...'` 路由（`/v2`、`/station/station-data.js`、`/station/search`、`/station/docs-health`、`/station/doc`、`/station/suggest`、`/station/prose`、`/station/spend`、`/station/weekly`、`/station/remote`、`/station/remote/qr.svg`、`/station/remote/code`、`/station/remote/revoke`、`/station/remote/pair`、`/station/peers/pair`、`/station/health`、`/m`、`/m/manifest.webmanifest`、`/m/icon.svg`、`/sw.js`、`/station/mobile.json`、`/station/unreg.json`、`/station/phone.json`、`/phone/img`、`/phone/upload`、`/clear`、`/clear-stale`、`/todo`、`/answer`、`/prose`、`/profile`）全頁至少出現一次。
  - `tests/station-board.test.js:87-88`：`` `GET /station/board/<sessionId>/<name>.svg` `` 與 `Superseded for task diagrams by [the 10-20 board decision](../../03-decisions/2026-10-20-task-boards-as-svg.md)`。
  - `tests/notify-gone-reference.test.js:14-15`：不可出現 `lib/notify.js`、`scripts/notify.js`、`notify-failed.log`、`notify.topic`、`station.chartroom`；要有 `boardPage`。
  - `tests/station-phone.test.js:261`：`/station/phone.json`、`/phone/attach`、`/phone/detach`、`/phone/say`、`/phone/upload`。
- 提交訊息符合 profile 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（`.fankeel/profile.json:24`）。
- 不新增依賴，不改任何程式或測試檔；本組只寫 `docs/90-agent/reference/station.md` 與 `docs/90-agent/todo/docs-18.md`。
- `docs/90-agent/todo/docs-18.md` 現在未追蹤，Task 1 把它和第一段的改動一起提交；它的 `state` 不在這裡改，land 時關閉。

## Risks

- 測試釘住的舊頁字串（`.sv-disp`、`data-block="session-head"`、`VERSION 12` 等）在現在的元件裡多半不存在，照實重寫會刪掉它們而讓六個測試檔變紅 — Task 1、Task 2 — 動筆前先跑 Step 1 的六個測試檔確認是綠的，寫完再跑一次；字串用「舊頁的 X 現在是 Y」句保留。
- Task 1 改寫後行數會變，Planned at 時的 `:889-1731` 不再是 Task 2 的範圍 — Task 2 — 第一步用 `grep -n '^### Filtering, and the two views'` 重算起點，終點是檔尾。
- 一個旗標或路由在全頁只出現在某一段，那一段把它刪了 — Task 1、Task 2 — Step 5 跑 `tests/station-doc.test.js`。
- docs-check 對整個倉庫掃描，別的文件的發現會讓它 exit 1 — Task 1、Task 2 — 只看過濾到本段行號的 `gone`／`moved` 行，不看 exit code。
- 平行的組（P1、P2）改 `hooks/pane*.ts`，不碰 `station-ui/src`、`lib/station.js`、`scripts/station.js`；none found 會讓本組引用的行在 build 期間移動。

## Task 1: 重寫 station.md 前半（開頭到 bell panel 一節結束）

**Files:**
- Modify: `docs/90-agent/reference/station.md:1-888` — frontmatter、開頭、`## The station: line`、`## Where the registries come from`、`## States`、`## What each row holds` 與其下 `### The stage strip`、`### The session page`、`### One session, opened`、`### Where per-stage spend comes from`、`### The bell panel, the gate page and /m on a held gate`，照現況重寫，每條程式引用帶行號與引文
- Modify: `docs/90-agent/todo/docs-18.md` — 不改內容，第一次提交（現在未追蹤）
- Read: `station-ui/src/App.tsx` — 路由外殼、頁面切換
- Read: `station-ui/src/lib/route.ts` — `PageKey`、`parseRoute`、`hrefOf`
- Read: `station-ui/src/components/List.tsx` — 列的狀態（`FRESH_MS`、`stateOf`、`rowOutcome`、`staleOutcome`）
- Read: `station-ui/src/components/Sessions.tsx` — 全部 sessions 頁的列與花費格
- Read: `station-ui/src/lib/sessions.ts` — `quotaParts`、`costOf`、`placeOf`、`ROUTE`
- Read: `station-ui/src/components/Live.tsx` — 即時頁與 stage strip
- Read: `station-ui/src/components/Spend.tsx` — 花費頁
- Read: `station-ui/src/lib/spend.ts` — 花費頁的資料整理
- Read: `station-ui/src/lib/live.ts` — `places`、`agentsOf`、`costOf`
- Read: `station-ui/src/components/Session.tsx` — 單一 session 頁
- Read: `station-ui/src/components/SessionTabs.tsx` — `SessionTimeline`、`SessionCost`、`SessionDispatch`、`SessionTalk`
- Read: `station-ui/src/lib/detail.ts` — `costByStage`、`timelineRows`、`agentViews`
- Read: `station-ui/src/components/GateDrawer.tsx` — 閘門抽屜與 toast
- Read: `station-ui/src/components/GatePage.tsx` — 閘門頁、`answersOf`、`markLine`
- Read: `station-ui/src/components/Mobile.tsx` — `/m` 的 ask 分頁與 held gate
- Read: `station-ui/src/components/Board.tsx` — 板子窗格；station.md `:736` 一帶寫 board 路由的句子對照它
- Read: `lib/station.js` — `gather()`、`hiddenPkeys`、`pkeyOf`、`modulesOf`
- Read: `scripts/station.js` — `serve()`、`restartPage`、路由
- Read: `lib/serve.js` — `ensureServe`、`health()`
- Read: `hooks/inject.js` — `SERVE_BUDGET_MS`
- Read: `lib/detail.js` — 各 stage 花費的來源
- Read: `assets/station-v2/index.html` — v2 的入口與模組順序
- Read: `assets/station/station.css` — 舊頁 CSS，查一條規則在 v2 是否還被載入
- Read: `assets/station/quota-share.js` — 舊頁額度分攤，同上
- Read: `scripts/docs-check.js` — 驗收指令，不改
- Read: `scripts/cite-check.js` — 驗收指令，不改
- Read: `tests/record-docs.test.js`、`tests/station-token-docs.test.js`、`tests/station-doc.test.js`、`tests/station-board.test.js`、`tests/notify-gone-reference.test.js`、`tests/station-phone.test.js` — 釘住頁面字串的測試，不改

**Interfaces:**
- Consumes: none
- Produces: `### Filtering, and the two views` 標題原字保留，作為 Task 2 範圍的起點；`## What each row holds` 與 `### The session page` 原字保留

**Dispatch:** implementer, sonnet — 照來源改寫文件，每條引用有指令可驗。

1. 先記下基準。這些都是指令，不寫檔：

   ```bash
   cd F:/ymlab/fankeel
   F=docs/90-agent/reference/station.md
   E=$(( $(grep -n '^### Filtering, and the two views' $F | cut -d: -f1) - 1 ))
   echo "range 1-$E"
   node scripts/docs-check.js | grep -E '^ *(gone|moved): docs/90-agent/reference/station.md:[0-9]+ ' | awk -v s=1 -v e=$E '{ split($2, a, ":"); if (a[2]+0 >= s && a[2]+0 <= e) print }'
   awk -v e=$E 'NR>=7 && NR<=e' $F | grep -noE '`(lib|scripts|hooks|assets|station-ui/src)/[A-Za-z0-9/._-]+\.(js|ts|tsx|css|html)`'
   node --test tests/record-docs.test.js tests/station-token-docs.test.js tests/station-doc.test.js tests/station-board.test.js tests/notify-gone-reference.test.js tests/station-phone.test.js
   ```

   Planned at 時第一條印出約 15 行 `moved`（`:218`–`:900` 一帶），第二條印出所有不帶行號的程式路徑（例如 `:43`、`:200`、`:206`、`:215`、`:601`、`:804`），六個測試檔是綠的。這兩份清單就是本任務要清掉的東西。

2. 逐節對照來源。每一節先讀它現在寫的行為句，再到 Files 裡對應的來源找那個行為今天在哪一行：
   - `## The station: line`、`## Where the registries come from`：`lib/serve.js`、`scripts/station.js`、`hooks/inject.js`、`lib/station.js` — 大多是伺服器端，句子多半還對，主要是補行號與引文；`:43` 的 fingerprint 清單照 `modulesOf`（`lib/station.js`）今天的內容寫。
   - `## States`：`station-ui/src/components/List.tsx` 的 `FRESH_MS`（`:15`）、`stateOf`、`rowOutcome`、`staleOutcome`。
   - `## What each row holds`：花費合計照 `station-ui/src/lib/sessions.ts` 的 `costOf` 與 `quotaParts`（`:154`）；`sessionHeadHtml`、`rowHtml`、`kpiHtml`、`FK_QSHARE` 是舊 vanilla 頁的名字，改成現在畫那一格的元件函式與行號；Spend 的總覽／明細／額度句照 `station-ui/src/components/Spend.tsx` 與 `station-ui/src/lib/spend.ts`（`kpiOf`、`quotaRows`）。`:217-251` 的 `station.hide` 一段只需把 docs-check 報的 `moved` 行號改到它指的那一行。這一節到第一個 `###` 之前的 `record`／`record-page`／`list-ask` 段落必須留在原位。
   - `### The stage strip`：`station-ui/src/lib/live.ts` 的 `places` 與 `station-ui/src/components/Live.tsx`。
   - `### The session page`、`### One session, opened`：`station-ui/src/components/Session.tsx`（`Session`，`:520`）、`station-ui/src/components/SessionTabs.tsx`、`station-ui/src/lib/detail.ts`；`segmentsOf`、`csmore` 是舊頁的，改成 `costByStage`／`SessionCost` 的實際行為；`turn-cost`、`points[].usd`、`compacts`、`.sv-disp`、`VERSION 12` 留在這一段內（見 Global Constraints）。
   - `### Where per-stage spend comes from`：`lib/detail.js` 與 `station-ui/src/lib/detail.ts` 的 `costByStage`；`:651-668` 講 `assets/station-v2/index.html` 模組順序與 `assets/station/station.css` 的句子，照現在 `assets/station-v2/index.html` 與 Vite 產物改寫，舊 CSS 規則在 v2 沒有的就刪掉或寫明已搬到哪個元件。
   - `### The bell panel, the gate page and /m on a held gate`：`station-ui/src/components/GateDrawer.tsx`、`station-ui/src/components/GatePage.tsx`、`station-ui/src/components/Mobile.tsx`；`fkListen`、`m-ask-sheet`、`.fkg`／`.fkx`／`.fkr` 與 `assets/station/station.css:1125-1217` 的引用是舊頁的，換成現在的元件與行號，沒有對應物的功能句刪掉。
   - frontmatter：`last_verified` 改成動手那天；`source_of_truth` 把 `station-ui/src/App.tsx` 換成 `station-ui/src/App.tsx, station-ui/src/components, station-ui/src/lib`，其餘不動。

3. Write 改寫後的句子，引用一律是下面這個形狀（行號與引文是 Planned at 時讀過的真實行），引用與引文在同一行。

   In `docs/90-agent/reference/station.md`, under `## States`, a freshness sentence reads:

   ```md
   A row counts as fresh for twelve hours after its last update
   (`station-ui/src/components/List.tsx:15`, `export const FRESH_MS = 12 * 3600e3;`),
   and the list filters through one function (`station-ui/src/components/List.tsx:64`, `export function viewOf(rows: Row[], f: Filter, cleared: Cleared) {`).
   ```

   In `docs/90-agent/reference/station.md`, under `## What each row holds`, the quota-share sentence reads:

   ```md
   The share comes from `quotaParts` (`station-ui/src/lib/sessions.ts:154`, `export function quotaParts(`), which divides the amount by the account's `pp7` and `pp5`.
   ```

   一句話說的東西在元件裡找不到時，二選一：刪掉那句；或改寫成去向句，例如下面這一句。

   In `docs/90-agent/reference/station.md`, under `## What each row holds`, a where-it-went sentence reads:

   ```md
   The old page's `kpiHtml` is now the `Spend` page (`station-ui/src/components/Spend.tsx:293`, `export function Spend(`).
   ```

4. 改完跑 Step 1 的前兩條指令（`E` 要重算，因為行數變了），兩條都要沒有輸出；再跑引文檢查：

   ```bash
   cd F:/ymlab/fankeel
   F=docs/90-agent/reference/station.md
   E=$(( $(grep -n '^### Filtering, and the two views' $F | cut -d: -f1) - 1 ))
   awk -v e=$E 'NR>=1 && NR<=e' $F | node scripts/cite-check.js -
   ```

   預期最後一行是 `cite-check: <n> citations, <n> match, 0 do not`。

5. 跑六個釘住頁面的測試檔，全部通過：

   ```bash
   cd F:/ymlab/fankeel
   node --test tests/record-docs.test.js tests/station-token-docs.test.js tests/station-doc.test.js tests/station-board.test.js tests/notify-gone-reference.test.js tests/station-phone.test.js
   ```

6. 抽查 10 條引用。列出本段的程式引用、每 5 條取 1 條、印出被引的那一行：

   ```bash
   cd F:/ymlab/fankeel
   F=docs/90-agent/reference/station.md
   E=$(( $(grep -n '^### Filtering, and the two views' $F | cut -d: -f1) - 1 ))
   for c in $(awk -v e=$E 'NR>=7 && NR<=e' $F | grep -oE '(station-ui/src|lib|scripts|hooks)/[A-Za-z0-9/._-]+\.(tsx?|js):[0-9]+' | sort -u | awk 'NR%5==1' | head -10); do p=${c%%:*}; n=${c##*:}; echo "== $c"; sed -n "${n}p" "$p"; grep -n -F "$c" $F | head -1 | cut -c1-200; done
   ```

   不足 10 條就把 `NR%5==1` 改成 `NR%3==1`。逐條判斷被引的行是否真的含那句話說的東西（不只是引文字串對得上）；不含的修正後重跑 Step 4。10 條的結果寫進提交訊息本文，一條一行：`<path:N> — holds` 或 `<path:N> — fixed: <改成什麼>`。

7. 提交：

   ```bash
   cd F:/ymlab/fankeel
   git add docs/90-agent/reference/station.md docs/90-agent/todo/docs-18.md
   git commit -F .fankeel/build/task-20261117T162222/scratch/k-task1-msg.txt
   ```

   訊息檔用 Write 工具寫在 `.fankeel/build/task-20261117T162222/scratch/k-task1-msg.txt`（暫存，不提交），第一行 `docs(reference): rewrite the first half of the station page from station-ui as it is`，空一行後是 Step 6 的 10 行抽查結果。

## Task 2: 重寫 station.md 後半（Filtering 一節到檔尾）

**Files:**
- Modify: `docs/90-agent/reference/station.md:889-1731` — `### Filtering, and the two views`、`## When it is written, and where`、`## Search and the served files`、`## Answering a gate from the page`、`## Reaching the station from a phone`、`## When a tuned block is done`、`## Setting a profile from the page`，照現況重寫；範圍以 Task 1 之後的 `### Filtering, and the two views` 那一行到檔尾為準
- Read: `station-ui/src/App.tsx` — 頁首、`data-block` 外殼
- Read: `station-ui/src/lib/route.ts` — `parseRoute`、`hrefOf`、`PageKey`
- Read: `station-ui/src/components/List.tsx` — `Filter`、`START`、`viewOf`、`filterWords`
- Read: `station-ui/src/components/Sessions.tsx` — 全部 sessions 頁頭與兩種檢視
- Read: `station-ui/src/lib/sessions.ts` — `Query`、`FRESH`、`view`、`itemsOf`
- Read: `station-ui/src/components/Live.tsx` — 即時頁頭
- Read: `station-ui/src/components/Home.tsx` — 首頁卡片（`newest three` 一句的現況）
- Read: `station-ui/src/components/Spend.tsx` — 花費頁、`token-vs-usd` 段
- Read: `station-ui/src/lib/spend.ts` — `kpiOf`、`quotaRows`、`stacksOf`
- Read: `station-ui/src/components/Docs.tsx` — 文件頁與搜尋（`Docs`，`:181`）
- Read: `station-ui/src/components/Palette.tsx` — 指令面板
- Read: `station-ui/src/components/Board.tsx` — 板子頁
- Read: `station-ui/src/components/GatePage.tsx` — 從頁面回答閘門（`answersOf`，`:38`）
- Read: `station-ui/src/components/GateDrawer.tsx` — 閘門抽屜
- Read: `station-ui/src/components/Mobile.tsx` — `/m` 手機頁
- Read: `station-ui/src/components/MobileMedia.tsx` — `Composer`、`ScanQr`
- Read: `station-ui/src/lib/scan.ts` — 上傳與 QR
- Read: `station-ui/src/lib/settings.ts` — `Remote`、`Device`、`peersOf`
- Read: `station-ui/src/components/Settings.tsx` — 設定頁
- Read: `station-ui/src/components/ProfileSetup.tsx` — 從頁面設定 profile（`ProfileSetup`，`:70`）
- Read: `station-ui/src/lib/profile-setup.ts` — `QUESTIONS`、`changes`、`projectFile`
- Read: `station-ui/src/components/TodoPanel.tsx`、`station-ui/src/components/Weekly.tsx`、`station-ui/src/components/Prose.tsx` — 後半提到的 todo、weekly、prose 畫面
- Read: `lib/station.js` — `gather()`、`flatten`、`gateSummary`、寫頁時機
- Read: `scripts/station.js` — `SERVED`、路由、`/answer`、`/profile`、`/phone/*`
- Read: `lib/docsearch.js`、`lib/gatepage.js`、`lib/mobile.js`、`lib/desktop.js` — 搜尋、閘門頁、手機與桌面資料
- Read: `assets/station-v2/index.html` — v2 的入口與模組順序
- Read: `assets/station/station.css` — 舊頁 CSS，查一條規則在 v2 是否還被載入
- Read: `assets/station/quota-share.js` — 舊頁額度分攤，同上
- Read: `scripts/docs-check.js` — 驗收指令，不改
- Read: `scripts/cite-check.js` — 驗收指令，不改
- Read: `tests/station-token-docs.test.js`、`tests/station-doc.test.js`、`tests/station-board.test.js`、`tests/notify-gone-reference.test.js`、`tests/station-phone.test.js`、`tests/record-docs.test.js` — 釘住頁面字串的測試，不改

**Interfaces:**
- Consumes: Task 1 留下的 `### Filtering, and the two views` 標題，作為本段起點
- Produces: none

**Dispatch:** implementer, sonnet — 照來源改寫文件，每條引用有指令可驗。

1. 重算範圍並記下基準：

   ```bash
   cd F:/ymlab/fankeel
   F=docs/90-agent/reference/station.md
   S=$(grep -n '^### Filtering, and the two views' $F | cut -d: -f1)
   E=$(wc -l < $F)
   echo "range $S-$E"
   node scripts/docs-check.js | grep -E '^ *(gone|moved): docs/90-agent/reference/station.md:[0-9]+ ' | awk -v s=$S -v e=$E '{ split($2, a, ":"); if (a[2]+0 >= s && a[2]+0 <= e) print }'
   awk -v s=$S -v e=$E 'NR>=s && NR<=e' $F | grep -noE '`(lib|scripts|hooks|assets|station-ui/src)/[A-Za-z0-9/._-]+\.(js|ts|tsx|css|html)`'
   node --test tests/record-docs.test.js tests/station-token-docs.test.js tests/station-doc.test.js tests/station-board.test.js tests/notify-gone-reference.test.js tests/station-phone.test.js
   ```

   第二條的行號是相對於 `S` 的（`grep -n` 從 1 數）。Planned at 時本段的 `moved` 有 `:900`、`:1090`、`:1097`、`:1101`、`:1267` 一帶；不帶行號的程式路徑有 `:1022`、`:1048`、`:1053`、`:1240`、`:1475`、`:1485`、`:1721` 一帶。

2. 逐節對照來源：
   - `### Filtering, and the two views`：`station-ui/src/components/List.tsx` 的 `Filter`／`START`／`viewOf`／`filterWords`、`station-ui/src/lib/sessions.ts` 的 `Query`／`FRESH`／`view`、`station-ui/src/lib/route.ts`；`data-block="sessions-head"`、`data-block="live-head"`、`data-block="session-head"`、`data-block="session-tabs"` 四個字串現在的元件裡沒有（`station-ui/src/App.tsx:214` 只有 `data-block="home"`），用去向句保留字串；`token-vs-usd`、`` `days` rows ``、`station.accounts`、`scope=machine`、`tokenUsd` 那一段照 `station-ui/src/components/Spend.tsx` 與 `station-ui/src/lib/spend.ts` 改寫且保留這五個字串；`assets/station/station.css`、`assets/station/quota-share.js` 的引用若 v2 不再載入就改成現在的元件，仍被載入就補行號與引文。
   - `## When it is written, and where`：`lib/station.js`、`scripts/station.js`；`Superseded for task diagrams by [the 10-20 board decision](...)` 那一句與 `boardPage`、`GET /station/board/<sessionId>/<name>.svg` 原樣留著；`newest three` 那一句照 `station-ui/src/components/Home.tsx` 改寫且保留 `newest three`。
   - `## Search and the served files`：`station-ui/src/components/Docs.tsx`、`station-ui/src/components/Palette.tsx`、`lib/docsearch.js`、`scripts/station.js` 的 `SERVED`；`assets/station/` 兩個檔與 `assets/station-v2/index.html` 的句子照今天 `serve` 真正回的檔改寫。
   - `## Answering a gate from the page`：`station-ui/src/components/GatePage.tsx`、`station-ui/src/components/GateDrawer.tsx`、`lib/gatepage.js`、`scripts/station.js` 的 `/answer`。
   - `## Reaching the station from a phone`：`station-ui/src/components/Mobile.tsx`、`station-ui/src/components/MobileMedia.tsx`、`station-ui/src/lib/scan.ts`、`station-ui/src/lib/settings.ts`、`lib/mobile.js`；`/station/phone.json`、`/phone/attach`、`/phone/detach`、`/phone/say`、`/phone/upload` 都要留在頁上。
   - `## When a tuned block is done`、`## Setting a profile from the page`：`station-ui/src/components/ProfileSetup.tsx`、`station-ui/src/lib/profile-setup.ts`、`station-ui/src/components/Settings.tsx`、`scripts/station.js` 的 `/profile`；`:1721` 的 `assets/station/station.css:15` 配色引用照現在的主題來源改寫或刪掉。

3. Write 改寫後的句子，引用形狀與 Task 1 相同（重複寫在這裡，因為這兩個任務可能分開讀），引用與引文在同一行。

   In `docs/90-agent/reference/station.md`, under `## Search and the served files`, the page-entry sentence reads:

   ```md
   The 文件 page is one component (`station-ui/src/components/Docs.tsx:181`, `export function Docs({ data, route, go }: PageProps) {`).
   ```

   In `docs/90-agent/reference/station.md`, under `## Answering a gate from the page`, the answer sentence reads:

   ```md
   The picks become the posted answers in `answersOf` (`station-ui/src/components/GatePage.tsx:38`, `export function answersOf(qs: Question[], picks: Picks, free: string)`), which returns `null` while a question is unanswered.
   ```

   一句話說的東西在元件裡找不到時，刪掉那句，或改寫成「the old page's X is now Y」並帶 `path:N` 與引文。frontmatter 屬 Task 1 的範圍，本任務不動它。

4. 改完重跑 Step 1 的前兩條指令（`S`、`E` 重算），兩條都沒有輸出；再跑引文檢查：

   ```bash
   cd F:/ymlab/fankeel
   F=docs/90-agent/reference/station.md
   S=$(grep -n '^### Filtering, and the two views' $F | cut -d: -f1)
   E=$(wc -l < $F)
   awk -v s=$S -v e=$E 'NR>=s && NR<=e' $F | node scripts/cite-check.js -
   node scripts/docs-check.js | grep -E '^ *(gone|moved): docs/90-agent/reference/station.md:'
   ```

   預期 `cite-check: <n> citations, <n> match, 0 do not`，最後一條（整頁）沒有輸出。

5. 跑六個釘住頁面的測試檔，全部通過：

   ```bash
   cd F:/ymlab/fankeel
   node --test tests/record-docs.test.js tests/station-token-docs.test.js tests/station-doc.test.js tests/station-board.test.js tests/notify-gone-reference.test.js tests/station-phone.test.js
   ```

6. 抽查 10 條引用（和 Task 1 的 10 條合計 20 條）：

   ```bash
   cd F:/ymlab/fankeel
   F=docs/90-agent/reference/station.md
   S=$(grep -n '^### Filtering, and the two views' $F | cut -d: -f1)
   E=$(wc -l < $F)
   for c in $(awk -v s=$S -v e=$E 'NR>=s && NR<=e' $F | grep -oE '(station-ui/src|lib|scripts|hooks)/[A-Za-z0-9/._-]+\.(tsx?|js):[0-9]+' | sort -u | awk 'NR%5==1' | head -10); do p=${c%%:*}; n=${c##*:}; echo "== $c"; sed -n "${n}p" "$p"; grep -n -F "$c" $F | head -1 | cut -c1-200; done
   ```

   不足 10 條就把 `NR%5==1` 改成 `NR%3==1`。逐條判斷被引的行是否真的含那句話說的東西；不含的修正後重跑 Step 4。結果寫進提交訊息本文，一條一行：`<path:N> — holds` 或 `<path:N> — fixed: <改成什麼>`。

7. 提交：

   ```bash
   cd F:/ymlab/fankeel
   git add docs/90-agent/reference/station.md
   git commit -F .fankeel/build/task-20261117T162222/scratch/k-task2-msg.txt
   ```

   訊息檔用 Write 工具寫在 `.fankeel/build/task-20261117T162222/scratch/k-task2-msg.txt`（暫存，不提交），第一行 `docs(reference): rewrite the second half of the station page from station-ui as it is`，空一行後是 Step 6 的 10 行抽查結果。

## Coverage

| promise | task |
|---|---|
| 要做：照 station-ui/src/components 與 lib 現在的行為重寫每一節 | Task 1（`:1-888`）、Task 2（`:889-1731`） |
| 不能對應的功能句刪掉或註明已搬到哪 | Task 1 Step 3、Task 2 Step 3 |
| 引用都帶 :行號讓 docs-check 看得到 | Task 1 Step 1/4、Task 2 Step 1/4（不帶行號的程式路徑清單必須為空） |
| 完成條件：抽查 20 條引用，每條引用的行真的含句子說的東西 | Task 1 Step 6（10 條）、Task 2 Step 6（10 條） |
| docs-check 對 station.md 沒有 gone 或 moved | Task 1 Step 4（前半）、Task 2 Step 4（後半與整頁） |
| X 組刪掉 assets/station 後它仍寫舊頁的 fkListen、csmore、segmentsOf | Task 1 Step 2（`fkListen`、`csmore`、`segmentsOf` 都在前半） |
