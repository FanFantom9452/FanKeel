---
judged: 2026-11-10T16:15:22.117Z
model: fable 5.2
agent: fankeel-judge
task: "判決：homelab-diagram 那種精緻度，我們的架構圖做得到嗎"
session: 88ac0ae9-5a4a-497d-bc80-98778fdc1ae6
stage: survey
human: yes
---

# record: docs/90-agent/judgements/2026-11-10-homelab-diagram-polish.md

## Question

record: docs/90-agent/judgements/2026-11-10-homelab-diagram-polish.md

# 78 — homelab-diagram 精緻度（重問：三種都要、要圖示、要暗色）

html: yes

## Question

第一份判決（上面 `record:`）pick B：在渲染層補四項（標題換行不變副標＋深色底副標對比、連線圓角＋主流程加粗、具名主題 token＋暗色、框依深度／類別上淡色），不引 icon 集、不做手擺構圖。判官問了使用者三題，使用者的回答（原文）：

1. 「你說的『精緻』比較接近哪一種？」（選項：收邊質感／海報式整張構圖／每張卡資訊密度三行）→ **「三個都要」**
2. 「圖上要不要出現品牌或技術圖示（Node、Git、Chrome 這類 logo）？」（選項：不要／一小組抄進 repo 附授權聲明／整套渲染時從網路抓）→ **「有當然好 找找沒有授權的? 有就引用?」**
3. 「你平常會用暗色看監控站或 gate 頁嗎？」→ **「會，暗色也要好看」**（判官假設的選項）

使用者沒有額外補充。

請在這三個回答下重新給一個 `pick:`：

- 三種精緻都要：收邊四項、海報式構圖（既定 Phase 3 的拖動釘位與座標寫回？或別的不寫座標也能得到密實構圖的做法）、卡片節點三行固定角色。給**順序與切分**，每項一個可獨立落地的小任務，說第一步改哪個檔。三者有衝突的地方（例如手擺座標 vs 不重疊保證、三行卡片 vs 一句話節點）說怎麼並存。
- 圖示：第 2 題的回答意思要先解讀——最可能是「找授權上沒有限制（或寬鬆到能直接引用）的圖示集，有就用」。請查清楚：哪些品牌／技術圖示集的授權允許放進一個零依賴、會發佈成 plugin 的 repo（例如 Simple Icons CC0、dashboard-icons Apache-2.0、Devicon MIT、Lucide ISC 等，**以實際打開的授權頁為準**），檔案授權與商標許可的差別要怎麼處理，入庫（vendored 子集＋NOTICE）還是建置／渲染時抓取，哪個合「零依賴、離線可畫」原則。也順便查第一份判決提到的未驗證觀察：`lib/board-look.js:11-17` 的圖示是否來自 Lucide、是否缺授權聲明。
- 暗色照第一份判決的第 3 項，含 `<img>` 裡 SVG 不跟頁面切換的處理。

若解讀第 2 題後仍有使用者才能決定的事，用 `ask human:` 問，選項要具體（例如列出候選圖示集與各自授權）。

## Background

- 第一份判決全文：`docs/90-agent/judgements/2026-11-10-homelab-diagram-polish.md`（含維度對照表、四項落點、path:line）。研究檔：`.fankeel/build/ask/77-homelab-diagram-research.md`（23 個來源，含 icon 集授權）。
- 第一份 brief：`.fankeel/build/ask/77-homelab-diagram-polish-brief.md`（已決路線：`2026-11-05-own-diagram-engine.md`、`2026-11-05-own-diagram-syntax.md` — Phase 1 已做、Phase 2 `.fkd`／`frame-layout.js` 與 Phase 3 樣式面板／拖動寫回未做；`.fkd` 已留 `icon= fill= stroke= color=`）。
- `docs/90-agent/judgements/2026-10-25-mermaid-renderers-vs-chartroom.md:57-59`：零依賴是硬規矩。
- 長期方向：fankeel 長成整套工具；不把事交給外部工具。
- 程式落點：`lib/board-look.js`、`lib/board.js`、`lib/diagram/`、`lib/chartroom/geometry/{shapes,svg,measure,layout,route}.js`、`lib/chartroom/core/fields.js`、`assets/station/board-edit.js`、`tests/chartroom-vendor.test.js`（第一份判決未開，請確認是否鎖住 `lib/chartroom`）。
- homelab-diagram clone（只讀，勿執行其程式）：`C:/Users/user/AppData/Local/Temp/tmp.LgBsVty9dh/repo`；若已不在，重新 clone 到新的空目錄。

## Open-ended: verbs, and one borrowed practice

延續第一份判決的動詞化（分出層次、同類看起來同類、視線沿主流程走、暗亮都能讀），這次多兩個動詞：「讓整張圖構圖密實」與「讓讀者一眼認出是哪個產品」。各從別的領域借一個做法並寫出名稱（例如出版排版的網格系統 grid system、地圖的圖例與符號標準化），最後收斂成單一 `pick:`。

## What counts as an answer

- 一張任務切分表：項目 × 屬於哪種精緻（收邊／構圖／卡片／圖示／暗色）× 層（語法／幾何／渲染／互動）× 成本 S/M/L × 依賴哪一項 × 第一步改的檔。
- 一張圖示集候選表：名稱 × 授權（附打開過的授權頁 URL）× 商標注意事項 × 數量 × 入庫或抓取 × 合不合零依賴。
- 一個 `pick:`，含順序。

## Answer shape

The judge's seven fixed fields, `ask human:` last (`nothing` when none), then `## 白話` in 繁體中文 of at most 600 characters, then `## Summary` of any length with both tables and, if it helps, a ```chartroom fence of the task order.

## Answer

pick: 三種都做，把 B 擴成 12 個小任務，順序 1 圖示出處聲明 → 2 標題換行 → 3 連線圓角加粗 → 4 具名主題＋暗色 → 5 `<img>` 暗色 → 6 卡片節點 → 7 品牌圖示（Simple Icons CC0 單色子集入庫＋聲明檔，不連網抓）→ 8 框免座標 → 9 框淡色 → 10 同排等寬與吸附 → 11 折行（可選）→ 12 拖動收尾；第一步改 `lib/board-look.js:8-17` 並新增根目錄 `NOTICE.md`。
why: 拖動存回位置已經有了（`assets/station/board-edit.js:743-750`），釘住的節點排版不會動（`lib/chartroom/geometry/layout.js:49,119`）；缺的是自動排版先密實，所以卡片與框免座標排在手擺前面。
卡片、圖示、框淡色都要兩套主題色，所以主題＋暗色排第 4；圖經 `<img>` 進兩個頁面（`lib/board.js:242-261`、`assets/station/dash.js:209-211`），所以另開第 5 項。
Simple Icons 是 CC0-1.0（我自己開了 LICENSE.md），單一路徑 24×24，正合既有的 24×24 圖示槽（`lib/chartroom/geometry/measure.js:6-8`）；入庫合零依賴，連網抓不合。
`lib/board-look.js:11-12` 的 step、gate 與 Lucide 的 circle-arrow-right、user-check 逐元素相同（我自己抓原檔比過），旁邊沒有授權聲明，所以聲明排第 1。
`tests/chartroom-vendor.test.js:11-25` 不鎖內容，`lib/chartroom/README.md:9-12` 說就在這裡改。抽查一處不符：reader 說釘住的節點彼此不檢查，`lib/diagram/verify.js:4-12` 寫的是 scene 不查、verify 補查。
would flip if: 站台用的瀏覽器若不接受屬性裡的 `var()`（沒在瀏覽器裡驗過）→ 第 4 項改成 class 加樣式規則，順序不變。
第 8、10 項做完後自動構圖若已夠密實 → 第 11、12 項不做；Simple Icons 若撤掉所需圖示 → 該顆改取 Devicon（MIT）。
unread: brief 點名的都有人開過。部分沒讀完：homelab-diagram 的 `build.py` 沒有整份讀，`docs/example.png` 沒人看過圖。
delegated: `docs/90-agent/judgements/2026-11-10-homelab-diagram-polish.md`、`.fankeel/build/ask/77-homelab-diagram-polish-brief.md`（sonnet）；`.fankeel/build/ask/77-homelab-diagram-research.md`（sonnet）；`docs/90-agent/judgements/2026-11-05-own-diagram-engine.md`、`2026-11-05-own-diagram-syntax.md`、`2026-10-25-mermaid-renderers-vs-chartroom.md`（sonnet）；`lib/board-look.js`、`lib/board.js` 與全庫授權檔搜尋（sonnet）；`lib/chartroom/geometry/{shapes,svg,measure}.js`、`lib/chartroom/core/fields.js`（sonnet）；`lib/chartroom/geometry/{layout,route}.js`（sonnet）；`tests/chartroom-vendor.test.js`、`lib/chartroom/README.md`（opus）；`lib/diagram/` 六個檔、`assets/station/board-edit.js`（sonnet）；homelab-diagram clone（sonnet）；`package.json`、`.claude-plugin/`、`assets/station/vendor/`、`CONTRIBUTING.md`、`docs/03-decisions/` 搜尋（sonnet）；`docs/90-agent/reference/plain-language.md`、`lib/judgepage.js`、`scripts/context.js`、`.fankeel/sessions/`（sonnet）；網頁 65 頁，寫成 `.fankeel/build/ask/78-homelab-diagram-icon-licence-research.md`（researcher，opus）。
checklist: 1 第一份判決四項與落點 — answered；2 77 研究檔的圖示列 — answered；3 Phase 2/3 與零依賴原文 — answered；4 board-look 圖示、嵌入方式、主題掛點 — answered；5 卡片、顏色、圖示槽落點 — answered；6 排版演算法、釘位、密度常數、連線 — answered；7 vendor 測試是否鎖 `lib/chartroom` — answered（不鎖）；8 `lib/diagram` 現況與拖動寫回 — answered；9 homelab-diagram 的做法 — answered（`build.py` 部分、範例圖沒看）；10 repo 授權與發佈姿態 — answered（repo 是否公開沒查）；11 回覆格式與 fence 格式 — answered；12 圖示授權、Lucide 比對、`<img>` 暗色 — answered（OpenJS 政策、Gitea／Markdown／HTML5／JSON 的擁有者頁沒開成）。
ask human:
  - q: 哪些牌子的 logo 可以放進 repo？
    option: 保守：Simple Icons（CC0-1.0）裡的 Git（單顆 CC BY 3.0，要署名 Jason Long）、GitHub、Markdown，加上入庫前查得到擁有者允許的 Gitea、HTML5、JSON、Node.js；其餘用類別圖示加名稱 (assumed)
      pro: 檔案授權和商標兩邊都站得住。
      con: 架構圖最常出現的 Claude、Chrome 沒有 logo。
    option: 中間：同一套 Simple Icons（CC0-1.0），再加 Chrome、npm、Claude、Anthropic → pick 的第 7 項清單多這四顆，聲明檔的商標聲明照舊
      pro: 最常畫到的產品都有 logo，一眼認得出。
      con: 這幾家的商標頁寫的是要先申請核准，公開 repo 要自己承擔被要求撤下的風險。
    option: 最寬：再從 Devicon（MIT，著作權行「2015 konpa」）補 VS Code、Windows、PowerShell → pick 的第 7 項多引一套來源，聲明檔多一段 MIT 全文
      pro: 圖示最齊。
      con: Microsoft 寫明沒有明示授權不得使用，Simple Icons 在 v13 為此撤掉全部 65 個 Microsoft 圖示，風險最高。
    reason: 願意為 repo 承擔多少商標風險是擁有者的取捨；授權頁只回答檔案能不能複製。
  - q: 品牌圖示要單色還是全彩？
    option: 單色，跟著主題的墨色走：Simple Icons（CC0-1.0，一顆約 1–2 KB） (assumed)
      pro: 亮暗兩個主題都看得清楚，檔案小，授權最乾淨。
      con: 沒有 homelab-diagram 那種彩色 logo 的豐富感。
    option: 全彩：gilbarbara/logos（CC0-1.0）為主，缺的從 dashboard-icons（Apache-2.0）補 → pick 的第 7 項換來源，聲明檔要附 Apache 授權全文，暗色要替深色 logo 另備淺色版
      pro: 最接近 homelab-diagram 的觀感。
      con: 每顆檔案較大；深色 logo 在暗色底會看不見；gilbarbara 的涵蓋清單這次沒查完，確定缺 Gitea。
    reason: 喜歡單色還是彩色是使用者看圖的偏好，檔案裡查不到。

## 白話

三種精緻都做，切成十二個小任務：先補圖示的出處聲明，再做收邊與暗色，接著是卡片和品牌圖示，最後才動構圖。
這像裝潢：先把牆面和燈光弄好，再擺規格一致的櫃子，最後才微調每件家具的位置。
卡片排在構圖前面，因為每張卡大小固定之後，程式才排得出整齊又密實的版面。
拖動節點並存回位置現在已經能用，所以手擺只當最後一成的微調；沒手擺的圖照樣保證不重疊，手擺撞在一起的，程式會標出來。
品牌圖示建議用 Simple Icons，因為它聲明放棄著作權，可以抄一小組進 repo 並附聲明，畫圖不必連網。現有的類別小圖示有兩個和 Lucide 的一模一樣，卻沒附它要求的聲明，所以第一步先補。
商標和檔案授權是兩回事，所以哪幾個牌子能放、要單色還是全彩，請你決定；我先假設只放擁有者明說可用的、單色。

## Summary

### 三個回答怎麼解讀

- 「三個都要」：收邊四項照第一份判決，另加卡片節點與構圖；三者有依賴，所以給順序。
- 「找找沒有授權的？有就引用？」：解讀成「找授權上沒有限制、或寬鬆到註明出處就能用的圖示集，有就用」。檔案授權這一半查清楚了（下表）。商標那一半只有擁有者能決定風險，所以放進 `ask human:`。
- 「暗色也要好看」：照第一份判決第 3 項做，並補上第一份沒寫的 `<img>` 處理方法（第 5 項）。

### 任務切分表

`path:line` 裡我自己開過的：`board-look.js` 的圖示比對、`shapes.js:295-307`、`measure.js:1-59`、`layout.js:1-126`、`validate.js:24-26`、`board.js:238-263`、`board-edit.js:722-751`、`dash.js:205-213`、`verify.js:1-16`。其餘出自 reader 或第一份判決。

| # | 項目 | 屬於 | 層 | 成本 | 依賴 | 第一步改的檔 |
|---|---|---|---|---|---|---|
| 1 | 圖示出處與授權聲明：五個類別圖示註明來源，根目錄新增聲明檔（Lucide ISC、Feather MIT 全文），加一條測試 | 圖示 | 渲染（只動註解與聲明檔） | S | 無 | `lib/board-look.js:8-17`，新檔 `NOTICE.md` |
| 2 | 標題換行不變副標；副標顏色跟節點自己的字色 | 收邊 | 渲染 | S | 無 | `lib/diagram/wrap.js:59-72` → `lib/chartroom/geometry/shapes.js:295-306` |
| 3 | 連線轉角圓角；主流程加粗 | 收邊 | 渲染 | S | 無 | `lib/chartroom/geometry/shapes.js:186-189` → `lib/diagram/loops.js:35-43` |
| 4 | 具名主題亮暗兩套，圓角與線寬也收成 token，顏色以 CSS 變數輸出 | 暗色 | 渲染 | M | 無（排在 2、3 後，一次收齊它們的常數） | `lib/board-look.js:23-28` → `lib/board.js:103,129` |
| 5 | `<img>` 裡的圖跟著切暗色 | 暗色 | 渲染＋頁面 | S | 4 | `lib/board.js:259-261`、`assets/station/dash.js:209` |
| 6 | 卡片節點：名稱／說明／識別碼各一個欄位，識別碼用等寬字 | 卡片 | 語法（欄位）＋幾何（量尺寸）＋渲染 | M | 2、4 | `lib/chartroom/core/fields.js:37-58`（新欄位加在最後）→ `geometry/measure.js:40-59` → `shapes.js:295-307` |
| 7 | 品牌圖示子集入庫：新欄位 `logo`，路徑資料釘版本，聲明檔加一段 | 圖示 | 語法（欄位）＋渲染 | M | 1、4、6 | 新檔 `lib/brand-icons.js` → `lib/chartroom/core/fields.js` → `lib/board.js:103` |
| 8 | 框不寫座標也能用，框內依自己的方向排 | 構圖 | 幾何 | M | 無 | `lib/chartroom/core/validate.js:24-26` → `lib/chartroom/geometry/layout.js:82-101` |
| 9 | 框依深度／類別上淡色 | 收邊 | 渲染 | S | 4、8 | `lib/chartroom/geometry/shapes.js:155` → `lib/board-look.js:72-89` |
| 10 | 同排等寬，座標吸附 8px 格線 | 構圖 | 幾何 | M | 6、8 | `lib/chartroom/geometry/layout.js:161-185` |
| 11 | 長圖依長寬比折行（可選，做完 8、10 看圖再決定） | 構圖 | 幾何 | M | 10 | `lib/chartroom/geometry/layout.js:280-363` |
| 12 | 拖動收尾：凍結／重新排版鈕、拖動吸附、互撞在頁面標紅 | 構圖 | 互動 | M | 10 | `assets/station/board-edit.js:734-750` → `lib/diagram/verify.js:12` |

```chartroom
{"chartroom":1,"title":"十二個小任務：數字是順序，箭頭是依賴","root":"main"}
{"view":"main","title":"十二個小任務：數字是順序，箭頭是依賴","dir":"LR"}
{"node":"t0","in":"main","label":"1 圖示出處與授權聲明\nS","shape":"round","lane":"圖示"}
{"node":"t1","in":"main","label":"2 標題換行不變副標\nS","shape":"round","lane":"收邊"}
{"node":"t3","in":"main","label":"3 連線圓角、主流程加粗\nS","shape":"round","lane":"收邊"}
{"node":"t2a","in":"main","label":"4 具名主題與暗色\nM","shape":"round","lane":"暗色"}
{"node":"t2b","in":"main","label":"5 img 裡的圖跟著切暗色\nS","shape":"round","lane":"暗色"}
{"node":"t5","in":"main","label":"6 卡片節點三行\nM","shape":"round","lane":"卡片"}
{"node":"t6","in":"main","label":"7 品牌圖示子集入庫\nM","shape":"round","lane":"圖示"}
{"node":"t7a","in":"main","label":"8 框不寫座標也能用\nM","shape":"round","lane":"構圖"}
{"node":"t4","in":"main","label":"9 框依深度上淡色\nS","shape":"round","lane":"收邊"}
{"node":"t7b","in":"main","label":"10 同排等寬、吸附 8px 格線\nM","shape":"round","lane":"構圖"}
{"node":"t7d","in":"main","label":"11 長圖依長寬比折行\n可選，M","shape":"round","lane":"構圖"}
{"node":"t7c","in":"main","label":"12 拖動收尾：凍結、吸附、互撞標紅\nM","shape":"round","lane":"構圖"}
{"edge":"e1","in":"main","from":"t0","to":"t6","arrow":"end"}
{"edge":"e2","in":"main","from":"t1","to":"t5","arrow":"end"}
{"edge":"e3","in":"main","from":"t2a","to":"t2b","arrow":"end"}
{"edge":"e4","in":"main","from":"t2a","to":"t5","arrow":"end"}
{"edge":"e5","in":"main","from":"t2a","to":"t4","arrow":"end"}
{"edge":"e6","in":"main","from":"t5","to":"t6","arrow":"end"}
{"edge":"e7","in":"main","from":"t5","to":"t7b","arrow":"end"}
{"edge":"e8","in":"main","from":"t7a","to":"t4","arrow":"end"}
{"edge":"e9","in":"main","from":"t7a","to":"t7b","arrow":"end"}
{"edge":"e10","in":"main","from":"t7b","to":"t7d","dash":true,"arrow":"end"}
{"edge":"e11","in":"main","from":"t7b","to":"t7c","arrow":"end"}
```

這塊 fence 我用 `lib/board.js` 的 `checkBoard` 與 `renderBoard` 在記憶體裡跑過：`{"ok":true,"problems":[]}`，畫出 12 個節點、11 條線，畫布 1340.84×563.2。畫面沒有用眼睛看過。

### 為什麼是這個順序

**現況和兩份 brief 的假設不同，三件事改變了切法。**

- 拖動釘位與座標寫回，對 `.board` 已經做好。`assets/station/board-edit.js:743-750` 在放開滑鼠時送出 `move`，帶 `x, y, w, h`。reader 回報 `scripts/station.js:921` 接到後由 `lib/board-edit.js` 整檔寫回。`measure.js:32-34` 的 `isPlaced` 把有 `x`、`y` 的節點當成已擺放，`layout.js:49,119` 不移動它們。所以「既定 Phase 3 的拖動」不用從頭做，缺的只是收尾（第 12 項）。
- `lib/diagram/` 不是引擎，是包在 Chartroom 外面的六個後處理（wrap、measure、verify、loops、labels、flip）。沒有 `.fkd` 解析器，也沒有 `frame-layout.js`。所以這 12 項全部落在 `.board` 與渲染器上，不等 `.fkd`；日後 `.fkd` 做出來，只要把 `sub=`、`logo=` 這類屬性對到同名欄位。
- `tests/chartroom-vendor.test.js:11-25` 只測 `validate.js` 的一個行為和 README 的一行字，不比對雜湊。`lib/chartroom/README.md:9-12` 寫「this copy is the current source」，改動就在這裡做，測試放 `tests/chartroom-*.test.js`。第一份判決擔心的「若被鎖就改走後處理」不成立。

**構圖為什麼排最後。** homelab-diagram 的密實來自手擺絕對座標，畫布 2400×2326（reader 讀自 clone 的 `CLAUDE.md:10`、`build.py:29`）。我們的自動排版是一條線性的層帶：`layout.js:8-9` 欄距 60、列距 24，沒有欄數上限、沒有長寬比目標、同欄不等寬。直接手擺等於每張圖付一次人工。比較省的路是先讓自動排版密實：

1. 卡片讓每個節點成為固定尺寸的模組（第 6 項）。
2. 框不寫座標也能用，框內依自己的方向排，整張圖就能分區（第 8 項）。現在 `validate.js:24-26` 規定框必須有 `w`、`h`；`layout.js:82-101` 其實已經會把框撐大到包住子節點，但沒寫寬度的框只會排成一條窄直欄。
3. 同排等寬並吸附 8px（第 10 項）。
4. 最後才是凍結後手動微調（第 12 項）。

### 三者衝突處怎麼並存

- **手擺座標與不重疊保證。** 預設不寫座標，保證照舊（`layout.js:1`）。手擺是自願的最後一步：按「凍結」把當前排版全部寫成座標，再拖。這樣不會出現半釘半自動的圖。半釘的圖現在會把沒釘的節點整塊推到右邊 80px 外（`layout.js:7,121-125`），看起來更鬆。釘住的節點互撞不自動解，由 `verify.js:12` 的 `node-overlap` 回報，第 12 項把它顯示在頁面上。「重新排版」刪掉全部座標就回到保證。這和 `2026-11-05-own-diagram-syntax.md:278` 的既定規則一致。保證因此變成兩句：沒釘的保證不重疊；釘了的保證會被標出來。
- **三行卡片與一句話節點。** 卡片不是新形狀，是同一個節點多兩個欄位（建議名 `sub`、`ref`）。沒填的行不佔位，所以一句話節點就是只有名稱的卡片，長相和今天一樣。現在的做法是 `label` 用換行切開，第二行起一律當 12px 淡色副標（`shapes.js:295-307`），而且 `nodeSize` 把每一行都當 14px 量（`measure.js:48`）。改成欄位後，舊圖裡手寫的第二行對到 `sub`，自動換行的續行留在名稱裡，第 2 項的缺陷不會再回來。
- **類別圖示與品牌圖示。** 顏色代表類別，logo 代表產品，一個變數只代表一件事。所以另開 `logo` 欄位，不占用 `icon`（`board-look.js` 會把 `fk:` 開頭的 `icon` 換成類別色）。
- **圖示與節點高度。** 不用 Chartroom「上方置中」的圖示槽，那個槽會讓節點多高 32px（`measure.js:8,53`）。一般節點的 logo 畫在右上角原本放類別圖示的位置，那裡已經留了空間（`measure.js:14-15,50`）；卡片節點畫在左側。
- **品牌色與暗色。** logo 用主題的墨色畫，亮色近黑、暗色近白，不套類別色，不改形狀。研究檔記錄 GitHub 的商標頁只允許黑或白、不得改動。

### 暗色與 `<img>`

第一份判決只寫了「要處理」，沒寫怎麼處理。圖進頁面有三種方式：

- **內嵌 `<svg>`**：gate 頁、判決頁（`lib/judgepage.js` 把 fence 畫成 `<figure class="board">`）、週報。頁面的樣式碰得到。
- **`<img>`**：`/chartroom/<name>/` 頁（`lib/board.js:261`）與首頁的縮圖（`assets/station/dash.js:209-211`）。`board.js:242-243` 寫明用 `<img>` 是為了讓標籤裡的 script 跑不起來，所以不改成內嵌。
- **新分頁直接開 SVG**：`dash.js:210` 的連結。

做法分兩項：

- **第 4 項。** 主題值改成 `var(--cr-xxx, 亮色值)` 這種字串。SVG 裡帶一段 `<style>`：亮色為預設，`@media (prefers-color-scheme: dark)` 給暗色，`[data-theme=dark]` 與 `[data-theme=light]` 給內嵌時的站台切換鈕（`assets/station/station.css:35-36,54-55,73`）。`shapes.js` 輸出顏色時直接把主題字串放進屬性，所以顏色這部分推測不必改 `shapes.js`。這是我的推論，沒在瀏覽器裡驗過。
- **第 5 項。** 研究員查到：Chrome 111 起與 Firefox 105 起，`<img>` 裡的 SVG 跟著外層元素的 `color-scheme` 走，站台切換鈕已經會設這個屬性。Safari 不跟，WebKit bug 316640 到 2026-10-22 仍未解。所以給 SVG 路由加 `?theme=dark|light`，強制只輸出一套；有切換鈕的頁面由切換鈕換 `src`，這在每個瀏覽器都有效。`/chartroom` 頁沒有切換鈕也沒有 script，把 `board.js:260` 寫死的白底改成跟系統走即可。

第 4 項要注意四件事：

- 暗色那套要帶齊每一個鍵。reader 回報只有泳道的鍵有預設值可退。
- 七個類別色的淡底要補暗色值（`board-look.js:11-17`）。
- 週報靠比對亮色熱度色的屬性值來換色，熱度色不要改成變數。
- 會動到 `tests/board-theme.test.js`、`tests/board-heat.test.js`、`tests/diagram-loops.test.js`。

### 圖示集候選表

授權欄的網址都是研究員實際打開的原始授權檔。Simple Icons 與 Devicon 兩個我另外自己抓過開頭，分別是「CC0 1.0 Universal」與「The MIT License (MIT) / Copyright (c) 2015 konpa」。

| 名稱 | 授權（打開過的頁） | 商標注意事項 | 數量與樣式 | 入庫或抓取 | 合不合零依賴 |
|---|---|---|---|---|---|
| Simple Icons | CC0-1.0，個別圖示另標（Git 是 CC-BY-3.0）。https://raw.githubusercontent.com/simple-icons/simple-icons/develop/LICENSE.md | 免責聲明要求遵守各品牌規範；v13 撤掉 65 個含全部 Microsoft | 3400+，單色單一路徑，24×24，約 1–2 KB | 入庫子集，首選 | 合 |
| Devicon | MIT。https://raw.githubusercontent.com/devicons/devicon/master/LICENSE | logo 屬各擁有者，只作識別 | README 寫 150+（過時），有單色與彩色 | 入庫子集，要附著作權行與 MIT 全文 | 合 |
| gilbarbara/logos | CC0-1.0。https://raw.githubusercontent.com/gilbarbara/logos/main/LICENSE.txt | CC0 不放棄商標權 | 數量沒查到，全彩；缺 Gitea | 入庫子集 | 合 |
| dashboard-icons（homarr-labs） | Apache-2.0。https://raw.githubusercontent.com/homarr-labs/dashboard-icons/main/LICENSE | 「僅供識別，不代表背書」 | 3400+，全彩，有亮暗兩版 | 入庫要附授權全文、改過的檔要標示；homelab-diagram 是建置時抓 | 入庫合，抓取不合 |
| Bootstrap Icons | MIT。https://raw.githubusercontent.com/twbs/icons/main/LICENSE | 沒寫 | 2000+，16×16；缺 Node.js | 入庫子集 | 合 |
| Tabler（brand-*） | MIT。https://raw.githubusercontent.com/tabler/tabler-icons/main/LICENSE | 沒寫；是重畫的線條版，等於改動商標 | 共 6287，品牌數沒查到；缺 Gitea、Claude | 可入庫，不建議 | 合 |
| Font Awesome Free Brands | 圖示 CC-BY-4.0。https://raw.githubusercontent.com/FortAwesome/Font-Awesome/7.x/LICENSE.txt | 只能用來代表該品牌 | 數量沒算；缺 Gitea | 入庫要署名並保留檔內註解 | 合 |
| selfh.st icons | CC-BY-4.0。https://raw.githubusercontent.com/selfhst/icons/main/LICENSE | repo 上沒寫 | 數量沒查到，彩色 | 入庫要署名、附授權連結、註明改動 | 合 |
| skill-icons | MIT。https://raw.githubusercontent.com/tandpfun/skill-icons/main/LICENSE | 沒寫 | 236，圓角方塊風格，不適合節點 | 不建議 | 合 |
| Lucide | ISC，部分沿用 Feather 的 MIT。https://raw.githubusercontent.com/lucide-icons/lucide/main/LICENSE | v1 起不收任何品牌 logo | 1600–2000+ 介面圖示 | 不適用於品牌 | — |
| Iconify | 各套授權原樣帶過 | 自己沒有 | 200+ 套 | 直接取原 repo | 走它的 API 不合 |

**入庫還是抓取。** 選入庫。

- 零依賴的原文在 `2026-10-25-mermaid-renderers-vs-chartroom.md:58-59`：站台不用 CDN，第三方檔案要是讀得懂的原始碼、逐檔審過。Simple Icons 一顆就是一條路徑字串，完全符合。
- repo 已有先例：`assets/station/vendor/` 的 jsqr 與 pele 各帶一份授權檔，`tests/station-jsqr-served.test.js:25` 還斷言授權檔存在。
- 渲染時抓取不會讓商標問題消失，反而多三件事：要連網、CDN 的條款、每個看圖的人都對 CDN 發一次請求。
- 建議做成 `lib/brand-icons.js` 一個凍結的對照表：代號、名稱、路徑、來源網址、個別授權，釘在 Simple Icons 16.37.0。這樣不必讀檔，diff 看得懂。

**檔案授權與商標。** 這是兩回事。CC0 只放棄著作權，商標權還在擁有者手上。處理方式：

- 聲明檔寫三段：Simple Icons 的 CC0 出處；Git logo 由 Jason Long 以 CC BY 3.0 釋出；一句商標聲明（名稱與標誌屬各擁有者，只用來指認產品，形狀未改，不代表背書）。Git 的個別授權我自己在 `simple-icons.json` 裡看到了。
- logo 永遠跟著產品名稱出現，不單獨出現。
- 擁有者怎麼說（研究員開過的頁）：
  - Git 允許事實性指稱。
  - GitHub 允許用來連結或表示整合，不得改動，只能黑或白。
  - Chrome、npm、Anthropic 寫的是要先申請。
  - Microsoft 寫的是沒有明示授權不得使用。
  - Node.js 的政策 PDF 沒讀成。
  - Gitea、Markdown、HTML5、JSON 的擁有者頁沒開。

所以放哪幾顆是 `ask human:` 第 1 題。

### `lib/board-look.js:11-17` 的圖示是不是 Lucide

是，至少兩個逐元素相同。我自己從 raw.githubusercontent.com 抓了 Lucide 的原檔比對：

- `step`（`board-look.js:11`）等於 Lucide `circle-arrow-right`：`<circle cx="12" cy="12" r="10"/><path d="m12 16 4-4-4-4"/><path d="M8 12h8"/>`。
- `gate`（`:12`）等於 Lucide `user-check`：`<path d="m16 11 2 2 4-4"/>`、`<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>`、`<circle cx="9" cy="7" r="4"/>`。

研究員另外比出 `ui` 接近 `monitor`、`service` 接近 `server`、`store` 接近 Feather 的 `database`，`queue` 與 `external` 沒有對應。這三個「接近」我沒有自己比。

授權聲明確實缺：

- `board-look.js` 裡沒有出處註解。
- `board-look.js:9` 指過去的 `docs/99-archive/2026-11-08-gate-board-design.md`，我搜過 Lucide、Feather、glyph、出處，都沒有。
- repo 根目錄沒有 LICENSE 或 NOTICE（reader 回報）。
- Lucide 的 ISC 與 Feather 的 MIT 都要求著作權與許可聲明隨每一份副本。repo 自己已經做對過一次：`assets/station/vendor/PELE-LICENSE:25-40` 為一個 Lucide 圖示附了完整的 ISC 聲明。

所以第 1 項是補聲明，不是重畫。根目錄一份 `NOTICE.md` 也順便蓋住其他只在註解裡寫「Lucide (ISC)」的檔案（reader 列出 `assets/tune/overlay.js:389`、`assets/station/nav.js:42` 等七處）。那七處各自有沒有完整聲明，沒有人查。

### 兩個新動詞各借一個做法

- **讓整張圖構圖密實**：借出版排版的模組網格（modular grid）。版面先切成固定尺寸的模組和固定的間距，每塊內容佔整數個模組。對應：卡片是模組（第 6 項），框是分區（第 8 項），同排等寬與 8px 吸附是欄與基線（第 10 項），手擺只在格線上移動（第 12 項）。
- **讓讀者一眼認出是哪個產品**：借機場指標的公共資訊符號（ISO 7001）。符號固定大小、固定位置，永遠跟著文字，沒有標準符號的就用通用符號加文字。對應：logo 放固定位置並用同一個墨色，名稱一定在旁邊，沒有 logo 的產品退回類別圖示加名稱（第 7 項）。「永遠跟著文字」同時也是商標上最站得住的用法。

第一份判決的四個動詞不變，對應第 2、3、4、9 項。

### 抽查結果

每個 reader 引的行我各開一處，都和回報相符，只有一處讀法不準：

- reader 說「釘住的節點彼此不檢查」。`lib/diagram/verify.js:4-12` 的意思是 Chartroom 的 `scene()` 不查，所以 `verify.js` 補上 `node-overlap`。這反而支持「釘住的互撞由 verify 回報」。

另外兩處文件互相矛盾，不是 reader 的錯：

- `docs/03-decisions/2026-11-06-diagram-guarantees.md:8` 寫 vendored 的 Chartroom 檔一行不改。`lib/chartroom/README.md:9-12` 與六筆就地修改的 commit 說的是相反的事。那頁決定沒有被標成已取代。
- `package.json` 寫 MIT，根目錄卻沒有 LICENSE 檔，plugin 的 manifest 也沒有授權欄（reader 回報，我沒開）。

### 沒做到的

- 沒有在瀏覽器裡看任何一張圖。屬性裡的 `var()`、`<img>` 的暗色行為，都是照規格與研究員開過的頁推論。
- OpenJS 的商標政策沒讀成；Gitea、Markdown、HTML5、JSON 的擁有者頁沒開；CDN 的條款沒開。
- repo 在 GitHub 上是否公開沒查，我假設公開。
- 提供 `station/board/<id>/<name>.svg` 的路由在哪一行，沒有找。
- homelab-diagram 的 `build.py` 沒整份讀，範例圖沒看。
- 這不是法律意見。
- 第一次派 reader 時 hook 改寫了描述，被擋下，照提示原樣重送一次才執行。

### 已寫進 context.md

用 `context.js add` 寫了 7 條到 `F:/ymlab/fankeel/.fankeel/build/task-20261110T152911/context.md`：`lib/chartroom` 就地修改且不被測試鎖住、拖動已寫回座標、框必須有寬高的那條規則、兩個類別圖示等於 Lucide 且沒有聲明、圖經 `<img>` 進兩個頁面、節點文字沒有固定角色、圖示授權研究檔的位置。

### 相關檔案

- F:/ymlab/fankeel/.fankeel/build/ask/78-homelab-diagram-icon-licence-research.md（研究員寫的完整授權表與來源評分）
- F:/ymlab/fankeel/lib/board-look.js
- F:/ymlab/fankeel/lib/board.js
- F:/ymlab/fankeel/lib/chartroom/core/fields.js
- F:/ymlab/fankeel/lib/chartroom/core/validate.js
- F:/ymlab/fankeel/lib/chartroom/geometry/shapes.js
- F:/ymlab/fankeel/lib/chartroom/geometry/measure.js
- F:/ymlab/fankeel/lib/chartroom/geometry/layout.js
- F:/ymlab/fankeel/lib/diagram/wrap.js
- F:/ymlab/fankeel/lib/diagram/verify.js
- F:/ymlab/fankeel/assets/station/board-edit.js
- F:/ymlab/fankeel/assets/station/dash.js
- F:/ymlab/fankeel/assets/station/vendor/PELE-LICENSE
- F:/ymlab/fankeel/tests/chartroom-vendor.test.js

## 人類的回答

answered: 2026-11-10T16:23:32.984Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 哪些牌子的 logo 可以放進 repo？ | 保守：Simple Icons（CC0-1.0）裡的 Git（單顆 CC BY 3.0，要署名 Jason Long）、GitHub、Markdown，加上入庫前查得到擁有者允許的 Gitea、HTML5、JSON、Node.js；其餘用類別圖示加名稱 | 你有辦法自己用 SVG 繪製嗎 | 分支外 |
| 品牌圖示要單色還是全彩？ | 單色，跟著主題的墨色走：Simple Icons（CC0-1.0，一顆約 1–2 KB） | 單色，跟著主題的墨色走：Simple Icons（CC0-1.0，一顆約 1–2 KB） | 照 pick: |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-10T16:23:58.192Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

