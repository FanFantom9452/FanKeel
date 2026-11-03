---
judged: 2026-11-03T12:25:34.652Z
model: fable
agent: fankeel-judge
task: "前端設計：角色分畫面少點擊"
session: 20dc4607-3ea2-4f69-9b53-5e0ab789b3cd
stage: design
human: no
---

# Brief 52 — 把 fankeel 的前端設計做成「SaaS 平台用」的工作流，從 survey 就理解使用者

## Question

# Brief 52 — 把 fankeel 的前端設計做成「SaaS 平台用」的工作流，從 survey 就理解使用者

html: yes

## 問題

使用者的原話（2026-11-03，design 站中途打斷）：

> 我希望你先去思考說 因為現在 GITHUB 上面大多 前端設計這些都是專注於 LANDING PAGE 去做設計的 SKILL 反而很少有人再設計 SAAS 平台用的 SKILL 然後我們可以結合我們的工作流 再 SURVEY 階段要會理解這個專案再做什麼 有哪些使用者 他們分別想要從這個平台解決什麼問題 想要馬上看到什麼 要做什麼流程 然後再來根據使用者需要的情形 設計一個流程

以及 TODO 條目「前端設計：角色分畫面少點擊」（`docs/90-agent/todo/design-5.md`）的原話：在另一個專案用過 fankeel 的前端設計「還行，但沒有到驚艷」；沒有考慮到框架和專案內容；那個專案會區分角色，各角色要看到什麼才是他要的；要減少點擊次數；單一畫面的資訊不要太多、太雜；可以參考網路上別人 SaaS 平台怎麼設計。

要判的是：**fankeel 該怎麼把前端設計做成 SaaS 平台用的工作流，並在 survey 就產出「這個專案在做什麼、有哪些使用者、各自要解決什麼問題、一進來要馬上看到什麼、要走什麼流程」，讓 design 依這份理解設計流程與畫面？** 具體要決定：這份「使用者理解」的形狀與存放位置、由哪一站寫、哪一站讀、哪些地方變成檢查項，以及這個任務的類別要不要從 bounded 升級。

## 選項

- **A：擴充現有三份檔案。** 在 `skills/fankeel-design/design-guide.md` 加一節 SaaS／operate 規則（角色、最常做的事一擊到位、一屏一任務、漸進揭露、權限顯示）；`skills/fankeel-design/SKILL.md` 的 mockup 步驟前加「先列角色與其內容」；`agents/fankeel-mockup.md` 的 Before drawing 加檢查項。survey 不動。最小，但 survey 不會理解使用者，理解只在 design 當下臨時做。
- **B：survey 產出「使用者地圖」，design 依它設計。** survey 對有前端的專案多一步：讀專案（README、路由、權限、資料模型、既有畫面），寫出一份 角色 × 要解決的問題 × 一進來要看到什麼 × 主要流程 的地圖，存成專案自己的檔（例如延伸 `.fankeel/render.json` 已有的 `roles`，或一份 `docs` 下的頁）。design 先依地圖畫流程（每個角色最常做的事走幾步），再畫畫面；mockup 每個 `data-block` 標明哪些角色看得到；render-reviewer 已有的「data-block × role」矩陣直接對齊。這會改 survey 的規則與輸出，可能要升 architectural。
- **C：另起一份 SaaS 專用的設計 skill／guide。** 把 SaaS 規則獨立成一份（例如 `skills/fankeel-design/saas-guide.md` 或一個新 skill），operate 模式的畫面才載入，landing 的照舊用現有 guide；搭配 B 的使用者地圖或不搭。
- 也可以判別的組合，或指出以上都不對。

## 背景（已查到的事實）

- survey 報告：`.fankeel/build/task-20261103T120337/survey.md`。結論：design 與 mockup 現在只規定「用專案自己的 stylesheet 與渲染後 DOM 畫」，沒有要求先看框架與內容、先列角色、算點擊、限單屏資訊量。design-guide 的 Direction 只有一行「state the read：畫面、誰看、語氣」。
- 驗證端已經認得角色：`agents/fankeel-render-reviewer.md` 有 data-block × role 矩陣，角色來源是 `.fankeel/render.json`（fankeel 自己的只有 `"roles": [{ "name": "guest" }]`）。設計端沒有先列角色，所以這個矩陣只在 build 之後才驗得到。
- design-guide 的來源是 taste-skill、frontend-design、ui-ux-pro-max、impeccable、designer-skills 的蒸餾（見其 frontmatter）。使用者的觀察是 GitHub 上多數前端設計 skill 偏 landing page；請判斷這個觀察對 fankeel 現有 guide 是否成立（guide 的哪些規則是 landing 取向、哪些已適用 operate）。
- survey 的網路研究（NN/g 漸進揭露、dashboard 一任務、三擊規則沒有資料支持、Linear 同資料不同視角、Emarsys 權限顯示、Carbon 資料表、Primer、F 型閱讀）列在 survey 報告裡，URL 都在。沒查到：Stripe、Notion、Atlassian、Shopify Polaris、command palette。若判斷需要，可派 reader 補查，但不要求。
- 完成條件（條目）：design 定案做法；design skill 與 mockup agent 寫成檢查項；在另一個專案實跑一次，看得出和以前的差別。
- 任務現在是 bounded（survey → design → build → verify → land），在 design 站。

## 先做的網路搜尋（使用者 2026-11-03 追加）

使用者要求：**判官先多搜尋網路上的前端設計 SKILL，至少 20 個**，再下判斷。fankeel-reader 沒有上網工具，所以這一步派 `general-purpose`（有 WebSearch／WebFetch）的代理去做，可分幾個並行。每個 skill 記一行：名稱、來源 URL（GitHub repo 或 skill 市集頁）、主要取向（landing／marketing、SaaS／app／dashboard、通用）、有沒有角色、流程、權限、資訊密度、點擊數之類的規則、值得借的一條。只記實際開啟過的頁面，沒開到的寫沒開到。目標是驗證「多數設計 skill 偏 landing page」這個觀察，並找出少數有 SaaS／operate 規則的 skill 能借什麼。這張至少 20 列的表放進 Summary。

## 要讀的路徑

- `docs/90-agent/todo/design-5.md`
- `.fankeel/build/task-20261103T120337/survey.md`
- `skills/fankeel-design/SKILL.md`、`skills/fankeel-design/design-guide.md`、`skills/fankeel-design/rationale.md`（若有）
- `agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`
- `skills/fankeel-survey/SKILL.md`、`lib/stages.js`（survey 與 design 的注入規則、`CLASSES`）
- `.fankeel/render.json`、`lib/shots.js`（角色怎麼被讀）
- `skills/fankeel-design/catalog/include.json` 只看 `kind` 為 `app`、`direction` 的條目名稱（檔案很大，不要整個讀）

## 什麼算答案

選定 A、B、C 或一個組合，並給出：

1. 使用者理解的形狀：欄位清單（例如 角色、要解決的問題、一進來要看到的三件事、主要流程與步數、看不到什麼），以及存在哪裡、用什麼格式、誰寫誰讀。
2. 每一站的分工：survey 加什麼、design 加什麼（流程先於畫面？）、mockup agent 加哪些檢查項、render-reviewer 要不要對齊。
3. SaaS 規則要寫進現有 guide 還是另起一份，以及要從現有 guide 拿掉或改寫哪幾條 landing 取向的規則。
4. 要改的檔案清單，每個檔一句改什麼。
5. 類別：維持 bounded 還是升 architectural，理由。
6. 「在另一個專案實跑一次」要怎麼判定看得出差別（一個能失敗的標準）。

## 答案的形狀

依 fankeel-judge 的七個欄位，`ask human:` 放最後；接著 `## 白話`（最多 600 字），再 `## Summary`。Summary 裡畫一張圖：survey → design → mockup → render-reviewer 之間，使用者地圖怎麼流動。

## Answer

pick: B＋A 的三檔修改，不做 C — survey 對有前端的專案寫一頁「使用者地圖」（存專案 docs 樹），design 依地圖先排每角色的流程再畫畫面，mockup 區塊標 `data-roles`，render-reviewer 以它判「不該見」；類別升 architectural。
why: 使用者原話要的是 survey 就理解使用者，A 做不到、C 不需要：design-guide 約 85 條只有 5–7 條 landing 限定、15 條已是 operate，缺的是角色與流程這種結構，不是偏 landing（design-guide.md:32,:73,:92,:94,:100,:104）。
why: 現在 survey 不讀路由、權限、畫面（survey SKILL.md:40-156），design 不讀 survey 報告、只讀 map.md 與渲染 DOM（SKILL.md:216,:97-103），mockup prompt 只帶 skills、路徑、手機或桌機（SKILL.md:111-141）——角色在設計端斷鏈，只在驗證端的矩陣出現（render-reviewer.md:65-71）。
why: 地圖不能塞 render.json：shots.js:72 只保留 name 與 pages，其他欄位靜默丟棄；而 render-reviewer.md:70「render.json 說某角色不該見」背後沒有欄位，mockup 的 `data-roles` 正好補上。
why: 網路開了 41 個設計 skill：偏 landing 7、SaaS/app 11、通用 23；先列角色的 11 個、談權限顯示的 2 個、給點擊數字上限的 0 個（ux-heuristics 明說「三次不用想的點擊勝過一次要想的」，與 NN/g 一致），可借的是 reeswell／Vizro／taste-skill app-screens 的「人→任務→完成、模組 5–9、常用事一擊」。
why: 三站都要認同一份地圖的形狀，就是 stages.js:509「他者依賴的介面」；survey.md:34 已預告新增角色清單步驟即升級；survey SKILL.md:280「存疑取重」。
would flip if: 使用者只肯改 design 三檔、不動 survey 與 stages.js → 退回 A 並維持 bounded；若實跑的另一專案連 render.json roles 都沒有也不願加 → 地圖只能是 design 內臨時清單（A），render-reviewer 對不上。
unread: nothing（design-guide.md:24、SKILL.md:88、render-reviewer.md:65 由 context.md 內嵌，未重開；rationale.md 不存在）
delegated: docs/90-agent/todo/design-5.md、.fankeel/build/task-20261103T120337/survey.md — sonnet；skills/fankeel-design/design-guide.md（rationale.md 不存在）— opus；skills/fankeel-design/SKILL.md、agents/fankeel-mockup.md — sonnet；agents/fankeel-render-reviewer.md、.fankeel/render.json、lib/shots.js、scripts/render.js（grep）— sonnet；skills/fankeel-survey/SKILL.md、lib/stages.js、docs/02-architecture/pipeline.md（grep）— sonnet；skills/fankeel-design/catalog/include.json — sonnet；網路：4 個 general-purpose（sonnet）共開 41 個 skill 頁（表在 Summary）
checklist: 1 design-5.md 條目原話與完成條件 — answered；2 survey.md 發現、網路來源、建議方向 — answered；3 design SKILL.md 步驟與 mockup 輸入 — answered；4 design-guide 哪些規則 landing／operate — answered（rationale.md 不存在）；5 fankeel-mockup.md Before drawing 與 data-block — answered；6 render-reviewer 矩陣、render.json、shots.js 角色 schema — answered；7 survey SKILL 步驟、stages.js 注入規則與 CLASSES — answered；8 catalog app／direction 條目 — answered（app 7、direction 20，無 mode 欄位）
ask human: nothing

## 白話

選 B：survey 站先畫一張「使用者地圖」，design 站照地圖先排每個角色的流程、再畫畫面；順便把 A 要改的三個檔一起改，不另開一份 SaaS 專用指南。
就像裝修前先問清楚這房子誰住、每個人每天最常做什麼，再決定開關裝哪裡，而不是一進門就挑壁紙。現在 fankeel 是直接挑壁紙：設計站只拿專案的 CSS 和畫面來畫，沒先問有哪些人、各自想一進門看到什麼。
查了網路上 41 個設計 skill：偏 landing 的只有 7 個，但會先列角色的只有 11 個、談權限怎麼顯示的 2 個、給點擊次數上限的 0 個——缺的不是「偏 landing」，是沒人把角色和流程當第一步。
地圖存在專案 docs 下一頁（角色、要解決的問題、一進來先看的三件事、最常做的事幾步、看不到什麼），survey 寫、design 和 mockup 讀，驗證站的角色矩陣直接對上。
因為 survey、design、驗證三站都要認這份地圖，等於新增一個大家都依賴的介面，所以升 architectural，多走 plan 與 audit 兩站。

## Summary

### 一、各 reader 的發現與抽查

**design-5.md（sonnet）**：條目原話與三個完成條件（定案做法；design skill 與 mockup agent 寫成檢查項；另一專案實跑看得出差別）在 `docs/90-agent/todo/design-5.md:9`。抽查：整頁重讀，一致。

**survey.md（sonnet）**：class bounded 但附條件「若決定新增『角色清單』這種新步驟與檢查腳本則升為 architectural」（`survey.md:34`）；not found：click、density、角色在 design skill、guide、mockup agent 內無任何規則命中（`:31`）；unknown：實跑的專案是哪一個、「框架」指 React 還是既有導覽慣例（`:32`）；gate 選了 Go to Design（`:44`）。網路研究 8 條（NN/g 漸進揭露、儀表板一任務、三擊規則無資料支持、Linear 同資料不同視角、Emarsys 權限顯示、Carbon 資料表、Primer、F 型）在 `:19-26`，缺 Stripe／Notion／Atlassian／Polaris／command palette（`:28`）。抽查 `:30-45`：一致。

**design-guide.md（opus）**：來源 frontmatter `:4`；Direction `:28` 有四種 mode（operate／persuade／read／experience），`:30`「state the read：surface、who looks at it、language」是一位觀者，不是角色清單。全 guide 約 85 條：reader 判 landing 限定 7 條（`:32,:73,:92,:94,:98,:100,:104`）、operate 15 條（`:28,:29,:41,:43,:45,:48-50,:70,:72,:74,:76,:79-81,:93,:102,:106`）、其餘中性。完全沒有：角色、點擊步數、單屏資訊量、漸進揭露、權限顯示；「專案內容當輸入」只有字體與 stylesheet（`:20,:27,:39`）。抽查 `:25-35` 與 `:96-112`：一致；但我把 `:32`「boldness 集中一處」與 `:98`「三種生成預設 look」看成中性而非 landing 限定（前者 operate 也適用，後者是對 AI 預設的禁令），所以 landing 限定實為 5–7 條。rationale.md 不存在，只有 `:4` 指向 `docs/90-agent/plans/2026-10-27-design-catalog-design.md`。

**design SKILL.md ＋ fankeel-mockup.md（sonnet）**：design 八步（`:54,:64,:81,:186,:214,:226,:254,:270`），從未提 survey 或 handoff，唯一專案輸入是 `.fankeel/map.md`（`:216`）與渲染 DOM（`:99-101`）；第 3 步 mockup 的 prompt 只帶 skills、輸出路徑、手機或桌機（`:111-141`），mode 與 roles 不傳；design.md 寫在 `.fankeel/build/task-<started>/design.md`（`:263`）。mockup agent 的 Before drawing（`:16-38`）是 guide → skills → catalog by kind → 輸出路徑，無角色、流程、點擊；data-block 只有名字、無可見性屬性（`:49-59`）；return 欄位（`:126-130`）無角色。抽查 `SKILL.md:81-120`、`mockup.md:16-38`：一致。

**render-reviewer ＋ render.json ＋ shots.js（sonnet）**：矩陣一列一 data-block、一欄一角色，格值 match／adaptation／missing／contradicted／added（`:65-66`）；`:70`「ask 或 render.json 說某角色不該見的區塊出現在該角色的 shot 即 contradicted」——但 shots.js:64-73 讀 role 只驗 name、pages，`:72` 只 push 這兩欄，其他欄位靜默丟棄，所以 `:70` 的「render.json 說」沒有欄位可說。輸入只有 ask、mockup 路徑、render.json（`:26-27`）。fankeel 自己的 render.json 只有 `{"name":"guest"}`（`:28`）。schema 只在 shots.js:9-24 註解，無 docs 頁。抽查 `render-reviewer.md:24-27,:66-81`、`shots.js:9-24,:64-73`：一致。

**survey SKILL ＋ stages.js（sonnet）**：survey 六步（`:42-297`）都是宣告式掃描，不讀路由、權限、畫面，報告欄位（`:407-423`）無 users 行；survey→design 的通道只有 survey.md 與 `context.js add`（`:318-322`）。CLASSES `stages.js:498-511`：bounded ＝ survey,design,build,verify,land；architectural ＝ 全七站（多 plan、audit）；判準「新子系統或他者依賴的介面變更」（`:509`、survey SKILL `:274`），「存疑取重」（`:280`），只能升不能降（`:324-327`）。stages.js 的 design 注入規則（`:254-262`）不提 survey 報告、design-guide、render.json。抽查 `stages.js:498-511`、survey SKILL `:272-281`：一致。

**catalog（sonnet）**：93 條，app 7（in-app-achromatic-ledger、framed-sheet、accent-ladder、editorial-greeting、pastel-consumer、true-black-flat、data-terminal）、direction 20（全是 landing 式構圖）；無 mode／audience 欄位，mockup agent 自己依 kind 挑（`mockup.md:27-33`）。沒有任何條目碰角色、權限、onboarding、設定頁、command palette、data grid。

六條新事實已寫入 context.md（4/40–9/40）。

### 二、網路搜尋：41 個設計 skill

四個 general-purpose（sonnet）各用 WebSearch＋WebFetch 開了 skill 本身的 SKILL.md／README；四個都註明 WebFetch 回傳的是小模型摘要，引句非逐字。第 3 組是刻意搜 SaaS 的，所以總比例偏向 app；不偏的樣本（第 1、2、4 組加一份 27 條的整理頁）是 landing 9：app 3：通用 12。

| # | 名稱 | 開啟的頁 | 取向 | 角色 | 流程 | 權限 | 密度 | 點擊 | 可借 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | anthropics frontend-design | github.com/anthropics/skills …/frontend-design/SKILL.md | landing | 無 | 無 | 無 | 無 | 無 | 畫前先 plan，完稿前「拿掉一個裝飾」 |
| 2 | impeccable (pbakaus) | raw…pbakaus/impeccable/main/skill/SKILL.src.md ＋ reference/mode-operate.md、operate.md | 通用 | 無 | 無（onboard 僅首次） | 無 | 有「需要處密度可高」 | 無 | 依表面選 mode |
| 3 | ui-ux-pro-max | raw…nextlevelbuilder/ui-ux-pro-max-skill …SKILL.md、pro-rules.md | 通用 | 無 | 有「多步流程要進度指示」 | 無 | 有 density 1–10 | 無 | 每畫面只一個主要 CTA |
| 4 | taste-skill v2 | raw…Leonxlnx/taste-skill …SKILL.md ＋ references/app-screens.md | 通用（landing 主） | 弱「誰開、多常」 | 有「每畫面先答一個問題」 | 僅「說明為何 disabled」 | 有「4–6 列＋View all」依資料點數 | 有（質性）「最常做的事一擊可達」 | 一屏一問、常用事一擊、列數上限 |
| 5 | designer-skills (Owl-Listener) | github.com/Owl-Listener/designer-skills INDEX.md ＋ user-persona、critique-information-density、user-flow-diagram SKILL.md | 通用 | 有「2–4 persona、定主要」 | 有「一目標一流程」 | 無 | 有（儀表板塞滿指標＝失敗型態） | 無 | 資訊密度評審分級 |
| 6 | soft-skill | raw…Leonxlnx/taste-skill-classics …soft-skill/SKILL.md | landing | 無 | 無 | 無 | 無 | 無 | 一 vibe＋一版型不重複 |
| 7 | minimalist-skill | raw…taste-skill-classics …minimalist-skill/SKILL.md | landing | 無 | 無 | 無 | 無 | 無 | 禁用清單 |
| 8 | frontend-ui (WomenDefiningAI) | raw…WomenDefiningAI/claude-code-skills …frontend-ui/SKILL.md | 通用 | 無 | 無 | 無 | 無 | 無 | 字級跳 3 倍 |
| 9 | baseline-ui (ibelick) | raw…ibelick/ui-skills …baseline-ui/SKILL.md | 通用偏 app | 無 | 無 | 無 | 弱「密集 UI 用 truncate」 | 無 | 空狀態給一個下一步 |
| 10 | web-design-engineer (ConardLi) | raw…ConardLi/garden-skills …SKILL.md | 通用 | 僅問 target users | 有「關鍵互動路徑可點通」 | 無 | 弱 | 無 | 缺素材放可見 placeholder |
| 11 | web-design-guidelines (Vercel) | raw…vercel-labs/agent-skills …SKILL.md ＋ web-interface-guidelines command.md | SaaS/app | 無 | 無（行為規則） | 無 | 無 | 無 | URL 反映篩選、分頁狀態 |
| 12 | landing-page (whawkinsiv) | raw…solo-founder-superpowers …landing-page/SKILL.md | landing | 僅受眾「一頁一目標一受眾」 | 頁段順序 | 無 | 有「砍掉服務別的目標的東西」 | 有（審問無數字） | 一句 how、一顆按鈕、價格 |
| 13 | ui-animation (LukasStrickler) | agent-skills.md/…ui-animation | 通用（動效） | 無 | 無 | 無 | 無 | 無 | 退場比進場快 |
| 14 | motion-ui (affaan-m) | skills.browseract.com/…motion-ui | 通用 | 無 | 無 | 無 | 無 | 無 | 反應優先於順滑 |
| 15 | reeswell ui-ux-design | raw…reeswell/skills …ui-ux-design/SKILL.md ＋ templates.md | SaaS/app | 有「用戶是誰、任務、完成」＋「基於角色的差異化視圖」 | 有「入口、輸入、決策點、成功、失敗」 | 有「無權限：隱藏或禁用並說明」 | 有「工作台模組 5～9」 | 部分「建議操作不超過 2 項」 | 人→任務→完成先問；模組上限；無權限規則 |
| 16 | dashboard-designer (NickCrew) | raw…NickCrew/claude-cortex …SKILL.md | SaaS/app | 有「誰用、一板一受眾」 | 無 | 無 | 有「每屏 6–8 圖；高層 3–5 KPI」 | 無 | 密度上限依受眾 |
| 17 | dashboard-design (mckinsey/vizro) | raw…mckinsey/vizro …dashboard-design/SKILL.md | SaaS/app | 有「persona 不同視圖」 | 有「不可跳步」 | 無 | 有「每頁 5–9 主指標」 | 無 | 需求→版面→圖表；層級 ≤3 |
| 18 | interface-design (Dammyjay93) | raw…Dammyjay93/interface-design …SKILL.md | SaaS/app（排除 landing） | 有「這個人是誰」 | 有「任務動詞決定領頭、跟隨、隱藏」 | 無 | 部分 | 無 | 人＋任務先於任何 token |
| 19 | prism-dashboard | claudskills.com/skills/prism-dashboard/SKILL.md | SaaS/app | 有「誰用」 | 有「list→detail→edit」 | 部分（接既有 auth） | 部分「>2 操作用下拉」 | 無 | 先問資料／人／操作／流程 |
| 20 | ux-saas-app (WilliamFontaine) | claudskills.com/skills/ux-saas-app/SKILL.md | SaaS/app | 部分「先問角色或意圖」 | 部分（onboarding） | 無 | 有「儀表板 5–7 指標；頂層導覽 5–8」 | 部分「3 分鐘或 3 步到核心價值」 | 到價值的步數預算 |
| 21 | admin-panel-builder | claudskills.com/skills/admin-panel-builder/SKILL.md | SaaS/app（單一專案） | 無 | 無 | 有「永遠檢查 isAdmin」 | 無 | 無 | 頁與查詢依角色擋 |
| 22 | patterns-flow-mapping | claudskills.com/skills/patterns-flow-mapping/SKILL.md | 通用 | 無 | 有「先盤點所有畫面」 | 部分「權限、flag 造成分支」 | 無 | 部分「標出點太多次的操作」 | 標死路與孤兒頁 |
| 23 | vibbs design-system | skills.lc/vibbs/company-os/… | 通用（含後台） | 無 | 無 | 無 | 部分「一次看多少資訊」 | 無 | 密度當問題問 |
| 24 | agentdevsl design-engineer | skills.lc/agentdevsl/agentpane/… | 通用（dashboard vs marketing 分派） | 部分「power users 要密度」 | 無 | 無 | 部分 | 無 | 從專案訊號選方向 |
| 25 | premium-saas-design (HermeticOrmus) | claudemarketplaces.com/…premium-saas-design | landing | 無 | 無 | 無 | 無 | 無 | — |
| 26 | dashboard-design (housegarofalo) | skills.sh/… | SaaS/app | 無 | 無 | 無 | 弱「重要 KPI 立即可見」 | 無 | — |
| 27 | user-personas | claudskills.com/…user-personas/SKILL.md | 通用 | 有（persona） | 無 | 無 | 無 | 無 | — |
| 28 | info-architecture | claudskills.com/…info-architecture/SKILL.md | 通用 | 有「從 persona 目標開始」 | 無 | 無 | 有「導覽 <7 項」 | 無 | — |
| 29 | ui-design-brain (carmahhawwari) | github README | 通用 | 無 | 無 | 無 | 無 | 無 | — |
| 30 | design-engineering (agentsorg) | github README | 通用 | 無 | 無 | 無 | 無 | 無 | — |
| 31 | Hallmark (nutlope) | raw…nutlope/hallmark …SKILL.md | landing | 無 | 有「說出訪客來做什麼」 | 無 | 有「一屏約 80 字」 | 無 | 每屏字數預算 |
| 32 | Scroll-Craft | github.com/nateherkai/scroll-craft README | landing | 無 | 無 | 無 | 無 | 無 | 機器檢查的拒絕清單 |
| 33 | StyleSeed (bitjaru) | raw…bitjaru/styleseed …SKILL.md ＋ DESIGN-LANGUAGE.md | SaaS/app | 無 | 有「說出使用者的問題、比較、動作」 | 僅狀態「區分首次、無結果、無權限、真空」 | 拒絕上限 | 無 | 「無權限」當獨立空狀態 |
| 34 | react-vite-dashboard (Stitch) | raw…google-labs-code/stitch-skills …SKILL.md | SaaS/app | 無 | 無 | 無 | 無 | 無 | 375px 與 1280px 都檢查 |
| 35 | ux-heuristics (wondelai) | raw…wondelai/skills/main/ux-heuristics/SKILL.md | 通用 | 無 | 有「精靈每步一個動作」 | 無 | 有「每頁一個主要 CTA」 | 有「三次不用想的點擊勝過一次要想的」 | 點擊的費力度勝過次數 |
| 36 | ux-researcher-designer (alirezarezvani) | alirezarezvani.github.io/claude-skills/… | 通用 | 有「至少 20 位使用者」 | 有（訪談順序） | 無 | 無 | 無 | persona 的證據門檻 |
| 37 | design-sprint (wondelai) | raw…wondelai/skills/main/design-sprint/SKILL.md | 通用 | 有「正好 5 位目標使用者」 | 有「三格 storyboard」 | 無 | 無 | 無 | 畫 UI 前先畫旅程 |
| 38 | bencium-controlled-ux-designer | raw…bencium/bencium-marketplace …SKILL.md | 通用 | 有「使用者是誰、何時用」 | 無 | 無 | 有「顯示 3–5 個常用篩選，其餘藏」 | 無 | 帶數字的漸進揭露 |
| 39 | ui-refactor (Refactoring UI) | raw…LovroPodobnik/refactoring-ui-skill …SKILL.md | 通用偏 app | 無 | 無 | 無 | 無 | 無 | 先設計功能再做導覽殼 |
| 40 | designer.md (oh-my-claudecode) | cdn.jsdelivr.net/npm/@innerjoint/oh-my-claudecode …designer.md | 通用偏 app | 無 | 無 | 無 | 無 | 無 | — |
| 41 | enhance-prompt (Stitch) | raw…stitch-skills …enhance-prompt/SKILL.md | 通用 | 無 | 無 | 無 | 無 | 無 | — |

沒開到（403／404／頁面截斷）：impeccable 的 skill/SKILL.md（改讀 SKILL.src.md）、nexu-io frontend-skill（只有目錄 stub）、skillsmp 的 power-ui、high-density-ui、flat-admin-dashboard、frontend-ui-animator、animate、pascalorg、gulati8 frontend-patterns、cursor.directory uiux-design、neura.market、buildwithclaude ui-ux-designer、skillselion。

**統計（41 個不重複）**：landing 7、SaaS/app 11、通用 23。先列角色 11（部分 3）、談權限顯示 2（reeswell、StyleSeed；admin-panel-builder 只在程式碼層）、密度給數字 7、點擊給數字 0。使用者「多數偏 landing」的觀察在「有明確取向的」skill 裡成立（不偏樣本 landing 9 比 app 3），但更大的事實是：多數 skill 是字體、顏色、動效的通用工藝，把「誰、做什麼、幾步、看不到什麼」當第一步的只有 reeswell、Vizro、NickCrew、Dammyjay93、prism 與 taste-skill 的 app-screens.md，而 taste-skill 已是 fankeel guide 的來源之一，但其 app-screens 的規則沒有蒸餾進來。

### 三、六個答案細項

**1. 使用者理解的形狀與位置**
一頁 markdown，檔名 `users.md`，放專案 docs 樹（docs.json 宣告的 architecture／reference bucket；fankeel 自己的放 `docs/02-architecture/users.md` 當範例）。專案自有、跨任務重用；不放 `.fankeel/build/task-*/`（任務結束就失聯），不塞 `render.json`（shots.js:72 丟棄）。格式：
- 第一行：這個專案在做什麼（一句）。
- 一張表，一角色一列，角色名**必須等於** `render.json` 的 `roles[].name`，欄位：角色｜要解決的問題｜一進來先看到的三件事｜最常做的事：入口→步驟→完成（步數）｜看不到／不能做（標「disabled＋原因」或「隱藏」）。
- 末行：`roles ↔ render.json` 對齊狀態（一致／缺哪個）。
survey 寫（有前端的專案第一次寫，之後每次 survey 核對更新），design 讀並可補列，mockup 與 render-reviewer 讀。

**2. 每站分工**
- survey：新步驟 4c「使用者地圖」（`design.mockup` 為真或專案有 render.json 才做）：讀 README、路由檔、登入／權限檢查、資料模型、render.json pages、既有導覽；寫 users.md；報告加一行 `users: <path>` 或 `users: none — <why>`；每角色 `context.js add` 一條。
- design：第 3 步前加 3a「流程先於畫面」：每角色最常做的事寫成步驟並數步數，目標從該角色入口畫面一擊到位；design.md 加「角色×流程×步數」表；mockup 只畫流程上的畫面，每畫面標一個主要任務；mockup prompt 多帶 users.md 路徑與角色名（No profile value reaches a subagent，必須寫進 prompt）。
- mockup agent：Before drawing 加三項——讀 prompt 指的 users.md；每個 `data-block` 加 `data-roles="a b"`（省略＝全角色）；每畫面 return 列「主要任務、一擊可達的操作、頂層區塊數」，頂層區塊 >7 或缺 data-roles 即自己改到合格再回。
- render-reviewer：`:70` 的「不該見」來源改為 mockup 的 `data-roles`（優先），其次 ask／render.json；矩陣欄仍來自 render.json roles；users.md 角色名與 render.json 不一致 → `recapture`。

**3. SaaS 規則寫進現有 guide，不另起**
在 Direction 後加「Operate」小節（約 8 條）：先列角色與各自先看的三件事；一屏一任務、一個主要操作；最常做的事從入口一擊；漸進揭露至多兩層（NN/g）；無權限的主流程操作顯示 disabled＋原因、只有次要功能才隱藏（Emarsys／reeswell）；單屏頂層區塊 ≤7（Miller／Vizro／reeswell 5–9 取下緣）；表格批次操作選列後出現、全域操作 ≤5、列操作 <3 用 icon 否則選單（Carbon）；三擊不是硬規則，判的是資訊氣味（NN/g／ux-heuristics）。landing 取向的 5–7 條**不刪**，加 `[persuade]` 標記並在 `:28` 註明「operate 模式略過標 [persuade] 的規則」：`:73` scrim、`:92` 一個 orchestrated moment、`:94` scroll-linked motion、`:100` 三等寬卡片／置中 hero、`:104` 假截圖；`:32` 與 `:98` 可留為中性。C 不做的理由：guide 只有 5–7 條 landing 限定，另起一份會複製 15 條 operate ＋ 60 條中性規則，兩份會漂移。

**4. 要改的檔案**
1. `skills/fankeel-survey/SKILL.md` — 加 4c 使用者地圖步驟、報告 `users:` 行、輸出模板。
2. `skills/fankeel-design/SKILL.md` — 第 3 步前加 3a 流程先於畫面；design.md 加角色×流程×步數；mockup prompt 帶 users.md 與角色名。
3. `skills/fankeel-design/design-guide.md` — Direction 後加 Operate 小節；5–7 條 landing 規則加 `[persuade]`；`:28` 加略過規則。
4. `agents/fankeel-mockup.md` — Before drawing 加讀地圖、`data-roles`、每畫面三項 return；data-block 規則加 `data-roles`。
5. `agents/fankeel-render-reviewer.md` — `:70` 改讀 `data-roles`；角色名不一致 `recapture`；Input 加 users.md 路徑。
6. `lib/stages.js` — survey 注入規則加「有前端的專案寫使用者地圖」；design 注入規則加「讀 survey 報告 `users:` 指的頁」。
7. `docs/02-architecture/pipeline.md` — survey／design 一節記地圖的欄位與流向；`docs/02-architecture/users.md` 建 fankeel 自己的範例（guest 一列）。
8. `tests/` — stages.js 注入規則的對應測試。

**5. 類別：升 architectural**
三站（survey、design、verify 的 render-reviewer）加兩個 agent 要認同一份地圖的欄位，這是 `stages.js:509`「他者依賴的介面」；碰 `lib/stages.js` 與 docs pipeline 頁；survey.md:34 自己寫了「新增角色清單步驟即升級」；survey SKILL:280「存疑取重」。多出的 plan 站正好用來排「先改 guide／skill → 改 agent → 另一專案實跑」的順序，audit 站檢查八個檔的交叉引用。

**6. 另一專案實跑的可失敗標準**
在使用者說「還行」的那個有角色的專案跑一次 survey→design，任一條不過即失敗：
- survey.md 沒有 `users:` 行，或地圖少於 2 個角色，或角色名與該專案 render.json `roles[].name` 不符。
- design.md 沒有每角色一列的流程與步數；或任一角色最常做的事從其入口畫面要 >1 次點擊（在 `tune.js serve` 的頁上實際點）。
- mockup 任一畫面頂層 `data-block` >7；或所有 `data-block` 的 `data-roles` 全相同（等於每個角色看到同一頁，沒有分畫面）。
- render-reviewer 矩陣少任何一個角色的欄，或出現 `contradicted`。
「看得出差別」的對照：該專案上一次 mockup 的角色專屬區塊數＝0（舊流程沒有 data-roles），新 mockup 每角色 ≥1 個只給它看的區塊。

### 四、使用者地圖的流向

```chartroom
{"chartroom":1,"title":"使用者地圖的流向","root":"main"}
{"view":"main","title":"使用者地圖：survey → design → mockup → render-reviewer","dir":"LR"}
{"node":"proj","in":"main","label":"專案：README、路由、權限、資料模型、既有畫面"}
{"node":"rj","in":"main","label":".fankeel/render.json roles[].name"}
{"node":"survey","in":"main","label":"survey 4c：寫使用者地圖，報告加 users: 行"}
{"node":"users","in":"main","label":"docs/<bucket>/users.md：角色×問題×先看三件事×流程步數×看不到"}
{"node":"design","in":"main","label":"design 3a：每角色流程與步數，再畫畫面；design.md 角色×流程×步數"}
{"node":"mockup","in":"main","label":"fankeel-mockup：prompt 帶 users.md；每 data-block 加 data-roles；頂層區塊 ≤7"}
{"node":"rr","in":"main","label":"fankeel-render-reviewer：矩陣欄＝roles；data-roles 判 contradicted"}
{"edge":"e1","in":"main","from":"proj","to":"survey","label":"讀","arrow":"end"}
{"edge":"e2","in":"main","from":"survey","to":"users","label":"寫","arrow":"end"}
{"edge":"e3","in":"main","from":"rj","to":"users","label":"角色名對齊","arrow":"both","dash":true}
{"edge":"e4","in":"main","from":"users","to":"design","label":"讀：流程先於畫面","arrow":"end"}
{"edge":"e5","in":"main","from":"design","to":"mockup","label":"prompt：users.md 路徑＋角色名","arrow":"end"}
{"edge":"e6","in":"main","from":"mockup","to":"rr","label":"mockup.html 的 data-roles","arrow":"end"}
{"edge":"e7","in":"main","from":"rj","to":"rr","label":"每角色一欄","arrow":"end"}
```

### 五、沒查到、沒驗的

- 網路引句全部經 WebFetch 小模型摘要，非逐字；designer-skills 111 個子 skill 只開 3 個；impeccable 約 41 份 reference 只開 2 份；taste-skill 其他 references 未開。
- 實跑的另一專案是哪一個、它有沒有 render.json roles，沒有檔案能回答（survey.md:32 也列為 unknown）；它不決定 pick，但決定第 6 點能不能照字面執行。
- `docs/90-agent/plans/2026-10-27-design-catalog-design.md`（guide 取捨的理由頁）與 `docs/03-decisions/2026-09-23-render-review.md` 未開。
- Stripe、Notion、Atlassian、Polaris、command palette 仍未補查；這次的 41 個 skill 表已足以回答「偏不偏 landing」，這些平台的範例可留到 design 寫 Operate 小節時再補。
