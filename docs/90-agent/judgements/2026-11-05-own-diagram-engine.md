---
judged: 2026-11-05T16:21:03.089Z
model: fable
agent: fankeel-judge
task: "深度調整 gate 與 mermaid 渲染（長內容被截斷），並查另一台電腦為何不自動 compact"
session: a8ffa107-2ca1-480a-af25-d5947703259c
stage: design
human: yes
---

# 59 — 自己做一個「人與 AI 溝通用」的圖渲染引擎，可行嗎、怎麼避免重疊

## Question

# 59 — 自己做一個「人與 AI 溝通用」的圖渲染引擎，可行嗎、怎麼避免重疊

html: yes

## 問題

使用者在隔壁 session（a8ffa107，task-20261105T145652，現在在 design 階段：gate／mermaid 長內容被截斷）之外提出：

> 不要單純從 MERMAID 下去思考。不是有很多專門繪製 HTML 流程圖來解釋東西的嗎？FANKEEL 本身不是有融合 CHARTROOM 嗎？我希望自己弄一個渲染引擎，可以讓我和 AI 溝通理解，同時可以編輯、座標計算、避免渲染重疊等等。有辦法嗎？都先用數學或什麼方式避免重疊。

要判斷：fankeel 要不要（以及怎麼）擁有自己的圖渲染引擎，取代或並列「AI 寫 Mermaid → pele 畫」這條路；以及「不重疊」要用什麼數學保證。

## 選項

- A. 不做引擎，照 survey 結論只改 pele 的框（可長高／展開／zoom、標籤預先換行）。
- B. 以已 vendored 的 Chartroom geometry（`lib/chartroom/geometry/{measure,layout,route,lanes,shapes,scene,svg}.js`）為核心，擴成 fankeel 自有引擎：AI 寫結構（`.board` JSON Lines 或 Mermaid 子集轉入），引擎算座標，station 畫 SVG/HTML 且可編輯（拖動後寫回座標），並加上數學上的不重疊保證。
- C. 從零寫新引擎（分層 Sugiyama／約束式佈局等），不沿用 Chartroom。
- D. 引入現成函式庫（elkjs、dagre、vis-network、X6、Cytoscape 等，見 part-a/b/c.html），fankeel 只做外殼。
- 也可組合（例如短期 A、長期 B），請明說分期。

## 背景（已知事實）

- 10-07 決定：白板（Chartroom）目標是「取代 Mermaid 與人溝通的地位」；10-26 決定反轉：station 用 pele 畫 Mermaid，Chartroom 只畫任務 `.board`。理由：Mermaid 是 AI 會寫、GitHub 會畫的格式；pele 零依賴、同步、可縮放。
- fankeel 約束：沒有 build 步驟、沒有 dependency、station 是 vanilla 模組（2026-10-24 決定）；vendor 檔以版本＋sha256 釘住。
- Chartroom 已 vendored 的 geometry 子集：measure／layout／route／lanes／shapes／scene／svg；core：format／fields／validate／ops／diff。`.board` 不寫 x/y/w/h，由引擎算。`lib/board.js` 以 dynamic import 載入。
- survey 實測三十多個渲染器：沒有一個自己解決固定 320px 框；會自動換行的只有 pele、mermaid.js、vis-network、X6；其他長標籤會拉成橫條。
- `lib/layout.js`（render.js --layout）已能在真瀏覽器量 data-block 的 overflow／clipped／overlap。

## 要讀的路徑

- F:/ymlab/fankeel-dist/lib/chartroom/README.md 與 lib/chartroom/geometry/*.js、core/*.js — 現有引擎到底算到哪：文字量測、分層、節點尺寸、邊路由、是否已有重疊檢查
- F:/ymlab/fankeel-dist/lib/board.js — 怎麼載入與輸出
- F:/ymlab/fankeel-dist/assets/station/diagram.js、diagram.css、board-edit.js、board-edit.css — station 現在怎麼畫 mermaid 與 board、board 能不能編輯
- F:/ymlab/fankeel-dist/lib/layout.js — 現有的重疊／裁切量測
- F:/ymlab/fankeel-dist/docs/03-decisions/2026-10-07-station-chartroom.md、2026-10-26-station-mermaid-pele.md、2026-10-24-station-vanilla-modules.md
- F:/ymlab/fankeel-dist/docs/99-archive/2026-10-20-chartroom-board-design.md
- F:/ymlab/fankeel-dist/docs/90-agent/judgements/ 裡 mermaid-renderers-vs-chartroom、archify-vs-chartroom、gitdiagram 相關判決
- F:/ymlab/fankeel/.fankeel/build/task-20261105T145652/survey.md 以及 part-a.html、part-b.html、part-c.html（候選比較）
- F:/ymlab/_ext/chartroom（上游，若存在）— 看 vendored 之外還有什麼

## 什麼算答案

1. 選一個（或分期組合），並說「做不做自己的引擎」的直接答案。
2. 「不重疊」的數學方法要具體：哪一類保證是構造上成立（例如分層佈局＋同層節點以量測後寬度做區間排列、矩形間距約束、邊路由避開節點的正交路由），哪一類只能事後檢查（label 與邊交叉），以及現在 Chartroom geometry 已做到哪、缺哪幾條；給出可測的不變式（如：任兩節點矩形加 gap 不相交、任一 label 盒不與非自身節點相交）讓 build 能寫成測試。
3. 文字量測怎麼做（無 DOM 的估算 vs 瀏覽器量測）與長標籤換行策略，因為截斷問題的根就在這。
4. 「可編輯」怎麼和自動佈局共存（拖動後鎖定座標？約束重算？寫回 .board？）。
5. AI 寫的輸入格式：沿用 .board、Mermaid 子集轉入、或兩者；對 GitHub 可讀性的取捨。
6. 對隔壁 design 的影響：現在的 gate 截斷要不要等引擎，還是先做 A。
7. 成本與風險（行數量級、要改哪些檔、違反哪條既有決定需要使用者推翻）。

## 答案形狀

照 fankeel-judge 的七欄（pick 在內，`ask human:` 最後），再 `## 白話`（≤600 字，繁體中文），再 `## Summary`（可長；請放一張 ```chartroom 或對照表，畫出引擎的資料流：AI 輸入 → 量測 → 佈局 → 防重疊 → 路由 → SVG → 編輯寫回）。全文繁體中文，程式碼與路徑原樣。

## Answer

pick: 分期：現在 A（隔壁 design 照 survey 改 pele 的框，不等引擎）；接著 B（以已 vendored 的 Chartroom geometry 為核心，用 fankeel 自家包裝層補成「有不重疊保證、可編輯」的自有引擎——先在 `.board` 上做量測保守化＋標籤換行＋事後不變式驗證，再加 Mermaid flowchart 子集轉入，與 pele 並列）。直接答案：要做自己的引擎，但不是從零做，也不引現成庫；C、D 都不選。
why: 引擎七成已在手上：geometry 1474 行有分層佈局、量測後尺寸、A* 正交繞線、標籤避讓；`.board` 已有 x/y/w/h 欄，board-edit.js 已能拖動並 POST `set{x,y,w,h}` 寫回——「可編輯＋座標計算」今天就存在。
缺的是「保證」：標籤不換行、字寬是 0.6em/1em 估算、繞線失敗時靜默退成 L 形、標籤放不下靜默停 0.5、pinned 節點互不檢查、viewBox 不含標籤框——全部可在不改 vendored 檔的外層補上並寫成測試。
截斷的根是 `.dg-pan` 固定 320px、overflow:hidden，與渲染器無關；A 是 CSS/JS 層小改，不該等引擎。
C 重寫拿不到新能力；D 的 elkjs/dagre 只排版不管文字、vis/X6/cytoscape 是 400–650KB bundle 且不解 320px，違反零依賴可讀原始碼規則。
違反的既有決定只有 10-26「Chartroom 只畫任務 .board」，且只在 Phase 2 才碰；archive design 的「step 1 不編輯」早被 board-edit.js 超越，只需補 supersede 註記。
would flip if: 使用者要引擎取代 pele 畫 gate 上全部 Mermaid（含 sequence/state/gantt）→ B 不夠，變成 D（mermaid.js 或 ELK）；使用者不再讓 agent 寫 `.board` → 只做 A。
unread: shapes.js 第 1–185、265–348 行（reader 只讀 186–265＋grep）；judgements 的 .html 配對檔；2026-10-19-chartroom-mermaid-station.md（被 M 引用、未開）；part-b.html 大小／授權欄；lib/board-edit.js（server 端套 ops 的方式）。F:/ymlab/_ext/chartroom 不存在，改讀 F:/ymlab/Latex/production/Chartroom；fankeel-dist/docs/99-archive/ 路徑不存在，改讀 F:/ymlab/fankeel/docs/99-archive/2026-10-20-chartroom-board-design.md。
delegated: F:/ymlab/fankeel-dist/lib/chartroom/README.md ＋ geometry/{measure,layout,route,lanes,shapes,scene,svg}.js — opus；lib/chartroom/core/{format,fields,validate,ops,diff,util}.js — sonnet；lib/board.js、assets/station/diagram.js、diagram.css、board-edit.js、board-edit.css（＋scripts/station.js grep）— sonnet；lib/layout.js（＋scripts/render.js grep）— sonnet；docs/03-decisions/2026-10-07、10-24、10-26 三頁 ＋ F:/ymlab/fankeel/docs/99-archive/2026-10-20-chartroom-board-design.md — sonnet；docs/90-agent/judgements/2026-10-25-mermaid-renderers-vs-chartroom.md、2026-10-26-archify-vs-chartroom.md、2026-10-27-gitdiagram-vs-design.md — sonnet；F:/ymlab/fankeel/.fankeel/build/task-20261105T145652/survey.md ＋ part-a/b/c.html（grep 列）— sonnet；F:/ymlab/Latex/production/Chartroom（上游）— sonnet。
checklist: 1 geometry 算到哪 — answered；2 core `.board` 有無座標欄／ops — answered；3 lib/board.js 載入與輸出 — answered；4 station diagram／board-edit 怎麼畫、能否編輯 — answered；5 lib/layout.js 重疊量測 — answered；6 三份決定 — answered；7 archive design — answered（路徑改在 F:/ymlab/fankeel）；8 三份判決 — answered；9 survey ＋ part-a/b/c — answered（part-b 欄位未全讀）；10 上游 chartroom — answered（在 Latex/production，非 _ext；pin 47506de1 不在其中）。
ask human:
  - q: Phase 2 的引擎畫圖，在 gate／文件頁上要怎麼和 pele 相處？
    option: 並列——Mermaid flowchart 可切換「用 fankeel 引擎畫（可編輯）」，其他圖型與預設仍走 pele (assumed)
      pro: 10-26 只需加一句修正，Mermaid 仍是 GitHub 看得到的原始格式，轉入器只要支援 flowchart。
      con: 兩條渲染路徑並存，diagram.js 多一個切換點要維護。
    option: 取代——gate 上所有 ```mermaid 都由自家引擎畫 → pick 變成「A 現在；長期 D 或 B＋大型轉入器」，因為 Chartroom 不追 sequence/state/gantt，B 單獨撐不起全部圖型
      pro: 單一渲染器、單一不重疊保證。
      con: 要推翻 10-26 整條、重做 10-19 已否決的圖型範圍，成本數倍。
    option: 不碰 Mermaid——引擎只服務任務 `.board` → pick 縮成「A 現在；B 只做 Phase 1（保證＋換行＋驗證）」
      pro: 不違反任何既有決定，工作量最小。
      con: 使用者「用它和 AI 溝通」的願望只在任務板上實現，gate 的圖仍是 pele。
    reason: 這是使用者對 Mermaid 在 GitHub 可讀性與「單一引擎」之間的取捨偏好，沒有檔案記載；10-26 寫的是舊偏好，使用者這次發問正是在質疑它。

## 白話

先把現在那個固定 320px 高的框修好（照 survey 的建議，讓它能長高、能展開、能縮放），再把手上已經有的 Chartroom 幾何程式補成 fankeel 自己的圖引擎；不從零寫、不引外部套件。
比喻：你已經有一台能跑的車——它會自動分層排版、照文字長度算節點大小、連線會繞開節點、拖動後座標會存回檔案；缺的是安全帶和儀表板：長字不換行、字寬只是估的、繞線失敗時默默畫直線、你拖來拖去的節點彼此不檢查。
這些可以在外面加一層「規則檢查」補齊，並寫成測試：任兩個節點加間距不相交、連線不穿過別人的節點、標籤不壓到節點、所有東西都在畫布內；過不了就亮紅框，不會默默出錯。
截斷的真正原因是框太矮，跟引擎無關，所以隔壁的設計照原計畫先改框，不必等。
之後 AI 照舊寫 Mermaid（GitHub 看得到），station 內部可把流程圖轉成 .board 交給自家引擎畫、可編輯——這一步要不要做、做多大，需要你拍板。

## Summary

### 各 reader 發現（含 path:line）

**1. geometry 引擎（opus）** — 1474 行：lanes 129、layout 299、measure 54、route 392、scene 187、shapes 348、svg 65。
- 量測：`measure.js:17-25` `approxMeasure` 中日韓 1em、其他 0.6em，只在 `\n` 切行，不換行、無上限；`layout.js:17`、`scene.js:15`、`measure.js:36` 都接受外部注入的 `measure`。
- 佈局：`layout.js:206-207、230、240-246、256-268` DFS 去回邊 → 最長路徑分層 → 重心掃描 4 輪；同欄節點以 `along += h + ROW_GAP`（`:139-151`）堆疊、欄距取最寬 `across + gaps[k]`（`:153-154`），`channelGaps`（`:277-290`）把欄距撐到最寬標籤框＋2·EDGE_PAD。`:105-119` 已 pinned 節點不動，自由欄從其右 RIGHT_GAP=80 起排。`layout.js:1` 自稱「確定性、不動已擺放、不重疊」——但沒有驗證步。
- 尺寸：`measure.js:46-47` `w=max(80,t.w+24)`、`h=max(40,t.h+16)`；`:39` 有 w/h 就照用。
- 繞線：`route.js:6-7、15` A* 稀疏格、障礙擴 margin=12；`:23` L 形退路**不避障**，在 `:57、:78、:104` 使用；`:128` frame 不是障礙；`:136-137` 使用者折點 `routeVia` 不避障。
- 標籤：`scene.js:109-110` 七個候選分數中找第一個離所有標籤與節點 ≥ LABEL_CLEAR=4 的位置，**都不行就停 0.5、不回報**；`:102-113` 不檢查標籤對連線。
- lanes：`lanes.js:9-11、87` 平行中段錯開，間距可縮到 0。
- SVG：`svg.js:16` viewBox＝bounds＋24；`scene.js:150-157` bounds **不含標籤框**；`shapes.js:240-247` 每行一個 `<text>`，無 foreignObject/tspan、無換行。
- grep `overlap|collid|intersect|bbox` 只命中註解。

**2. core（sonnet）** — 658 行。`fields.js:4` kinds `view/node/edge/stroke`；`fields.js:40-43` node 有 `x,y,w,h` number 欄，`:83` `GEOMETRY_FIELDS`；edge 有 `points` 折點。`validate.js:141-145` 不拒未知欄；`ops.js:117-119` 只有 add/set/del，座標用 `set f:{x,y,w,h}`；`ops.js:153-166` `withoutCoords` 已能剝掉所有座標；`diff.js:21-29` 會帶座標變更。無 Mermaid 轉入／轉出。

**3. board.js／station（sonnet）** — `board.js:55-63` dynamic import 六個 ESM 模組，`:76-82` `renderBoard` 回 SVG 字串；呼叫者 lib/board-edit.js、judgepage.js、station.js、weekly-render.js、scripts/station.js、scripts/board.js。`diagram.js:59-67、95-96` pele 同步 render；`diagram.css:13` `.dg-pan{height:320px;…overflow:hidden}`，`:17` gate 頁 `min(max(var(--dg-ph,460px),180px),85vh)`，`:18` svg `max-height:100%`；`diagram.js:151` 已有 zoom/pan，無放大全螢幕。diagram.js 不畫 `.board`。`board-edit.js:198` move → `set{x,y,w,h}`，`:200` add-node 帶 `w:160,h:64`，`:241` POST `/station/board/<id>/<name>`，`:507-521` 拖動；server 端 `scripts/station.js:871、895`。

**4. lib/layout.js（sonnet）** — 68 行。`:42` overflow `sw > cw + SLACK`，`:53-55` 兩兩矩形交集 `w>SLACK && h>SLACK`，`:11-12` 只看頂層 `[data-block]`、不進 SVG；`:38` 輸出 `{overflow,clipped,overlap,largest,firstScreen}`，`:68` `classify` 純函式可單測；render.js:379 以 raw CDP 起 headless Chrome，`:425` 跑 `layout.EXPRESSION`。

**5. 決定（sonnet）** — 10-07 `:8` 「目標是取代 Mermaid」、`:30` 無 build 怎麼融合留待 design；10-26 `:8` 「Chartroom 不取代 Mermaid，只繼續畫任務的 .board」、`:17` 反轉 10-07、`:21` 理由（AI 會寫、GitHub 會畫、pele 零依賴同步）、無「revisit if」；10-24 `:8` 「手寫 classic script、`window.FK_*`、零依賴、無 build」、`:25` 拒 ESM；archive design 在 F:/ymlab/fankeel（非 dist）`:23` 「step 1 never edits a board」、`:51` 「no coordinates」、`:55` 「no two node boxes overlapping」，front matter 仍 `status: current`。

**6. 判決（sonnet）** — M `:57` pick 不加 Mermaid 渲染器、`:58` 零依賴硬規則、1768 行可讀原始碼、壓縮 bundle 已拒；A `:83` 「自動排版未擺放的、絕不移動已擺放的、確定性」；G `:71` 拒 architecture.board（撞 10-26）。三份都未評估文字量測／換行／重疊，無成本估算。

**7. survey（sonnet）** — `:25、:51、:53` 元凶是固定 320px 框；`:79` 會自動換行的只有 pele、mermaid.js、vis-network、X6；`:97` gate 建議「design 保留 pele：長標籤先換行、框可長高或展開、開 zoom」。候選：elkjs 1.6M 字元 EPL 只排版；dagre 需 graphlib；vis-network 654KB／X6 583KB（4 依賴）／cytoscape 436KB；mermaid.js 3.41MB、22 依賴、非同步。自有引擎未被當選項。

**8. 上游（sonnet）** — `F:/ymlab/_ext/chartroom` 不存在；`F:/ymlab/Latex/production/Chartroom` HEAD 77bef707，**pin 47506de1 不在其中**，8 個 vendored 檔與 HEAD 不同、`lanes.js`/`util.js` 只在 vendored。未 vendored 且有用：`src/react/measure-dom.js`（29 行，canvas measureText 注入）、`src/geometry/snap.js`（33 行，拖動吸附）、`src/react/interact.js`（498 行，指標狀態機）、`bends.js`（66 行，折點拖動）。上游無 overlap 模組、無 Mermaid 轉入。README `:3` 目標「給人和 AI 一起討論大型架構用」。

### 抽查
十處全部與 reader 所述一致：`scene.js:100-119`（標籤避讓與 `?? e.labelAt` 退路、`apart` 定義）、`fields.js:36-45`、`board-edit.js:196-201`、`layout.js:48-57`、10-26 `:8/:17/:21/:26`、archify `:83`、survey `:51-53`、`measure-dom.js` 全檔、`measure.js:14-26`、`diagram.css:13-18`。無一處不符。

### 推論到 pick

1. **做不做**：做，但「補」不是「造」。可編輯（拖動＋POST 寫回）、座標計算（分層＋量測＋A*）今天都在；使用者要的「數學上避免重疊」缺的是：換行、保守量測、事後驗證、把靜默退路變成回報。這四件都能寫成 fankeel 自家 lib 檔包在 vendored 模組外側（geometry 本來就接受 `measure` 注入；scene 的輸出就是絕對座標清單），不違反「不改 vendored」。
2. **不重疊的數學——哪些構造上成立、哪些只能事後查**：
   - 構造上成立（給定量測模型）：**I1** 自動排放的節點兩兩加 ROW_GAP/COL_GAP 不相交（`layout.js:139-154` 一維區間累加＋欄寬取最寬）；**I2** frame 隨子節點長大（`layout.js:93`）；**I3** A* 成功時連線不穿節點（`route.js:50-51` 每步中點檢查）；**I4** LR 下欄距已預留最寬標籤框（`channelGaps`）；**I5** 節點寬＝量測寬＋padding（`measure.js:46`）；**I7** 確定性。
   - 今天構造會破的洞：pinned-vs-pinned 不查（I1）；placed 子節點突出 frame 不計（`layout.js:45`，I2）；L 形退路、`routeVia` 不避障（I3）；標籤退 0.5 不回報（I4）；量測 0.6em 遇寬字母偏小（I5）；bounds 不含標籤框（I6）。
   - 只能事後檢查：標籤與連線交叉、連線兩兩交叉數、lane 間距下限。
   - **可測不變式**（輸入 `scene()` 的 `items`）：I1 ∀ 非 frame 節點 a≠b（非祖孫）`apart(a,b,8)`；I2 ∀ 節點 n 屬 frame f：box(n) ⊂ inset(f, PAD=16, HEAD=24)，兄弟 frame 互 apart；I3 ∀ 邊 e 的每段 s、∀ 節點 n∉{from,to}：s ∩ interior(n)=∅；I4 ∀ 標籤框 L、∀ 節點 n：`apart(L,n,4)`，∀ L≠L'：`apart(L,L',4)`；I5 ∀ 節點：每行量測寬 ≤ w−24 且 行數·14·1.4 ≤ h−16；I6 ∀ item（含標籤框）⊂ viewBox；I7 `scene(doc)` 兩次 deep-equal。瀏覽器層（擴 `lib/layout.js` 進 SVG）：∀ `<text>` getBBox ⊂ 所屬 rect、節點 rect 兩兩不交。
3. **文字量測與換行**：引擎在 server（Node、零依賴）跑，沒有 canvas；上游 `measure-dom.js` 只能在瀏覽器用，而 10-24 禁 station 用 ESM，所以**不把佈局搬到瀏覽器**。做法：fankeel 自家 `measure`（字類表：大寫 0.72em、小寫 0.56、數字 0.6、CJK 1.0、標點 0.3、粗體 ×1.08——比 0.6em 保守）注入 `scene()`；換行在 `scene()` 之前的前處理：節點 label 量測寬 > MAX_LABEL_W（建議 240px）就按詞／字插 `\n`（shapes.js 本來就按 `\n` 出多個 `<text>`）。真實字型差異由測試兜底：`render.js --layout` 擴到 SVG，拿 fixture 板在真 Chrome 驗 I5/I1。Mermaid 路徑（pele）本來就會換行，survey 已證。
4. **可編輯與自動佈局共存**：沿用現有模型「拖了就 pin」（`isPlaced` → 永不移動，自由節點繞著排）。補三件：(a) 每次 POST 後 server 跑驗證，違反回給 board-edit.js 亮紅框、或以拖動軸一維推開（確定性、最小位移）；(b) 已有 `withoutCoords`，加「重新排版」鈕＝剝座標重排；(c) 可選 vendor 上游 `snap.js`（33 行純函式）做吸附。不做全約束求解（那是 C 的範圍）。
5. **AI 輸入格式**：兩者並存。文件與 gate 的原始格式維持 Mermaid（GitHub 可讀）；任務板維持 `.board`（原生可編輯）。Phase 2 加 `lib/mermaid-board.js`：flowchart 子集（`graph|flowchart TD|LR`、`[] () {} (()) [[]] >]` 形狀、`--> --- -.-> ==>` 與 `|label|`、`subgraph`→frame）轉 `.board` doc，走同一條引擎；flowchart 以外的圖型留給 pele（10-19 已定 Chartroom 不追 sequence/state/gantt）。
6. **對隔壁 design 的影響**：現在就做 A，不等；引擎 Phase 1/2 以週計。唯一建議：design 在 diagram.js 留一個「渲染器選擇點」（函式邊界即可，不必實作），讓 Phase 2 可插入。
7. **成本與風險**：
   - Phase 1（約 450 行，一個 build 任務量）：`lib/board-wrap.js` ~60、`lib/board-measure.js` ~40、`lib/board-verify.js` ~130（I1–I7）、`lib/board.js` 掛 wrap→scene→verify ~20（`checkBoard` 連帶回報幾何違反）、`lib/layout.js` 進 SVG ~40、tests ~160、一頁 docs/03-decisions。不改 vendored 檔。不違反 10-24／10-26；需在 archive design 補 supersede 註記（「不編輯」「無座標」早被 board-edit.js 超越）。
   - Phase 2（約 450 行）：`lib/mermaid-board.js` ~250、diagram.js 切換 ~50、station route ~30、tests ~120。**需使用者修正 10-26**（見 ask human）。
   - Phase 3（可選 ~150 行）：拖動推開／吸附、重新排版鈕、折點驗證。
   - 風險：vendored README 的「不改、只重抄」規則**已無法執行**——pin 47506de1 不在任何已知上游 clone，`_ext/chartroom` 不存在，8 檔與 Latex/production HEAD 不同。遲早要決定 fork（fankeel 自己擁有這份複本、允許改）或重新釘到 Latex/production HEAD；包裝層做法讓這個決定可以延後。
   - C、D 否決理由：C 重寫 1474 行拿不到新能力；D 的 elkjs（EPL、1.6M 字元）/dagre 只排版、文字量測與換行仍要自己做；vis-network/X6/cytoscape 是 bundle，撞 M:58「壓縮 bundle 已拒」，且 survey 實測它們也不解 320px。

### 未能寫入 context.md
hook 以 fankeel-judge 為唯讀 agent 擋下 `context.js add`。請控制端代為登錄這兩條（給 task-20261105T145652）：
- `F:/ymlab/fankeel-dist/assets/station/board-edit.js:198` — board-edit.js 已拖動並 POST `set{x,y,w,h}`；`.board` node 有 x/y/w/h（fields.js:40-43）；layout 不動 placed 節點但不查 pinned 互疊。
- `F:/ymlab/fankeel-dist/lib/chartroom/README.md:3` — pin 47506de1 不在 F:/ymlab/Latex/production/Chartroom（HEAD 77bef707），`F:/ymlab/_ext/chartroom` 不存在，8 檔與該 HEAD 不同，重抄規則無法執行。

### 引擎資料流（B 期）

```chartroom
{"chartroom":1,"title":"fankeel 自有圖引擎資料流（B 期）","root":"main"}
{"view":"main","title":"AI 輸入 → 量測 → 佈局 → 防重疊 → 路由 → SVG → 編輯寫回","dir":"LR"}
{"node":"in-board","in":"main","label":"AI 寫 .board\n任務板，今天就有"}
{"node":"in-mmd","in":"main","label":"AI 寫 Mermaid flowchart\nlib/mermaid-board.js 轉入（Phase 2）"}
{"node":"wrap","in":"main","label":"lib/board-wrap.js\n長標籤插換行（max 240px）"}
{"node":"measure","in":"main","label":"lib/board-measure.js\n保守字寬表，注入 measure"}
{"node":"layout","in":"main","label":"geometry/layout.js\n分層＋重心；pinned 不動"}
{"node":"route","in":"main","label":"geometry/route.js + lanes.js\nA* 正交繞線"}
{"node":"scene","in":"main","label":"geometry/scene.js\n標籤避讓、bounds"}
{"node":"verify","in":"main","label":"lib/board-verify.js\n不變式 I1–I7，違反即回報","shape":"diamond"}
{"node":"svg","in":"main","label":"geometry/svg.js → SVG\n/station/board/<id>/<name>.svg"}
{"node":"edit","in":"main","label":"board-edit.js 拖動\nPOST set{x,y,w,h}"}
{"edge":"e1","in":"main","from":"in-board","to":"wrap","arrow":"end"}
{"edge":"e2","in":"main","from":"in-mmd","to":"wrap","arrow":"end"}
{"edge":"e3","in":"main","from":"wrap","to":"measure","arrow":"end"}
{"edge":"e4","in":"main","from":"measure","to":"layout","arrow":"end"}
{"edge":"e5","in":"main","from":"layout","to":"route","arrow":"end"}
{"edge":"e6","in":"main","from":"route","to":"scene","arrow":"end"}
{"edge":"e7","in":"main","from":"scene","to":"verify","arrow":"end"}
{"edge":"e8","in":"main","from":"verify","to":"svg","label":"通過","arrow":"end"}
{"edge":"e9","in":"main","from":"svg","to":"edit","arrow":"end"}
{"edge":"e10","in":"main","from":"edit","to":"in-board","label":"寫回 .board（pin）","arrow":"end"}
{"edge":"e11","in":"main","from":"verify","to":"edit","label":"違反→紅框提示","dash":true,"arrow":"end"}
```

### 對照表：今天 vs Phase 1 後

| 保證 | 今天（vendored） | Phase 1 後 |
|---|---|---|
| I1 節點不互疊 | 自動排放構造成立；pinned 不查 | 加驗證；拖動後推開或回報 |
| I2 frame 含子節點 | frame 長大；突出不計 | 加驗證 |
| I3 連線不穿節點 | A* 成功時成立；L 退路／折點不避 | 退路改為回報；驗證每段 |
| I4 標籤不壓節點／標籤 | 七候選；失敗停 0.5 不報 | 失敗回報；驗證 |
| I5 文字在框內 | 0.6em 估；不換行 | 保守字表＋240px 換行；真瀏覽器測 |
| I6 全在 viewBox | 標籤框不計 | bounds 含標籤框 |
| I7 確定性 | 成立 | 寫成測試 |

## 人類的回答

answered: 2026-11-05T16:28:01.213Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| Phase 2 的引擎畫圖，在 gate／文件頁上要怎麼和 pele 相處？ | 並列——Mermaid flowchart 可切換「用 fankeel 引擎畫（可編輯）」，其他圖型與預設仍走 pele | 我們自己獨有的語法這樣 MERMAID 用大家用的 MERMAID 然後我們自己會有個語法轉換器這樣 然後看使用者要用哪個語法這樣 之後希望這個語法可以兼容這種 架構 + 流程圖等等 你看 LATEX 不是也有自己可以渲染嗎 我們這邊要自己可以渲染 還要可以編輯 自由控制 | 分支外 |
decision: 分支外 — 第二次 /fankeel-ask 帶 --record F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-05-own-diagram-engine.md

