---
judged: 2026-11-08T03:44:00.349Z
model: fable
agent: fankeel-judge
task: "讀 Felix Rieseberg 與 Sam Altman 兩篇文章，找 fankeel 可借鏡之處"
session: 10f0b1c4-972c-42bf-a569-9c20b874a74d
stage: survey
human: no
---

# 62 — 兩篇「野心」文章裡，fankeel 有什麼值得借

## Question

# 62 — 兩篇「野心」文章裡，fankeel 有什麼值得借

html: yes

## Question

讀過下面兩篇文章（與使用者貼的 YouTube 整理）的論點後，fankeel（這個 Claude Code plugin：survey→design→plan→build→verify→audit→land 的任務路線、站 agent、判官、reader、reviewer、mutator、gate、監控站）有哪些**具體、可落地**的改動值得做？哪些看似相關其實 fankeel 已經做了，或不該做？

使用者原話：「深度閱讀這個文章 還有分析這個 看看我們 FANKEEL 有沒有什麼可以參考的」

## Options

每個候選改動是一個選項；判官挑出最值得先做的一個當 `pick:`，其餘排序、標出「已有」「不做」。初步候選（判官可增刪）：

- A. **Altitude（拉高到結果）**：task.js start / survey 在分類時多問一句「然後呢？」——把使用者說的步驟改寫成結果（「修這個 bug」→「這類 crash 不再出現」），並寫進 design 的成功準則。
- B. **Depth meta-prompt（專家四問）**：design 或 plan 站在動手前，先讓 reader/brain 回答：頂尖專家會多做什麼、最原始的資料在哪、用什麼專業工具、怎麼獨立驗證；結果改寫進 brief。
- C. **外部判準優先於自評**：Felix 明說不要讓模型自評、要能跑的工具給即時回饋。檢查 fankeel 的 verify（verifier、mutator、對手 reviewer、render-reviewer）是否已滿足；缺口在哪。
- D. **困難而具體的目標**（Locke & Latham）：design 的成功準則要求數字目標（如延遲、token、秒數），而非「改善」。
- E. **Range：名詞換動詞、跨領域角色**：design 站列方案時，把任務改寫成動詞並從別的領域借做法；Felix 特別說「做專業者做的事，不要角色扮演語氣」。
- F. **耐久工作流，減少人介入**（crash-free 例子：給模型 crash 報告、版本對 commit、各平台機器，讓它自己重現與驗證）：fankeel 的 away/preanswer、render.json、CI-nightly 是否已是這個；還差什麼。
- G. **Altman：小賭注、不對稱回報、複利**：spike 類任務、/fankeel-ask 的一次性成本、retro 的跨任務複利。是否有可落地點，或只是口號。
- H. 都不做——fankeel 已涵蓋，不需要新規則（每多一條每輪注入的規則都有成本）。

## Background

### Felix Rieseberg, "How to be more ambitious: A tutorial for humans with models"（2026-10-13，摘要轉述）

- 四種野心：Speed（做得更快，最普遍、最無創意）、Altitude（看結果不看單一任務）、Depth（像該領域頂尖專家那樣，深入到原始資料與工具）、Range（借用多個領域）。
- Altitude：一直問「然後呢」。季度復盤例：填範本 → 給全部原始資料分析變化 → 挑最急的三個決策並列正反理由 → 質疑復盤這個格式本身，設計更好的機制、用歷史資料回測、並行跑一段時間。建立耐久工作流讓人更少介入：他從「修這個 crash」改成「讓 app 保持不當機」，並給模型 crash 報告、版本對 commit 映射、各平台機器，讓它自己重現與驗證。
- Depth：要求專業級工具（資料庫、統計模型），而非 markdown 表格；設刻意過高但說成合理的目標並要它持續迭代；拿原始資料檢驗既有假設；建模擬找早期訊號，用沒見過的資料驗證；**用外部判準，最好是模型可以自己跑的工具，不要讓模型自評**。Meta-prompt：改寫任務前先找出專家會多做什麼、最原始的素材、具體方法與工具、獨立驗證方式，再據此改寫 prompt。
- Range：名詞換動詞（出自 Kelley & Littman《The Art of Innovation》），再找處理這些動作的領域；組多專業團隊（分析師、記者、編輯、做空者、鑑識會計師…）；**不要角色扮演——讓模型做該專業者實際做的事，而不是模仿他們的口吻**。
- 前提：模型要有能裝軟體的電腦與資料接入。限制：「Claude，去賺錢」在 2026 對多數生意仍不成立。
- 自我效能：Dantzig 把未解題當作業解開；Bannister 四分鐘一英里 46 天內被追上；Linux「只是興趣」。

### Sam Altman, "How To Be Successful"（摘要轉述）

13 點：複利自己；近乎過多的自信但保持自覺；獨立思考、快速在真實世界測試；會「銷售」；讓冒險變容易（人高估風險、低估回報，下不對稱的小賭注）；專注（做對的問題比工時重要，執行要快）；努力；大膽（難而重要的問題反而容易吸引資源）；意志力；難以被競爭；建立人脈（看成長速度而非履歷）；靠擁有東西致富；內在驅動。

### 使用者貼的 YouTube 整理〈想把 AI 用得好，你得再瘋一點〉

把 Felix 四維度譯成速度、高度、深度、廣度；高度用「然後呢？」追問四層；深度「專家四問」：頂尖專家會多做什麼、看哪些第一手資料、用哪些專業方法工具、做完怎麼證明有用（例：改文案先確認問題真在文案、看客服紀錄與熱點圖、LIFT 模型、5 秒測試、A/B）；給不合理的困難目標；廣度把名詞換動詞（「做首頁」→「5 秒內讓陌生人停下並好奇」），借預告片剪輯、櫥窗設計手法；別怕失敗，問一個 AI 做不到的問題代價只是幾分鐘與一些 token。

## Paths to read

- `skills/fankeel/SKILL.md`, `skills/fankeel-survey/SKILL.md`, `skills/fankeel-design/SKILL.md`, `skills/fankeel-plan/SKILL.md`, `skills/fankeel-verify/SKILL.md`, `skills/fankeel-ask/SKILL.md`
- `agents/` 下各 agent 定義（尤其 fankeel-brain、fankeel-reviewer、fankeel-verifier、fankeel-mutator、fankeel-render-reviewer、fankeel-judge、fankeel-researcher）
- `lib/stages.js`（每輪注入的站規則）、`docs/90-agent/reference/subagents.md`
- `docs/judgements/` 下過去類似的「借鏡」判決（如 karpathy-skills、uncle-bob-measure-not-read、anthropic-review-practice、pace-workflow-vs-fankeel），避免重提已拒絕或已做的
- `docs/90-agent/todo/` 已有的 TODO，避免重複

## What counts as an answer

- 每個候選標明：**已有**（指出 path:line）、**值得做**（指出要改哪個檔、改成什麼、怎麼驗證它有效）、或**不做**（理由，含每輪注入成本）。
- `pick:` 是最值得先做的一項，附一個可以失敗的成功準則。
- 不要把文章的口號直接變成規則；只有能改變某一站產出的才算。

## Answer shape

judge 的七個欄位，`ask human:` 最後；`## 白話` ≤600 字；`## Summary` 放每個候選的比較表（候選 × 已有/值得做/不做 × 證據 path:line × 成本），可以用 ```chartroom 畫一張候選定位圖。

## Answer

pick: A — 在 survey「確認一行 ask」那一步多問一層「然後呢」：步驟式的 ask（修這個 crash、加一個欄位）先改寫成它服務的結果（這類 crash 不再出現），寫進 survey.md 的 `class:` 理由並 `context.js add` 帶進 design，當 design 成功準則表的第一列；class 對著結果判。其餘：C、D、F、G 已有；E 的「不角色扮演」已有、「名詞換動詞」併入 A、「跨領域列方案」不做；B 的驗證／原始資料／工具三問已是機制、「專家會多做什麼」不做；H 不選。
why: 缺口屬實：任務開始只要一行 task（skills/fankeel/SKILL.md:421），survey 輸出沒有目的／結果欄（skills/fankeel-survey/SKILL.md:433-451），design 的準則是「現在失敗、之後通過的測試」（skills/fankeel-design/SKILL.md:190-199、lib/stages.js:259）——任務層級，不是結果層級；實際 survey.md 的 `class:` 理由全在講範圍不講目的（.fankeel/build/task-20261108T023824/survey.md:29）。
why: 落點不花每輪成本：改的是進站才讀的 skill 檔，不是封頂 2400 字、「加一條要用別條去買」的注入塊（lib/stages.js:111-114）；且它會改變兩站產出——survey 的 class（spike/bounded/architectural，lib/stages.js:500-513）與 design 的 `proves it done`。
why: 其他候選多已是機制而非口號：外部判準（skills/fankeel-verify/SKILL.md:32-36、:61、:241-244；agents/fankeel-reviewer.md:14、:53）；數字目標（design:198 效能列要基線、五次、中位數；通用數字門檻已在 judgements/2026-10-29-anthropic-review-practice.md:106 以「假精度」拒絕）；耐久工作流（AWAY_RULE lib/stages.js:645、preanswer :652-654、scripts/suite.js:8 nightly；全無人值守於 docs/90-agent/todo/gate-13.md:22 明確不做）；小賭注／複利（spike class、/fankeel-ask 一次性、retro-all）。
why: 「不要角色扮演」是 fankeel 的構造（docs/90-agent/reference/subagents.md:189-192 以工具與問題形狀定義 agent，agents/fankeel-researcher.md:12 只寫「You are a researcher.」），不需規則；「跨領域多列方案」與 design「一個方案不列目錄」（design:16、:291）相衝；「專家會多做什麼」與 design 規則 2「砍掉 ask 不需要的」（lib/stages.js:258）相衝。
why: 可失敗的成功準則：接下來 10 個新任務裡，凡使用者原話是步驟式（動詞＋物件），survey.md 都含一行結果改寫、design.md 的 `proves it done` 引用它；且 10 個中至少 1 次這一行改變了 class 或準則——否則這條規則沒買到東西，刪掉。
would flip if: 使用者提 ask 時本就慣用結果語（抽 10 份 survey.md 原話都已是結果而非步驟）→ H；或抽查 10 份 design.md 的準則已引用目的而非步驟 → H。
unread: brief 點名的路徑都已由 reader 開過；reader 層級的缺口：subagents.md:708-1135 只 grep 未通讀；docs/90-agent/judgements 另 9 篇借鏡類（tencentdb-agent-memory、graphify、understand-anything 等）未開；lib/considerations.js（away 欄位定義）未開——三者都不影響 pick。brief 寫 `docs/judgements/`，實際目錄是 `docs/90-agent/judgements/`。
delegated: sonnet — skills/fankeel/SKILL.md、skills/fankeel-survey/SKILL.md；opus — skills/fankeel-design/SKILL.md（＋一跳 lib/stages.js:253-279）；sonnet — skills/fankeel-plan/SKILL.md；sonnet — skills/fankeel-verify/SKILL.md、agents/fankeel-verifier.md、agents/fankeel-mutator.md、agents/fankeel-render-reviewer.md、agents/fankeel-reviewer.md；sonnet — skills/fankeel-ask/SKILL.md、agents/fankeel-judge.md、agents/fankeel-researcher.md、agents/fankeel-brain.md；sonnet — lib/stages.js、docs/90-agent/reference/subagents.md、hooks/inject.js（grep）、lib/render.js:777；sonnet — docs/90-agent/judgements/（karpathy-skills、uncle-bob-measure-not-read、anthropic-review-practice、pace-workflow-vs-fankeel、pstack-video-summary、cursor-plugins-pstack、ponytail-5-diff）；sonnet — docs/90-agent/todo/（499 檔 grep）；sonnet — scripts/、lib/、skills/、docs/90-agent/reference 的 away/preanswer/nightly/render.json/CLASSES/retro/crash grep。我自己：10 處 path:line 抽查、.fankeel/build/**/survey.md 的 class/unknown 行 grep、lib/chartroom/core/format.js:1-71 與 fields.js:1-90（只為畫板格式）。
checklist: 1 skills/fankeel + fankeel-survey：開始／分類有無結果改寫或成功準則 — answered（none；只要一行 task）；2 skills/fankeel-design：成功準則、數字、替代方案、動詞改寫、專家追問 — answered（準則＝測試；效能列有數字；一個方案；無動詞／專家）；3 skills/fankeel-plan：動手前專家／原始資料前置 — answered（none；reviewer 只查覆蓋與 Files 一致）；4 verify + verifier/mutator/render-reviewer/reviewer：外部判準與缺口 — answered（機制齊；缺口：文件文字、quality 行、突變非強制）；5 ask + judge/researcher/brain：一次性成本、角色扮演、原始資料 — answered（無 persona；researcher 分級 official/primary/secondary）；6 lib/stages.js + subagents.md：每輪注入成本與規則 — answered（2400 封頂、每站都頂到；無結果／專家字眼）；7 judgements 借鏡類：已拒／已做 — answered（無人提過結果改寫；standing rule「不重複抄」）；8 todo 重疊 — answered（無 open TODO 涉成功準則優先／野心；gate-13 不做無人值守）；9 away/preanswer/nightly/render.json/spike/retro/crash 定義 — answered（皆有；crash 報告接入 none）。
ask human: nothing

## 白話

最值得先做的一件：survey 確認任務那一步，多問一句「然後呢」，把「修這個 bug」這種步驟改寫成它要達到的結果（「這類 crash 不再出現」），再讓 design 的成功準則對著那個結果寫。
就像去看醫生說「給我止痛藥」，好醫生會先問「哪裡痛、想恢復到什麼程度」再開藥——fankeel 現在是照步驟直接開藥。
其他幾項 fankeel 多半已有：不讓模型自評（verify 只認指令輸出、對手審稿只找漏洞）、離開時自己跑、spike 小賭注、retro 複利；「不要角色扮演」本來就是它的做法。
「一律要數字」和「多列幾個方案」反而和既有設計相衝，不做。
這條新規則放在進站才讀的 skill 裡，不佔每輪注入的字數；十個任務內若沒有一次改變分類或準則，就刪掉。

## Summary

### 兩篇文章對上 fankeel：九條核對線的結果

**1. 任務開始與 survey（reader sonnet）。** 開始只問一行 task（skills/fankeel/SKILL.md:421 "Ask for a one-line `task`"），任務「來自使用者」原樣接收（:111）。survey 的輸出欄位是 map 摘要、scanner、findings、`planned, not built:`、`not found:`、`unknown:`、`skipped:`、`users:`、`considerations:`、`class:`、`route:`（skills/fankeel-survey/SKILL.md:433-451），沒有任何目的／結果／驗收欄；選項一核准的是分類（:454）。全檔沒有「然後呢」或成功準則。最接近的是 user-map 步驟問「角色來解決什麼問題」（:297-301），但只在有前端的專案。spike 類在 skills/fankeel/SKILL.md:143。抽查 :421 屬實。我另 grep 了 .fankeel/build 下 12 份 survey.md 的 `class:` 行：理由全是範圍描述（「流程都已存在，只是加一個欄位」task-20261108T023824:29、「逐條修補既有程式與文件」task-20261107T032623:81），一份把「目標不明」放在 `unknown:`（task-20261107T221554:11-15）——實務上也沒有結果改寫。

**2. design（reader opus）。** 成功準則是「現在失敗之後通過的測試」（skills/fankeel-design/SKILL.md:190-192；lib/stages.js:259 同句注入），Ask→Criterion 表四列（:194-199）：加驗證→測試；修 bug→同介面重現、repro 先紅後綠、`Root cause`；加速→基線、限制因子、至少五次、中位數與範圍；重構→先釘行為。只有效能列要數字。一個方案不列目錄（:16、:24、:291）。研究派送只在重用梯第 4／5 階「平台今天怎麼做」時送一個 researcher（:70-72）。沒有動詞改寫、跨領域、專家、角色扮演字眼。:206「若有更簡單做法或 ask 本身看來不對，動手前就說」是最接近 altitude 的一句。抽查 :188-206 屬實。

**3. plan（reader sonnet）。** 動手前沒有專家／原始資料／上游文件前置（skills/fankeel-plan/SKILL.md 全檔無），唯一前置是讀 map、CLAUDE.md、lockfile、測試（:115-125）。reviewer 只問「design 哪些承諾沒任務、哪個任務的 Files 與正文不符」（:388-392，抽查屬實）。每任務必有 Files／Interfaces／Dispatch 與紅綠步驟（:154-320），無 proof 欄。無數字目標、無 spike 字眼。

**4. verify 與四個 agent（reader sonnet）。** 外部判準是整站的骨架：「NO COMPLETION CLAIM WITHOUT FRESH VERIFICATION EVIDENCE」（skills/fankeel-verify/SKILL.md:32-33）、「這則訊息沒跑驗證指令就不能說它過」（:36）、數字只收「一條指令原始、未截斷的輸出」（:61）、紅旗清單禁 should/probably/Great/Perfect（:90-95）、「agent 的報告」不算證據要看 VCS diff（:59）。verifier 自己跑（agents/fankeel-verifier.md:23）；mutator 一次一個突變、只准 `node --test`、還原後 `git diff --stat` 為證（agents/fankeel-mutator.md:27-38）；render-reviewer 對 mockup 與 render.json 角色出矩陣，disposition「derived, not felt」（agents/fankeel-render-reviewer.md:93）；adversary 四問「跑了沒／對什麼跑／可能失敗嗎／分母」（verify:241-244，抽查屬實），只回它打掉的列（:246；agents/fankeel-reviewer.md:14「you return only what you defeat」、:53「Do not praise」），confirmer 換模型（:300-309），gate 由 hook 強制（:337-338）。殘餘自評處：文件文字由 reader 讀（:107-108、:141）、`quality: ship|polish|rework` 看圖判（render-reviewer:105）、突變非強制且接受 `no negative path`（verifier:46-47）、總裁決留在 session（:229）。殺率一項 uncle-bob 判決已借（judgements/2026-10-28-uncle-bob-measure-not-read.md:64）。

**5. ask／judge／researcher／brain（reader sonnet）。** 四檔沒有 persona 指令，身分句只是「You are a researcher.」（agents/fankeel-researcher.md:12）；最接近「做專業者做的事」的是「不要憑記憶說一頁會寫什麼——開它」（researcher:73、brain:164、judge:50-52）。researcher 只算開過的頁（:30-32），來源分級 official／primary／secondary（:33-37）。/fankeel-ask 一次一判（skills/fankeel-ask/SKILL.md:18-19，抽查屬實），成本一個 judge 加 readers（:42-43），只由使用者觸發（:29-30）。brain 無結果／數字注入。retro 只在 land 使用者選 匯出並回顧 後派（brain:87-88）。

**6. lib/stages.js 與 subagents.md（reader sonnet）。** 注入由 hooks/inject.js 在每個 prompt 前送（inject.js:4），整塊封頂 2400 字（lib/render.js:777），每站都在頂（stages.js:617-618），「加一條要買不是送」（:111-114，抽查屬實）。design 七條規則全文（:257-263，抽查屬實）含「Name what would prove it done」但無結果／然後呢／數字／專家字眼；survey 八條（:225-232）第 5 條「Get the one-line ask confirmed」是 A 的掛點。16 個 subagent 中讀者類沒有 Edit/Write（subagents.md:35-36）；agent 由「問題的形狀」而非工具或人設區分（:189-192）。

**7. 過去借鏡判決（reader sonnet）。** karpathy-skills：pick A 已涵蓋（judgements/2026-10-26-karpathy-skills.md:50，抽查屬實），standing rule「實質已有的規則不抄第二份」（:54）；uncle-bob：借四件小東西含殺率（:64）、拒單 agent 與放鬆 tests-first（:120-126）、引 optimise-own-first（:130）；anthropic-review-practice：只借事故回放 eval（:66），拒「信心 ≥80」數字為假精度（:106），retro 兩包才改（:110）；pace-workflow：只借一句（:63）。七篇都沒提結果改寫、然後呢、專家四問、角色扮演、小賭注——A 不是重提。

**8. TODO（reader sonnet）。** 499 檔，沒有 open TODO 涉成功準則優先、結果框架、專家、角色扮演、野心。TODO 本體已有 `完成條件：` 慣例且多數帶數字（station-1.md:4、hooks-1.md:29、eval-3.md:16、model-5.md:15）。gate-13.md:22「決定不做無人值守自動回答關卡」（抽查屬實），gate-22 以 preanswered 重開；land-10.md:26、test-17.md:4 nightly 兩層已做。

**9. 既有機制定義（reader sonnet）。** AWAY_RULE：離開時關卡取 Recommended，但 push／刪除／merge／launch 仍停人（lib/stages.js:645）；preanswer 每站存答（:652-654）；`--nightly` 跑 suite.json 的 nightly 層供 CI 排程（scripts/suite.js:8、:51、:161-162）；ci-status.js 推後讀 CI；CLASSES 三類 spike／bounded／architectural（lib/stages.js:500-513，抽查屬實），無 experiment 類；retro 讀逐字稿提 skill／CLAUDE.md diff 等人核（agents/fankeel-retro.md:3），retro-all 跨 bundle 只改「重複出現的」（skills/fankeel-retro-all/SKILL.md:3；record-2.md:4 兩包門檻）。crash 報告／telemetry／版本對 commit：skills/ 無任何命中。

### 候選比較表

| 候選 | 判定 | 證據 path:line | 成本（每輪／每站） |
|---|---|---|---|
| A 拉高到結果 | **值得做** | 缺口：skills/fankeel/SKILL.md:421；skills/fankeel-survey/SKILL.md:433-451；design:190-199；survey.md 實例 task-20261108T023824:29 | 每輪 0 字；survey skill +約 6 行、design 表 +1 列（進站讀一次） |
| B 專家四問 | 部分已有，餘不做 | 驗證→verify:241-244；原始資料→stages.js:225-226 scanner／map、researcher:33-37 分級；工具→verify:61、mutator；「多做什麼」衝 stages.js:258 | 若加一段 design 前置：每站一段、產出不可驗 |
| C 外部判準 | **已有** | verify:32-36、:59、:61、:90-95；verifier:23；reviewer:14、:53；render-reviewer:93；verify:337-338 | 缺口（文件文字、quality 行、突變非強制）已知，殺率已有 TODO；不加規則 |
| D 困難而具體 | **已有**（具體）；「一律數字」不做 | design:190-199（準則＝可失敗的測試）、:198（效能列數字）；verify:61；anthropic-review:106 拒通用數字 | 加「一律數字」＝假精度 |
| E 名詞換動詞 | 併入 A | 同一動作：步驟→結果 | 隨 A |
| E 不角色扮演 | **已有**（構造） | subagents.md:189-192；researcher:12；judge:12 | 0 |
| E 跨領域列方案 | 不做 | 衝 design:16、:24、:291「一個方案」 | 與 one-approach 相衝 |
| F 耐久工作流 | **已有**；crash 接入不做 | stages.js:645、:652-654；suite.js:8、:161-162；gate-13.md:22；design:197 要求同介面重現 | crash／telemetry 是專案資料面，不屬插件 |
| G 小賭注／複利 | **已有** | spike stages.js:501-503；ask:18-19、:42-43；retro.md:3；retro-all:3；record-2.md:4 | 口號部分不做 |
| H 都不做 | 不選 | karpathy:54、stages.js:111-114 的 standing rule 本身支持 A 的放法（不進注入塊） | — |

```chartroom
{"chartroom":1,"title":"62 候選定位：已有 / 值得做 / 不做","root":"root"}
{"view":"root","title":"候選 × 判定","dir":"LR"}
{"node":"A","in":"root","label":"A 拉高到結果（然後呢）","shape":"round","lane":"值得做","note":"survey 確認 ask 時改寫成結果；design 準則第一列"}
{"node":"E1","in":"root","label":"E 名詞換動詞","shape":"rect","lane":"值得做","note":"與 A 是同一個動作，併入"}
{"node":"C","in":"root","label":"C 外部判準","shape":"rect","lane":"已有","note":"verify 只認指令輸出；對手審稿只回漏洞"}
{"node":"D","in":"root","label":"D 具體目標","shape":"rect","lane":"已有","note":"準則＝會失敗的測試；效能列要基線與中位數"}
{"node":"F","in":"root","label":"F 耐久工作流","shape":"rect","lane":"已有","note":"away／preanswer／nightly；全無人值守已決定不做"}
{"node":"G","in":"root","label":"G 小賭注與複利","shape":"rect","lane":"已有","note":"spike 類、一次性 ask、retro-all"}
{"node":"E2","in":"root","label":"E 不角色扮演","shape":"rect","lane":"已有","note":"agent 以工具與問題形狀定義"}
{"node":"B","in":"root","label":"B 專家四問","shape":"rect","lane":"不做","note":"驗證／原始資料／工具三問已是機制；「多做什麼」與 design 減法相衝"}
{"node":"E3","in":"root","label":"E 跨領域列方案","shape":"rect","lane":"不做","note":"design 只收一個方案"}
{"node":"H","in":"root","label":"H 都不做","shape":"rect","lane":"不做","note":"A 有實際缺口且不佔每輪注入"}
{"edge":"e1","in":"root","from":"E1","to":"A","label":"併入","arrow":"end"}
{"edge":"e2","in":"root","from":"B","to":"C","label":"驗證一問已在 verify","arrow":"end","dash":true}
```

### A 的具體改法與驗證

- **改哪裡 1：`F:\ymlab\fankeel\skills\fankeel-survey\SKILL.md`**，在 stages.js:229「Get the one-line ask confirmed」對應的確認段落加一段（約 6 行）：當 ask 是步驟（動詞＋檔案／bug／欄位）而不是結果時，確認問題的選項一把它改寫成它服務的結果——問一層「然後呢」（「修這個 crash」→「這類 crash 不再出現」；「做首頁」→「陌生人 5 秒內停下」）；`class:` 對著結果判（結果牽動新子系統即 architectural，只求一個答案即 spike）；改寫寫進 `class:` 的理由並 `context.js add`；ask 本身已是結果時照抄不加字。
- **改哪裡 2：`F:\ymlab\fankeel\skills\fankeel-design\SKILL.md:194-199`** Ask→Criterion 表加一列：「一個沒說目的的步驟（修這個 crash）」→「先寫它服務的結果（這類 crash 不再出現），再寫測它的測試：這次的 repro，加一個涵蓋同類的檢查」。
- **不改**：lib/stages.js 注入塊與 survey 模板（每站都在 2400 頂，加字要砍別條）。
- **怎麼驗證它有效（可失敗）**：接下來 10 個新任務，凡原話是步驟式，survey.md 都含一行結果改寫且 design.md 的 `proves it done` 引用它；10 個中至少 1 次改變了 class 或準則。任一條不成立，就刪掉這段——與 stages.js:113「買不是送」同一邏輯。可另開一條 TODO 追蹤這 10 個任務的抽查（TODO 已有 `完成條件：` 慣例）。

### 抽查結果

十處 path:line 全部與 reader 所述一致：skills/fankeel/SKILL.md:421、skills/fankeel-design/SKILL.md:188-206、skills/fankeel-plan/SKILL.md:386-392、skills/fankeel-verify/SKILL.md:239-246、skills/fankeel-ask/SKILL.md:16-20、lib/stages.js:110-115、:255-264、:500-513、docs/90-agent/judgements/2026-10-26-karpathy-skills.md:50-55、docs/90-agent/todo/gate-13.md:20-23。無一處與摘要不符。

### 沒做到的

- 沒寫 context.md：派送沒給 session id，`context.js add --session` 無從填。值得後續帶走的一條事實是「survey.md 的 `class:` 理由實務上只寫範圍不寫目的（task-20261108T023824/survey.md:29 等 12 份）」。
- subagents.md:708-1135 只 grep；judgements 另 9 篇借鏡類未開；lib/considerations.js 未開。三者都不會改變 A 的缺口事實或 standing rule。
