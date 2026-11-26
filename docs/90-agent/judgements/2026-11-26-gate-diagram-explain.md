---
judged: 2026-11-26T09:50:25.387Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 08fa3b5a-a542-44ea-ae38-066bdefc6e04
stage: ask
human: yes
sources: toeverything/AFFiNE@a580c92f7284779a65eea282649c86e7d0b75f7d
superseded_by: 2026-11-26-gate-diagram-explain-rejudge.md
---

# gate 要怎麼真的用圖跟使用者解釋「我們現在在做什麼」——AFFiNE 的圖表渲染器放進比較後，fankeel 採哪條路

## Question

sources: toeverything/AFFiNE@a580c92f7284779a65eea282649c86e7d0b75f7d

# gate 要怎麼真的用圖跟使用者解釋「我們現在在做什麼」——AFFiNE 的圖表渲染器放進比較後，fankeel 採哪條路

## Question

使用者說（原話）：「我喜歡他（AFFiNE）的渲染器，就是他有個圖表的。你先幫我把原本我們參考的一大堆 Mermaid 渲染器，還有我們的 board 語法，全部抓出來再比較一次，然後看看我們要怎麼用在 FANKEEL 上面。因為現在 gate 我沒有看到有哪個 gate 真的有使用那個語法來和使用者解釋我們現在正在做甚麼事情。」

要決定兩件事，答一個 pick：

1. **顯示層**：把 AFFiNE 的圖表渲染（edgeless 白板／BlockSuite surface、mindmap、它對 Mermaid 或圖表 block 的處理——由 reader 從原始碼確認它實際有什麼）放進既有比較，fankeel 的圖要用誰畫。
2. **用法層（使用者真正的痛點）**：不管用誰畫，gate 現在幾乎沒有圖。要怎麼讓每個（或哪些）gate 一定帶一張「我們現在在做什麼」的圖，而且是由程式保證、不是靠規則文字。

## Options

- A. 照 11-25 board-mermaid design 做（board=資料、board→Mermaid→vendored pele 出 SVG），再加一條「gate 必帶圖」的機制。
- B. 改走 AFFiNE 式：借 BlockSuite/edgeless 的渲染做法（或直接 vendor 其 surface renderer），board 留作資料。
- C. 不靠 agent 畫圖：gate 的圖由程式從既有狀態自動生成（route 走到哪一站、這次改了哪些檔／塊、judge 的決定），agent 只補標籤；顯示用 A 的路。
- D. 其他（判官自己提出）。

## Background

- 已比較過的渲染器（22 個，含 star/授權/輸出/Node 能否離線）：`.fankeel/build/research/2026-11-25-diagram-repos.md`。
- 使用者 11-25 在 lab.html 逐張點選的結果：`.fankeel/build/research/2026-11-25-diagram-decisions.md`——採用 pele、mermaid-cli；參考 mermaid-cli 全標籤、openflowkit、fankeel-board（「箭頭太密，不知道到哪裡」）、agentic-mermaid、d2-elk（太寬）；排除 graphviz、likec4、d2-dagre、beautiful-mermaid、nomnoml、plantuml、mermaid-ascii、excalidraw-cli（「只是噱頭」）。讀出的標準：由上到下不撐寬、箭頭不重疊、長標籤自動換行、不要只有效果。
- 現行設計（design-intent，**尚未 build**，`lib/board-mermaid.js` 不存在）：`docs/90-agent/plans/2026-11-25-board-mermaid-design.md`（task-20261125T045906）。
- 既有判決鏈（現行路線，不要重新判，只判新增的 AFFiNE 與「gate 用法」）：
  - `docs/90-agent/judgements/2026-10-25-mermaid-renderers-vs-chartroom.md`（57-59 零依賴是硬規矩）
  - `docs/90-agent/judgements/2026-11-05-own-diagram-engine.md`、`2026-11-05-own-diagram-syntax.md`
  - `docs/90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md`（task 的 `.board` 當 design gate 架構圖；C4 規則）
  - `docs/90-agent/judgements/2026-11-25-diagram-design-reference.md`
  - `docs/90-agent/judgements/2026-10-26-archify-vs-chartroom.md`、`2026-10-27-gitdiagram-vs-design.md`、`2026-10-19-chartroom-mermaid-station.md`
  - 決定：`docs/03-decisions/2026-10-26-station-mermaid-pele.md`、`2026-10-27-gate-board-inline.md`、`2026-11-08-gate-board.md`、`2026-11-06-diagram-guarantees.md`、`2026-10-20-task-boards-as-svg.md`
- 使用者抱怨的量化（controller 已數過，請 reader 覆核）：
  - 整個 `.fankeel/build/task-*/` 只有 3 個 `.board`（levelmark、兩個 design-flow）。
  - `docs/90-agent/records/` 120 個 task 紀錄，只有 2 個檔含 ```mermaid 或 ```chartroom 圍欄。
  - `docs/90-agent/reference/station.md:520`：v2 docs reader 把每個 code fence（含 mermaid）當純文字畫（`station-ui/src/components/Docs.tsx:65`）。
  - 唯一要求 board 的規則在 `skills/fankeel-design/SKILL.md:270-278`（只有 design stage，且只是「一張圖時用 .board」，沒說每個 gate 要有圖）。
- 長期方向：fankeel 長成整套工具，不把事交給外部工具；零第三方 runtime 依賴、離線可畫；已 vendored `assets/station/vendor/pele.js`（709 KB，Node 內 46ms）。
- 使用者設計偏好：先畫 mockup 再問設計題；設計從使用者（誰、user story、驗收）開始。

## Paths to read

- AFFiNE 原始碼（GitHub，sha 如上）：找它的圖表/白板渲染——`blocksuite/` 下 surface、edgeless、mindmap、connector 佈局、code block 的 mermaid/preview（若有）、AI 生成圖（mindmap / "make it real" / 生成簡報）的路徑。要確認：渲染是 canvas 還是 SVG/DOM、佈局演算法自己寫還是 elk/dagre、授權（MIT？哪些目錄另授權）、能不能抽出來在 Node 無 DOM 跑、體積。
- 上面 Background 列的每個本地檔。
- `lib/judgepage.js`（chartroom 圍欄畫 SVG）、`lib/board.js`、`lib/chartroom/README.md`、`lib/handoff.js`（gate 驗證 `formatProblems`）、`scripts/gate-check.js`、`hooks/resume.js:120-135`、`station-ui/src/components/Board.tsx`、`station-ui/src/components/Docs.tsx`。
- 各 stage skill 的 gate 段：`skills/fankeel-*/SKILL.md`（grep `AskUserQuestion`／gate），看哪些 gate 有、哪些沒有圖。
- `.fankeel/build/arch-examples/`（lab.html、compare.js、models/）——AI 讀 board vs Mermaid 的實驗。

## What counts as an answer

- 一張比較表：AFFiNE 渲染器 vs pele vs mermaid.js vs fankeel board 自有排版 vs openflowkit（及判官認為該留的），欄位用使用者 11-25 的四條標準＋零依賴/離線/授權/Node 可跑/體積；AFFiNE 每格要有原始碼 path 為證，沒讀到的寫「未讀到」。
- 明說使用者喜歡的 AFFiNE「圖表」具體是哪個功能（edgeless？mindmap？connector 佈局？），以及能借的是**做法**還是**程式碼**。
- 「gate 用圖解釋」的具體機制：哪幾種 gate（design／plan／build／verify／land／ask）帶哪種圖、圖的內容從哪裡來（agent 寫 vs 程式自動生成）、怎麼由驗證器保證有圖（類似 `formatProblems` 擋沒決定句）、顯示在哪（station gate 頁、手機 /m、judge HTML、Claude Desktop 裡的 AskUserQuestion 看不到圖時怎麼辦）。
- 這個 pick 跟 11-25 board-mermaid design 的關係：照做、修改哪幾條、或取代。
- 下一步的最小可驗收一刀（一個 gate 先做到）。

## Answer shape

標準七欄，`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文），然後 `## Summary`（可長，比較表與機制放這裡）。Summary 裡請附一個 ```chartroom 或 mermaid 圍欄，畫「建議後的 gate 帶圖流程」——本身就是示範。

**這是開放題**：先把名詞換成動詞（不是「渲染器」而是「讓使用者在三秒內看懂這一步改了什麼、卡在哪」），再從別的領域借一到兩個做法當候選（例如：航空的 checklist 簡報圖、建築的施工變更圖 revision cloud、外科的 time-out 白板、CI 的 pipeline 視圖——判官自己選，寫明借的是哪個實務），借做法不是角色扮演；最後仍收斂到單一 `pick:`。

## Answer

pick: D（C 的來源＋A 的畫法＋驗證器）— 每個 stage gate 的圖由程式從既有狀態自動生成 `.board`（走到哪一站、這一步動了什麼、等你決定什麼），agent 不畫；顯示照 11-25 board-mermaid 設計不改；沒有圖的 gate 由 `readGate` 擋下；AFFiNE 只借做法、不借程式碼；第一刀做 build gate。
why: 靠規則文字的地方幾乎沒圖：462 個 task 目錄只有 5 個 `.board`，約 1850 份 gate／交接檔只有 15 份提到圖；由程式自己畫的判決頁是 346 份裡 52 份有圖（lib/judgepage.js:191）。
生圖要的狀態都已在磁碟上（session 的 route／stage、ledger 的 sha 區間、plan 的 Groups 表、verify 列），gate 區塊本來就有 plain 的 done／decide／risk 可當標籤，agent 不必多寫一個字。
gate 驗證本來就會擋人（hooks/gate.js:835 拒絕 AskUserQuestion），但 gate schema 沒有任何圖欄位；在 `readGate`（lib/handoff.js:784）旁加一條，三個檢查點一起涵蓋。
AFFiNE 的 Mermaid 預覽預設就是原廠 mermaid.js 11.16.1（packages/frontend/core/package.json:78），白板是 canvas、要 DOM（canvas-renderer.ts:392），心智圖只會左右長（model/src/consts/mindmap.ts:1-5）：沒有一個比已採用的 pele 更合四條標準或零依賴規矩。
11-25 設計只管「有板子時怎麼畫」，沒有一條讓 gate 必帶圖、也沒有 user story，所以是補它，不是換它。抽查的 17 處都和 reader 說的一致。
would flip if: 前三個帶自動圖的真 gate，使用者說圖沒幫上忙（astryx 判決 :168 的試用條款）→ 每個 gate 只留路線條，內容圖退回只有 design gate 手寫。
pele 的授權（研究檔記為 NOASSERTION）查出不能 vendor → 顯示那一半改成修 board 自有排版的箭頭，或評估 AFFiNE 用的 MIT headless 渲染器。
unread: `.fankeel/build/arch-examples/lab.html` 本體（只 grep，卡片數由 lab.js 與 gallery/manifest.json 推得）；`compare.js`（reader 沒有引任何一行）；兩份 11-05 判決的 human-answer 段；`s.boards` 怎麼填、怎麼排序；AFFiNE 的 merman／mermaid-rs-renderer 原始碼、shape／text／group／frame renderer、turbo-renderer。
delegated: AFFiNE@a580c92：功能盤點（sonnet）、Mermaid 渲染路徑（opus）、surface／gfx（sonnet）、mindmap／connector 排版（sonnet）、LICENSE（sonnet）。本地：兩份 research 檔（sonnet）；2026-11-25-board-mermaid-design.md（sonnet）；判決 10-19、10-25、11-05×2（sonnet）；判決 11-25 astryx、11-25 diagram-design-reference、10-26 archify、10-27 gitdiagram（sonnet）；docs/03-decisions 五份（sonnet）；數量覆核與 station.md:518-522、Docs.tsx:60-70、fankeel-design SKILL.md:270-278（sonnet）；lib/handoff.js、scripts/gate-check.js、hooks/resume.js:118-140、hooks/gate.js（opus）；lib/board.js、lib/chartroom/README.md、lib/judgepage.js（sonnet）；Board.tsx、Docs.tsx、GatePage.tsx、MobileSession.tsx、station.md（sonnet）；skills/fankeel-*/SKILL.md 的 gate 段與 gate-layout.md（sonnet）；.fankeel/build/arch-examples/（sonnet）；session entry、ledger、plan index、verify 檔、pane-band.ts、lib/flows.js（sonnet）。
checklist: 1 AFFiNE 有哪些圖表功能 — answered；2 AFFiNE Mermaid 怎麼畫 — answered（排版引擎、支援圖型未讀到）；3 白板 canvas／SVG／DOM — answered；4 排版誰算 — answered（全庫 auto-layout 內容 grep 未做）；5 授權 — answered；6 研究檔的列與四條標準 — answered；7 11-25 設計的條款與狀態 — answered；8 早期判決 — answered；9 後期判決 — answered；10 既有決定與程式是否存在 — answered；11 數量覆核 — answered（3 個在任務目錄頂層＋2 個在 scratch＝5）；12 gate 驗證與插入點 — answered；13 board 格式與 Node 入口 — answered；14 站台與手機 gate 有沒有圖 — answered；15 各 stage gate 要什麼 — answered；16 board vs Mermaid 實驗 — answered（讀題沒有逐題分數檔）；17 可自動生圖的狀態 — answered；cold read: 重寫一次。
ask human:
  - q: 你說喜歡 AFFiNE（筆記加白板的軟體）的「圖表渲染器」，你當時在畫面上看到、覺得好看的是哪一個？這題只決定關卡上的圖長什麼樣；「關卡」是每個階段做完、停下來等你決定的那一步。不管選哪個，圖都由程式自動生、沒有圖的關卡都會被擋下。
    option: 白板頁上的手繪風方塊和連線（可以自由拖拉圖形的那一頁，線條帶一點手畫的抖動） → pick 多一項：另開一個工作項目，評估能不能把手繪筆觸樣式加到關卡的圖上；其餘不變
      pro: 關卡上的圖有機會長得像你喜歡的白板，方塊和線帶手繪感。
      con: 要多等一個工作項目做完才看得到；而且你 11 月 25 日比較畫圖工具時，把同樣是手繪風的 Excalidraw 評為「只是噱頭」，選這個等於你要改掉那個評語。
    option: AI 從一段大綱長出來的心智圖（中間一個主題，子題往左右兩邊一層層展開的樹狀圖） → pick 多一項：「計畫」和「實作」這兩個階段的關卡圖改成一層層展開的樹狀，並多一個工作項目把這種樹狀排法寫進 fankeel 自己的畫圖程式；其餘不變
      pro: 任務拆解會像心智圖一樣一層層展開，一眼看出哪個子任務掛在哪個任務下面。
      con: 這種心智圖只會往左右長、不會由上往下排，任務一多圖就變寬；你 11 月 25 日比較時，「太寬」正是你扣分的理由。
    option: 都不是，或記不得了 → pick 不變，先照下一個選項的樣式做；等你看到第一張真的關卡圖，再說差在哪
      pro: 不用現在回想，直接看實際的圖再決定。
      con: 如果你喜歡的其實是上面兩種之一，要等第一張圖出來才會發現，圖的樣式得再改一次。
    option: 筆記裡程式碼區塊的 Mermaid 預覽（Mermaid 是一種用幾行文字描述流程圖的寫法；貼上文字、按「預覽」就變成一張流程圖） (assumed)
      pro: 關卡上的圖就是你 11 月 25 日已經點選採用的那種由上到下流程圖，不用再裝任何東西，最快看得到。
      con: 圖是標準流程圖風格，不會有白板的手繪筆觸，也不會有心智圖的展開感。
    reason: 這三種畫面在 AFFiNE 裡都真的存在；程式碼只能告訴我它有哪些功能，不能告訴我你當時在自己螢幕上看到、喜歡的是哪一個。

## 白話

建議：關卡上的圖不要再靠 AI 自己記得畫，改成程式每次自動畫一張「現在走到哪一站、這一步動了什麼、等你決定什麼」，沒有圖的關卡直接擋下來；畫法照 11 月 25 日你已選的那套，不換成 AFFiNE 的。
為什麼：像捷運車廂的路線燈，沒有人每一站去畫它，燈是跟著列車位置自己亮的，所以每一站都有。現在是請 AI「需要時畫一張」，結果四百多個任務只有五張圖；判決頁因為是程式自己畫，三百多份裡有五十幾份有圖。
AFFiNE 那邊：它的流程圖預覽用的就是標準 Mermaid（用幾行文字描述流程圖的寫法），和你上次選的是同一家；白板只能在瀏覽器裡畫、帶手繪風；心智圖只會往左右長。能學的是做法，不是把程式搬過來。
第一步只做「實作」關卡：做完幾項、剩幾項、動了哪些檔自動成圖，站台關卡頁馬上看得到；手機和純文字版接著做。
要你確認一題：你喜歡的 AFFiNE 圖表是哪個畫面，我先假設是 Mermaid 預覽。

## Summary

本地路徑都在 `F:\ymlab\fankeel` 之下；AFFiNE 路徑是 repo 內相對路徑，commit a580c92f。

### 1. 先把名詞換成動詞

要做的事不是「選渲染器」，而是「讓使用者在三秒內看懂：現在走到哪一站、這一步動了什麼、卡在哪個決定」。借兩個別的行業的做法：

- **CI 的 pipeline 視圖**（一排階段，亮燈標出跑到哪）：那張圖是執行狀態的副產品，沒有人去畫它。借來的是「圖由狀態生成」，所以 gate 板由程式生。
- **建築施工圖的 revision cloud**（改版時只把改動處圈起來，編號對到改版表）：只標這一版動了什麼。借來的是「只有這一步的變更帶 ＋～－ 記號，其餘淡掉，一張不超過 12 塊」。

### 2. 比較表

四條標準出自 `.fankeel/build/research/2026-11-25-diagram-decisions.md:20-23`。「未讀到」表示沒從原始碼確認。

| 渲染器 | 由上到下不撐寬 | 箭頭不重疊 | 長標籤換行 | 不只是效果 | 零依賴／Node 無 DOM | 授權 | 體積 | 使用者 11-25 |
|---|---|---|---|---|---|---|---|---|
| AFFiNE Mermaid 預覽，預設 mermaid.js | 方向跟著 Mermaid 原文，AFFiNE 只設主題與字型（mermaid-preview.ts:418-419） | 排版引擎未讀到 | `htmlLabels: false`（classic-mermaid.ts:27-31），換行行為未讀到 | 原廠 default／dark 主題＋IBM Plex Mono，只把文字改色（mermaid-preview.ts:103） | 否：npm `mermaid ^11.16.1`（packages/frontend/core/package.json:78）；需要 DOM 是推測，未實測 | MIT（registry，非 repo 檔） | 解壓約 83.5 MB（registry） | 沒比過 |
| AFFiNE Mermaid 預覽，旗標後的 WASM／原生 | 未讀到 | 未讀到 | 未讀到 | AFFiNE 自己寫「快十倍以上，但樣式美感與支援圖型不如 JS 版」（core/src/modules/feature-flag/constant.ts:211） | `@toeverything/mermaid-wasm ^0.1.0`（core/package.json:50）在 worker 跑（mermaid.worker.ts:3）；桌面走 napi（packages/frontend/native/Cargo.toml:37）；Node 可跑是推測 | mermaid-wasm MIT、merman MIT OR Apache-2.0（registry） | wasm 約 2.78 MB（registry） | 沒比過 |
| AFFiNE 白板（edgeless surface） | 沒有自動排版（只查了檔名與 package.json） | 直角連線用 A*，只避開起訖兩個圖形（gfx/connector/src/connector-manager.ts:1121-1180、:1127-1133）；線與線互避是推測沒有 | 有（gfx/shape/src/element-renderer/shape/index.ts:117；連線標籤上限 280，model/src/consts/connector.ts:22） | 手繪風，內附 rough（blocks/surface/src/utils/rough/、canvas-renderer.ts:34） | 否：`document.createElement('canvas')`（blocks/surface/src/renderer/canvas-renderer.ts:392）、文字量測用 DOM（gfx/text/src/element-renderer/utils.ts:66）、沒有 SVG 輸出（export-manager.ts:48）；依賴 yjs、lit、rxjs 等（blocks/surface/package.json:12-29） | MIT（LICENSE:7、package.json:11） | surface 92 檔 276 KB＋gfx 256 檔 999 KB 原始碼 | 沒比過 |
| AFFiNE 心智圖 | 否：只有 RIGHT／LEFT／BALANCE（model/src/consts/mindmap.ts:1-5、gfx/mindmap/src/view/layout.ts:185-199） | 樹狀；重疊處理未讀到 | 節點有 maxWidth（model/src/elements/mindmap/style.ts:38），數值未讀到 | 無手繪 | 排版是自己的程式（layout.ts:83），但畫在同一個 canvas，Node 不行 | MIT | 含在 gfx 內 | 沒比過 |
| pele（已 vendored） | 採用；80 塊時最窄約 1380px，所以設計限 20 塊（board-mermaid-design.md:20） | 採用，無扣分備註 | 採用 | 採用 | Node 內 46 ms，SVG 字串；主幹目前沒有任何呼叫者 | NOASSERTION（diagram-repos.md:17） | 709 KB | 採用 |
| mermaid.js／mermaid-cli | 採用（短標籤） | 同左 | 全標籤「條理還不錯」 | 同左 | 要瀏覽器，3.5 秒 | MIT | 未記 | 採用／參考 |
| fankeel board 自有排版 | LR 預設，TB 可（lib/chartroom/geometry/layout.js:109-110） | 「箭頭太密，不知道到哪裡」；重疊只給警告（lib/board.js:214-228） | 240px 換行，含中文（lib/diagram/wrap.js:9） | 無 | 是：`renderBoard`（lib/board.js:98），自己的程式 | 自有 | 未記 | 參考 |
| openflowkit | 未記 | 「有些箭頭重疊」 | 未記 | 未記 | Node CLI 20.11+ | MIT | 未記 | 參考 |

### 3. 使用者喜歡的是 AFFiNE 的哪個功能

檔案答不出來，所以放在 `ask human:`。原始碼裡能叫「圖表渲染器」的只有三樣：

- **程式碼區塊的 Mermaid 預覽**：唯一在目錄名裡叫 renderer 的（`modules/mermaid/renderer/`）。我假設是這個。
- **白板**：手繪風方塊與連線。
- **AI 心智圖**：markdown 巢狀清單轉成樹（packages/frontend/core/src/blocksuite/ai/mini-mindmap/mindmap-preview.ts:243）。

AFFiNE 沒有 chart block：資料檢視只有 table、kanban、calendar；recharts 只在管理後台。

能借的是做法，不是程式碼：

- **做法**：圖在背景由 headless 渲染器畫成 SVG 字串、消毒後塞進頁面，每張圖有預覽切換、全螢幕、縮放。11-25 設計已經是同一條路（伺服器用 `node:vm` 跑 pele，瀏覽器只拿 SVG）。
- **程式碼搬不動**：mermaid.js 要 DOM；WASM 是審不了、diff 不了的二進位，違反 10-25 判決 :58 的規矩；白板綁 canvas 與 Yjs。

### 4. gate 帶圖的機制

| gate | 圖的內容 | 程式讀什麼 | agent 要寫什麼 |
|---|---|---|---|
| 每個 gate 共通 | 路線條（走過、現在、下一站）＋這次要決定的事＋卡在哪 | `.fankeel/sessions/<sid>.json` 的 route、stage；gate 區塊的 plain.decide、plain.risk | 不多寫 |
| survey | 只有路線條 | 同上 | 無 |
| design | 有畫面：mockup 照舊。沒畫面：手寫的架構 `.board`，節點帶 change（astryx 判決的「必交」） | 任務目錄的 `.board` | 架構板；只有這一站要人畫，因為設計本身就是那張圖 |
| plan | 任務分組與誰等誰 | plan index 的 Groups 表 | 無 |
| build | 做完／未做的任務、各自動到的檔 | `progress.md` 的 `Task N: complete [sha..sha]`＋`git diff --name-only` | 無 |
| verify | 每條成立／不成立、suite 過幾條 | verify.md 的列、suite.json | 無 |
| land | commit、動到的檔、還剩什麼 | land.md、ledger | 無 |
| ask | 題目→選項→分支（已有） | lib/judgepage.js:191 | 無 |

**驗證器怎麼保證**

- gate 檔寫入時由程式生出該 gate 的 `.board` 放進任務目錄。
- `readGate`（lib/handoff.js:784，patrol 檢查旁）加一條，問題形狀 `{ at: 'board', detail: … }`。
- 擋的條件：板子生不出來、`checkBoard` 不過、沒有標出現在這一站；沒畫面的 design gate 沒有手寫板。
- 效果與缺決定句相同：hooks/gate.js:835-841 拒絕 AskUserQuestion，退回 stage agent。

**顯示在哪**

- **站台 gate 頁**：已經會畫任務目錄的第一個 `.board`（station-ui/src/components/GatePage.tsx:552），沒有時是空白說明（:628-630）。生成的板子要排第一。
- **手機 /m**：gate 資料現在沒有板子欄位（station-ui/src/components/MobileSession.tsx:22），加一張唯讀 SVG。
- **判決 HTML**：照舊。
- **終端與 Claude Desktop**（AskUserQuestion 看不到圖）：同一份資料印文字版，一行路線條（scripts/task.js:340 已有同款）加最多五行變更，再加 gate 頁與手機連結。
- **紀錄與 Docs reader**：圍欄仍是純文字（station-ui/src/components/Docs.tsx:65），不在這次範圍。

```chartroom
{"chartroom":1,"title":"建議後：gate 帶圖的流程","root":"main"}
{"view":"main","title":"流程圖｜範圍：一個 stage gate，從寫完報告到使用者看到圖","dir":"TB"}
{"node":"report","in":"main","label":"stage agent 寫完報告與 gate 區塊","icon":"fk:step"}
{"node":"state","in":"main","label":"磁碟上已有的狀態：session 路線、ledger、plan 表、驗證列","shape":"cylinder","icon":"fk:store"}
{"node":"build","in":"main","label":"gate-board 程式生出這個 gate 的 .board：路線條＋這一步的變更＋待決定","icon":"fk:service"}
{"node":"check","in":"main","label":"readGate 檢查：圖生得出來、有標出現在這一站","shape":"diamond","icon":"fk:gate"}
{"node":"refuse","in":"main","label":"擋下提問，退回 stage agent","icon":"fk:step"}
{"node":"svg","in":"main","label":"伺服器畫成 SVG（先用 board 自有排版；11-25 設計落地後換 Mermaid＋pele）","icon":"fk:service"}
{"node":"page","in":"main","label":"站台 gate 頁的白板欄","icon":"fk:ui"}
{"node":"phone","in":"main","label":"手機 /m 的 gate sheet（唯讀圖）","icon":"fk:ui"}
{"node":"term","in":"main","label":"終端與 Claude Desktop：一行路線條＋gate 頁連結","icon":"fk:ui"}
{"node":"ask","in":"main","label":"AskUserQuestion：使用者作決定","shape":"round","icon":"fk:gate"}
{"edge":"e1","in":"main","from":"report","to":"build","label":"寫檔時觸發","arrow":"end"}
{"edge":"e2","in":"main","from":"state","to":"build","label":"讀取","arrow":"end"}
{"edge":"e3","in":"main","from":"build","to":"check","label":"交給驗證","arrow":"end"}
{"edge":"e4","in":"main","from":"check","to":"refuse","label":"沒有圖","dash":true,"arrow":"end"}
{"edge":"e5","in":"main","from":"check","to":"svg","label":"有圖","arrow":"end"}
{"edge":"e6","in":"main","from":"svg","to":"page","label":"顯示","arrow":"end"}
{"edge":"e7","in":"main","from":"svg","to":"phone","label":"顯示","arrow":"end"}
{"edge":"e8","in":"main","from":"check","to":"term","label":"印出文字版","arrow":"end"}
{"edge":"e9","in":"main","from":"term","to":"ask","label":"接著提問","arrow":"end"}
```

這張板子已用 `lib/board.js` 的 `checkBoard` 跑過（ok、零問題），`renderBoard` 畫得出來。

### 5. 和 11-25 board-mermaid 設計的關係：照做，補四處

`docs/90-agent/plans/2026-11-25-board-mermaid-design.md` 仍是 design-intent，`lib/board-mermaid.js` 不存在，任務停在 design。

- **照做**：§1 三個節點欄位與 20 塊警告（:19-20）、§2 轉 Mermaid 與伺服器端 pele（:24-26）、§3 站台面板（:30-32）、§4 判決頁（:37）。
- **改 §5 的 skill 規則（:41）**：gate 的圖由程式生；只有沒畫面的 design 要手寫架構板。
- **新增一節**：gate 板的來源（`lib/gate-board.js`）、`readGate` 檢查、文字版。
- **改 §3 手機那一條（:33）**：先做唯讀 SVG，面板之後。
- **補上「誰、user story、驗收」**：設計稿目前沒有。
- **順序**：用法這一刀先做，不等 board-mermaid.js。板子是資料，畫法之後換，來源不用動。

### 6. 最小可驗收的一刀：build gate

選它的理由：build 的 answer 檔最多（268＋223 份），內容與圖一對一，狀態全在磁碟上。

- 新增 `lib/gate-board.js`：路線條＋任務與檔案（帶 change 記號）＋決定。
- gate 檔寫入時生成板子，`readGate` 加 `at: 'board'`。
- 先用現有 `renderBoard` 畫。
- 驗收：
  1. 一個真的 build gate，agent 沒寫任何 `.board`，站台 gate 頁有圖，標出現在這站與 done n of m。
  2. 刪掉生成的板子再跑 `gate-check.js`，exit 1 且 `at: board`。
  3. 固定的 session entry 與 progress.md 進去，板子節點數等於任務數加路線站數，`checkBoard` ok。
  4. 終端在問題上方印出一行路線條。
- 動手前先畫一張 build gate 帶圖的 mockup 再問。

### 7. reader 找到什麼、抽查結果

- **AFFiNE Mermaid**：三個渲染器由旗標切換，預設 mermaid.js。抽查 constant.ts:207-213、package.json:50 與 :78、mermaid.worker.ts:3，都相符。
- **AFFiNE 白板**：canvas 為主，另有較新的 DOM renderer，沒有 SVG 輸出。抽查 canvas-renderer.ts:392 相符。
- **AFFiNE 排版**：心智圖與連線都是自己的程式，沒有 elk／dagre。抽查 layout.ts:185-199、consts/mindmap.ts:1-5 相符。
- **授權**：blocksuite/ 是 MIT，EE 只蓋 packages/backend 與 packages/common/native。抽查 LICENSE:5-7 相符。
- **研究檔**：九列決定與四條標準。抽查 diagram-decisions.md:8-23 相符。
- **設計稿**：沒有任何 gate 必帶圖的條款，board 由 agent 手寫。抽查 :9-49 相符。
- **判決與決定**：零依賴硬規矩（10-25 :58）、astryx「必交」與三次試用後可改回「可交」（:164-168）、gate 頁內嵌板子（gate-board-inline.md:8）。都相符。
- **數量**：462 個 task 目錄、5 個 `.board`。我重跑相符；brief 說的 3 個是頂層那三個，另兩個在 scratch。
- **gate 驗證**：抽查 handoff.js:491、:784-787、hooks/gate.js:835-841 相符；reader 的行號差一行。
- **站台與手機**：抽查 GatePage.tsx:552 與 :625-631、MobileSession.tsx:22 相符。
- **可用狀態**：`lib/flows.js:66` 的 `routeFlow` 畫的是每種 class 的整條路線，給文件用，不是某個 session 走到哪；所以沒有現成的「你在這裡」builder。

**沒查到或沒做的**

- `s.boards` 的排序沒讀，第一刀要先確認生成的板子會排第一。
- AFFiNE 的體積與部分授權來自 registry，不是 repo 檔。
- pele 的授權沒重查。
- 手機授權是否放行 /station/board 沒查。
- 讀圖實驗的 10/10 是寫死在頁面程式裡的，沒有逐題分數檔。
- 沒有在瀏覽器裡跑任何東西。

**留下的東西**

- `context.md` 加了三條事實（gate 頁只畫第一個板子、gate schema 沒有圖欄位與插入點、手機 gate 沒有板子）。
- 任務 scratch 裡留有 17 個 reader brief 小檔與 5 個 AFFiNE 稀疏 clone，可清掉：`F:\ymlab\fankeel\.fankeel\build\task-20261126T091533\scratch\`。

### 相關檔案

- `F:\ymlab\fankeel\docs\90-agent\plans\2026-11-25-board-mermaid-design.md`
- `F:\ymlab\fankeel\lib\handoff.js`
- `F:\ymlab\fankeel\hooks\gate.js`
- `F:\ymlab\fankeel\lib\board.js`
- `F:\ymlab\fankeel\lib\judgepage.js`
- `F:\ymlab\fankeel\station-ui\src\components\GatePage.tsx`
- `F:\ymlab\fankeel\station-ui\src\components\MobileSession.tsx`
- `F:\ymlab\fankeel\.fankeel\build\research\2026-11-25-diagram-decisions.md`
- `F:\ymlab\fankeel\.fankeel\build\task-20261126T091533\context.md`

## 人類的回答

answered: 2026-11-26T09:58:19.208Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你說喜歡 AFFiNE（筆記加白板的軟體）的「圖表渲染器」，你當時在畫面上看到、覺得好看的是哪一個？這題只決定關卡上的圖長什麼樣；「關卡」是每個階段做完、停下來等你決定的那一步。不管選哪個，圖都由程式自動生、沒有圖的關卡都會被擋下。 | 筆記裡程式碼區塊的 Mermaid 預覽（Mermaid 是一種用幾行文字描述流程圖的寫法；貼上文字、按「預覽」就變成一張流程圖） | 這三個有的話當然好 如果能幫助我理解是最好的 | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-26T09:59:53.208Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 你深度看看有什麼 到時候拿我們一些真實session去套入裡面 可能要解釋什麼流程 或是概念
decision: 重問 — 寫第二份 brief

