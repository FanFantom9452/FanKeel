---
judged: 2026-11-08T23:36:14.388Z
model: fable
agent: fankeel-judge
task: "判斷：@janm_ux 三個 Claude 設計 skill 對 fankeel 有沒有用"
session: c472c2a7-f73e-46e4-a800-2b6d353dfb42
stage: survey
human: no
sources: tiktok.com/@janm_ux/video/7702490324710542614
---

# 判斷：@janm_ux 影片的三個 Claude 設計 skill，對 fankeel 有沒有用

## Question

# 判斷：@janm_ux 影片的三個 Claude 設計 skill，對 fankeel 有沒有用

## 問題

使用者貼了一支 TikTok（https://vt.tiktok.com/ZSpN3Uqeb/ ，解析為
https://www.tiktok.com/@janm_ux/video/7702490324710542614），要「分析看看有沒有用」。
對 fankeel 這個 plugin 與使用它的這位開發者而言，這三個 skill 該怎麼處理？

## 選項

- A. 什麼都不做：三個都與 fankeel 無關，或已被現有能力涵蓋。
- B. 只借做法：不安裝，把某個 skill 的具體內容（點名哪一段）併入 fankeel 既有的 agent 或 skill。
- C. 安裝其中幾個當使用者自己的工具，fankeel 不動。
- D. 把其中幾個接進 fankeel 的流程（例如列進 design.skill 或由 render reviewer 載入）。

可以組合，例如「handoff 走 B、其餘 A」，但必須收斂成一個 `pick:`，並逐一交代三個 skill。

## 背景（已查證，判官無法上網，請以此為準）

影片：23 秒，無字幕、無自動字幕，只取得說明文字，**畫面與旁白沒有看過**。作者 @janm_ux，
4.5 萬播放，說明文字全文：「3 Claude Skills for UX/UI Designers 1. /figma-use-motion:
animate your Figma designs with manual keyframes 2. /design-handoff for a component spec
sheet with layout, tokens, and more 3. /design-critique to get feedback on usability,
hierarchy, and consistency」。作者簡介帶有推廣碼（HIGGS-6T6GK），屬於內容行銷帳號。

以下三份是從官方 repo 的 raw SKILL.md 讀到的：

1. `figma-use-motion`（figma/mcp-server-guide）：`use_figma` MCP 工具的動畫補充，操作
   Figma 節點的 manual keyframes、animation styles、easing、timeline。必須搭配 `figma-use`，
   且 motion API 有使用者層級的開關，沒開就回 `is not a supported API`。對象是 Figma 檔案裡的
   節點，不是網頁或程式碼。
2. `design-handoff`（anthropics/knowledge-work-plugins 的 design plugin）：從 Figma 連結
   或文字描述產出交付規格。全文是一份檢查清單與輸出範本，沒有腳本。列出的項目：measurements、
   design tokens、breakpoints、variants 與 states；click/hover/transition；字數上限、截斷、
   empty/loading/error；edge cases（最少/最多內容、長字串、慢網路、缺資料）；focus order、
   ARIA、鍵盤、screen reader。原則：Don't assume、用 token 不用數值、列出所有狀態
   （default/hover/active/disabled/loading/error/empty）、寫出原因。
3. `design-critique`（同上 plugin）：對 Figma 連結、截圖或描述做結構化評論。全文同樣是清單與
   範本：first impression、usability（表格含 Critical/Moderate/Minor）、visual hierarchy、
   consistency、accessibility（對比、觸控目標、可讀性），給建議時要具體、說原因、提替代方案、
   肯定做得好的、依階段調整。沒有腳本，也不實際量測。

## 要讀的地方（都在 F:\ymlab\fankeel，外加已裝的 plugin）

- `agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`：design 站畫頁面與 render 審查
  實際檢查什麼。
- `skills/fankeel-design/`（含設計指南）：design 站對 mockup 的要求，有沒有狀態或無障礙的清單。
- `skills/fankeel-build/` 與前端任務相關段落：實作前交給 implementer 的規格長什麼樣。
- profile 的 `design.skill`（`node F:/ymlab/fankeel-dist/scripts/task.js profile show`）：
  設計 skill 的接入點；其說明寫「可多選」，目前未設定。
- 已安裝的 `impeccable:impeccable`（critique、audit、polish）與 `taste-skill:design-taste-frontend`，
  位置在 `C:\Users\user\.claude\plugins` 底下：是否已涵蓋 design-critique。
- `docs/90-agent/todo/` 與 `docs/judgements/` 或 docs.json 宣告的 judgements bucket：有沒有已記錄的
  相同題目，尤其 `.fankeel/build/ask/1-uxerflow-ux-brief.md` 那類設計影片的判斷。
- 專案有沒有用 Figma：搜 repo 的 `figma`。

## 怎樣算回答

- 三個 skill 各有一句處置，並附上 fankeel 現況的 path:line 作為依據。
- 若選 B 或 D，具體指出要加進哪個檔、加哪幾項，而且那幾項現在確實沒有；已經有的不算收穫。
- 「有沒有用」要以 fankeel 實際的工作流判定，不以影片的宣傳或播放數判定。
- 說明影片本身未看畫面這個限制會不會改變結論。

## 答案的形式

依判官固定的七個欄位，`ask human:` 放最後，接 `## 白話`（600 字內，繁體中文），再接 `## Summary`。
全部以繁體中文作答，程式碼與路徑保持原文。

## Answer

pick: A — 三個都不動：figma-use-motion 無 Figma 可用；design-handoff 的清單項目 fankeel 設計規則已全有且由 render reviewer 實拍驗證；design-critique 是已裝 `/impeccable critique` 的弱化版，且 2026-11-04 判決已定其為手動工具
why: 機器與 repo 都沒有 Figma（`C:\Users\user\.claude.json`、settings.json 無 figma MCP，repo 的 figma 只在評外部工具的判決裡），fankeel 的設計產物是 HTML mockup（skills/fankeel-design/SKILL.md:93）。
design-handoff 每一項已在規則且更強：七態 rules/operate.md:22、token 不用 hex design-guide.md:78、對比/觸控/ARIA rules/a11y.md:15,21,25、極端資料 rules/data-extremes.md:13-33、empty/loading/error 兄弟區塊 agents/fankeel-mockup.md:73-76，並由 render reviewer 逐 block 逐 state 實拍（agents/fankeel-render-reviewer.md:78-87）；改成文字 spec sheet 是退步。
design-critique 無腳本不量測；已裝 impeccable critique 有 Nielsen 十項表（reference/critique.md:113-121）、P0-P3、live detector，2026-11-04-design-skills-survey.md:73 已定「手動 /impeccable critique|audit，不進 design.skill」。
D 無接點：design.skill 是封閉清單、只在 mockup 畫圖前載入（lib/profile.js:303-308），render reviewer 沒有 Skill 工具。
未看影片不改結論：判斷依三份 SKILL.md 原文與 fankeel 檔案比對，影片只能示範用法。
would flip if: 使用者另有 Figma 檔案並裝 Figma MCP → figma-use-motion 走 C（個人工具，fankeel 不動）；implementer 改由無法開 HTML 的人接手 → design-handoff 走 B，把其清單併進 skills/fankeel-design/SKILL.md:278-290 的 design.md 輸出區塊。
unread: 影片畫面與旁白（判官無法上網，依 brief 說明文字）；skills/fankeel-design/catalog/include.json、exclude.json 後半；impeccable critique.md/audit.md 與 taste SKILL.md 全文（只讀 grep 命中段）；lib/stages.js 注入 mockup 規則處；context.md 未寫入（hook 拒絕 judge 執行 context.js）。
delegated: agents/fankeel-mockup.md、agents/fankeel-render-reviewer.md（sonnet）；skills/fankeel-design/ 全目錄 9 檔（sonnet）；skills/fankeel-build/SKILL.md（sonnet）；`task.js profile show`、lib/profile.js、skills/fankeel-design/SKILL.md:117-124、.fankeel/docs.json（sonnet）；C:\Users\user\.claude\plugins\cache\impeccable\...\reference\{critique,audit,polish}.md、taste-skill\...\SKILL.md、settings.json、.claude.json（sonnet）；.fankeel/build/ask/1-uxerflow-ux-brief.md、docs/90-agent/judgements/、docs/90-agent/todo/、repo grep figma、.fankeel/map.md、README.md（sonnet）
checklist: 1 mockup agent 要求與 skill 載入 — 已答；2 render reviewer 檢查什麼 — 已答；3 design 站狀態/無障礙/交付清單 — 已答；4 build 交給 implementer 的規格 — 已答；5 profile design.skill 現值與接點 — 已答；6 impeccable/taste-skill 是否涵蓋 critique — 已答；7 既有判決與 todo 有無同題 — 已答（uxerflow 只有 brief 無答案；2026-11-04 判決直接相關）；8 repo 有無 Figma — 已答（無）
ask human: nothing

## 白話

結論：三個 skill 都不用裝、也不用併進 fankeel。
第一個是 Figma 動畫工具，像買了一支特定廠牌的充電線，可是你家沒有那個牌子的手機——這台電腦和這個專案都沒有接 Figma，fankeel 畫設計稿用的是 HTML 網頁，不是 Figma 檔。
第二個「交付規格清單」列的項目（七種按鈕狀態、用色票不用色碼、對比度、觸控大小、超長字串、空白／載入／錯誤畫面）fankeel 的設計規則本來就有，而且不是寫在紙上，是真的畫在設計稿裡再拍照比對；再加一張文字清單只是重抄。
第三個「設計評論」沒有腳本、不量測；你已裝的 impeccable critique 有十項可用性評分表和實頁偵測，是它的加強版，上次判決也已決定當手動指令用。
沒看到影片畫面不影響結論，因為比對的是 skill 原文,不是影片示範。

## Summary

### 各 reader 的發現

**Reader 1 — agents/fankeel-mockup.md、agents/fankeel-render-reviewer.md（sonnet）**
- mockup agent 只強制資料區塊畫 `data-state="empty"|"loading"|"error"` 三個兄弟（fankeel-mockup.md:73-76），hover/active/disabled 不在這一頁；token 規則不在 agent 頁而在 design-guide 與 design-lint.js（:141-144）；極端資料 `data-long`/`data-rows` 加 `?state=extreme`（:68-72）；手機框只在 prompt 要求時畫（:109-117）。
- design skill 載入：讀 `skills/fankeel-design/design-guide.md` 先（:18），再用 Skill 工具載 prompt 點名的每個 skill（:23-24），「prompt 沒點名就不自己挑」（:24-28）。
- render reviewer 輸出 data-block × role 矩陣，格值 match/adaptation/missing/contradicted/added（:78-79），依 state 拆列（:87）；disposition recapture/fix/ship（:93-99）；第二行 `quality: ship|polish|rework` 對 design-guide.md、exclude.json 的 `check: "review"` 項、lint 輸出判（:105-112），polish 最多 5 條。沒有 Critical/Moderate/Minor、沒有 usability/hierarchy/consistency 評論表；無障礙是 `--a11y` 腳本探針（:38）。
- 兩檔都沒有 figma、handoff、spec sheet、critique。

**Reader 2 — skills/fankeel-design/ 九檔（sonnet）**
- 狀態：rules/operate.md:22「七態 default, hover, focus, active, disabled, loading, error」；design-guide.md:100 loading/empty/error；data-extremes.md:33 五種空狀態。
- token：design-guide.md:78「semantic tokens in CSS variables… never raw hex」；operate.md:15-16 間距階；design-guide.md:89 圓角階。
- 無障礙：a11y.md:25 對比 4.5:1 / 3:1；:13-14 focus ring；:15 觸控 24/44px；:18-22 語意、label、aria-invalid/aria-describedby、aria-label；:35 鍵盤 tab walk；:39 控制項是否有名字。
- 邊界：data-extremes.md:13-33 長字串、CJK/RTL/emoji、null/NaN、0/1/many、時區；design-guide.md:50。「慢網路」只以 loading 骨架與失敗重試表達。
- 響應式：SKILL.md:134-141 預設桌面寬、宣告手機才畫手機框；design-guide.md:96 窄版 fallback；mobile-web.md 整模組；沒有命名的 breakpoint 表。
- 互動/動效：design-guide.md:105-115、rules/motion.md:13-33（`--motion` 才載入，SKILL.md:112）。
- design.skill 消費：SKILL.md:117-124，列六個候選名、「profile 值到不了子代理，由派出的 session 寫進 prompt」。
- 交付：沒有 spec sheet；mockup 頁是 gate 核准的對象（SKILL.md:36-37），路徑上 `spec:`（:143）；bounded 任務寫 `.fankeel/build/task-<started>/design.md`（:249-264），輸出區塊格式 :278-290。

**Reader 3 — skills/fankeel-build/SKILL.md（sonnet）**
- implementer brief 是通用的：plan 的 goal 與 spec line、Global Constraints、任務整節、消費任務的 Produces、固定 footer（:218-224）；沒有 data-block 名、token、狀態清單、a11y、breakpoint。
- 頁面任務派第二位 reviewer `fankeel:fankeel-render-reviewer`（:424-425），給 brief 路徑、`spec:` 上的 mockup 路徑、users.md、render.json（:426-428）；`ledger.js complete` 沒有 `disposition: ship` 就拒絕（:436-446）；reviewer 檢查「mockup 畫的每個 state 都要有實頁截圖」（:393）。
- 沒有 design→build 的獨立 spec sheet；只有 design.md 的檔案表（:174-179）。
- figma/critique/a11y/aria/contrast/keyboard 零命中；唯一 handoff（:264）是 stage agent 回傳的意思。

**Reader 4 — profile 與 design.skill 定義（sonnet）**
- `profile show`：`design.mockup opus (project)`；`design.skill (ask) (no source)`，說明「可多選（逗號分隔）；fankeel 指南一律載入」。
- lib/profile.js:31 封閉值清單：`taste-skill:taste-skill, taste-skill:soft-skill, taste-skill:minimalist-skill, frontend-design:frontend-design, ui-ux-pro-max:ui-ux-pro-max, impeccable:impeccable`；:303-308 `parseDesignSkill` 不在清單即錯誤；:745-753 `mockupClause` 把名單寫進 mockup 規則句。
- rules/*.md 的規則多標 `[impeccable]`，`source_of_truth` 指向 docs/90-agent/judgements/2026-11-04-design-skills-survey.md——fankeel 已把 impeccable 與 taste 的內容蒸餾進自己的指南。
- judgements bucket：.fankeel/docs.json:50 `docs/90-agent/judgements`。

**Reader 5 — 已裝 plugin（sonnet）**
- impeccable 4.8.1：critique.md:20 目標是檔案路徑或 URL；:48、:74-79 讀原始碼並以瀏覽器實拍、注入 detect.js；:52 整體評 hierarchy/IA/accessibility/states/copy/edge cases；:113-121 Nielsen 十項啟發式評分表（含 Consistency and Standards）；:154 P0-P3。audit.md:9 五維度 0-4 分，:14 對比 <4.5:1，:50 觸控 44×44。reference 裡 figma 零命中。
- taste-skill 2.5.1（`name: design-taste-frontend`）：SKILL.md:4-5、:10-11 是建 landing/公司站的「建構」skill，不是評論 rubric；有 a11y gate 檢查（:340-345）、token（:139）、hover/focus；無 disabled/loading。
- `design-handoff`、`design-critique`、`figma-use*`、knowledge-work-plugins：未安裝。
- Figma MCP：settings.json、.claude.json 無；.mcp.json 不存在。

**Reader 6 — 既有判決、todo、figma、map（sonnet）**
- `1-uxerflow-ux-brief.md` 只有 brief 沒有答案，題目是 UI 做法不是 skill。
- 2026-11-04-design-skills-survey.md:73 pick B：「design.skill 設 `interface-design, mobile-native`；impeccable 留作手動 `/impeccable critique|audit`，不進 design.skill；taste-skill 只給 landing 頁」；:75 說明 impeccable Setup 跑 Rust 二進位、Skill 載入會卡；:77 任何帶拉丁行高的 skill 會蓋掉 CJK 行高。
- todo：design-9.md:12 是 @ux_snacks 368 條 UI 守則在 tmp 未進版控；沒有同題 todo。
- repo grep figma：只在三份評外部工具的判決、vendored pele.js、evidence JSON；fankeel 自身程式零命中。
- README.md:3 專案定位：七站流程的 Claude Code plugin。

### 抽查結果

八處原文都與 reader 所述一致：fankeel-mockup.md:73-76（三態兄弟）、fankeel-render-reviewer.md:105-112（quality 三值、polish ≤5，無 Critical/Moderate/Minor）、rules/operate.md:22（七態）、rules/a11y.md:15,21,22,25（觸控、aria-invalid、aria-label、對比）、fankeel-build/SKILL.md:218-224（通用 brief）、lib/profile.js:303-308（封閉清單）、impeccable reference/critique.md:113-121（Nielsen 表）、2026-11-04-design-skills-survey.md:73-78（前判決原文）。無一處 reader 誤讀。

### 推到 pick 的路徑

1. **figma-use-motion → A。** 它操作 Figma 節點並依賴 `figma-use` 與使用者層級的 motion API 開關；這台機器無 Figma MCP、repo 無 Figma 檔或流程，fankeel 的設計產物是連結專案真實 CSS 的 HTML mockup（design SKILL.md:93、mockup.md:51-52）。動效規則 fankeel 已有 rules/motion.md。沒有可接的點，也沒有個人用途的證據。
2. **design-handoff → A。** 它的全部內容是一張清單加輸出範本。逐項對照：measurements/tokens（design-guide.md:78、operate.md:15-16）、variants 與 states（operate.md:22、mockup.md:73-76）、click/hover/transition（design-guide.md:111、motion.md）、字數上限與截斷、empty/loading/error、長字串、缺資料（data-extremes.md:13-33、:33）、focus order/ARIA/鍵盤/screen reader（a11y.md:13-25、:35、:39）——都在，且 fankeel 的做法更強：規則不是寫給人讀的清單，而是 mockup 必須畫出、render reviewer 逐 block 逐 state 實拍、`--a11y` 探針量測、build 沒有 `disposition: ship` 就不能 complete。剩下兩項（慢網路、每個決定寫原因）第一項已被 loading 骨架與失敗重試覆蓋，第二項 design.md 的 approach 句就是原因；都不構成「現在確實沒有」的收穫。implementer brief 雖通用（build SKILL.md:218-224），但 fankeel 的設計是靠 render review 的證據把關，不是靠 brief 裡的指示，補一張 prose 清單是重複。
3. **design-critique → A。** 它無腳本、不量測，只是評論範本。已裝的 impeccable critique 涵蓋 usability（Nielsen 十項表）、hierarchy、consistency、accessibility，加上 live detector 與 P0-P3 嚴重度，是其超集；fankeel 的 mockup 與 Station 都是 HTML 檔或 URL，正是 impeccable 吃的輸入，design-critique 的「Figma 連結」優勢在此無用。前判決 2026-11-04:73 已決定 impeccable 以手動指令使用、不進 design.skill（Setup 跑 Rust 二進位會卡 Skill 載入）；同理 design-critique 也不該進。D 亦不成立：design.skill 是封閉清單且只在畫圖前載入（profile.js:303-308、mockup.md:23-24），render reviewer 沒有 Skill 工具，接進去要改程式而無新增能力。
4. **影片未看的限制**：結論的每一條依據都是三份 SKILL.md 原文（brief 已查證）對 fankeel 檔案的比對；影片 23 秒只能示範用法，不可能改變 skill 的內容或 fankeel 的現況，故不影響 pick。
5. **行銷帳號與 4.5 萬播放**：未納入判斷。

### 順帶發現（不影響 pick，供 session 決定是否開 todo）

- 2026-11-04 判決 pick 的 `interface-design, mobile-native` 不在 lib/profile.js:31 的 design.skill 允許清單內，`parseDesignSkill` 會拒絕；且 `profile show` 顯示 design.skill 仍是 `(ask)` 未設定。前判決的落地狀態與目前程式不一致。
- `1-uxerflow-ux-brief.md` 至今沒有對應的判決記錄。
- 本判官無法執行 `context.js add`（hook 以 read-only agent 拒絕），上述兩點未寫入 context.md。
