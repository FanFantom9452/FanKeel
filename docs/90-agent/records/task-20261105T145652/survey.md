# Survey：gate／mermaid 渲染被截斷，以及另一台電腦為何不自動 compact

結論：compact 不是 bug，是設計缺口——裝 plugin 不會設環境；渲染截斷我找到數個會讓長文看不全的位置，網路上也沒有哪個 Mermaid 渲染器自動處理長文字（最多是換行加縮放），所以可借的是手法，不是現成的替代品。我仍沒有親眼看到使用者看到的那一頁，元凶要在 design 確認。（註：researcher 的來源表原本寫在本檔，被覆寫掉了，下面只保留它回報的結論；來源表本身已遺失，未重寫。）

fankeel map — F:\ymlab\fankeel\.fankeel\map.md
  1624 markdown files, 5 planned, not built, 439 retired, 230 undeclared
fankeel survey — 3500 files, matching: gate, mermaid, compact
source: git
skipped: 1 over the size cap, 1529 with no pattern for their extension
excluded: 439 archive files, 2 plan files, 100 decision files, 416 report files

## compact（另一台電腦）

- F:/ymlab/fankeel-dist/scripts/task.js:771 — `task.js start` 只在 `compact.at` 來源不是 `builtin`（有人在 init 答過或手寫 profile）時，才把 `CLAUDE_CODE_AUTO_COMPACT_WINDOW` 寫進 `~/.claude/settings.json`；全新機器沒答過，什麼都不寫。
- F:/ymlab/fankeel-dist/skills/fankeel-init/SKILL.md:90 — 壓縮視窗只在 `/fankeel-init` 第 7 步問一次，init 要使用者自己跑；裝 plugin 不會觸發。
- ~/.claude/settings.json（本機）— env 有 `CLAUDE_CODE_AUTO_COMPACT_WINDOW=350000`，profile `compact.at` 也是 350000（來源 machine）；另一台沒有這個鍵。
- F:/ymlab/fankeel-dist/docs/03-decisions/2026-10-14-start-syncs-window.md:20 — 記過同樣事故：mod `hooks/compact.ts` 要每個 session 到 `/plugin` 按 Enable 才載入，沒按就不動作且沒有訊號；`hooks/hooks.json` 沒有 PreCompact 或 SessionStart 去補設環境。

回答「裝了 skill 是否就該設好環境」：plugin 只能放 skill／hook／agent，安裝時不能改使用者的 settings.json；現行是 init 問一次、之後每次 `/fankeel` 同步。缺口是新機器沒跑 init 或沒答，就完全沒保護也沒訊號。方向：builtin 來源時 `task.js start` 印一行提示或詢問，是否自動套預設要使用者決定。

## gate／mermaid 截斷的候選位置

- assets/station/gate-frame.css:54 — 選項說明 `.gt-d` `max-width:62ch`，gate-frame.js:93 的 `gt-more` 預設摺起。
- assets/station/gate-frame.css:15 — 任務標題 `nowrap` 加 `text-overflow:ellipsis`。
- assets/station/diagram.css:13,18 — mermaid 框固定 `height:320px; overflow:hidden`，svg `max-height:100%` 縮到塞進框，長文字變很小或被裁。
- assets/station/diagram.css:38 — 原始碼 `.dg-src` `max-height:460px`。
- assets/station/gate-frame.js:173 — 選項最多顯示 9 個。
- assets/station/gate-tab.js:38-55 — 報告「其餘」放在摺疊 `<details>`，只有含 mermaid 才預設展開。
- lib/render.js:747 — `BLOCK_CAP = 2400` 是 hook 注入給模型的上限，不是畫面截斷。
- 上一個任務（.fankeel/build/task-20261105T131216/land.md:6）只量了每站注入的字元數，沒有把每站模型看到的文字印出來；所以使用者要的文字其實還沒產出，不只是被截。
- gate TODO 已比對：gate-1 到 gate-24 只有 gate-23（一次列出全部錯）與 gate-24（gate-write 也檢查 Edit）未完成，都與截斷無關；gate-20（gate 頁空白無法標記）已 done。截斷沒有現成 TODO。

## 網路上的 Mermaid 渲染器（一個 researcher，已回報）

- 開了 16 個頁面，沒有任何渲染器會自動截斷、摺疊或縮小長標籤；唯一的自動處理是依寬度上限換行。Mermaid 的 `wrappingWidth`（預設 120）只對反引號 markdown 字串生效；pele 的 `maxWidth` 讓版面換行、縮間距或重排；超大圖預設 scale-to-fit，長字就變很小，這正是我們 320px 框的現象。
- 衝突點：pele 沒有 HTML 標籤，官方文件沒寫標籤換行；vendored pele 1.10.0 遇到 300 字標籤怎麼畫，來源沒說，需要瀏覽器實測。
- 可借手法：給容器 `maxWidth` 讓 `autoDirection`／`directionBreakpoint`(640) 生效；在 320px 框內開 `zoom:true` 或 `always:true`（拖曳平移、ctrl+滾輪，maxScale 3），或讓框可長高／加展開鈕；在 diagram.js 先把標籤用 `<br/>` 硬換行，必要時縮短並在節點點擊時顯示全文（gate 頁已有點擊標記，這是推論，無來源做過）；試 markdown 字串語法（pele 是否支援未測）；字型載入後再渲染；用 `onError` 驅動現有退回原始碼。
- 不值得借：mermaid-cli、mermaid-isomorphic、Kroki 都是在瀏覽器跑真 mermaid.js；beautiful-mermaid 沒寫換行或縮放；D2 不是 Mermaid 語法。
- 與 Chartroom 的相容：10-25 判決的 "Ply" 就是現在的 pele，已在 station 用（docs/03-decisions/2026-10-26-station-mermaid-pele.md）；上述手法都在 diagram.js／diagram.css 層，不用換渲染器，所以與 Chartroom 相容。
- 沒查到：節點或子圖摺疊在任何來源都沒出現；ELK 頁面 503；Mermaid issue tracker 與 click／tooltip 未查；沒有實跑 pele。

## 你要的比較頁（已產出，請用瀏覽器開）

- F:/ymlab/fankeel/.fankeel/build/task-20261105T145652/renderers.html — 一頁繁中比較表（repo、授權、依賴、同步或非同步、要不要 DOM、長標籤處理、縮放、優缺點）加同一份含 300 字以上節點的 Mermaid 原始碼，在 pele、mermaid.js、beautiful-mermaid 三個候選上各畫一次（固定 320px 框與不限高兩種）；其餘候選只放連結。
- 沒驗證：我們沒開瀏覽器，三個即時範例是否真的畫得出來未確認，beautiful-mermaid 那個最不可靠（頁面會印出匯出名稱）；表中標「未驗證」的欄位來源沒開到。
- researcher 的看法：先看 pele（官方 API 有 mount 的拖曳／縮放，直接對 320px 框的問題，但文件沒寫長標籤換行，要靠範例看）；mermaid.js 當相容基準（有 wrappingWidth，但重、非同步、文件未提縮放）；beautiful-mermaid 同步無 DOM 依賴但只有 6 種圖且沒講換行縮放；mermaid-to-excalidraw 建立在 pele 上；Kroki、merman、mermaid-cli 是伺服器或 CLI；D2 不讀 Mermaid 語法。

## 實測 renderers.html（headless Chrome 截圖）

- 截圖：F:/ymlab/fankeel/.fankeel/build/task-20261105T145652/shot2/render.png（用 scripts/render.js，1400x4600）。
- pele：兩個框都畫出來了。300 字標籤會自動換成多行並把節點拉得很高；不限高的框完整可讀，320px 固定框則只露出節點上半、下半被 overflow:hidden 切掉——這正是你看到的截斷，已重現。
- mermaid.js 與 beautiful-mermaid：等 8 秒再截圖（shot3/after.png）後，三個候選的六個框都畫出 svg，頁面狀態都是完成；先前空白只是還沒畫完。mermaid.js 同樣把標籤換行拉高，固定 320px 框一樣切掉含長標籤的下半。beautiful-mermaid（shot4/after.png，1400x7000）：長標籤不換行，整張圖被拉成一條很寬的橫條，不限高的框出現橫向捲軸，固定 320px 框看起來是空白（內容在框外或太小）。所以它對長文最差，不適合當我們的基礎；另外它沒有圖只有一小段文字被看見，這是看截圖的判斷，沒有逐像素驗證。
- 結論：pele 與 mermaid.js 都把長標籤換行拉高，固定 320px 框會切掉；beautiful-mermaid 不換行、拉成橫條，更不適合；問題在框而不在渲染器；pele 自己會換行，所以先改框（可長高、可展開、開 zoom）比換渲染器划算。

## 第二批候選實測（renderers2.html，截圖 shot5/after.png）

- F:/ymlab/fankeel/.fankeel/build/task-20261105T145652/renderers2.html — 三個候選：mermaid.js 加 ELK 版面、@mermanjs/web（merman 的 WASM）、mermaid-ascii。其他（Tiptap 的 pele 包裝是私有套件、figurehead、Obsidian ELK 外掛）只看到搜尋摘要，沒開。
- mermaid.js + ELK：畫出來了，長標籤一樣換行拉高；固定 320px 框一樣切掉含長標籤的下半，行為和 pele 同類。
- @mermanjs/web（WASM）：頁面停在「載入中…」，兩個框都空白，等 8 秒仍沒畫出，這次沒載入成功（原因未查，可能是 .wasm 取不到或呼叫方式不對）。
- mermaid-ascii：畫出文字方框圖，長標籤不換行，一行橫向很長，不限高的框出現橫向捲軸，固定框也只看到一小段；只是文字圖，不是 SVG，不適合當我們的基礎。
- 結論不變：能畫的候選要嘛換行拉高（pele、mermaid.js、ELK 版）、要嘛一行拉很寬（beautiful-mermaid、mermaid-ascii），沒有哪個替我們解決固定 320px 框；換渲染器沒有好處，改框才有。

## 擴大到所有流程圖／圖表渲染器（你要的 20 個以上）

三批各一個 researcher，不限 Mermaid 語法，三份比較頁（繁中，含依賴、授權、長標籤、縮放、與我們的契合、優缺點）：

- F:/ymlab/fankeel/.fankeel/build/task-20261105T145652/part-a.html — 節點連線圖函式庫 14 個：Cytoscape.js、vis-network、AntV X6、AntV G6、React Flow、elkjs、dagre、LogicFlow、bpmn-js、JointJS、GoJS、Drawflow、Rete.js、draw.io viewer，另附 Mermaid 對照。
- F:/ymlab/fankeel/.fankeel/build/task-20261105T145652/part-b.html — 文字轉圖 12 個：Graphviz（viz.js、d3-graphviz、hpcc-wasm）、nomnoml、flowchart.js、PlantUML、Kroki、blockdiag、svgbob、Pikchr、markmap、WaveDrom。
- F:/ymlab/fankeel/.fankeel/build/task-20261105T145652/part-c.html — 白板與嵌入式 17 個：Excalidraw、mermaid-to-excalidraw、tldraw、rough.js、draw.io 與嵌入模式、Mermaid 官方與 Live Editor／cli、Kroki、Penpot、mermaid-ascii、Graph::Easy、Flowchart Fun、JSON Canvas、yFiles、Markwhen、Eraser、svg-pan-zoom；開頭一段說明 Chartroom 是什麼（10-07 與 10-26 兩份決定）。
- 加上前面幾批（pele、mermaid.js、beautiful-mermaid、ELK 版、merman、mermaid-ascii），不重複計算也超過 30 個。多數欄位標「未驗證」，是因為 researcher 只能引用自己開過的頁面。

實測（headless Chrome 等 8 秒截圖：shot-a／shot-b／shot-c 下的 after.png，狀態列都顯示完成；part-c 後兩個範例 rough.js、draw.io 我沒有看截圖，只從 DOM 確認完成）：

- vis-network：用 widthConstraint 把長標籤在空白處斷行，節點拉高，整段可讀（縮小）。
- AntV X6：有 textWrap，長標籤換行成方框，可讀，固定框也放得下。
- Cytoscape.js：這次只畫出一條灰色小條，換行設定來自作者記憶、沒驗證，應視為沒處理好。
- Graphviz（viz.js）、nomnoml、flowchart.js：都不換行，長標籤變成一條很寬的橫列，固定框與不限框都只露出一段，需要自己先插換行；flowchart.js 有 maxWidth 選項但範例沒用到它。
- Mermaid 11（part-c）：換行拉高，固定框切掉下半，與 pele 同類。
- 合起來：真正會自動換行的是 pele、mermaid.js、vis-network、X6；其他要先自己把長標籤切行。沒有任何一個靠自己解決固定 320px 框。縮放平移內建的有 pele、d3-graphviz、draw.io viewer、Drawflow。Chartroom 的決定是保留 pele 與零依賴，所以多數要 React、build 或後端的選項與它不相容。

planned, not built: 5 頁（map 摘要，未逐頁讀）
not found: 沒有 `PreCompact` hook 或 SessionStart 設環境的程式
unknown: 使用者實際看到被截的是哪一頁（station、手機 /m、終端機、mermaid 圖）；另一台電腦的 settings.json 無法讀；pele 對 300 字標籤的實際行為未測
skipped: 1 個超過大小上限、1529 個無宣告樣式的檔案，未開啟，不影響結論；網路部分由一個 researcher 讀，其來源表遺失
users: none — 未讀 users.md；design 若動 UI 再補
class: bounded — 兩件都改既有流程（station 渲染 CSS／JS、task.js start 同步），不新增子系統
route: unchanged

reads:
F:/ymlab/fankeel-dist/assets/station/diagram.js — pele 掛載與 labels()，加 maxWidth／zoom／換行的位置
F:/ymlab/fankeel-dist/assets/station/diagram.css — 320px 框與裁切
F:/ymlab/fankeel-dist/assets/station/gate-frame.css — 說明寬度、標題省略
F:/ymlab/fankeel-dist/assets/station/gate-tab.js — 報告其餘摺疊
F:/ymlab/fankeel-dist/scripts/task.js — 771 行 compact 同步條件

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 三十多個渲染器看過，進 design？","options":[{"label":"Go to Design (Recommended)","description":"接受 bounded。看過三十多個，沒有一個替代 pele 又解決 320px 框。design 保留 pele：長標籤先換行、框可長高或展開、開 zoom，再處理 compact 提示。"},{"label":"Stay in Survey","description":"你看完三份比較頁後指定某幾個，我再深入實測或再擴大範圍。"},{"label":"暫停","description":"暫停：先停在這裡，不進 design。"}],"multiSelect":false}],"next":"三十多個渲染器已比較，等你看完比較頁決定進 Design"}
```
