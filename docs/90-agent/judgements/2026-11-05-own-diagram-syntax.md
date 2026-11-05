---
judged: 2026-11-05T16:55:20.071Z
model: fable
agent: fankeel-judge
task: "深度調整 gate 與 mermaid 渲染（長內容被截斷），並查另一台電腦為何不自動 compact"
session: a8ffa107-2ca1-480a-af25-d5947703259c
stage: build
human: yes
---

# 60 — fankeel 自有圖語法＋Mermaid 轉換器＋自家渲染／編輯：怎麼設計

## Question

# 60 — fankeel 自有圖語法＋Mermaid 轉換器＋自家渲染／編輯：怎麼設計

html: yes

前一份判決：F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-05-own-diagram-engine.md（先讀，含 I1–I7 不變式、Phase 1/2 分期、各 reader 的 path:line 發現）。本題是它 `ask human:` 的分支外回答，需重判 Phase 2 起的方向；Phase 1（量測保守化、換行、事後驗證）與「隔壁 design 先改 320px 框」若仍成立，請明說沿用。

## 使用者的回答（原文）

> 我們自己獨有的語法這樣 MERMAID 用大家用的 MERMAID 然後我們自己會有個語法轉換器這樣 然後看使用者要用哪個語法這樣 之後希望這個語法可以兼容這種 架構 + 流程圖等等 你看 LATEX 不是也有自己可以渲染嗎 我們這邊要自己可以渲染 還要可以編輯 自由控制

解讀（請判官核對是否讀對）：
- fankeel 擁有一套自己的圖語法（一等公民），不是 Mermaid 方言。
- Mermaid 保持標準寫法；有轉換器 Mermaid → 自有語法（是否也要反向，請判斷）。
- 使用者（與 AI）可選用任一語法寫；渲染都走 fankeel 自家引擎。
- 自有語法要能同時表達架構圖（巢狀容器、層、元件、介面）與流程圖（步驟、分支、迴圈），之後可擴充。
- 像 LaTeX：純文字原始碼 → 自家排版引擎 → 確定性輸出；同時可在畫面上編輯、自由控制（座標、樣式），編輯能寫回原始碼。
- 不重疊仍以數學保證／驗證（前判決 I1–I7）。

## 要答的

1. 語法：沿用並擴充 `.board`（JSON Lines），還是設計一個人手可寫的文字語法（類 D2/LaTeX 指令式），`.board` 退為內部表示？給出語法草案（架構＋流程各一個 10–20 行範例），以及它與 `.board` 的對應。
2. 架構圖所需的佈局能力 vs 現有 geometry（巢狀 frame、分層、port、容器內不同方向）：哪些已有、哪些要新寫，放在 vendored 外的哪些新檔。
3. Mermaid 轉換器範圍：flowchart 是一定的；sequence／state／class／er／gantt 要不要轉？轉不了的仍給 pele 畫嗎（即 pele 是否留作後備）？
4. 編輯寫回原始碼：拖動後座標、樣式如何寫回文字語法（round-trip 保留註解與排版？還是只寫回 `.board`？）；「自動佈局 vs 手動 pin」的規則。
5. 渲染在哪跑：server Node（零依賴）或瀏覽器；字寬量測問題怎麼解（10-24 禁 station ESM、無 build、零依賴的約束）。
6. 要推翻或修正哪些既有決定（10-07、10-24、10-26、archive chartroom design、vendored README 的不改檔規則），各一句。
7. 分期與成本（行數量級、檔案），第一期的可驗收標準（可失敗的成功條件）；對隔壁 design（task-20261105T145652，gate/mermaid 截斷）現在該做什麼。

## 要讀的路徑

- 前判決（上面路徑）與其 .html
- F:/ymlab/fankeel-dist/lib/chartroom/**（geometry、core、README）、lib/board.js、lib/board-edit.js
- F:/ymlab/fankeel-dist/assets/station/diagram.js、board-edit.js
- F:/ymlab/fankeel-dist/docs/03-decisions/2026-10-07-station-chartroom.md、2026-10-24-station-vanilla-modules.md、2026-10-26-station-mermaid-pele.md、2026-10-19-chartroom-mermaid-station.md（若存在）
- F:/ymlab/fankeel/docs/99-archive/2026-10-20-chartroom-board-design.md
- F:/ymlab/Latex/production/Chartroom（上游，含 measure-dom.js、snap.js、interact.js、bends.js）
- F:/ymlab/fankeel/.fankeel/build/task-20261105T145652/part-b.html（文字轉圖語法：D2、PlantUML、nomnoml、Pikchr 等可借的語法設計）

## 答案形狀

fankeel-judge 七欄（`ask human:` 最後），`## 白話`（≤600 字，繁體中文），`## Summary`（可長；放語法草案範例、一張 ```chartroom 資料流圖：自有語法／Mermaid → 轉換 → 內部表示 → 量測 → 佈局 → 驗證 → SVG → 編輯寫回原始碼，以及分期表）。全文繁體中文，程式碼與路徑原樣。

## Answer

pick: 設計人手可寫的自有文字語法 `.fkd`（Mermaid 括號形狀＋D2 式 `frame … { }`＋`key=value`＋`#` 註解），`.board` JSON Lines 退為內部表示（IR）與既有任務板格式；Mermaid 保持標準寫法，轉換器只轉 flowchart（含 subgraph／direction；state 可選），sequence／class／er／gantt 與轉換失敗仍由 pele 畫；引擎留在 server Node 零依賴，瀏覽器只做「字型校準表」與拖動，拖動以逐行 patch 寫回 `.fkd` 的 `at=`／`via=`；Phase 1（量測保守化＋換行＋I1–I7 驗證）沿用前判決，隔壁 design 照 plan 改框不等，只加一個渲染器函式邊界。
why: `.board` 是正規化格式——`serialize 產生唯一的正規形式`、無註解、順序重排（core/format.js:1、:110-135），不適合人手寫與 round-trip，但正好當 IR。
引擎能力七成已在 vendored geometry：巢狀 frame（layout.js:185）、頂層分層（:206-268）、A* 正交繞線（route.js:6-7）、x/y 即 pin（measure.js:28-30）；缺容器內分層與每容器方向（layout.js:74-92、:101-102），可用「子 doc 跑 vendored `layout()` 再寫回相對座標」補，不改 vendored 檔。
station 是 classic script、禁 ESM、pele 同步畫（10-24:26、10-26:8；diagram.js:8、:65-67）；canvas measureText 在 classic script 合法，所以字寬用「瀏覽器校準表＋server 保守字表」兩段解，佈局仍在 server。
Mermaid 只有 flowchart／state 與 `.board` 同構；其他圖型 10-19 已不追，diagram.js:82-87 已有「畫不出退原始�) 退路可直接沿用。
隔壁 plan 在 design-intent、未建（plans/2026-11-06-gate-longtext.md:2）；它改的是 gate 的 85vh（diagram.css:17），不是文件頁的 320px 預設（:13），兩者都與引擎無關。
would flip if: 使用者要 gate 上所有 Mermaid（sequence／class／gantt）都由自家引擎畫 → 引擎與轉換器都不夠，回到前判決的 D；使用者不要新語法、只要「可編輯的 Mermaid」→ 刪 syntax.js，只做 mermaid→doc 加 `%%` 註解存座標。
unread: nothing（但 brief 說 part-b.html 是「文字轉圖語法調查」，實際是渲染器比較，語法草案改以 Mermaid／D2／nomnoml 的公開語法常識起草）
delegated: docs/90-agent/judgements/2026-11-05-own-diagram-engine.md＋.html＋docs/90-agent/plans/2026-11-06-gate-longtext.md — opus；fankeel-dist/lib/chartroom/**（core 6 檔、geometry 7 檔、README）— opus；fankeel-dist/lib/board.js、lib/board-edit.js、lib/judgepage.js（圍欄段）、scripts/station.js（route 段）、tests 標題 — sonnet；fankeel-dist/assets/station/diagram.js、board-edit.js、diagram.css、board-edit.css、index.html、lib/station.js（載入段）— sonnet；fankeel-dist/docs/03-decisions/2026-10-07、10-24、10-26（10-19 不存在）— sonnet；fankeel/docs/99-archive/2026-10-20-chartroom-board-design.md、docs/90-agent/reference/plain-language.md — sonnet；F:/ymlab/Latex/production/Chartroom（src/react/measure-dom.js、interact.js、bends.js、src/geometry/snap.js、layout.js、measure.js、route.js、core/format.js）— opus；.fankeel/build/task-20261105T145652/part-b.html — sonnet
checklist: 1 前判決 I1–I7／Phase／ask human／隔壁句／plan 狀態 — answered；2 lib/chartroom 佈局能力、.board 格式、README 規則 — answered；3 board.js／board-edit.js 編輯寫回、pin、round-trip — answered（reader 行號有誤，已用 grep 校正）；4 station diagram.js／board-edit.js 載入、量字、送回 — answered；5 三份決定與約束（10-19 不存在）— answered；6 archive 設計與白話規則 — answered；7 上游 measure-dom／snap／interact／bends、授權 — answered；8 part-b 語法調查 — answered（否定：該檔無語法設計內容）
ask human:
  - q: 用 Mermaid 寫的圖在 station 拖動後，座標要存在哪裡？
    option: 寫進 Mermaid 圍欄裡的 `%%` 註解行（例 `%% fk a at=120,40`）(assumed)
      pro: Mermaid 仍是合法語法、GitHub 照畫、座標跟著文件走。
      con: 文件裡會出現機器寫的註解行，手改節點名後座標可能對不上。
    option: 首次編輯就把圍欄改寫成 ```fkd → pick 的寫回規則變成「Mermaid 唯讀，一編輯就轉格式」
      pro: 只有一種可編輯來源，patch 邏輯單一。
      con: GitHub 上那張圖消失，直接違反 10-26 的理由。
    option: 不寫回文件，座標存在 station 旁的 sidecar `.board` → pick 變成「Mermaid 文件永不被改，sidecar 可能脫節」
      pro: 文件零污染。
      con: 文件改了節點名，sidecar 座標就成孤兒，要多一套檔案管理。
    reason: 這是使用者在「文件乾淨」「GitHub 可讀」「拖動要保存」之間的取捨，沒有任何檔案記載。
  - q: 自有語法 `.fkd` 寫的圖，要不要能匯出成 Mermaid 給 GitHub 看？
    option: 要，提供有損匯出（丟掉 at=／dir=／port 等 Mermaid 沒有的東西）(assumed)
      pro: 10-26 在意的 GitHub 可讀性保住，AI 與人都可兩邊選。
      con: 多約 80 行，且兩種輸出長得不同，使用者會問為何不一樣。
    option: 不要，`.fkd` 只在 station 看 → pick 的 Phase 2 少掉 to-mermaid，對 `.fkd` 正式放棄「GitHub 看得到」
      pro: 少一條維護路徑。
      con: 文件放到 GitHub 時只剩原始碼。
    reason: GitHub 可讀是否仍是使用者的要求只有使用者知道；10-26 寫的是舊偏好，使用者這次正在改它。
  - q: 「可以編輯、自由控制」的範圍到哪？
    option: 位置、大小、連線折點（拖得到的東西）(assumed)
      pro: 全部對到既有 `set{x,y,w,h,points}`，Phase 3 約 400 行。
      con: 顏色、形狀、圖示仍要回原始碼改。
    option: 加上樣式面板（顏色、形狀、圖示、線型）→ pick 的 Phase 3 多一個 inspector 約 +250 行、patch 多八個 key
      pro: 真的不必回文字就能改外觀。
      con: UI 與測試翻倍，手機版難放。
    option: 再加自由筆跡（`stroke` 記錄）→ 排進 Phase 4
      pro: 討論時可以圈畫。
      con: 筆跡不進語法，只能存 `.board` sidecar。
    reason: 這是使用者對編輯器範圍的期待，檔案沒有記載。

## 白話

建議：fankeel 做一套自己的圖語法，像寫 LaTeX 那樣用純文字描述架構圖與流程圖，由自家程式畫成圖、在畫面上拖動後再寫回原文字；Mermaid 照一般寫法，由轉換器把流程圖轉進來，其他圖型照舊給 pele 畫。
比喻：現在的 `.board` 像機器寫的帳本，一行一筆、不能加註解、存檔會重排；新語法像人寫的食譜，可以加備註、照自己的順序排，程式讀完再記到帳本上。
畫圖的引擎已有七成：容器可以巢狀、節點會自動分層、連線會繞開別人、拖過的節點不會再被移動；要補的是容器內部也能分層、每個容器可以有自己的方向，以及字寬量得更準。
字寬的做法是：瀏覽器先量一次真實字型做成對照表傳回，server 用這張表排版；沒有表就用偏保守的估算，所以不會爆框。
拖動後只改原文字裡那一行的座標，註解與順序都不動；想重排就把座標刪掉。
隔壁那個 gate 圖被截斷的設計照原計畫改框，不必等；只要在畫圖的程式留一個可以換引擎的函式出口。

## Summary

### 0. 解讀核對

brief 的七點解讀全部成立，補兩個修正：
- 「Mermaid → 自有語法」的轉換，實作上是 Mermaid → `.board` doc（IR），再由同一支 printer 印成 `.fkd`；所以「反向」（`.fkd` → Mermaid）是獨立的有損匯出，列入 ask human 第 2 題。
- 「像 LaTeX」在這裡的對應：`.fkd` 原始碼＝`.tex`，`.board` doc＝DVI 一類的中介，`at=`／`via=`＝手放的 `\put` 座標，「重新排版」＝刪掉所有座標。

### 1. 各 reader 的發現（path:line）

**前判決**（docs/90-agent/judgements/2026-11-05-own-diagram-engine.md）
- `:71-77` pick/why：分期 A（隔壁改框）→ B（vendored geometry 外加包裝層）；C 重寫、D 外部庫都不選。
- `:140` I1–I7 原文（節點互 apart 8、子節點在 frame inset 內、線段不穿節點、標籤框 apart 4、量測寬 ≤ w−24、全部在 viewBox、兩次 scene deep-equal）。
- `:141` 量測：引擎在 server 跑、無 canvas；上游 measure-dom.js 只能在瀏覽器，10-24 禁 ESM，所以不把佈局搬到瀏覽器；字類表＋240px 換行。
- `:142` 可編輯與自動佈局：「拖了就 pin」沿用；驗證回紅框；`withoutCoords` 做「重新排版」；可選 vendor snap.js。
- `:143` AI 輸入格式「兩者並存」：文件與 gate 維持 Mermaid，任務板維持 `.board`；Phase 2 加 `lib/mermaid-board.js`（flowchart 子集）。**沒有提出自有語法**——本題才是。
- `:144` 對隔壁：現在就做 A，不等；design 在 diagram.js 留「渲染器選擇點」。
- `:146-149` Phase 1 ~450 行、Phase 2 ~450 行、Phase 3 ~150 行；vendored README 的「不改只重抄」規則已無法執行（pin 47506de1 不在任何已知上游）。
- `:81-92` ask human 三選項（並列(assumed)／取代／不碰）；使用者在 `:203` 分支外回答，即本題。
- .html 比 .md 多三段（選項、路徑 SVG、比較表），決策內容無新增。
- **plans/2026-11-06-gate-longtext.md**：`:2` status design-intent，任務全未勾；`:9` 保留 pele、拿掉 85vh 上限、加收合與全螢幕；沒有提 320px，也沒有「渲染器選擇點」；`:37` 自承「85vh 是否唯一截斷原因」不可判。`assets/station/diagram.css:17` 現仍是 `height:min(max(var(--dg-ph,460px),180px),85vh)`，未落地。

**lib/chartroom**（F:/ymlab/fankeel-dist/lib/chartroom/，共 2159 行）
- 格式：`core/fields.js:4` KINDS = view/node/edge/stroke；`:32-73` 各 kind 欄位（node 有 label/shape/x/y/w/h/frame/detail/fill/stroke/color/note/icon/src/size/weight；edge 有 from/to/label/dash/arrow/head/points）；`:76-81` 必填（node 要 `in`，edge 要 `in/from/to`）；`:7-11` 19 種 SHAPES；`:22` DIRS = LR/TB。
- `core/format.js:1`「serialize 產生唯一的正規形式」；`:68` `parse(text)` 回 `{header, recs, unknown}`；`:110-135` serialize 依 root view → 其他 view，各 view 內 node→edge→stroke 依 id 排序；空行丟棄；未知 key 保留（`:38`、`:49`）。**沒有註解機制**（JSON）。
- `core/validate.js:24-25` frame 必須有 w 與 h（我親自核對，與 README:18「不要寫 x/y/w/h」衝突——自家 printer／pre-pass 要替 frame 補 w/h）。
- 佈局：`geometry/layout.js:185` 巢狀 frame 以 `frame` 欄表達，可多層；`:74-92` **frame 內子節點只是換行排列，不分層**；`:93` frame 隨子節點長大；`:101-102` **方向只在 view 層**，無每 frame 方向；`:206-268` 頂層未擺放節點：去回邊 → 最長路徑分層 → 重心排序 4 輪；`:275-276` 欄距隨最寬標籤框加寬；`:1`「只擺未擺放的節點、絕不移動已擺放的節點」。
- `geometry/measure.js:28-30` `isPlaced` = x、y 皆為數字 → 即 pin，無獨立旗標；`:16-26` approxMeasure：CJK 1em、其他 0.6em；`:36` nodeSize 最小 80×40。
- 繞線：`geometry/route.js:6-7` A* 正交、障礙外擴 12；`:128` **frame 不算障礙**；`:232-248` 連接點依幾何自動選邊，**無宣告式 port**；`:17-22` `opts.p0/p1/dir0/dir1` 可覆寫（但 `scene()` 沒有把這個 opts 暴露出來）；`:116-118` 有 `points` 的邊走 `routeVia`，不避障。
- 輸出：`geometry/scene.js:15` `scene(doc, viewId, measure)`；`geometry/svg.js:9` `toSVG(sc, theme, {padding, icons, images})` 回字串。
- README `:3-4` 抄自 `_ext/chartroom` commit 47506de1（目錄不存在）；`:9-10`「Do not edit these files: re-copy」；沒有列出未 vendored 的 measure-dom／interact／snap／bends。

**lib/board.js、lib/board-edit.js**
- `lib/board.js:191` exports `NAME, listBoards, boardFile, renderBoard, checkBoard, checkText, boardPage, load`；`:55` 動態 import 六個 ESM 模組；`:77-81` `renderBoard(text)` = parse → scene(approxMeasure) → toSVG。
- ```chartroom 圍欄只在 `lib/judgepage.js:268-272` 解析並渲染，唯讀；**fankeel 不編輯圍欄**，編輯只對 build 目錄的 `<name>.board` 檔。
- 編輯：`core/ops.js:117-119` 只有 add/set/del 三種 op；`:123` `apply` 原子、驗證失敗丟 BatchError；`:157` `withoutCoords`。
- 寫回（reader 行號錯，已 grep 校正）：`lib/board-edit.js:62` `applyTo`、`:65` `m.serialize(r.doc)`、`:86` `fs.writeFileSync(file, after)`、`:137` exports；每筆編輯另 append 一行到 `<name>.changes.jsonl`。整檔重寫、無順序保留。
- 瀏覽器 op 對應 `assets/station/board-edit.js:196-201`：rename→`set label`、move→`set x,y,w,h`、delete→`del`、add-node→`add`（w:160,h:64）、add-edge→`add`（arrow end）；無 resize、無 pin、無樣式工具。
- 路由 `scripts/station.js:871-911`：`GET /station/board/<sid>/<name>.json`、`POST …`（op=edit/mark/drop），非 gate 時 409、nonce 錯 403、BatchError 422。

**assets/station**
- `index.html:44`、`lib/station.js:1217-1218` 以 `<script src>` classic 載入 diagram.js／board-edit.js；`diagram.js:8` IIFE、`:258` `w.FK_DIAGRAM`；不 import、不重用 lib/chartroom；`:65-67` 動態插入 `vendor/pele.js`（無 CDN）。
- `diagram.js:90-95` `pele.render(code)`；`:82-87` 失敗退回原始碼＋錯誤行；`:234-239` pele 載不到也退回。
- 瀏規器無 measureText；`board-edit.js:271` 用 getBBox 取節點框、`:198`/`:530-531` 把 x,y,w,h 送回。`diagram.js:118` 標籤寬用 `12 + id.length*7.5` 猜。
- 尺寸：`diagram.css:13` `.dg-pan{height:320px;…overflow:hidden}`（文件頁預設）；`:17` gate 頁 `min(max(var(--dg-ph,460px),180px),85vh)`——我核對無誤。`board-edit.css:100` 任務板 `clamp(320px,58vh,540px)`。兩條路徑（FK_BOARD／FK_DIAGRAM）互不相干，無「先後備」順序。

**決定**
- 10-07 `:8` 目標「取代 Mermaid」、整個併入；`:12` 無 build、無 dependency；`:36-38` 被 10-26 反轉。
- 10-24 `:8` classic script＋`window.FK_*`、零依賴、無 build；`:26` 拒 ESM（vm 測試與 file:// 會壞）；框架因需 build／CDN 拒絕。
- 10-26 `:8` pele 畫 ```mermaid，Chartroom 只畫任務 `.board`；`:21`（我核對）「Mermaid 是 AI 本來就會寫、GitHub 也會畫的格式，Chartroom 的 `.board` 兩者都不是」；`:25-26` 放棄官方 mermaid.js（依賴多、非同步）、放棄 Chartroom 取代 Mermaid（「AI 與人得改寫另一種格式，GitHub 上也看不到」）；`:27` 圖只在假 DOM 測過。
- 10-19 決定檔不存在；相關的另有 2026-10-20-task-boards-as-svg.md、2026-10-27-gate-board-inline.md（未讀）。

**archive 設計**（docs/99-archive/2026-10-20-chartroom-board-design.md）
- `:2` 仍寫 `status: current`；`:23`「step 1 never edits a board」；`:51`（我核對）skill 規則：任務圖是 `.board`、一行一筆、**no coordinates**；sequence／gantt 留 Mermaid；`:55` 無座標板不重疊是測試。沒有任何「為何選 JSON Lines 而非 DSL」的句子。

**上游 Chartroom**（F:/ymlab/Latex/production/Chartroom，HEAD 77bef707，無 LICENSE、`private: true`，作者同 fankeel）
- `src/react/measure-dom.js:1-10`（我核對）canvas measureText＋快取，無 document 退 approxMeasure；是 ESM（`import`），不能直接進 station，但 29 行可重寫成 classic。
- `src/geometry/snap.js:4` `snap(box, others, {grid=8, tol=6})` 純函式。
- `src/react/interact.js:1` 純函式狀態機；`:307-309` 拖動寫 `set {x,y[,frame]}`；`:196` 拖 frame 連子孫；無 pin 旗標，`Editor.jsx:75` `pinFields` 只是寫 x,y。
- `src/react/bends.js:1-2` 折點存 edge `points`（世界座標）；`:65` 以 `set points` 提交。
- 上游**沒有任何文字語法或 Mermaid 匯入**（grep parse/mermaid/dsl 只命中 format.js 的 JSON Lines parser）。
- 上游也只有 view 層方向、無宣告 port、frame 內不分層——與 vendored 相同。

**part-b.html**：是「plain script 可載入、300 字標籤」的渲染器比較（`:3`），不是語法調查；`:168` 無現成 Mermaid 轉 DOT／nomnoml／flowchart.js 的轉換器（我核對）；`:160` D2 依指示略過。對本題貢獻：只有 flowchart.js 內建 maxWidth 斷詞（`:166`）——印證前判決「換行要自己做」。

### 2. 抽查結果

八份各開一處：A:140-149、validate.js:24-25、diagram.css:13-17、10-26:21-26、archive:51、measure-dom.js:1-10、part-b.html:168 皆與 reader 所述相符。lib/board-edit.js 的 reader 把 :253-258／:277 等行號報錯（檔只有 138 行），內容正確，實際行為 applyTo :62、serialize :65、writeFileSync :86、exports :137。10-26 的「得改寫另一種格式」在 :26 不是 :25，微差。

### 3. 答七題

**(1) 語法**：人手可寫的 `.fkd`，`.board` 退為 IR。理由見 why 第 1 行；另一個決定性事實是 `.board` 無法承載註解（JSON），而使用者要「人與 AI 都寫、還要編輯寫回」，寫回必須不吃掉人的註解與順序。

語法草案（EBNF 概要）：
```
file    := header? stmt*
header  := 'diagram' STRING? ('LR'|'TB')?          # 省略→title=檔名, dir=LR
stmt    := '#' 註解 | node | frame | view | edge | 空行
node    := ID shape? STRING? attr*                  # shape 用 Mermaid 括號：[..] (..) {..} ((..)) [[..]] [(..)] >..]  或 shape=
frame   := 'frame' ID STRING? attr* '{' stmt* '}'  # 可巢狀；attr 可含 dir=TB
view    := 'view' ID STRING? ('LR'|'TB')? '{' stmt* '}'   # 鑽入；node 用 detail=ID 指向
edge    := ID ( ARROW ID )+ (':' STRING)? attr*     # 鏈式 a -> b -> c；ARROW ∈ ->  --  <->  -.->
attr    := KEY '=' VALUE   # at=x,y  box=WxH  via=x,y;x,y  fill= stroke= color= icon=fk:xx note= weight=bold size= head=circle dash id=
```

架構圖範例（18 行）：
```
# station 畫圖的鏈路
diagram "station 渲染鏈" LR
frame browser "瀏覽器（classic script）" {
  diagram.js  "diagram.js\nFK_DIAGRAM"
  board-edit  "board-edit.js\n拖動、重命名"
  pele("pele 1.10")
}
frame server "server（Node，零依賴）" dir=TB {
  frame engine "lib/diagram/" {
    syntax  "syntax.js\n.fkd ⇄ doc"
    mermaid "mermaid.js\nflowchart → doc"
    render  "render.js\nwrap → scene → verify"
  }
  files[("task.fkd ／ .board")]
}
diagram.js -> pele   : "sequence／gantt"
diagram.js -> render : "flowchart／.fkd"   dash
board-edit -> syntax : "POST move → patch at="
syntax -> files
```

流程圖範例（14 行）：
```
# gate 的回答流程
diagram "gate 流程" TB
start(("開始"))
read["讀 report\n與選項"]
choose{"要問人嗎？"}
ask[["AskUserQuestion"]]   note="300 秒內 station 可代答"
judge["fankeel-judge\n一次作答"]
record[("judgements/*.md")]
done(("結束"))
start -> read -> choose
choose -> ask   : "是"
choose -> judge : "否，判官可答"
ask -> record
judge -> record : "pick ＋ 白話"   dash
record -> done
record -> read  : "分支外回答 → 再問一次"
```

對應 `.board`：

| `.fkd` | `.board` 記錄／欄位 |
|---|---|
| `diagram "T" LR` | `{"chartroom":1,"title":"T","root":"main"}` ＋ `{"view":"main","title":"T","dir":"LR"}` |
| `id["L"]` `id("L")` `id{"L"}` `id(("L"))` `id[["L"]]` `id[("L")]` `id>"L"]` `id "L"` | node，shape = rect／round／diamond／circle／subroutine／cylinder／asymmetric／（預設 rect），`label` |
| `frame f "L" { … }` | `{"node":"f","shape":"frame","label":"L","w":…,"h":…}`（w/h 由 printer 或 pre-pass 補，validate.js:24 要求）；子記錄 `"frame":"f"` |
| `frame … dir=TB` | **無對應欄**：由 Phase 2 的 frame-layout pre-pass 消耗，不進 `.board` |
| `at=x,y` | `x`、`y`（相對父 frame 左上，同 layout.js:30 慣例）＝ pin |
| `box=WxH` | `w`、`h`（measure.js:39 照用） |
| `a -> b : "L"` | `{"edge":"a__b","in":…,"from":"a","to":"b","label":"L","arrow":"end"}`；`--`→arrow none；`<->`→both；`-.->`→`dash:true`；重複邊 id 加 `_2`；`id=` 可指定 |
| `via=x,y;x,y` | `points:[[x,y],[x,y]]` |
| `fill= stroke= color= icon= note= weight= size= head= detail= src=` | 同名欄位 |
| `view v "T" TB { … }` | `{"view":"v",…}`，其內記錄 `in:"v"` |
| `#` 註解、空行、縮排、宣告順序 | 不進 `.board`；寫回時由 patch 保留 |

既有 `.board` 檔仍接受；`scripts/diagram.js to-fkd` 用同一支 printer 把 `.board` 印成 `.fkd`，一次遷移。

**(2) 佈局能力 vs geometry**

| 需求 | 現況 | 做法／新檔 |
|---|---|---|
| 巢狀容器 | 有（layout.js:185、:33-36、:93） | 沿用 |
| 頂層分層 | 有（layout.js:206-268） | 沿用 |
| 容器內分層 | **無**，只換行排列（layout.js:74-92） | `lib/diagram/frame-layout.js` ~120：由內向外，每個 frame 組一個「子 doc」（子節點當頂層、view dir = frame 的 dir），呼叫 vendored `layout()` 取框，寫回相對 x,y 並補 frame w/h；外層再跑一次 vendored scene。不改 vendored 檔；I7 仍成立 |
| 每容器方向 | **無**（layout.js:101-102） | 同上 pre-pass 吃 `dir=` |
| 宣告式 port（指定邊） | 無；route.js:17-22 有 opts 但 scene 不暴露 | Phase 4；需 fork（scene.js 加一個 ports 回呼約 10 行）或自寫 scene |
| frame 當繞線障礙 | 無（route.js:128 排除） | Phase 4，fork 後一行 |
| 字寬 | 0.6em／1em 估算（measure.js:16-26） | `lib/diagram/measure.js` ~40（保守字表）＋ 校準表（第 5 題） |
| 換行 | 無（shapes.js 依 `\n` 出多個 `<text>`） | `lib/diagram/wrap.js` ~60（Phase 1） |
| 不重疊保證 | 建構上有、無驗證 | `lib/diagram/verify.js` ~130（I1–I7，Phase 1） |
| 吸附 | 無 | Phase 4，把上游 snap.js 33 行重寫成 classic script |

新檔全部放 `lib/diagram/`（server）與 `assets/station/`（classic script），vendored 目錄不動。

**(3) Mermaid 轉換器範圍**：flowchart／graph 一定（節點七種括號、`-->  ---  -.->  ==>`、`|label|`、`subgraph`→frame、subgraph 內 `direction`→frame `dir=`、`classDef/class`→fill/stroke）；stateDiagram-v2 便宜（state→node、transition→edge、composite→frame、`[*]`→circle，約 +80 行），列為 Phase 2 可選；sequence／class／er／gantt／pie 不轉——結構不同構，10-19 已定不追。轉不了的、以及轉換中遇到不支援語句的，**都由 pele 畫**，並在圖下註明「此圖以 pele 繪製（原因）」；pele 因此是正式後備，不是過渡。反向 `.fkd`→Mermaid 見 ask human 第 2 題。

**(4) 編輯寫回**：真相來源是 `.fkd` 文字。寫回是**逐行 patch**，不是整檔重印：
- move → 在該 id 的宣告行補或改 `at=x,y`（相對父 frame）；resize → `box=WxH`；折點 → 該邊的行補 `via=`；rename → 換引號內文字；add node → 插在所屬 frame 的 `}` 前一行（頂層則檔尾）；add edge → 檔尾；delete → 刪該行與引用它的邊行。
- 沒碰到的行 byte-identical（測試：diff 恰一行）；註解、空行、縮排、順序全保留。
- 自動 vs pin 規則不變：有 `at=` 就是 pin、永不移動；沒有的繞著排。「重新排版」＝刪全部 `at=`／`via=`（文字版 `withoutCoords`）；「凍結」＝把當前佈局全部寫成 `at=`（像 LaTeX 最後定稿）。pin 互撞不自動解，由 verify 回紅框（Phase 4 可選一維推開）。
- 既有 `.board` 任務板維持現行整檔 serialize 寫回；兩條路徑共用 ops。Mermaid 來源的座標存哪裡見 ask human 第 1 題。

**(5) 渲染在哪跑、字寬怎麼解**：server Node、零依賴、動態 import vendored ESM（board.js:55 已如此），瀏覽器只收 SVG、做 pan／drag。字寬兩段：(a) server 用保守字類表（前判決 :141）；(b) 瀏覽器 classic IIFE 在 canvas 量一組固定樣本字串（CJK、大小寫、數字、標點各一行）得出每類 em 寬，POST 到 `/station/font-metrics`（帶 nonce，10-07:24），server 存 `.fankeel/station/font-metrics.json`，之後量字優先用它。10-24 禁的是 ESM 與 build，canvas measureText 在 classic script 合法；佈局不搬進瀏覽器。I7 的「確定性」定義為「同原始碼＋同校準表 → 同 SVG」；fixture 測試不帶校準表。

**(6) 要推翻或修正的既有決定**（各一句）
- 10-07：方向從「Chartroom 取代 Mermaid」改成「自有語法為一等公民、Mermaid flowchart 可轉入」，不取代。
- 10-24：不推翻；引擎留 server，瀏覽器新增的校準與拖動都是 classic script。
- 10-26：修正一句——pele 仍畫 sequence／class／er／gantt 與轉換失敗的圖；flowchart 與 ```fkd 可切到自家引擎；「Chartroom 只畫任務 .board」改為「自家引擎畫 .fkd、.board、可轉入的 Mermaid」。
- archive chartroom-board-design：補 superseded 註記——座標允許作 pin、編輯已存在、`.board` 退為 IR；`status: current` 改掉；skill 規則「`.board`、無座標」改成「`.fkd` 首選、`.board` 仍接受、可有 `at=`」。
- vendored README「不改只重抄」：改成「fankeel 擁有此複本（fork 自 47506de1，上游不可達），改動需附測試並記在 README」；Phase 1–3 仍不改檔，Phase 4（port、frame 障礙）才動。
- 10-19 判決（不追 sequence/state/gantt）：sequence／gantt／class／er 維持；state 降為「可選轉入」。

**(7) 分期、成本、驗收、隔壁**

| 期 | 內容 | 行數 | 可失敗的驗收 |
|---|---|---|---|
| 0（隔壁，現在） | plan 2026-11-06 照做：保留 pele、拿掉 85vh、收合、全螢幕；加一個 `FK_DIAGRAM.renderOne(code, lang)` 函式邊界（不改行為）；順手把文件頁 `.dg-pan` 320px 套同一長高規則（一行 CSS），不納入則記 TODO | +10 | 既有 diagram 測試不變綠；長 Mermaid 在真 Chrome 不被截 |
| 1（保證層，沿用前判決） | `lib/diagram/measure.js` 40、`wrap.js` 60、`verify.js` 130、board.js 接線 20、`lib/layout.js` 進 SVG 40、tests 160、決定頁 | ~450 | 故意重疊的 pinned 板 `checkBoard` 必回幾何問題；300 字標籤無 `<text>` 寬 >264px；render 兩次 SVG 字串相同；render.js --layout 在真 Chrome 三個 fixture 零 `<text>` 溢出 rect |
| 2（語法＋轉換＋架構排版） | `lib/diagram/syntax.js`（parse/print/patch）300、`mermaid.js` 220、`frame-layout.js` 120、`render.js`＋`scripts/diagram.js` 100、tests 250 | ~1000 | 本記錄兩個範例零 verify 違反；10 個 fixture `parse(print(parse(t)))` deep-equal；patch 一個 `at=` 後 diff 恰一行；docs 內既有 ```mermaid flowchart 全部轉成功或逐行報不支援語句；sequenceDiagram 必被拒並具名原因；`dir=TB` 的 frame 內子節點 y 單調遞增 |
| 3（station 整合） | `POST /station/diagram` 渲染路由 40、diagram.js 切換 50、board-edit.js 寫回 `.fkd` 60、校準表 client 40＋server 30、judgepage／docs 頁 ```fkd 圍欄 40、tests 150 | ~400 | 真瀏覧器拖一個 `.fkd` 節點 → 檔案 diff 恰一行；同一 flowchart 圍欄 pele／引擎切換各得一張圖；非 flowchart 仍由 pele 畫；校準表存在時 I5 在真 Chrome 零違反 |
| 4（可選） | fork 宣告、port、frame 當障礙、snap、`.fkd`→Mermaid 有損匯出、state 轉入、一維推開 | ~350 | 每項各自測試 |

總量約 2200 行，與 vendored geometry 本身同量級；Phase 1 一個 build 任務，Phase 2 兩個，Phase 3 一到兩個。

```chartroom
{"chartroom":1,"title":"自有語法到可編輯圖的資料流","root":"main"}
{"view":"main","title":"自有語法到可編輯圖的資料流","dir":"LR"}
{"node":"fkd","in":"main","label":".fkd 自有語法\n（人與 AI 寫）","shape":"note"}
{"node":"mmd","in":"main","label":"Mermaid flowchart\n（標準寫法）","shape":"note"}
{"node":"syntax","in":"main","label":"syntax.js\nparse／print／patch"}
{"node":"mermaid","in":"main","label":"mermaid.js\nflowchart → doc"}
{"node":"doc","in":"main","label":".board doc\n（內部表示）","shape":"cylinder"}
{"node":"wrap","in":"main","label":"wrap＋measure\n字表、240px 換行"}
{"node":"framelay","in":"main","label":"frame-layout\n容器內分層、dir"}
{"node":"scene","in":"main","label":"vendored scene\nlayout＋route"}
{"node":"verify","in":"main","label":"verify\nI1–I7","shape":"diamond"}
{"node":"svg","in":"main","label":"SVG","shape":"round"}
{"node":"station","in":"main","label":"station\n拖動、校準字寬"}
{"node":"pele","in":"main","label":"pele\nsequence／gantt…","shape":"round"}
{"edge":"e1","in":"main","from":"fkd","to":"syntax","arrow":"end"}
{"edge":"e2","in":"main","from":"mmd","to":"mermaid","arrow":"end","label":"flowchart"}
{"edge":"e3","in":"main","from":"mmd","to":"pele","arrow":"end","label":"其他圖型／轉換失敗","dash":true}
{"edge":"e4","in":"main","from":"syntax","to":"doc","arrow":"end"}
{"edge":"e5","in":"main","from":"mermaid","to":"doc","arrow":"end"}
{"edge":"e6","in":"main","from":"doc","to":"wrap","arrow":"end"}
{"edge":"e7","in":"main","from":"wrap","to":"framelay","arrow":"end"}
{"edge":"e8","in":"main","from":"framelay","to":"scene","arrow":"end"}
{"edge":"e9","in":"main","from":"scene","to":"verify","arrow":"end"}
{"edge":"e10","in":"main","from":"verify","to":"svg","arrow":"end","label":"通過"}
{"edge":"e11","in":"main","from":"svg","to":"station","arrow":"end"}
{"edge":"e12","in":"main","from":"station","to":"syntax","arrow":"end","label":"拖動 → patch at=／via=","dash":true}
{"edge":"e13","in":"main","from":"verify","to":"station","arrow":"end","label":"違反 → 紅框","dash":true}
{"edge":"e14","in":"main","from":"station","to":"wrap","arrow":"end","label":"字型校準表","dash":true}
```

### 4. 風險與未查
- `layout.js:45`（前判決引述：placed 子節點突出 frame 不計）若為真，frame-layout pre-pass 必須自己補 frame w/h——草案已這樣做，但 Phase 2 第一個測試要先驗這行。
- `frame dir=` 不進 `.board`，所以 `.board` 來源的任務板拿不到每容器方向；要給的話得在 fields 外加欄（format.js 保留未知 key，validate 是否拒絕未查）。
- 2026-10-20-task-boards-as-svg.md、2026-10-27-gate-board-inline.md 未讀，可能有與 ```fkd 進 gate 頁相關的約束。
- 未寫 context.md：dispatch 沒有給 session id。

## 人類的回答

answered: 2026-11-05T16:57:42.055Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 用 Mermaid 寫的圖在 station 拖動後，座標要存在哪裡？ | 寫進 Mermaid 圍欄裡的 `%%` 註解行（例 `%% fk a at=120,40`） | 寫進 Mermaid 圍欄裡的 `%%` 註解行（例 `%% fk a at=120,40`） | 照 pick: |
| 自有語法 `.fkd` 寫的圖，要不要能匯出成 Mermaid 給 GitHub 看？ | 要，提供有損匯出（丟掉 at=／dir=／port 等 Mermaid 沒有的東西） | 要，提供有損匯出（丟掉 at=／dir=／port 等 Mermaid 沒有的東西） | 照 pick: |
| 「可以編輯、自由控制」的範圍到哪？ | 位置、大小、連線折點（拖得到的東西） | 加上樣式面板（顏色、形狀、圖示、線型） | pick 的 Phase 3 多一個 inspector 約 +250 行、patch 多八個 key |
decision: 照 加上樣式面板（顏色、形狀、圖示、線型） → pick 的 Phase 3 多一個 inspector 約 +250 行、patch 多八個 key

