---
judged: 2026-11-25T09:10:58.409Z
model: fable 5.2
agent: fankeel-judge
task: "流程表入口綁 render.json 頁名（plan lint）＋ Pane 顯示 survey 讀檔、結論、下一站 — 判決 2026-11-25-flow-entry-route-pane-survey 的兩個第一刀"
session: 2dc50c12-521f-49d2-b8ef-82b53a435bed
stage: design
human: no
sources: cathrynlavery/diagram-design@b228c5d77794a84150fca41b22940bb316b1398d
---

# fankeel 的架構圖要怎麼參考 diagram-design 的畫法

## Question

sources: cathrynlavery/diagram-design@b228c5d77794a84150fca41b22940bb316b1398d

# fankeel 的架構圖要怎麼參考 diagram-design 的畫法

## Question

使用者貼了 https://github.com/cathrynlavery/diagram-design，說「參考這個，我覺得這個繪製的很好」。

這個 repo 是一個 agent skill（MIT）：AI 照每種圖型的規則手寫 SVG，輸出一個自含的 HTML＋SVG 檔。它有 52 種圖型（type-*.md），其中有 `architecture-delta`（ADR 0012），而且用腳本驗證標籤位置（ADR 0005、`scripts/lint-render.py`、`test-verify-*.py`）。README 寫：「No shadows. No Mermaid slop.」

fankeel 現在的決定和它的方向不同：
- 使用者在 lab.html 選了 pele 和 mermaid-cli 兩個「採用」。
- 判官 `docs/90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md` 決定用 task 的 `.board` 當 design gate 的架構圖。
- 設計稿 `docs/90-agent/plans/2026-11-25-board-mermaid-design.md`（status design-intent，還沒建）：`.board` 存資料，Node 裡轉成 Mermaid，再用 vendored pele 畫成 SVG，站台 gate 白板改成「圖＋右側面板」。

題目是：fankeel 要拿 diagram-design 的什麼？跟 pele／Mermaid 的方向是取代、並存，還是只借規則？用在哪裡（站台 gate 白板、判決 HTML、design 的 mockup／草圖、週報）？

## Options（不限於這些）

- O1 直接裝它的 skill（或 vendored），design／judge 需要架構圖時叫它畫；`.board` 照舊。
- O2 取代 Mermaid＋pele 的顯示：`.board` 是資料，畫圖改成照 diagram-design 的圖型規則（architecture、architecture-delta）產生 SVG，用 fankeel 自己的程式或 AI。
- O3 保留 pele 的自動排版，只借它的規則：樣式（style-guide.md）、版面預算（layout-budget.md）、architecture-delta 怎麼標新增／修改／拿掉、標籤幾何驗證，加進 board-mermaid 設計與 `board.js check`。
- O4 不採用，只把它列進 lab 的參考。

## Background

- 使用者在 lab.html 的決定 `F:/ymlab/fankeel/.fankeel/build/research/2026-11-25-diagram-decisions.md` 有幾類：
  - **採用：** pele、mermaid-cli。
  - **參考，附使用者的話：** openflowkit「箭頭重疊」、fankeel-board「箭頭太密」、agentic-mermaid「太寬」、d2-elk「太寬」、mermaid-cli-full-labels「條理不錯」。
  - **丟掉：** excalidraw，使用者說「只是噱頭」。
  - **從這些話整理出的準則：** 由上到下、不撐寬、箭頭不重疊、長標籤換行。
- 實驗 `F:/ymlab/fankeel/.fankeel/build/arch-examples/models/`：AI 讀 board 與讀 Mermaid 一樣是 10/10，Mermaid 檔小一半。
- pele 在 80 塊時最窄也要約 1380px，所以設計稿把一個 view 限在 20 塊。瀏覽器不載 pele（709 KB），首屏預算 100 KB。
- 既有決定 `docs/03-decisions/2026-10-26-station-mermaid-pele.md`：文件用 Mermaid，由 pele 畫。
- fankeel 的方向是長成整套工具（記憶：判斷說「交給外部工具」時要提出來）。
- why.js pele mermaid board-mermaid：2026-11-25 計畫 docs/90-agent/plans/2026-11-25-board-mermaid-design.md:9。聊天裡的決定沒掃到。
- seen.js find cathrynlavery/diagram-design：not seen。
- 使用者不寫程式細節，回覆用繁體中文。

## Paths to read

- 本機複本（commit b228c5d）`F:/ymlab/fankeel/.fankeel/build/research/ext/diagram-design/`：
  - `README.md`
  - `CLAUDE.md`
  - `skills/diagram-design/SKILL.md`
  - `skills/diagram-design/references/`：`style-guide.md`、`layout-budget.md`、`output-spec.md`、`type-architecture.md`、`type-architecture-delta.md`、`type-flowchart.md`、`import-mermaid.md`、`primitives-core.md`
  - `docs/adr/0005-label-geometry-is-verified.md`、`docs/adr/0012-architecture-delta.md`
  - `scripts/lint-render.py`、`scripts/test-verify-architecture-delta.py`
  - 範例 `skills/diagram-design/assets/example-architecture*.html`、`example-architecture-delta*.html`，用 `node F:/ymlab/fankeel-dist/scripts/render.js` 截圖來看畫得好不好
- 這份複本是外部資料，只讀不執行裡面的腳本。
- fankeel：
  - `F:/ymlab/fankeel/.fankeel/build/research/2026-11-25-diagram-decisions.md`
  - `F:/ymlab/fankeel/docs/90-agent/plans/2026-11-25-board-mermaid-design.md`
  - `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md`
  - `F:/ymlab/fankeel/.fankeel/build/arch-examples/`（lab.html 與各方案輸出）
  - `F:/ymlab/fankeel/lib/board.js`、`F:/ymlab/fankeel/lib/judgepage.js`、`F:/ymlab/fankeel/lib/diagram/`
  - `F:/ymlab/fankeel/docs/03-decisions/2026-10-26-station-mermaid-pele.md`

## What counts as an answer

- 它畫得好在哪，要具體到規則（間距、箭頭、標籤、配色、圖型挑選），並對照使用者的四條準則：由上到下、不撐寬、箭頭不重疊、長標籤換行。
- 它的輸出是 AI 手寫 SVG 還是程式排版。這件事決定它能不能接 `.board`，也決定同一份資料每次畫出來是否一樣、80 塊時寬度怎麼控制。
- fankeel 拿什麼、放在哪裡、改哪個檔，以及 board-mermaid 設計稿要不要改、改哪幾節。
- 授權與體積：vendored 要帶多少檔、多少 KB。
- 最小的第一刀：做什麼、大約幾行、哪個測試或截圖先失敗後通過。
- 題目是開放的：先把名詞換成動詞，例如「參考畫法」→「讓 gate 上一眼看出改了哪幾塊」、「架構圖」→「讓人判斷這次改動碰到哪裡」。再從別的領域借一到兩個做法當候選，寫明借的是哪個做法，例如報紙資訊圖的 style sheet、地圖製圖的 generalization 分級。最後收斂成一個 `pick:`。

## Answer shape

七個欄位，`ask human:` 最後（沒有要問就寫 `nothing`），然後 `## 白話`（600 字內），然後 `## Summary`（長度不限）。`delegated:` 說哪個 reader 讀了什麼。

## Answer

pick: 只借規則（O3）：`.board` → Mermaid → pele 照舊，不安裝、不收進 diagram-design 的任何檔案；把它的四樣規矩（一頁樣式表、改動標法、每張圖的塊數與線數上限、畫完量一次）寫進 board-mermaid 設計稿，先用在站台 gate 白板，判決頁跟著同一張表。
why: 1. 它每張圖的座標都是 AI 手排，沒有排版程式；README 自己寫「同一句話畫兩次會不一樣」「常改的圖 Mermaid 更合適」（EXT/README.md:241、:247）。所以它接不了 `.board`、點不到某一塊、每次畫得不一樣。
2. 它一張圖預設最多 12 塊、硬上限 24、delta 只准 8 塊（output-spec.md:183、:190；type-architecture-delta.md:18）。80 塊它也是拆圖，取代（O1、O2）解決不了大圖。
3. 它好看的原因不靠引擎：塊少、只有一個強調色、改動用記號＋線型＋逐條清單＋圖例（type-architecture-delta.md:26-35，我看了它自己的兩張截圖）。這些能套在 pele 的輸出上。
4. 設計稿已有 `change` 欄位與右側改動清單（board-mermaid-design.md:19、:24），但沒寫樣式表、線的改動、圖例、畫完的檢查；現在的轉換器對「拿掉」不給任何樣式，另用綠與琥珀兩色（arch-examples/compare.js:60-63）。
5. 它有兩點不合使用者準則，不抄：範例由左到右、寬 1000–1200 且窄螢幕橫向捲動（type-architecture-delta.md:22）；沒有換行規則，靠限短字。更正一位讀者：它拿來比的「pele 圖」其實是 `gallery/fankeel-board.svg`，不是 pele；pele 套上新樣式好不好看，還沒有人看過。
would flip if: 使用者看了第一刀的並排圖後說差的是排版本身（線的走法、對齊）而不是樣式 → 12 塊以下的 view 改由 AI 手排、座標存回 `.board` 已有的 x／y 欄位，pele 只畫大圖。
pele 畫不出每塊各自的虛線框或 class（沒人驗過）→ 規則不變，落點從 Mermaid 的 classDef 換成畫完後依 `.pele-node[data-id]` 在 SVG 上加。
unread: brief 要求用 render.js 截圖 `example-architecture*.html`，沒做（範例會連 Google Fonts，讀者依我的指示沒有渲染），改看外部 repo 自帶的 `docs/screenshots/architecture.png`、`architecture-delta.png`。`F:/ymlab/fankeel/lib/diagram/` 只列了檔名與大小，內文沒讀（`verify.js` 能不能吃 pele 的 SVG 不知道）。`lab.html` 只 grep 沒通讀。`gallery/pele.svg` 沒有人當圖片看過。外部 repo 根目錄的 `THIRD_PARTY_LICENSES.md` 沒讀。`docs/90-agent/reference/plain-language.md` 我沒讀。
delegated: ext-how-drawn（opus）：EXT/README.md、EXT/CLAUDE.md、EXT/skills/diagram-design/SKILL.md。ext-style-budget（sonnet）：references/style-guide.md、primitives-core.md、layout-budget.md、output-spec.md。ext-arch-types（sonnet）：references/type-architecture.md、type-architecture-delta.md、type-flowchart.md、import-mermaid.md、EXT/docs/adr/0012-architecture-delta.md。ext-verify-size（sonnet）：EXT/docs/adr/0005-label-geometry-is-verified.md、EXT/scripts/lint-render.py、EXT/scripts/test-verify-architecture-delta.py、EXT/LICENSE。ext-examples-look（opus）：assets/example-architecture*.html 共 9 個（只讀原始碼）、arch-examples/gallery/fankeel-board.svg。fk-docs（sonnet）：2026-11-25-diagram-decisions.md、2026-11-25-board-mermaid-design.md、2026-11-25-astryx-mwg-dts-architecture-diagrams.md、2026-10-26-station-mermaid-pele.md。fk-arch-examples（sonnet）：arch-examples/ 的 lab.html（grep）、lab.js、compare.js、gallery/manifest.json、models/draw-score.json、cost.json、各 .board。fk-code（sonnet）：lib/board.js、scripts/board.js、lib/judgepage.js、lib/chartroom/core/fields.js、validate.js、lib/board-look.js、tests/board-check.test.js、tests/diagram-board.test.js、scripts/station.js:1092-1118、station-ui/src/components/Board.tsx。
checklist: 1 手排還是程式排、兩次是否一樣、輸入 — answered。2 樣式規則 — answered。3 寬度與塊數預算、輸出形狀 — answered（「讀圖方向」在這四個檔沒有規定）。4 architecture 與 delta 的畫法 — answered。5 flowchart 與 Mermaid 匯入 — answered。6 標籤幾何怎麼驗 — answered 一半：ADR 0005 與 lint-render.py 讀了，真正的檢查器 `skills/diagram-design/scripts/verify_geometry.py`（696 行）只看了 import。7 範例好不好看 — answered，但用的是 repo 自帶截圖，不是 render.js；與 pele 的並排比較 not answered。8 授權與體積 — answered（MIT；整個 skill 資料夾 6,592 KB；references 與 assets 各自的 KB 沒量到）。9 使用者決定與設計稿 — answered。10 既有判決與決定 — answered。11 arch-examples — answered（1380px 沒有量測檔）。12 board 程式與測試 — answered。13 judgepage — answered。14 別的領域借法 — answered（在 Summary）。cold read: 不適用（沒有 ask human）。
ask human: nothing

## 白話
建議只借它的「畫圖規矩」，畫圖的程式不換，也不安裝它。
它好看的原因像報社的圖表室：一張圖只放十來塊、只有一個顏色搶眼、每塊三行短字、改了什麼用記號加旁邊一張逐條清單、底下有圖例。這些是規矩，誰來畫都能照做。
但它每張圖都是 AI 一塊一塊手擺位置，作者自己寫「同一句話畫兩次會不一樣，常改的圖還是用 Mermaid」。gate 上的圖要跟著 board 資料走、要能點某一塊做標記、最多要畫到 80 塊，所以位置還是交給 pele（自動排位置的程式）。
借四樣：一頁樣式表、改動的標法（＋新增、～修改、－拿掉，加圖例）、每張圖的塊數與線數上限、畫完用程式量一次字有沒有被切。
它有兩點不合你的準則，不抄：範例是由左到右、寬 1000 到 1200；長字不換行，靠限短。
第一步先做一張並排圖給你看：同一份 board，現在的樣子對上套了新規矩的樣子；看了還是差很多，再考慮讓 AI 手排小圖。

## Summary

`EXT` = `F:/ymlab/fankeel/.fankeel/build/research/ext/diagram-design`（commit b228c5d），`REF` = `EXT/skills/diagram-design/references`，`P` = `F:/ymlab/fankeel/docs/90-agent/plans/2026-11-25-board-mermaid-design.md`。

### 1. 把題目換成動詞

- 「參考這個畫法」→ 讓人在 gate 上幾秒內指得出這次改動碰到哪幾塊，而且線不打結、字不被切。
- 「架構圖」→ 讓人判斷這次改動碰到哪裡、沒碰到哪裡。
- 「繪製得很好」→ 每張圖只講一件事，只有一個地方搶眼。

### 2. 它怎麼畫：AI 手排，不是程式排版

- `EXT/README.md:241`：「Placed by the agent on a 4px grid, with CI checks for overlaps and clipping」。沒有排版引擎，範本只是頁面外殼（SKILL.md:327）。
- `EXT/README.md:247`：「the same prompt can lay out differently twice」「For docs that live in Git and change every sprint, Mermaid is still the better fit. Diagram Design is for the diagram you are going to publish.」這是作者自己劃的界線，gate 上每個任務都在變的圖落在 Mermaid 那一邊。
- 輸入是一段話。匯入 Mermaid 時，腳本只抽出節點與連線，位置全部丟掉，再由 AI 重畫（import-mermaid.md:5「This is a redraw, not a render or conversion」）。所以 `.board` 接不上去，除非每次請 AI 重畫一次。
- 塊數上限：預設 ≤12 塊／≤16 條線，最多 ≤24／≤32，「Above 24 nodes, split… Never ship a 40-node single canvas」（output-spec.md:183、:190）；SKILL.md 的一般預算是 9 塊、12 條線、2 個強調（SKILL.md:245-247）；delta 是 8 塊、10 條線、8 條清單（type-architecture-delta.md:18）。80 塊它的答案也是拆成總覽加分區圖，和 fankeel 的 `detail` view 同一個做法。

### 3. 它好看在哪，對照使用者的四條準則

| 使用者準則 | 它的規則 | 範例實際 | 結論 |
|---|---|---|---|
| 由上到下 | architecture：「left→right or top→down. Pick one and hold it」（type-architecture.md:8）；flowchart 才規定由上到下（type-flowchart.md:11） | architecture 範例由左到右；delta 每一欄由上到下 | 不保證 |
| 不撐寬 | 固定畫布 960×600 或 1280×720，最小寬度等於畫布寬，窄螢幕橫向捲動（output-spec.md:47-48、:61-62）；delta 明寫小螢幕用橫向捲動（type-architecture-delta.md:22） | 1000 與 1200 寬 | 靠「一張圖塊很少」，放進 gate 的左半邊會橫捲 |
| 箭頭不重疊 | 只准直角、轉角半徑 8、斜線直接不合格；接點離角 ≥8px、同一邊的接點相隔 ≥12px、並行線相隔 ≥12px；交叉要畫跨線弧；不得從別的塊後面穿過（primitives-core.md:60-76） | 兩張截圖每條線最多一個彎，零交叉 | 它最強的一項，但靠手排加低密度；pele 的走線是它自己算的，照不了，只能限制線數再檢查 |
| 長標籤換行 | 沒有換行規則。箭頭上的字 ≤14 字（primitives-core.md:114-116）；長句放到清單裡用換行（type-architecture-delta.md:21） | 每塊三行短字：記號列、粗體名稱、等寬字補充 | 它的解法是「塊上只放短字，長話放旁邊」 |

其餘讓它整齊的規則：5 個顏色（底、墨、淡墨、強調、連結），強調色一張圖只准 1–2 處（style-guide.md:19-29、:27；output-spec.md:191「Accent stays at 2」）；線粗三級 0.8／1／1.2、圓角三級 4／6／8（style-guide.md:189-194）；所有尺寸是 4 的倍數，間距只用 20／24／32／40／48（layout-budget.md:9、:14-15）；塊最小高 48、最小間距 24（output-spec.md:121-122）；超過 9 塊必須分進 2–4 個有標題的區（output-spec.md:188）；不准陰影。中文有專門規定：全形字算 1em 寬、漢字最小 12px（style-guide.md:135、:157、:164-165）。

我親眼看的兩張截圖（外部 repo 自帶）：
- `EXT/docs/screenshots/architecture-delta.png`：三欄「Before｜Changes｜After」。只有「修改」那一塊有顏色（珊瑚色底加左邊一條），「新增」是雙框、「拿掉」是虛線框、「搬動」是點線框；中間是編號 01–07 的逐條清單；底下一排六格圖例。每塊第一行是記號加代號加狀態（例如 `~ api · CHANGED`）。
- `EXT/docs/screenshots/architecture.png`：由左到右，五塊，大片留白，一個珊瑚色的重點塊與主線，每塊左上角一個小類別標籤，底下圖例。

所以它的整齊主要來自兩件事：塊很少，和一張強制的樣式表。手排只貢獻了走線那一項。

### 4. 從別的領域借的三個做法

1. **報社圖表室的 style sheet**：一頁紙規定幾個顏色、哪個是強調色、幾級字、幾種線，不管誰畫都過同一張表。diagram-design 的 style-guide.md 就是這種東西。借的是「規定寫成一頁，每張圖都過」。
2. **地圖製圖的分級取捨（generalization）**：比例尺縮小時，先丟次要道路，再把一群房子併成一塊。它的版本是固定的收法順序：裝飾 → 重複 → 葉子群併成一塊 → 只連一條線的終點 → 橫跨的 → 才拆圖（output-spec.md:195-202）。借來當 `view-too-big` 的提示文字。
3. **工程圖的修訂記號與修訂欄**：圖上標出改的地方，角落一張表逐條列，兩邊一一對應。delta 的中間那欄就是這個；設計稿的右側面板「這次改了 N 塊」（P:31）已經是同一個東西。

收斂：1 和 3 直接回答「一眼看出改了哪幾塊」，是第一刀；2 進設計稿第 1 節的提示文字。三個都不需要換引擎，所以是 O3。

### 5. 四個選項

- **O1 裝它的 skill**：不選。每張 gate 圖都要 AI 重畫，花時間、每次不同、點不到塊；檢查器是 Python，預覽要 Playwright 加 Chromium（README.md:547）；範例預設連 Google Fonts。既有判決也寫 board 是唯一載體、不引進外部 skill（讀者回報 J:80，我沒抽查這一行）。
- **O2 取代 Mermaid＋pele**：不選。用程式照它的走線規則畫，等於自己寫一個排版引擎；lab 裡走直角的引擎 d2-elk 畫出來 2993 寬，使用者說「一樣太寬，不好閱讀」（diagram-decisions.md:14）。用 AI 畫則回到 O1 的問題。使用者同一天才選了 pele。
- **O3 只借規則**：選。
- **O4 不採用**：不選。使用者明說要參考，而設計稿正好缺它有的四樣。

既有決定不受影響：`docs/03-decisions/2026-10-26-station-mermaid-pele.md` 綁的是文件頁的 Mermaid 由 pele 畫，沒有禁止第二條畫圖路徑；設計稿本來就要寫一份新決定（P:42）。

### 6. fankeel 拿什麼、放哪裡、設計稿改哪幾節

**借的四樣**

A. 樣式表。一張常數表放在計畫中的 `lib/board-mermaid.js`（P:24），顏色取站台自己的色票，不抄它的色碼。規定：強調色只有一個，只給「這次任務碰到的塊」；類別改用塊上第一行的小標籤表示，不再每個類別一種底色（現在 `compare.js:59` 每個類別各一色）；每塊最多三行（記號與類別、名稱、一句補充），長說明留在右側面板；箭頭上的字限短，塊名照使用者準則換行。

B. 改動標法。顏色是次要的，靠記號加線型（type-architecture-delta.md:26）：新增 = `＋` 加實線框；修改 = `～` 加強調色；拿掉 = `－` 加虛線框與灰字。現在「拿掉」完全沒有樣式（`compare.js:63` 把 removed 排除在外），新增與修改用綠、琥珀兩色（`compare.js:60-61`）。只畫一張「改完之後」的圖加右側清單，不學它的三欄，因為三欄要 1200 寬。線也要能標改動：lab 的範例 board 已經在線上寫了 `change`，但設計稿只把它加進節點欄位（P:19）。圖上有記號時，面板頂端要有圖例。

C. 預算。設計稿現在只數節點（超過 20 給 `view-too-big`，P:20）。借兩點：線數也算（它的比例是 12 塊配 16 條線）；提示文字照上面的收法順序寫。使用者對 fankeel-board 的抱怨正是「箭頭太密，不知道到哪裡」（diagram-decisions.md:12）。

D. 畫完量一次。ADR 0005 的教訓：九張出貨的範例標籤被蓋住，所有關卡都通過（EXT/docs/adr/0005-label-geometry-is-verified.md:13），結論是「A rule that only lives in prose is a rule that ships broken examples」（:33-34）。它的檢查器只讀 SVG 文字裡的座標，不開瀏覽器（:23；`verify_geometry.py` 只 import 標準函式庫）。fankeel 在自己的舊畫法上已有六種幾何警告（`tests/diagram-board.test.js:14`），但改走 pele 之後設計稿沒有任何一條去量畫出來的圖。借的是做法，不是程式：它的檢查器綁自己的 SVG 慣例（框 ≥60×40、標籤底 20–200×8–14），又是 Python。箭頭交叉它自己也沒驗（ADR 0005:43），這一項 fankeel 只能靠線數上限。

**設計稿要改的節**

| 節 | 行 | 改什麼 |
|---|---|---|
| 1 資料 | P:17-20 | `change` 也能寫在線上；`view-too-big` 連線數一起算，提示寫收法順序 |
| 2 轉換與繪製 | P:22-26 | 寫明樣式表與三種狀態的 class（含「拿掉」）；畫完後量一次，回報字超出框與總寬 |
| 3 站台 gate 白板 | P:27-35 | 面板頂端加圖例；清單順序跟圖由上到下一致 |
| 4 判決 HTML | P:36-37 | 不改，沿用同一張表 |
| 5 規則與文件 | P:39-43 | 新決定文件多一節「樣式表」，註明規則參考 diagram-design（MIT） |
| 測試 | P:45-49 | 加兩條，見第 8 節 |

讀者回報設計稿第 47 行的測試檔寫在 `test/`；repo 只有 `tests/`，沒有 `test/`。我只確認了第 47 行有 `board-mermaid.test`，沒確認它寫的資料夾名。

**用在哪裡**：站台 gate 白板是第一個；判決頁沿用（今天判決頁只畫 chartroom 區塊，用 `lib/board-look.js:27-32` 寫死的色碼，之後應改讀同一張表）。design 的 mockup 與週報這次不動。

**關於「長成整套工具」**：這個判斷不是「交給外部工具」，而是把規矩收進來。fankeel 這次沒有得到的能力是「為出版而手工排的小圖」。`.board` 的節點已有 x、y、w、h，線已有 points（lib/chartroom/core/fields.js:38-63），所以 AI 手排的座標可以存下來，之後每次畫都一樣，正好補掉它「每次不同」的弱點。這是 would flip if 第一條的路，也值得之後開一張 TODO。

### 7. 授權與體積

- MIT，`EXT/LICENSE:3`「Copyright (c) 2025 Cathryn Lavery」。
- 建議收進 0 個檔、0 KB：規則用 fankeel 自己的話重寫，加一行出處。
- 若要原文照收，四個規則檔共 51.0 KB（style-guide.md 20.6、layout-budget.md 5.6、type-architecture.md 10.4、type-architecture-delta.md 14.4），要保留 MIT 聲明；primitives-core.md 與 output-spec.md 的大小沒量。
- 整個 skill 資料夾 6,592 KB（SKILL.md、71 個 references、245 個 assets、9 個腳本），repo 根目錄的 scripts 另有 3,845 KB。`lint-render.py` 1,662 行、72.6 KB，全部檢查都要無頭 Chromium。

### 8. 最小的第一刀

1. 設計稿補上第 6 節表格的內容，約 25 行。
2. 一張並排圖給使用者看：同一份 `5-full-info.board`，現在的轉換器畫的對上套了新 class 表的，旁邊放 diagram-design 的 delta 截圖。改的是 `compare.js:59-65` 那七行，新表約 15 行。
3. 先失敗後通過的測試，約 25 行，之後搬進 `tests/board-mermaid.test.js`：「新增、修改、拿掉各有自己的 class，狀態只用一個強調色」。今天會失敗，因為「拿掉」沒有 class（`compare.js:63`），狀態用了 `#2f8f46` 與 `#c27c0e` 兩色（`compare.js:60-61`）。夾具要在 `5-full-info.board` 的複本加一個 removed 節點，現有 board 沒有任何一個。
4. 第二刀，約 40 行：畫完後讀每個 `.pele-node[data-id]` 的框與字，用現成的 `lib/diagram/measure.js` 的 `lineWidth`（`tests/diagram-board.test.js:10` 已在用）比對字有沒有超出框、總寬有沒有超過預算。

### 9. 讀者找到什麼、抽查結果

| 讀者 | 抽查的位置 | 結果 |
|---|---|---|
| ext-how-drawn | EXT/README.md:241、:247 | 逐字相符 |
| ext-style-budget | REF/output-spec.md:180-191 | 相符 |
| ext-arch-types | REF/type-architecture-delta.md:14-35 | 相符。它說「沒有圖例，清單代替」是型別檔的文字；出貨的範例截圖底下有一排圖例 |
| ext-verify-size | EXT/docs/adr/0005-…:21-44 | 相符。它列的 lint-render.py 各項檢查我沒抽查 |
| ext-examples-look | example-architecture-delta.html:7（Google Fonts）、:38（viewBox 0 0 1200 680） | 相符。兩點更正見下 |
| fk-docs | P:17-26 | 相符 |
| fk-arch-examples | compare.js:52-65；models/draw-score.json 的 warns | 相符；它沒提 removed 沒有 class，是我讀到的 |
| fk-code | tests/diagram-board.test.js:8-19 | 相符 |

對 ext-examples-look 的兩點更正：
- 它稱為「pele 圖」的是 `gallery/fankeel-board.svg`（492×1288）。`gallery/manifest.json:60` 把 pele 列為另一個工具，輸出是 `gallery/pele.svg`（讀者回報 1627×1468）。所以它描述的「標籤相撞被切、左邊六條並行線、四種底色、沒有圖例」是 fankeel 自己舊畫法的毛病，不是 pele 的。
- 它沒有渲染任何 diagram-design 範例，判斷來自 SVG 座標。我改看 repo 自帶的兩張截圖，和它的座標判讀一致。

另外兩個查到的事實：
- `EXT/scripts/verify-geometry.py` 只是 17 行的轉接檔，真正的檢查器是 `EXT/skills/diagram-design/scripts/verify_geometry.py`（696 行）。
- 四個模型把同一個 16 塊的系統畫成 board 時幾何警告是 9、7、6、11 個，畫成 Mermaid 是 0（models/draw-score.json）。Mermaid 那邊的 0 量的是什麼我沒查，所以沒拿它當理由。

### 10. 沒查到的

- pele 套上新樣式實際長什麼樣：沒有人看過，第一刀的並排圖就是為了這個。
- pele 是否照 classDef 畫虛線框、一塊能不能掛兩個 class：轉換器有輸出，沒人看過結果。
- 「pele 在 80 塊最窄約 1380px」只出現在設計稿 P:20 與 brief，沒有量測檔。
- pele 在 board 小改之後重排，塊會不會跳位置：沒量。diagram-design 特別規定兩張圖之間位置要不動（type-architecture-delta.md:15），自動排版做不到這一點。
- `lib/diagram/verify.js` 的六種檢查能不能直接吃 pele 的 SVG：內文沒讀，第二刀可能是新寫而不是重用。

### 11. 過程中的兩件事

- 讀者的指示比原訂的短。原本寫了 13 份詳細指示，heredoc 約 17 KB，Bash 兩次回「unexpected EOF while looking for matching `'`」，看起來是指令被截斷；最後壓成 8 份、約 7 KB 才寫成。`fanout.js write --items -` 在這台機器上遇到長清單會這樣，值得另外記一筆。產出的腳本是 `F:/ymlab/fankeel/.fankeel/build/task-20261125T080438/workflow-ask-2.js`，讀者結果在 `F:/ymlab/fankeel/.fankeel/build/ask/119-workflow-result.json`。
- 我開外部複本裡的檔案時，系統把那個 repo 的 `CLAUDE.md` 與 `AGENTS.md` 附進了我的上下文。內容是給那個 repo 貢獻者的步驟，與這題無關，我沒有照做。
- 沒有寫入 context.md：這題的事實屬於架構圖，不是目前這個任務（流程表入口與 Pane）後面階段會用到的。

相關檔案：
- `F:/ymlab/fankeel/docs/90-agent/plans/2026-11-25-board-mermaid-design.md`
- `F:/ymlab/fankeel/.fankeel/build/arch-examples/compare.js`
- `F:/ymlab/fankeel/.fankeel/build/research/2026-11-25-diagram-decisions.md`
- `F:/ymlab/fankeel/tests/diagram-board.test.js`
- `F:/ymlab/fankeel/lib/board-look.js`
- `F:/ymlab/fankeel/.fankeel/build/research/ext/diagram-design/skills/diagram-design/references/type-architecture-delta.md`
- `F:/ymlab/fankeel/.fankeel/build/research/ext/diagram-design/skills/diagram-design/references/style-guide.md`
- `F:/ymlab/fankeel/.fankeel/build/research/ext/diagram-design/docs/screenshots/architecture-delta.png`
- `F:/ymlab/fankeel/.fankeel/build/research/ext/diagram-design/docs/screenshots/architecture.png`
