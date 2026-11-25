---
judged: 2026-11-25T05:29:34.744Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 2dc50c12-521f-49d2-b8ef-82b53a435bed
stage: ask
human: no
sources: meta/astryx@749abef577ab3ef158f950ccee5ba632a88f7dfa, GoogleChrome/modern-web-guidance@2b4aa13a72dd47cd135b06ce5abfccd92e19b24f, designed-to-scale.vercel.app/@2026-11-25
---

# Question

## Question

sources: meta/astryx@749abef577ab3ef158f950ccee5ba632a88f7dfa, GoogleChrome/modern-web-guidance@2b4aa13a72dd47cd135b06ce5abfccd92e19b24f, https://designed-to-scale.vercel.app/@2026-11-25

# Question

使用者原話：「幫我深度分析 github 裏面有 astryx , modern-web-guidance 都是 UI 的方面 skills https://designed-to-scale.vercel.app/ 然後這個我希望可以用在解釋架構 例如 FANKEEL SKILL DESIGN GATE 階段 繪製框架 等等 架構圖 或是結合 BOARD 功能 這樣」

Deep-analyse the three sources — `meta/astryx` (Meta's open-source, agent-ready design system), `GoogleChrome/modern-web-guidance` (Chrome's web best-practice skill for coding agents), and the site https://designed-to-scale.vercel.app/ — and decide **what fankeel should take from them so that architecture can be explained visually**: at the design stage's gate (the picture the user approves before build), when a skill draws a framework/flow, and/or through the existing board (`.board`, `lib/board*.js`) and diagram/chartroom renderers. What, concretely, should fankeel build or borrow, where does it plug in, and in what order?

## Options

- **A. Borrow into the board/diagram stack** — take named practices (layout, tokens, component vocabulary, "scale" explanations) from the sources into `lib/board*.js` / `lib/diagram/` / chartroom so that a board can render an architecture diagram; the design gate shows that board.
- **B. A new architecture-diagram artifact at the design gate** — a separate page type (not the board) drawn at design, e.g. a layered/system diagram page styled from the sources, linked from the gate's option one.
- **C. Install alongside, don't absorb** — keep the sources as external skills the mockup/design agent loads by name (as the 2026-11-13 judgement chose for modern-web-guidance), and only add a thin prompt rule telling design to draw an architecture picture.
- **D. Mixed** — name which piece of each source goes where (some into board/diagram, some loaded as a skill, some ignored), with a build order.
- **E. None worth taking** — the sources do not serve architecture explanation; say what would.

## Background

- An earlier judgement already looked at two of these: `docs/90-agent/judgements/2026-11-13-video-five-repos.md`. `seen.js` printed:
  - `meta/astryx` — first and last seen 2026-11-13 at 55e6666. Conclusion then: borrow a named small trick, don't adopt the product.
  - `GoogleChrome/modern-web-guidance` — first and last seen 2026-11-13 at 4dd9683. Conclusion then: install it "alongside" as an outside knowledge base; consult it while planning; don't copy it in.
  - `designed-to-scale.vercel.app` — not seen before.
  Read that judgement first, then read **only what changed** in the two repos since those SHAs (compare 55e6666...749abef and 4dd9683...2b4aa13 on GitHub), plus anything the earlier judgement skipped that bears on *diagrams / explaining architecture*. Do not re-derive the 11-13 conclusions; say whether this new purpose overturns them.
- The user's long-term direction (memory): fankeel grows into a whole suite — when a judgement says "leave it to an outside tool", raise that explicitly as a trade-off rather than a default.
- The user's design preference (memory): design follows the product, research comparable apps, no fixed recipe; draw the direction first, then ask; design starts from users (who, user stories, acceptance, scale).
- `why.js board mockup design-gate` rows: the design stage's direction sketch rules live at `skills/fankeel-design/direction.md:162` (rule modules `rules/app.md`, `rules/landing.md`, `rules/saas.md` with `## Draw` sections); the station dashboard design is archived at `docs/99-archive/2026-10-16-station-dashboard-design*`.
- fankeel already has drawing machinery: `scripts/board.js` (`check` a task's `.board`), `lib/board.js`, `lib/board-edit.js`, `lib/board-look.js`, `lib/diagram/` (flip, labels, loops, measure …), `lib/chartroom/` (README; the judge's own summary can carry a chartroom fence that `judge.js record` draws as a picture). Find out what a board is today, what it can draw (does it already do boxes-and-arrows / layered architecture?), and where the gap is.

## Paths to read

Plugin source is `F:\ymlab\fankeel-dist` (read-only for this question):
- `lib/board.js`, `lib/board-edit.js`, `lib/board-look.js`, `scripts/board.js`
- `lib/diagram/` (all), `lib/chartroom/README.md`
- `skills/fankeel-design/SKILL.md`, `skills/fankeel-design/direction.md`, the design rules modules it names
- `agents/fankeel-mockup.md`
- grep for where a board is produced or shown at a gate (`.board`, `board.js check`) across `skills/` and `scripts/`

Project `F:\ymlab\fankeel`:
- `docs/90-agent/judgements/2026-11-13-video-five-repos.md`

Outside (fetch):
- https://designed-to-scale.vercel.app/ — what it is, who made it, how it explains architecture visually (layout, notation, interaction, progressive disclosure), whether its source is public and under what licence.
- https://github.com/meta/astryx — README, agent-facing docs/skills, any diagram/flow/canvas components, licence; diff since 55e6666.
- https://github.com/GoogleChrome/modern-web-guidance — skill structure, any guidance on diagrams/SVG/canvas/visualisation/accessibility of figures; diff since 4dd9683.

## Open-ended: how to widen the candidates

This is open-ended. Before converging: swap the nouns for verbs (not "a diagram" but e.g. *showing what calls what*, *showing what changes when*, *letting the user point at a box and object*), then add one or two candidates from another field, naming the practice borrowed (e.g. C4 model's zoom levels from software architecture docs, a cartographer's legend-and-scale, an exploded-view assembly drawing from mechanical engineering). Borrow a practice, not a role-play. Still converge to a single `pick:`.

## What counts as an answer

- One `pick:` among A–E (or a named variant), with the concrete pieces: for each source, what is taken (named file/practice), where it lands in fankeel (path), and what is left out and why.
- Where the board/diagram stack already covers something, say so with path:line instead of proposing it again.
- A build order of at most five steps, each small enough to be one fankeel task, each with a check that could fail.
- Licence and maintenance risk of anything copied in.
- Whether the 2026-11-13 conclusions stand for this new purpose.
- `ask human:` only if a decision genuinely belongs to the user (e.g. whether the architecture picture is a board or a separate page); otherwise `nothing`.

## Answer shape

The usual seven fields, `ask human:` last, then `## 白話` (≤600 characters, Traditional Chinese), then `## Summary` of any length. The Summary should include one chartroom fence drawing the proposed flow (design stage → architecture picture → gate) so the record page shows it.

## Answer

pick: D（混合，以板子為唯一載體）— 不另做圖頁、不裝外部技能；把三個來源和 C4 的「做法」寫成畫圖規矩與檢查，補進既有的 `.board`，讓它成為沒有畫面的設計在關卡上必交的那張架構圖。順序：(1) 畫法頁＋設計技能改必交 (2) `board.js check` 加架構警告並放行無尺寸的 frame (3)「新增／修改／移除」記號與清單 (4) 多張圖照步驟排 (5) 試用三次關卡後再決定要不要做會動的播放。
why: 板子已經能畫：設計技能已規定任務的架構圖就是 `.board`（F:/ymlab/fankeel-dist/skills/fankeel-design/SKILL.md:269-277），關卡頁已有可編輯的板子窗格，標記會回到 agent（scripts/station.js:1091-1097、hooks/resume.js:130）；另做圖頁等於重做這些。
  缺的是規矩不是引擎：沒有畫面的工作「什麼都不畫」（SKILL.md:171），沒有一步要求板子，選項一只指向 mockup（SKILL.md:183），自審清單沒有板子項（SKILL.md:297-303），也沒有架構圖的畫法。
  實測補正讀者摘要：讀者說板子「不寫座標就能畫框中框」，但沒有 w、h 的 frame 在 `board.js check` 是 error（lib/chartroom/core/validate.js:24-25）；給任意 w、h 就零問題。畫出來的 SVG 也沒有 role="img" 與 title。
  三個來源沒有可搬的畫圖程式：designed-to-scale 沒有公開原始碼也沒有授權，只能借做法；astryx（MIT）與 modern-web-guidance（Apache-2.0）完全沒有架構圖內容。
  2026-11-13 的兩個結論不變；10-19／10-26／10-27「不做常駐 architecture.board」也不動，因為這張圖是任務自己的板子。
would flip if: 使用者要的是課程網站那種會動、按鍵逐步播放的畫面，而且要先做 → 改成另做一種站台頁（選項 B 的方向），並先畫設計稿再問。
  試用三次沒有畫面的設計關卡後，板子上沒有任何標記或編輯 → 退回只留畫法、不強制（接近選項 C）。
unread: designed-to-scale 沒有在瀏覽器裡執行（動畫與等角圖的實際觀感沒看到，結論來自原始碼字串）；製圖學兩個網頁回 403 沒讀到；astryx 的 commit 數、字型與圖示授權全文；modern-web-guidance 新增與刪除檔的檔名；rules/saas.md 與 rules/mobile-web.md 內文未逐行；docs/99-archive/2026-10-16-station-dashboard-design* 與 .fankeel/map.md 只 grep；lib/chartroom/geometry/layout.js 未讀完（frame 自動調大小是由一次實測推得）；scripts/judge.js record 沒有實跑。
delegated: docs/90-agent/judgements/2026-11-13-video-five-repos.md、2026-10-27-gitdiagram-vs-design.md、.fankeel/profile.json（sonnet）；lib/board.js、lib/board-edit.js、lib/board-look.js、scripts/board.js、lib/chartroom/core/fields.js、hooks/resume.js（sonnet）；lib/diagram/ 六個檔與 tests/diagram-*.test.js 檔名（sonnet）；lib/chartroom/README.md、core/format.js、lib/judgepage.js（sonnet）；skills/fankeel-design/SKILL.md（sonnet）；skills/fankeel-design/direction.md、rules/*.md、lib/designtraits.js、tests/design-rules*.test.js、tests/design-direction.test.js（sonnet）；agents/fankeel-mockup.md（sonnet）；skills、scripts、agents、hooks、lib 的 grep、scripts/station.js、lib/gatepage.js、.fankeel/map.md、docs/99-archive 兩份設計（sonnet）；meta/astryx@749abef 的 tarball 與 diff（sonnet）；GoogleChrome/modern-web-guidance@2b4aa13 的 tarball 與 diff（sonnet）；designed-to-scale 的 home.html、sitemap.xml、JS、CSS（內容 opus、技術 sonnet）；外部做法十一個網頁，寫成 F:/ymlab/fankeel/.fankeel/build/research/2026-11-25-architecture-diagrams.md（researcher，sonnet）。
checklist: 1 11-13 判決：answered。2 先前的板子與架構圖決定：answered（10-19、10-26、10-27）。3 board.js 與 scripts/board.js：answered。4 board-edit 與 board-look：answered。5 lib/diagram：answered。6 chartroom 格式與 fence：answered（我的 fence 以 checkBoard 實測 ok、零問題）。7 設計技能：answered。8 direction.md 與 rules：answered。9 mockup agent：answered。10 板子在哪產生、哪裡顯示：answered（關卡頁窗格另由我對程式碼確認）。11 astryx 差異與授權：answered（commit 數沒拿到）。12 astryx 圖表相關內容：answered（沒有）。13 modern-web-guidance 差異、授權、結構：answered。14 modern-web-guidance 圖形指引：answered（沒有圖表指引，只有 SVG 無障礙三條）。15 designed-to-scale 內容：answered（未執行）。16 designed-to-scale 技術：answered。17 外部做法：C4、Structurizr、tldraw answered；製圖學 not answered（403）。18 judge.js record 的檢查：部分，未派讀者，我自己看了 lib/askhuman.js:90-120 與 lib/judgepage.js:14、:271-275。19 station dashboard 設計封存與 map：answered（沒有圖的詞彙可沿用）。cold read：未派，因為 ask human 是 nothing。
ask human: nothing

## 白話

建議不另外做新的圖頁，直接把 fankeel 已經有的那塊「板子」補成設計關卡上給你核可的架構圖。
這像家裡已經有白板：缺的不是白板，是「動工前一定先畫一張」的規矩，和怎麼畫才看得懂的畫法。
三個來源都沒有可以直接搬的畫圖程式。課程網站沒有公開原始碼也沒有授權；Meta 和 Chrome 那兩套完全沒有談架構圖。
所以只借做法。從課程網站借「同一個系統一步一步長大，每一步列出改了什麼」；從軟體界常用的架構圖畫法（叫 C4）借「標題寫範圍、每條箭頭寫字、附圖例」。
順序是四步。第一步寫畫圖規矩，並要求沒有畫面的設計也交一張板子。第二步讓檢查程式抓出沒寫字的箭頭。第三步加上「新增、修改、移除」記號。第四步讓多張圖照步驟排好。
會自己動的逐步播放先不做。等你在三次真的關卡上用過靜態板子，再決定要不要做。

## Summary

### 一、fankeel 現在已經有什麼

以下路徑都在 F:/ymlab/fankeel-dist 底下。

- 設計技能已經寫明「任務的圖就是 `.board`」：架構、流程、相依圖放在 `.fankeel/build/task-<started>/<name>.board`，跑 `scripts/board.js check` 到 exit 0，每個節點用 `icon` 標七種類別之一；時序圖與甘特圖仍用 Mermaid（skills/fankeel-design/SKILL.md:269-277，我開檔核對相符）。
- 板子的格式是一行一筆 JSON，四種紀錄 view／node／edge／stroke（lib/chartroom/README.md:18-39，核對相符）。能畫的東西：21 種形狀含 `frame`（框，可巢狀，lib/chartroom/geometry/layout.js:251-256 核對相符）、`lane`（泳道）、`detail`（一個方塊點進另一張 view，等於由遠到近）、邊可帶 `label`、`dash`、`arrow`。
- 七種類別與圖例句子已存在：步驟、關卡、介面、服務、儲存、佇列、外部（lib/board-look.js:14-22，核對相符）。另有一組「變動熱度」五級色階，但只給週報的架構圖用（lib/board-look.js:34-46）。
- lib/diagram/ 沒有排版引擎，是包在 Chartroom 外面的補丁：flip（右到左、下到上）、labels（邊上文字避開方塊）、loops（回頭邊畫虛線）、measure、wrap、verify（六種幾何警告）。唯一呼叫者是 lib/board.js。
- 使用者已經能「指著一個方塊說不」：站台關卡頁有板子窗格（scripts/station.js:1091-1097、lib/station.js:1378，我對程式碼確認；讀者原本只引設計文件），可編輯、可標記（lib/board-edit.js:84-93 核對相符），標記在下一回合由 hooks/resume.js:130 交給 agent。
- 判決頁會把摘要裡的 chartroom fence 畫成圖（lib/judgepage.js:271-275 核對相符）。

### 二、缺口在哪（含我實測的結果）

1. 沒有規矩要求畫。設計技能寫「不放東西到畫面上的工作什麼都不畫」（SKILL.md:171），mockup 的路徑才會上 `spec:` 行與選項一（SKILL.md:183），第 8 步自審七項沒有板子（SKILL.md:297-303）。沒有畫面的任務，使用者核可的是文字。
2. 沒有架構圖的畫法。SKILL.md:269-277 只講格式與類別，沒有「標題寫什麼、箭頭要不要寫字、一張放幾個方塊」。
3. 框的尺寸。我用 lib/board.js 的 checkBoard 實跑兩個樣本：三層 frame 不寫 w、h，得到四個 error「frame 必須有 w 與 h」（lib/chartroom/core/validate.js:24-25）；每個 frame 隨便給 w:10、h:10，結果 ok、零問題、零警告，表示排版會自己把框撐到包住子節點（這句是由這一次實測推得，我沒有讀完 layout.js，也沒有看到畫出來的圖）。所以 README.md:23「Leave out x/y/w/h」與 SKILL.md:272「no coordinates」對 frame 不成立。這是讀者摘要與實際不符的一處：讀者說「已經能畫框中框」，畫得出來沒錯，但過不了檢查。
4. 沒有「這次改了什麼」的記號。關卡上使用者核可的是一次改動，不是整個架構，這是最該補的一項。
5. 沒有步驟順序。多張 view 只能靠 `detail` 點進去，不能排成第一步、第二步。
6. SVG 沒有 role="img" 與 title。我實跑 renderBoard，三項檢查只有 `detail` 徽章帶 aria-label（lib/chartroom/geometry/shapes.js:264）。
7. 檢查程式不認得架構圖的毛病：沒寫字的箭頭、沒有標題、一張圖塞太多方塊，今天都不會被指出來。

### 三、三個來源各拿什麼、放哪裡、不拿什麼

| 來源 | 它是什麼 | 拿什麼（做法，不是程式） | 落在哪 | 不拿什麼與原因 |
|---|---|---|---|---|
| designed-to-scale.vercel.app | Dilum Sanjaya 做的互動式系統設計課程（home.html:8 的 author 核對相符），9 個單元 40 堂課；Vite 打包的原生 JS，手刻 inline SVG，沒有用任何圖形函式庫 | (a) 同一個系統一步步長大，每步有「What changed」清單（＋新增、－移除、～改變）(b)「A good HLD fits on one page. If a box needs a paragraph to explain, that paragraph belongs to the LLD of that box.」（index.js:478 核對相符）(c) 同一系統兩種遠近 (d) 每堂課自己的圖例 (e) 理由寫在圖旁邊 | 畫法頁第 4、5、7、8 條；第 3、4 步的 `change` 與 `step` | 等角投影的美術、自製動畫引擎、JetBrains Mono 與米色配色、課程文字：沒有授權聲明，GitHub 找不到原始碼，source map 回 403，一律不抄 |
| meta/astryx @749abef | Meta 的設計系統；自 55e6666 以來 5,591 個檔有變動 | 兩句版面規則：靠近表示有關係（DR1）、分組越大間距越大（DR2）（docs/design/spatial-hierarchy.md:30-33 核對相符）；狀態不能只靠顏色；每條規則寫明由誰驗證的紀錄格式 | 畫法頁第 6 條；第 3 步的記號要有符號不只有顏色 | 元件、圖表套件（packages/charts 是資料圖表，不是架構圖）、CLI、外掛：與這個用途無關，且十二天內變動極大 |
| GoogleChrome/modern-web-guidance @2b4aa13 | 瀏覽器廠商維護的約 250 篇網頁指引；自 4dd9683 以來只有兩個版本號提交、77 個檔 | 三條事實：非裝飾的 SVG 要 role="img" 並有文字說明（guides/accessibility/accessibility.md:375-377 核對相符）；複雜圖旁要有文字替代；展開收合用原生 details 不用 script | 第 3 步的 SVG 根節點；第 4 步的 details | 整套技能：沒有任何圖表或架構圖指引；它的 CLI 要連網，還強制每次回覆加一節「### Modern Web Guidance」，會撞 fankeel 的固定回傳格式 |

### 四、把名詞換成動詞、再向別的領域借

- 「指出誰呼叫誰」：帶字的箭頭，板子已能畫，缺的是「一定要寫」的規矩。
- 「指出這次改了什麼」：缺，第 3 步。
- 「讓使用者指著一個方塊說不」：已有，關卡頁的標記。
- 「由遠到近看」：已有 `detail`，缺「最多兩層」的規矩。
- 「看它怎麼一步步長大」：缺，第 4 步。
- 軟體架構文件的 C4 畫法（研究員開了 c4model.com/diagrams/notation）：每張圖的標題寫明哪一種圖與範圍；有圖例；每條線單向、寫具體動詞而不是「使用」；通常兩層遠近就夠。
- Structurizr 的「一個模型、多個視圖」：對應到一個 `.board` 檔多張 view。
- 機械的爆炸圖：零件編號、拉開後相對位置不變。用在第 4 步：各步驟的圖保持同樣的方塊名稱與左右順序。來源只有維基百科，當輔助。
- 製圖學的圖例與比例尺：兩個網頁都回 403，沒有讀到，只當比喻，不當證據。

收斂成畫法頁的八條（新檔 skills/fankeel-design/architecture.md）：
1. 標題寫「哪一種圖＋範圍」。
2. 每條箭頭一個方向，寫上傳了什麼或做了什麼。
3. 每個方塊有類別，圖例跟著圖。
4. 一張圖一頁看完：一張 view 最多約 12 個方塊；一個方塊要一段話才講得清，就給它 `detail`。
5. 最多兩層遠近。
6. 用 frame 分層分組，不手排座標。
7. 標出這次新增、修改、移除了什麼。
8. 理由寫在圖旁邊：design.md 的那一節緊接著板子。

### 五、五個選項怎麼看

- A（借進板子堆疊）：方向對，但前提「讓板子能畫架構圖」已經成立；要補的是規矩、檢查與兩個小欄位，所以併入 D。
- B（另做一種架構圖頁）：不選。會重做關卡頁的板子窗格、編輯與標記回傳；也撞 10-26 的決定「Chartroom 只畫任務板」。走 mockup agent 也不通：它要 `## Use`、專案樣式表、data-block 與 render review（agents/fankeel-mockup.md:77-104）。
- C（裝在旁邊＋一條薄規矩）：不選。兩個外部技能沒有架構圖內容，裝了也查不到東西。「薄規矩」這一半是對的，就是第 1 步。
- E（都不值得拿）：對 astryx 與 modern-web-guidance 成立，對 designed-to-scale 不成立。

### 六、建置順序（每步一個 fankeel 任務，各有會失敗的檢查）

1. 畫法頁與設計技能。新增 skills/fankeel-design/architecture.md；改 SKILL.md 第 6 步：沒有畫面、而且改到「誰呼叫誰」的設計，板子必交，輸出區塊多一行 `board:`，選項一的說明指向關卡頁的板子；第 8 步自審加板子一項；更正 frame 要帶 w、h 的說法。不放進 rules/：tests/design-rules.test.js:11 的 MODULES 清單在 :16 與目錄比對，多一個檔就紅（讀者寫 :10，實際是 :11），而且 rules/ 只由 lib/designtraits.js 為 mockup 載入。檢查：新測試掃描這兩個檔的句子，拿掉「必交」那句就失敗。
2. 檢查程式。`scripts/board.js check --architecture`，落在 lib/board.js 的 checkBoard：`edge-no-label`、`view-no-title`、`view-crowded`、`no-category` 四種警告；另外在 fankeel 這一層替有子節點的 frame 補上尺寸，不改 vendored 的 validate.js。檢查：我這次的三層樣本今天得到四個 bad-field，改完要零問題；沒寫字的箭頭要出警告；沒加旗標的流程板維持 ok。
3. 改了什麼。node 與 edge 新增 `change: new|changed|removed`（仿 view 的 `flip`，是 fankeel 層的鍵）；lib/board-look.js 畫 ＋、～、－ 記號加外框，圖例多三格；renderViews 多回一份清單，關卡頁印在圖下；SVG 根加 role="img" 與 title。檢查：測試斷言記號、圖例、清單與 role；不合法的值是 error。
4. 步驟。view 新增 `step: <n>`；renderViews 照順序回傳；關卡頁與判決頁用原生 details，一步一格，標「第 n 步／共 m 步」，不新增 script。檢查：三張 view 寫成 2、1、3，回來是 1、2、3；輸出沒有多出 script。
5. 試用。在三次真的、沒有畫面的設計關卡上用，數 `<name>.changes.jsonl` 裡的標記與編輯；是零就把「必交」改回「可交」。會動的播放器在這之後才另開設計任務，而且先畫設計稿再問。

### 七、授權與維護風險

- designed-to-scale：沒有授權就是保留所有權利。只借做法並用自己的話寫；判決檔留下引文當證據。網站是單一部署，可能消失，但 fankeel 執行時不依賴它。
- astryx：MIT，Meta 2026。只重述兩句規則的意思；若逐字引用，照 lib/board-look.js:10 的做法記進 NOTICE.md。變動太快，不依賴任何版本。
- modern-web-guidance：倉庫 Apache-2.0，11-13 判決記載指引內文是 CC-BY 4.0。三條事實本身是 WCAG 條文，用自己的話寫並標來源。
- C4：做法用自己的話寫並附連結；它的授權這次沒有讀者查。
- Chartroom 是 vendored 的。第 2、3、4 步都在 lib/board.js 與 lib/board-look.js 這一層做，不動 lib/chartroom/，避免和上游分岔。

### 八、先前的結論還成立嗎

- 2026-11-13 對 astryx「借具名的小招、不採用成品」：成立，這次只多借兩句版面規則。
- 2026-11-13 對 modern-web-guidance「裝在旁邊、不抄進來」：成立。另外回報：那次說的安裝與「排計畫時代查」沒有做，lib、skills、agents、scripts 裡找不到這個名字，專案設定只有 `design.mockup`，也沒有對應的 TODO。
- 10-19、10-26、10-27「不做常駐的 architecture.board」（2026-10-27-gitdiagram-vs-design.md:67、:117 核對相符）：不動。這次的圖是任務的板子，只在有設計要給人看時出現。

### 九、「整套自有」的取捨

這次沒有把畫圖交給外部工具，引擎已經在 fankeel 裡。唯一留在外面的是 modern-web-guidance。整套收進來的代價是：維護約 250 篇由廠商持續重產的指引、一支要連網的 CLI、一節強制的回覆段落。只拿三條事實的代價是一個測試。時序圖與甘特圖仍用 Mermaid，是既有決定，這次不動。

### 十、沒能確認的事

- 關卡頁在「沒有 mockup、只有板子」時，選項一實際顯示什麼，沒有開站台看。
- scripts/design-lint.js 目前檢查什麼不清楚（grep 不到 board 與 architectural），所以第 1 步的檢查寫成掃描測試。
- 研究員沒找到課程網站的作者；兩個讀者從 meta 標籤找到了，以讀者為準。
- 讀者是 13 個，不是清單的 19 行：這台機器的殼層會把超過約八千字元的指令截斷，所以相關的行合併給同一個讀者。

### 十一、提議的流程（這張圖本身就是一塊板子，checkBoard 實測 ok、零問題）

```chartroom
{"chartroom":1,"title":"Design stage to gate","root":"main"}
{"view":"main","title":"Flow: design stage to gate (proposed)","dir":"LR"}
{"node":"ask","in":"main","lane":"Design stage","label":"Steps 1-5: who, approach, criterion","icon":"fk:step"}
{"node":"rule","in":"main","lane":"Design stage","label":"architecture.md: how to draw","icon":"fk:store"}
{"node":"board","in":"main","lane":"Design stage","label":"Task .board: boxes, labelled arrows, layers, change marks","icon":"fk:store"}
{"node":"check","in":"main","lane":"Design stage","label":"board.js check","icon":"fk:step"}
{"node":"page","in":"main","lane":"Design gate","label":"Station gate page: board and What changed list","icon":"fk:ui"}
{"node":"user","in":"main","lane":"Design gate","label":"User approves, or marks one box","icon":"fk:gate"}
{"node":"build","in":"main","lane":"Design gate","label":"Build","icon":"fk:step"}
{"edge":"e1","in":"main","from":"ask","to":"board","label":"agreed approach"}
{"edge":"e2","in":"main","from":"rule","to":"board","label":"drawing rules"}
{"edge":"e3","in":"main","from":"board","to":"check","label":"after every write"}
{"edge":"e4","in":"main","from":"check","to":"page","label":"exit 0"}
{"edge":"e5","in":"main","from":"page","to":"user","label":"one picture"}
{"edge":"e6","in":"main","from":"user","to":"board","label":"mark or edit","dash":true}
{"edge":"e7","in":"main","from":"user","to":"build","label":"OK"}
```

### 相關檔案

- F:/ymlab/fankeel/.fankeel/build/ask/112-workflow-result.json（十三個讀者的原始回覆）
- F:/ymlab/fankeel/.fankeel/build/research/2026-11-25-architecture-diagrams.md（外部做法的來源表）
- F:/ymlab/fankeel/.fankeel/build/task-20261125T045906/context.md（我記了三條後續階段會用到的事實）
- F:/ymlab/fankeel/.fankeel/build/task-20261125T045906/scratch/（讀者下載的 astryx、modern-web-guidance、designed-to-scale 原始檔，未執行任何內容）
- F:/ymlab/fankeel-dist/skills/fankeel-design/SKILL.md
- F:/ymlab/fankeel-dist/lib/board.js、lib/board-look.js、lib/board-edit.js、scripts/board.js
- F:/ymlab/fankeel-dist/lib/chartroom/core/validate.js、lib/chartroom/README.md
- F:/ymlab/fankeel-dist/scripts/station.js、hooks/resume.js、tests/design-rules.test.js
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-13-video-five-repos.md、2026-10-27-gitdiagram-vs-design.md
