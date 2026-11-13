---
judged: 2026-11-10T15:43:43.349Z
model: fable 5.2
agent: fankeel-judge
task: "判決：homelab-diagram 那種精緻度，我們的架構圖做得到嗎"
session: 88ac0ae9-5a4a-497d-bc80-98778fdc1ae6
stage: survey
human: yes
sources: Goblinmine/homelab-diagram
---

# 77 — homelab-diagram 那種精緻度，我們的架構圖做得到嗎

## Question

# 77 — homelab-diagram 那種精緻度，我們的架構圖做得到嗎

html: yes

## Question

使用者貼了 https://github.com/Goblinmine/homelab-diagram ，問：「我們的架構圖設計有辦法這麼精緻嗎？」

拆成兩題，一個 `pick:` 收斂：

1. **差距在哪？** 拿 homelab-diagram 的成品（README 圖、範例、它的畫法）對比 fankeel 現在畫出來的 `.board`（Chartroom geometry + `lib/diagram/` 包裝層，渲染到監控站／gate 頁／judgement HTML）。把「精緻」拆成可量的維度：圖示／icon、分組框與層次、配色與主題、字體與標籤排版、連線路由、留白與對齊、互動、輸出格式。每一維說我們有、缺、或做法不同，各附一個 path:line 或檔案證據。
2. **做得到嗎、該做哪幾項、用什麼形狀？** 在已決定的路線（下面 Background）上，哪幾項值得補、哪幾項不值得（homelab 拓撲圖與 fankeel 的任務架構圖用途不同，不必全抄）。可以是「不做」，但要說什麼情況會改變它。

## Options (not exhaustive — the judge may name another)

- A. 不追：用途不同，fankeel 的圖重在不重疊與可編輯，維持現狀。
- B. 借視覺層：不動 geometry，只在渲染層補主題（配色 token、圓角、陰影、分組框樣式、icon 槽位），每項一個小 task。
- C. 借畫法：homelab-diagram 若有可借的結構（例如分層／分區語法、icon 庫、自動排版規則），把其中一兩項接進 `.board`／`.fkd` 路線。
- D. 直接引用它的工具或輸出格式（需說明授權、依賴與零依賴原則的衝突）。

## Open-ended: verbs, and one borrowed practice

先把名詞換成動詞：不是「精緻的圖」，而是「讓讀者一眼分出層次」「讓同類元件看起來同類」「讓視線沿著主流程走」「讓圖在暗色／亮色都能讀」。然後從別的領域加一兩個候選做法，**名稱寫出借的是哪個實務**（例如地鐵路線圖的 octilinear 路由與站名排版、製圖學的視覺層級 visual hierarchy、資訊設計的 small multiples、UI design token 系統），借的是做法，不是角色扮演。最後仍收斂成單一 `pick:`。

## Background

- 已有判決（現行路線，不要重新判）：
  - `docs/90-agent/judgements/2026-11-05-own-diagram-engine.md` — pick：以已 vendored 的 Chartroom geometry 為核心，fankeel 自家包裝層補成有不重疊保證、可編輯的自有引擎；先做量測保守化＋標籤換行＋事後不變式驗證，再加 Mermaid flowchart 子集轉入；不引現成庫。
  - `docs/90-agent/judgements/2026-11-05-own-diagram-syntax.md` — pick：自有文字語法 `.fkd`（Mermaid 形狀＋D2 式 `frame … { }`＋`key=value`），`.board` 退為 IR；引擎在 server Node 零依賴，瀏覽器只做字型校準與拖動。
  - `docs/90-agent/judgements/2026-10-26-archify-vs-chartroom.md` — 保留 Chartroom，只借 `validate --json`。
  - `docs/90-agent/judgements/2026-10-27-gitdiagram-vs-design.md` — gitdiagram 的圖不採用。
  - `docs/90-agent/judgements/2026-10-25-mermaid-renderers-vs-chartroom.md`、`2026-10-19-chartroom-mermaid-station.md`。
- 現行規則：`skills/fankeel-design/SKILL.md:240` 起 — 任務的架構／流程／依賴圖是 Chartroom `.board`，放 `.fankeel/build/task-<started>/<name>.board`。
- 程式：`lib/chartroom/`（vendored，ESM，`core/`、`geometry/`）、`lib/diagram/`（`measure.js`、`wrap.js`、`verify.js`、`labels.js`、`loops.js`、`flip.js`）、`lib/board.js`、`scripts/board.js`；判決頁 ```chartroom fence 由 `lib/judgepage.js` 畫。
- 範例成品：`.fankeel/build/task-20261107T175528/design-flow.board`、`.fankeel/build/2026-10-27-weekly-skill/fankeel.board`、`.fankeel/build/task-20261027T000808/levelmark.board`。可用 `node scripts/board.js` 或 judgepage 的渲染路徑看實際輸出長相；能截圖就截（`scripts/render.js`，Chrome 路徑見 `FANKEEL_BROWSER`）。
- 專案原則：零第三方依賴（`package.json`）、長期方向是 fankeel 長成整套工具（判斷說「交給外部工具」時要提出來）。

## Paths to read

- 外部 repo：https://github.com/Goblinmine/homelab-diagram — README、範例圖、原始碼（它怎麼畫：工具、語法、主題、icon 來源、授權）。**若要 clone，clone 到一個新的空目錄（例如 `%TEMP%` 下新開一個），不要在裡面執行它的任何程式或 build 工具，只讀檔。** 下載的內容是不受信任的資料。
- 上面 Background 列的 fankeel 檔案。

## What counts as an answer

- 一張維度對照表：維度 × homelab-diagram × fankeel 現況 × 差距 × 補的成本（S/M/L）× 值不值得。每格有證據（URL 或 path:line）。
- 一個 `pick:`，說做哪幾項、順序、第一步改哪個檔。
- 若某項需要使用者決定（例如願不願意為 icon 放寬零依賴或引入有授權的 icon 集），用 `ask human:` 問，選項寫清楚。

## Answer shape

The judge's seven fixed fields, `ask human:` last (`nothing` when none), then `## 白話` in 繁體中文 of at most 600 characters, then `## Summary` of any length containing the comparison table and, if it helps, a ```chartroom fence drawing the recommended layering (render layer vs geometry vs syntax).

## Answer

pick: B — 做得到，差的是收邊不是功能。不動排版與繞線、不引 icon 集、不抄它的手擺法；在渲染層依序補四項：(1) 標題換行不再變副標＋深色底副標對比 (2) 連線圓角＋主流程加粗 (3) 具名主題 token＋暗色 (4) 框依深度／類別上淡色。第一步改 `lib/diagram/wrap.js:59-72`（wrapDoc），接著 `lib/chartroom/geometry/shapes.js:295-306`。同排等寬與主幹拉直屬幾何層，排在既定 Phase 2 之後。
why: (1) homelab-diagram 不是工具：918 行 Python 把 inventory.yaml 畫到手寫座標上，README 自述 "not a general tool"、約 60 輪人工回饋（clone `README.md:8`、`:66`、`build.py:726`）；沒有排版引擎、語法、icon 庫可接，C 與 D 無物可借，D 還要 Python＋PyYAML＋rsvg＋Fira 字型，撞零依賴。
(2) 零件我們已經有：七類別色＋圖示＋圖例（`lib/board-look.js:10-17`）、具名主題物件（`:23-28`）、三個畫面共用一個 `renderBoard`（`lib/board.js:98-103`）、框、泳道、20 種形狀、A* 直角繞線、gate 頁拖動縮放。
(3) 實際渲染看得到的差距是四個收邊：換行續行被畫成副標（`lib/diagram/wrap.js:68` 用 `\n` 接回，`shapes.js:303` 第二行起一律 12px 淡色）；折線無圓角（`shapes.js:186-190`）；框不分深淺（`shapes.js:155`）；整張圖寫死白底（`board-look.js:24`）。
(4) 它的精緻來自「一個視覺變數只代表一件事」的規則與固定三行節奏（clone `CLAUDE.md:61-72`），這是做法，渲染層就能照做；它沒有陰影也沒有漸層，不必補。
(5) 海報式構圖靠手擺，與 2026-11-05 兩份判決選的「不寫座標＋不重疊保證」相反；同排等寬／主幹拉直要改 `layout.js:348-360`，所以排後。
would flip if: `tests/chartroom-vendor.test.js`（未開）鎖住 `lib/chartroom` 不准改 → 第 1、2、4 項改在 `lib/board-look.js` 的 decorate 後處理做，仍是 B，成本 S 變 M。
既定 Phase 2（`.fkd`＋`frame-layout.js`）被取消或長期不做 → 第 4 項沒有受益對象，改成先開「不寫座標也能用框」一題。
unread: clone 的 `build.py` 330-918 行只讀了 grep 到的段落；`levelmark.board` 讀了但沒渲染；監控站與 gate 頁沒有在瀏覽器裡實看（只看了 `renderBoard`／`renderViews` 輸出的截圖）。
delegated: homelab-diagram clone（README.md、CLAUDE.md、build.py 部分、fetch_icons.py、inventory.yaml、LICENSE、.gitignore、docs/example.png）— opus；網路 23 頁（寫成 `.fankeel/build/ask/77-homelab-diagram-research.md`）— researcher，sonnet；`docs/90-agent/judgements/2026-11-05-own-diagram-engine.md`、`2026-11-05-own-diagram-syntax.md`、`lib/diagram/` 清單、git log、`docs/90-agent/todo/` grep — sonnet；`2026-10-26-archify-vs-chartroom.md`、`2026-10-27-gitdiagram-vs-design.md`、`2026-10-25-mermaid-renderers-vs-chartroom.md`、`2026-10-19-chartroom-mermaid-station.md` — sonnet；`lib/chartroom/core/fields.js`、`core/format.js`、`geometry/shapes.js`、`geometry/svg.js`、`geometry/measure.js`、`README.md`、`geometry/scene.js:15-70`、`lib/board-look.js:1-92` — sonnet；`lib/chartroom/geometry/layout.js`、`route.js`、`lanes.js`、`scene.js`、`lib/diagram/loops.js`、`flip.js`、`verify.js` — sonnet；`lib/diagram/measure.js`、`wrap.js`、`labels.js`、`lib/board.js`、`scripts/board.js`、`lib/judgepage.js`（100-161、268-278）、`assets/station/board-edit.js`、`board-edit.css:37-49`、`station.css`、`scripts/station.js:858-935`、tests（grep）— sonnet；`.fankeel/build/task-20261107T175528/design-flow.board`、`.fankeel/build/2026-10-27-weekly-skill/fankeel.board`、`.fankeel/build/task-20261027T000808/levelmark.board`、`skills/fankeel-design/SKILL.md:239-248`、`package.json`、三張渲染截圖 — sonnet。
checklist: 1 homelab-diagram 怎麼畫、長什麼樣 — answered（build.py 後半未全讀）；2 icon 集授權與別家做法 — answered（內容經 WebFetch 摘要，iconify 授權頁 404）；3 engine 判決承諾與完成度 — answered；4 `.fkd` 有沒有 icon／樣式位置、做了沒 — answered（有 `icon= fill= stroke= color=`，Phase 2 未做）；5 四份舊判決有無視覺先例 — answered（沒有任何一份判過視覺精緻度）；6 SKILL.md 的 board 規則 — answered；7 Chartroom 可畫什麼、欄位 — answered；8 排版與繞線 — answered；9 渲染路徑、CSS、暗色、主題落點 — answered；10 範例 board 實際長相 — answered（三張截圖，levelmark 未渲染）。
ask human:
  - q: 你說的「精緻」比較接近哪一種？
    option: 收邊質感（圓角、配色、字的層次、線的粗細） (assumed)
      pro: 四項都在渲染層，每項一個小任務，不碰不重疊保證。
      con: 整張圖的構圖仍由自動排版決定，不會有海報那種密實版面。
    option: 海報式整張構圖（一張大圖、每塊位置都講究） → pick 變成「先做既定 Phase 3 的拖動釘位與座標寫回，B 的四項排在後面」
      pro: 最接近 homelab-diagram 的觀感。
      con: 那張圖是人工來回約 60 輪擺出來的，每張圖都要付同樣的手工。
    option: 每張卡的資訊密度（名稱／說明／識別碼固定三行） → pick 在第 1 項後加一個「卡片節點」：三行各有固定角色，識別碼用等寬字，成本 M
      pro: 同類節點長得一樣，掃一眼就知道哪一行是什麼。
      con: 任務流程圖的節點多半只有一句話，三行常常填不滿。
    reason: 這是使用者看那張圖時在意哪一點，沒有檔案記載。
  - q: 圖上要不要出現品牌或技術圖示（Node、Git、Chrome 這類 logo）？
    option: 不要，維持七個類別圖示 (assumed)
      pro: 零依賴不變，沒有商標與授權聲明要管。
      con: 少了 homelab-diagram 那種一眼認出產品的豐富感。
    option: 要一小組（十來個），把 SVG 抄進 repo 並附授權聲明 → pick 加第 5 項：小圖示集＋NOTICE 檔，接上 Chartroom 既有的 icons 解析器（`lib/chartroom/geometry/svg.js:9`），成本 M
      pro: 檔案在 repo 裡，離線可畫、可審。
      con: 檔案授權不等於商標許可；圖示放節點上方會讓每個節點高 32px（`lib/chartroom/geometry/measure.js:53`）。
    option: 要整套，渲染時從網路抓（homelab-diagram 的做法） → pick 變成 B 加部分 D，並需放寬「零依賴、離線可畫」
      pro: 三千多個圖示不用自己維護。
      con: 監控站畫圖要連網，且與 `2026-10-25-mermaid-renderers-vs-chartroom.md:58`「零依賴是硬規矩」相衝。
    reason: 願不願意為圖示放寬零依賴、承擔商標風險，是使用者的取捨。
  - q: 你平常會用暗色看監控站或 gate 頁嗎？
    option: 會，暗色也要好看 (assumed)
      pro: 圖不再是暗色頁面上的一塊白卡。
      con: 第 3 項要多一套暗色類別色，還要處理 `<img>` 裡的 SVG 不會跟著頁面切換，成本 M。
    option: 只用亮色 → pick 的第 3 項縮成「只把圓角、線寬、顏色集中成具名 token」，成本 S，不做暗色
      pro: 工作少一半，也少一組顏色要維護。
      con: 之後要暗色時得再開一輪。
    reason: 使用者自己螢幕上用哪個主題，repo 裡查不到。

## 白話

做得到，而且不用換工具：我們缺的是收邊，不是功能。

那張圖像請人手工排的海報：作者寫明它不是通用工具，每個方塊的位置是人一格一格擺、來回改了約六十輪才有的。我們的圖像自動排的課表：位置由程式算、保證不重疊、還能拖。用途不同，所以不抄它的擺法，只學它的規矩：線的粗細只代表一件事、同類的卡片長得一樣、每張卡的字固定幾行。

分類顏色、小圖示、圖例、分組框我們都已經有，差四個細節：長標題換行後尾巴變成小灰字、連線轉角是硬直角、分組框不分深淺、整張圖只有白底。建議照這個順序各開一個小任務，先修換行；同一排等寬、主線拉直要動排版，留到之後。另有三件事要你決定：要的是質感還是海報構圖、要不要品牌圖示、要不要暗色。

## Summary

### 一、homelab-diagram 到底是什麼

以下 clone 內的路徑記作 H，對應網址的格式是
https://github.com/Goblinmine/homelab-diagram/blob/main/<path>#L<n>

- 一次性的 Python 產生器：YAML 進、SVG 出，再用 `rsvg-convert` 轉 PNG。H `README.md:8` 自述 "This is not a general tool… the layout… is hand-placed in build.py for exactly my network"。
- 每個位置都是手寫的絕對座標，沒有排版演算法（H `CLAUDE.md:10`、`:18-30`），只用 assert 擋溢出（H `build.py:629`、`:808`、`:835`）。
- 依賴：PyYAML（H `build.py:17`）、可選的 Pillow、系統上的 rsvg 與 Fira Sans／Fira Code 字型（H `README.md:31-33`）。授權 MIT（H `LICENSE:1`）。
- 整個 repo 只有 2 個 commit，都在 2026-11-07，18 個檔，唯一的圖是 `docs/example.png`。H `README.md:11`、`:66` 說程式由 Claude Code 寫、約 60 輪回饋。
- 我親眼看了 `docs/example.png`：深藍底加點格、卡片一律圓角細邊、邊色等於 VLAN 色、每張卡「粗體名稱／淡色說明／等寬 IP」三行、線寬等於連線速度、線有圓角、左側有圖例面板。沒有陰影、沒有漸層。品牌 logo 佔了視覺豐富度的一大塊。

### 二、fankeel 現況

- 該有的零件都在：
  - 七個類別各有顏色、淡底、24×24 圖示，還會出圖例計數（`lib/board-look.js:10-17`）。
  - 一個具名主題物件 `THEME`，Chartroom 的每個顏色鍵都有設（`lib/board-look.js:23-28`）。
  - 監控站縮圖、gate 頁、判決頁都走同一個 `renderBoard`（`lib/board.js:98-103`、`lib/judgepage.js:268-272`、`scripts/station.js:858-880`）。
  - 20 種形狀、框、泳道（`lib/chartroom/core/fields.js:7-12`、`geometry/shapes.js:150-172`、`:248-271`）。
  - A* 直角繞線、平行線分道（`geometry/route.js:15`、`geometry/lanes.js:12`）。
  - gate 頁可拖、改名、平移縮放、下鑽（`assets/station/board-edit.js:20`、`:108`、`:338-342`）。
- 既定路線的進度：engine 判決的 Phase 1（量測、換行、驗證）已做完（`lib/diagram/` 六個模組）；syntax 判決的 Phase 2、3（`.fkd` 解析、Mermaid 轉入、`frame-layout.js`、樣式面板）都還沒做，也沒有對應的 todo。
- `.fkd` 的屬性清單已經留了 `fill= stroke= color= icon=`（`docs/90-agent/judgements/2026-11-05-own-diagram-syntax.md:192`），使用者也選過「加上樣式面板（顏色、形狀、圖示、線型）」（同檔 `:348-349`）。所以這題補的東西不需要新語法。
- 四份舊判決沒有任何一份判過視覺精緻度；主題只被當成外部工具的描述，沒被否決過。

### 三、三張實際截圖看到什麼

- `design-flow.board` 的 build 分頁：類別淡底加同色邊、右上角小圖示、粗體標題加灰色副標、直角連線、標籤藥丸、藍色虛線回圈。看得見的毛病：
  - 第 60 行的長標題被切成粗體「…計畫對不」和小灰字「上・需產品判斷・別人佔用檔」。原因是 `lib/diagram/wrap.js:68` 把換行續行用 `\n` 接回去，和作者自己寫的第二行分不出來，而 `shapes.js:303` 把第二行起一律畫成 12px 淡色。
  - 節點寬度從約 140 到 290 都有，中心線不齊，連線因此出現小折。
  - 轉角是硬直角，所有線一樣粗。
- `design-flow.board` 的總覽：2626×236 的一條長帶，回圈虛線橫跨整張，0 到 7 的順序讀不出來。
- `fankeel.board`（週報熱度圖）：手擺格子加四個框，整齊。但深色底節點的第二行數字幾乎看不到，因為副標顏色固定取主題淡色（`shapes.js:296`），不跟節點自己的 `color`。

### 四、維度對照表

| 維度 | homelab-diagram | fankeel 現況 | 差距 | 成本 | 值不值得 |
|---|---|---|---|---|---|
| 圖示 | 品牌 logo 54px 放卡片左側；約 50 個名稱對應 dashboard-icons（Apache-2.0），建置時從網路抓、不入庫，base64 內嵌（H `fetch_icons.py:19-38`、`build.py:130-137`、`:284`） | 七類各一個線條圖示畫在節點右上角，帶出類別色與圖例（`lib/board-look.js:10-17`、`:75-91`）；Chartroom 另有「節點上方置中圖示」的槽位沒在用（`lib/chartroom/geometry/svg.js:9`、`shapes.js:138-142`） | 做法不同：我們標「哪一類」，它標「哪個產品」 | M，另加授權與商標 | 預設不值得（ask human 第 2 題） |
| 分組框與層次 | 區域是圓角 14 的框，填 VLAN 色約 5% 透明、邊約 53% 透明，右上一顆標籤；設備用資料夾頁籤卡；約三層（H `build.py:726-727`、`:261-278`） | 框是圓角 8、單一底色、12px 標題（`shapes.js:150-172`）；深度有算但不影響底色（`geometry/scene.js:27`）；`check` 規定框要有 w 與 h（實測），所以不寫座標的任務圖用不了框，`design-flow.board` 76 個節點 0 個框，改用 9 個下鑽分頁（`:2-10`） | 缺：框不分深淺；無座標的圖無法分組 | 深淺與類別淡色 S；無座標的框是既定 Phase 2（`2026-11-05-own-diagram-syntax.md:293-299`） | 值得（第 4 項，效益要等 Phase 2） |
| 配色與主題 | 只有暗色一套常數，強調色就是 VLAN 色；無亮色、無 CSS 變數（H `build.py:32-48`） | 具名主題一套亮色（`lib/board-look.js:23-28`）；SVG 自帶白底（`svg.js:16-17`）；站台有暗色（`station.css:35,54,73`）但圖不跟；圓角與線寬寫死（`shapes.js:68,74,127,155`） | 有主題機制，缺暗色那一套與圓角、線寬 token | M | 值得（第 3 項；做不做暗色見第 3 題） |
| 字體與標籤 | Fira Sans 加 Fira Code，約五級字；每張卡固定三行；不換行，靠人工調（H `build.py:51-52`、`:276-291`） | Source Sans 3 加 Noto Sans TC（`lib/board-look.js:27`）；標題 14/600、副標 12/400（`shapes.js:294-306`）；240px 自動換行（`lib/diagram/wrap.js:9-12`）。兩個缺陷：換行續行變副標（`wrap.js:68`）、深色底副標看不到（`shapes.js:296`） | 有，但有兩個看得見的缺陷；沒有等寬字 | S | 最值得（第 1 項） |
| 連線路由 | 手寫折點；轉角圓角 r 8-12；線寬等於速度；幹線是亮線疊暗芯；點線與虛線各有意思；有圖例（H `build.py:184-200`、`:48`、`:144-147`、`:567-569`、`:552`） | 自動直角繞線、分道、端點分散（`geometry/route.js:15`、`:165`、`lanes.js:12`）；折線無圓角（`shapes.js:186-190`）；線寬一律 1.5（`:189`）；回邊虛線藍色（`lib/diagram/loops.js:40`）；沒有「主流程」的概念 | 繞線能力我們較強；缺圓角與「粗細有意義」 | 圓角 S、主流程加粗 S；主幹拉直 M 到 L（`layout.js:348-360`、`route.js:95`） | S 的值得（第 2 項）；拉直排後 |
| 留白與對齊 | 全部手擺、固定節距，點格只是底紋（H `build.py:734-736`、`:317-320`） | 欄距 60、列距 24、框內距 16（`geometry/layout.js:7-18`）；TB 置中、LR 靠上（`layout.js:162-185`）；同排不等寬（`geometry/measure.js:51-52`）；無格線吸附；事後驗六條不變式（`lib/diagram/verify.js:12-135`） | 做法不同（手擺對自動加保證）；缺同排等寬與對齊 | M，要動幾何 | 值得，但排在 Phase 2 之後 |
| 互動 | 無，靜態圖 | gate 頁拖節點、雙擊改名、平移縮放、鍵盤、下鑽（`assets/station/board-edit.js:20`、`:108`、`:338-342`、`:577`） | 我們領先 | 無 | 不用補 |
| 輸出格式 | 單張 2400×2326 SVG，再轉 1.6 倍 PNG（H `build.py:29`、`:917`） | 獨立 SVG 字串（`svg.js:9-47`）；`scripts/board.js` 只有 `check`（`:5-8`）；PNG 兩度判定不做（`2026-10-26-archify-vs-chartroom.md:106`、`2026-10-19-chartroom-mermaid-station.md:174`） | 缺 PNG，既定不做 | 無 | 不值得 |

### 五、把名詞換成動詞，以及借來的做法

- 讓讀者一眼分出層次：借 mingrammer/diagrams 的「容器底色依巢狀深度輪替」（它的規則是 `bgcolors[depth % len]`，研究檔第 24 列）。對應第 4 項。
- 讓同類元件看起來同類：借編輯排版的「每一行有固定角色」。homelab 的三行節奏就是這個。對應第 1 項（先把標題與副標分清楚）。
- 讓視線沿著主流程走：借地鐵路線圖的做法，主幹較粗、轉彎用圓角。只取這兩點；octilinear 路由要動幾何，不取。對應第 2 項。
- 讓圖在暗色亮色都能讀：借 UI 的 design token，具名角色對兩套值。對應第 3 項。
- 貫穿四項的一條規則來自製圖學的視覺變數：色相等於類別（已有）、虛線等於回圈（已有）、線寬等於主流程（新）、深淺等於巢狀深度（新）。一個變數只代表一件事，這正是 H `CLAUDE.md:61-72` 寫下來的設計規則。

### 六、四項怎麼做

1. 標題換行不再變副標，深色底副標可讀（S）。
   - `lib/diagram/wrap.js:59-72` 的 `wrapDoc` 記下標題佔幾行，`shapes.js:295-306` 的 `titleSubLines` 照這個數字畫標題樣式。
   - 依 reader 報告，節點高度本來就按每行 14px 算，所以續行改回 14px 放得下；這點我沒有親自開 `measure.js` 確認。
   - `shapes.js:296` 的副標顏色在節點有自己的 `color` 時跟著它。
2. 連線圓角與主流程加粗（S）。
   - `shapes.js:186` 組路徑時在每個轉角插入圓角，折點不變，所以 `verify.js` 的檢查不受影響。
   - 主流程：邊多一個欄位，仿 `lib/diagram/loops.js:35-43` 做一個前置步驟設 `strokeWidth`，渲染端本來就認（`shapes.js:189`）。`check` 會對未知欄位提出警告，所以欄位要加進 `lib/chartroom/core/fields.js:66-77`。
3. 具名主題 token 與暗色（M）。
   - `lib/board-look.js:23` 的 `THEME` 變成亮暗兩套，類別色補暗色淡底。
   - 圓角與線寬在 `shapes.js:68,74,127,155` 改成「主題有給就用，否則原值」。
   - `lib/board.js:103`、`:129` 接受主題選項。
   - 會動到的測試：`tests/board-theme.test.js:22-24`、`tests/board-heat.test.js:22-27`、`tests/diagram-loops.test.js:34`。
4. 框依深度與類別上淡色（S）。
   - `shapes.js:155` 的底色依深度取值；`lib/board-look.js:72-89` 的類別上色延伸到框。
   - 一條線索：我實測 `renderBoard` 對沒有 w、h 的框沒有報錯（輸出 viewBox 408×791.6），擋下它的是 `checkBoard` 的規則「frame 必須有 w 與 h」。畫出來的樣子我沒看，所以只當線索，不當結論。

不做的：品牌圖示集（預設）、手擺座標當作法、點格底紋與海報標題、陰影（它也沒有）、PNG、改用 Fira 字型（中文需要 Noto Sans TC）。這個 pick 沒有把任何事交給外部工具，與「fankeel 長成整套」的方向一致。

### 七、建議的分層

```chartroom
{"chartroom":1,"title":"補在哪一層","root":"main"}
{"view":"main","title":"補在哪一層","dir":"TB"}
{"node":"s1","in":"main","label":"語法層：icon= fill= stroke=\n欄位已經有，不改","shape":"round","icon":"fk:store"}
{"node":"g1","in":"main","label":"幾何層：分層排版＋直角繞線\n不重疊保證照舊，這次不動","shape":"round","icon":"fk:service"}
{"node":"r1","in":"main","label":"渲染層 1 標題換行不變副標","shape":"round","icon":"fk:step"}
{"node":"r2","in":"main","label":"渲染層 2 連線圓角、主流程加粗","shape":"round","icon":"fk:step"}
{"node":"r3","in":"main","label":"渲染層 3 具名主題＋暗色","shape":"round","icon":"fk:step"}
{"node":"r4","in":"main","label":"渲染層 4 框依深度上淡色","shape":"round","icon":"fk:step"}
{"node":"g2","in":"main","label":"幾何層 5 同排等寬、主幹拉直\n排在 Phase 2 之後","shape":"round","icon":"fk:queue"}
{"edge":"e1","in":"main","from":"s1","to":"g1","arrow":"end"}
{"edge":"e2","in":"main","from":"g1","to":"r1","arrow":"end"}
{"edge":"e3","in":"main","from":"r1","to":"r2","arrow":"end"}
{"edge":"e4","in":"main","from":"r2","to":"r3","arrow":"end"}
{"edge":"e5","in":"main","from":"r3","to":"r4","arrow":"end"}
{"edge":"e6","in":"main","from":"r4","to":"g2","label":"之後","dash":true,"arrow":"end"}
```

這段我用 `lib/board.js` 的 `renderBoard` 和 `checkBoard` 跑過：畫得出來，`check` 回 `{"ok":true,"problems":[]}`。原本想用三個框表示三層，但框沒有 w、h 會被 `check` 判 error，所以改成平鋪。

### 八、抽查

每位 reader 我各開了一處，內容都與報告相符：
- H `build.py:726`：區域框 `rx=14`、填色加 `0d`、邊色加 `88`。
- H `CLAUDE.md:61-72`：設計規則原文。
- `lib/board-look.js:8-28`：七個類別與 `THEME`。
- `lib/board.js:98-103`：`renderBoard` 的流程。
- `lib/chartroom/geometry/shapes.js:183-192`（折線 `M … L`、線寬 1.5、無圓角）與 `:150-155`（框 rx 8、單一底色）。
- `docs/90-agent/judgements/2026-11-05-own-diagram-syntax.md:346-349`：使用者選了樣式面板。
- `docs/90-agent/judgements/2026-10-25-mermaid-renderers-vs-chartroom.md:57-59`：「零依賴是硬規矩」。
- 研究檔第 7、9、24 列：dashboard-icons Apache-2.0、Simple Icons 免責聲明、diagrams 的深度輪替。
- 四張圖我都親自看過：`docs/example.png` 與三張 fankeel 截圖。
- 另外自己補開了 `lib/diagram/wrap.js:59-72` 與 `shapes.js:294-306`，確認第一步的成因。

一處補充而非矛盾：排版 reader 說框會自動撐開容納未擺放的子節點（`layout.js:101`），這對渲染成立，但 `checkBoard` 不放行沒有 w、h 的框。

### 九、沒查到的與限制

- 表格裡沒列在「抽查」的 path:line 都出自 reader 報告，我沒有逐一開。
- 研究員的網頁內容都經過 WebFetch 的摘要模型；iconify 授權頁 404。
- 沒寫進 context.md：hook 擋下這個 agent 類型的寫入指令。
- 沒確認的：`tests/chartroom-vendor.test.js` 是否禁止改 `lib/chartroom`；repo 根目錄有沒有 LICENSE；`lib/chartroom` 上游的授權（README 沒寫）。
- 一個未驗證的觀察：`lib/board-look.js:11-17` 的圖示路徑看起來像 Lucide 的圖示（例如 gate 那個很像 `user-check`）。Lucide 是 ISC 授權，照抄的話要留著作權聲明，而 reader 在 `lib/` 下沒找到任何授權檔。出處應該寫在 `docs/99-archive/2026-11-08-gate-board-design.md` 第 7 節（`board-look.js:9` 指過去），值得查一次。
- 第一次派出 reader 時被 hook 改寫了描述與 agent 類型而遭擋，依提示原樣重送一次後才執行；reader 實際以 `fankeel-reader` 身分跑。

### 十、相關檔案

- 題目：F:/ymlab/fankeel/.fankeel/build/ask/77-homelab-diagram-polish-brief.md
- 研究檔（researcher 新寫的）：F:/ymlab/fankeel/.fankeel/build/ask/77-homelab-diagram-research.md
- homelab-diagram clone（暫存，可刪）：C:/Users/user/AppData/Local/Temp/tmp.LgBsVty9dh/repo ，範例圖在其下的 docs/example.png
- fankeel 截圖（暫存，可刪）：C:/Users/user/AppData/Local/Temp/tmp.sqUikcszXS/bv/render.png （build 分頁）、C:/Users/user/AppData/Local/Temp/tmp.sqUikcszXS/df/render.png （總覽）、C:/Users/user/AppData/Local/Temp/tmp.sqUikcszXS/render.png （fankeel.board）
- 第一步要改的檔：F:/ymlab/fankeel/lib/diagram/wrap.js 、F:/ymlab/fankeel/lib/chartroom/geometry/shapes.js
- 其餘三項的落點：F:/ymlab/fankeel/lib/board-look.js 、F:/ymlab/fankeel/lib/board.js 、F:/ymlab/fankeel/lib/diagram/loops.js 、F:/ymlab/fankeel/lib/chartroom/core/fields.js

## 人類的回答

answered: 2026-11-10T15:45:22.178Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你說的「精緻」比較接近哪一種？ | 收邊質感（圓角、配色、字的層次、線的粗細） | 三個都要 | 分支外 |
| 圖上要不要出現品牌或技術圖示（Node、Git、Chrome 這類 logo）？ | 不要，維持七個類別圖示 | 有當然好 找找沒有授權的? 有就引用? | 分支外 |
| 你平常會用暗色看監控站或 gate 頁嗎？ | 會，暗色也要好看 | 會，暗色也要好看 | 照 pick: |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-10T15:45:48.780Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

