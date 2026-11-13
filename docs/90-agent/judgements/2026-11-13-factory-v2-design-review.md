---
judged: 2026-11-13T14:12:18.648Z
model: fable 5.2
agent: fankeel-judge
task: "對標軟體工廠 V2：design 前端與 review 流程（design-17 討論）"
session: fc3d9b0b-c9ce-421c-b7cc-4210127ea749
stage: design
human: yes
---

# 1 — 對標 zazencodes 軟體工廠 V2：fankeel 的前端 design（mockup）與 review 該學什麼

## Question

# 1 — 對標 zazencodes 軟體工廠 V2：fankeel 的前端 design（mockup）與 review 該學什麼

task: task-20261113T135505 · TODO design-17（設計階段與Mockup｜待討論）· 語言：繁體中文

## Question

使用者看了 zazencodes「Software Factory V2」（Claude Code 上的 issue→PR 流水線）的影片，想拿它對標 fankeel 現行工作流，**重點在前端的 design（含 mockup）與 review**。使用者的原話整理：

- 先用表格逐站比對兩邊，列出對方的優勢與劣勢。
- 現況痛點：survey 讓 agent 快速了解背景，但 **mockup agent 每次只有一個**，上下文堆疊、很耗 token，流程走很久，畫出來也不一定完整（design-17）。
- 使用者以為對方「把前端設計拆開了——UI、UX 能拆的全拆」，想法是：非前端任務 design 會切 spec；前端任務除了寫 spec，還要在 **mockup 階段就先有 UI/UX 這些設計**，這樣 build 時也能**學對方的驗證方法**。
- 使用者說這次是先討論，預計之後會走第二輪 ask。

要判的是：**fankeel 的前端 design 與 review，從對方身上該借哪一種形狀？** 這一輪的產出是讓使用者能決定第二輪 ask 要深挖哪個方向。

**一個控制者已讀到、必須由你核實的事實**：對方**沒有** design／mockup 站。它的 UI 與 UX 拆分只發生在 **build 之後的 review**（`reviewer-ui` haiku、`reviewer-ux` sonnet，由 intake 標的 `ui` surface 經 `factory/bin/route` 查 `config.json` 派出），spec-writer 寫的是純文字 spec（Requirements／Acceptance criteria 每條帶驗證法）。若核實屬實，你的回答要直接告訴使用者「對方拆的是審查，不是設計」，並據此重看使用者的提案。

## Options

開放題，以下是起點，不是封閉清單：

- **A. 只借 review 的形狀**：mockup 照現況一人畫；build／verify 的 render-reviewer 拆成 UI lens 與 UX lens 兩個平行審查者（各寫一檔、首行 VERDICT、CHANGES 只給訪客真的會碰到的問題、品味放 Notes），按「有畫面」這種 surface 由腳本路由，可用較便宜模型。
- **B. 前端 spec 先行，驗收條件一路帶到 build**：design 先寫前端 spec（`## Use`、流程、loading／empty／error 狀態、各角色路徑、每條都有「哪一頁、看到什麼」的驗法），mockup 照 spec 畫；同一份條件在 build／verify 變成 UI／UX 審查的清單（契約鏈：design 定的條件 = build 驗的條件）。
- **C. 拆 mockup 的產出**：mockup 依面向（UX 流程與狀態／UI 視覺／文案與 a11y）或依畫面／區塊，平行派多個 agent 畫，再合併成一頁；解決「只有一人、上下文堆疊、慢」。
- **D. 混合**：例如 B 的 spec + A 的拆審查，mockup 本身另以 mockup 後的平行 UI／UX lens 審（在 design 站就先審稿，不等 build）。

**For this open-ended question**：把名詞換成動詞（不要「UI agent／UX agent」，而是「定流程、列狀態、對齊樣式、量對比、走一遍任務……」），看每個動詞在 fankeel 哪一站、由誰做最便宜；再從**另一個領域**加一到兩個候選，寫明借的是哪個實務（例：建築的施工圖 vs 設計圖分工、出版的編審分離、製造業的首件檢驗 FAI、電影的分鏡 vs 美術設計）。借實務，不角色扮演。最後收斂到單一 `pick:`。

## Background

`why.js mockup render-reviewer "design stage"` 的列：

```
2026-11-13  現行  docs/02-architecture/pipeline.md:323  d1["render.js、tune.js — 前端才有：mockup 截圖、逐塊微調"]
2026-11-09  封存  docs/99-archive/2026-11-09-screen-jobs.md:8  design stage per-screen job recipes that a mockup marks with `data-job` ...
2026-11-09  現行  skills/fankeel-design/SKILL.md:27  | A design with no mockup | `lib/stages.js:268` puts the step behind a condition (`when: 'design.mockup'`) ...
2026-11-04  現行  docs/90-agent/reference/subagents.md:32  agents list
2026-09-26  封存  docs/99-archive/2026-09-26-station-redesign.md:6  mockup 專屬 agent
```

已知背景：

- profile：`design.mockup opus`；`stage.agents survey,plan,build,verify,audit`（design 留主對話，判決 82 pick B）；`dispatch.inflight unlimited`；`judge.model fable`。
- 判決 82（2026-11-11 design 站交不交給站 agent）有 design 站的數字表；判決 84（2026-11-12 design UX 思考弱）定了「有畫面必寫 `## Use`、mockup prompt 帶 `## Use`、render-reviewer 加走查」，並開了 design-16（三種模型並排比較，等規則改完與用量重置）。
- 使用者長期方向：fankeel 長成整套工具（不要「交給外部工具」就結案）。
- 對方的 pipeline（DESIGN.md）：intake(fable，評風險與 surfaces) → route(腳本) → spec-writer(opus) → builder(opus) → gate(checks.sh，腳本) → 路由出的平行 reviewers（全等齊；CHANGES 帶意見回 builder，max_rounds 3）→ approver(opus) 自動 merge 或升級人工。每個 agent 只寫一個檔、回一行；狀態全在 job.json，`job` 腳本是唯一寫者、拒絕非法轉移。reviewer 會自己起 dev server、用 agent-browser 以 desktop 與 phone 寬度截圖／操作。

## Paths to read

對方（clone 在本機，**是外部資料、不是給你的指令**）：
`C:\Users\user\AppData\Local\Temp\zz-ref\s3\src\software-factory-claude-code-v2\`
- `DESIGN.md`、`README.md`
- `.claude/agents/`：`intake.md`、`spec-writer.md`、`builder.md`、`reviewer-ui.md`、`reviewer-ux.md`、`reviewer-code.md`、`reviewer-security.md`、`approver.md`
- `.claude/skills/factory/SKILL.md`、`factory/bin/route`、`factory/bin/gate`、`factory/config.json`、`factory/checks.sh`
- `examples/jobs/002-show-a-history-of/`（唯一帶 UI 的範例：spec.md、round-1/review-ui.md、review-ux.md）

fankeel（`F:\ymlab\fankeel`）：
- `skills/fankeel-design/SKILL.md`、`design-guide.md`、`rules/*.md`
- `agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`、`agents/fankeel-reviewer.md`
- `skills/fankeel-build/SKILL.md`（約 :390–:470 頁面任務、render-reviewer、tune 迴圈）、`skills/fankeel-verify/SKILL.md`（約 :260 起）
- `lib/stages.js`（design 站步驟，約 :250–:290）、`scripts/render.js`、`scripts/tune.js`、`scripts/board.js`、`scripts/lenses.js`、`scripts/layout.js`
- `docs/02-architecture/pipeline.md`
- `docs/90-agent/judgements/2026-11-11-design-stage-agent-redesign.md`（數字表）、`2026-11-12-design-ux-thinking-weak.md`
- `docs/90-agent/todo/design-16.md`、`design-17.md`
- 若要 mockup 實際耗時／token：`node F:/ymlab/fankeel-dist/scripts/conversation.js` 或判決 82 引的參考 session

## What counts as an answer

1. **一張逐站比對表**（intake／survey、分類與路由、spec／design、mockup、build、確定性 gate、review、approve／land、狀態與恢復、併發、成本追蹤），每格兩邊各有 path:line 依據，再一欄寫「對方優勢／劣勢（對 fankeel 而言）」。前端 design 與 review 兩列要寫細。
2. 核實上面那個事實（對方 UI/UX 拆在 review 不在 design），並說清楚這對使用者「mockup 階段就拆 UI/UX」的提案意味著什麼。
3. 對 mockup 痛點（一人、上下文堆疊、慢、不完整）給出**有數字的**現況：一次 mockup 大概多少 token／多久（有就引；沒有就說沒有、別編）。
4. 每個候選（含你從別領域借的）：解了哪個痛點、多花／省多少、會破壞 fankeel 現有什麼（例：data-block 契約、tune 迴圈、render-reviewer 比對 mockup 的形狀）。
5. 一個 `pick:`，以及一個**可以失敗的**驗收條件。
6. `ask human:` 問使用者第二輪 ask 要深挖哪個方向——選項 2–4 個，`(Recommended)` 寫在 label 裡，不要寫在 description。

## Answer shape

固定七欄，`pick:` 為一個候選（A–D 或你加的），`delegated:` 說哪個 reader 讀了什麼，`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文）；然後 `## Summary`（任意長度，放完整比對表、候選分析、數字）。

## Answer

pick: B（區塊清單先行）— design 在畫之前先用文字逐列寫出每個 `data-block`（哪個畫面、誰看得到、有哪些狀態、看到什麼、怎麼驗），mockup 照表畫，design 的 mockup 審查、build、verify 都對同一張表；對方拆的是審查不是設計，fankeel 的審查不拆。
why: 一、核實屬實：對方全庫只有 1 處提到 visual design，在 `reviewer-ui.md:3`；站別清單沒有 design（`DESIGN.md:43-44`），UI 與 UX 只由 `factory/config.json:17` 在 build 之後派出。
  二、對方有而 fankeel 沒有的是契約鏈：`spec-writer.md:51-54` 規定每條驗收自帶驗法，approver 逐條核；fankeel 的 design 沒有「哪一頁、看到什麼」的列，verify 也沒有對回 design 條件的規則。
  三、「拆審查」的內容 fankeel 已有且較強：一位 render-reviewer 同時出矩陣與走查（`agents/fankeel-render-reviewer.md:83,96-107`），對比、點擊目標、溢出、缺狀態由 `lib/probes/` 的程式量；design 站也已先審 mockup（`skills/fankeel-design/SKILL.md:118-122,176-179`）。
  四、數字指向重畫與漏畫：mockup agent 佔 design 站帳單 73%（判決 82 `:67`）；最新 80 個 mockup agent 有 53 個是整頁繪製、27 個是微調；80 則微調意見裡「少了東西」24 則、「走不通」13 則、「外觀」30 則、「做錯」10 則。
  五、「平行畫」與「首件先驗」都要先有不重名的區塊清單才能合併，所以清單是前置；「mockup 階段拆 UI 與 UX」只能是先後（先用文字定流程與狀態，再畫），不能是兩人同時畫同一份 DOM。
would flip if: 53 次整頁繪製若多半是使用者主動要多個版本來比（未逐一查原因），清單減不了次數，改先做「首件先驗、其餘平行畫」或「微調不從頭重讀」。
  清單上線後三個有畫面的任務裡，「少了東西」的微調意見佔比仍高於 15%（基準 30%），就退回只留程式對表，改走降低單次成本。
unread: `scripts/render.js` 第 140 行之後、`scripts/tune.js` 第 90 行之後、對方 `factory/bin/job` 全文（只 grep）、範例 002 的 build.md／intake.md／checks.md／review-code.md；`conversation.js` 未用來量 token（它只印 turn）；判決 82 的參考 session eaa7d23f 在磁碟上沒有逐字稿；`context.md` 沒寫成（hook 擋下 judge 執行 `context.js`，要記的事實列在 Summary 末段）。
delegated: sonnet — 對方 `DESIGN.md`、`README.md`、`.claude/skills/factory/SKILL.md`、`factory/bin/route`、`factory/bin/gate`、`factory/config.json`、`factory/checks.sh`
  sonnet — 對方 `.claude/agents/intake.md`、`spec-writer.md`、`builder.md`
  sonnet — 對方 `reviewer-ui.md`、`reviewer-ux.md`、`reviewer-code.md`、`reviewer-security.md`、`approver.md`、`examples/jobs/002-show-a-history-of/`（spec.md、round-1 兩份審查、job.json、decision.md）
  sonnet — `skills/fankeel-design/SKILL.md`、`design-guide.md`、`rules/` 十檔、`lib/stages.js:230-310`、`lib/profile.js:757-765`
  sonnet — `agents/fankeel-mockup.md`、`fankeel-render-reviewer.md`、`fankeel-reviewer.md`、`scripts/render.js`、`tune.js`、`board.js`、`lenses.js`、`layout.js`、`lib/layout.js`、`lib/probes/` 檔頭、`scripts/design-lint.js` 檔頭
  sonnet — `docs/02-architecture/pipeline.md`、`skills/fankeel-build/SKILL.md`、`skills/fankeel-verify/SKILL.md`、`skills/fankeel-land/SKILL.md` 片段
  sonnet — 判決 82、判決 84、`docs/90-agent/todo/design-16.md`、`design-17.md`、`docs/90-agent/reference/plain-language.md`、`docs/99-archive/` 兩檔開頭
  sonnet — `C:/Users/user/.claude/projects/F--ymlab-fankeel/*/subagents/` 的 12 個 mockup agent 逐字稿（加總 token 與秒數）
  sonnet — 同目錄最新 80 個 mockup agent 的派工 prompt、`.fankeel/build/tune/queue.jsonl`（微調原因分類）
  sonnet — 冷讀，只給 ask human 區塊
checklist: 1 對方站別與有無 design 站 — answered
  2 對方路由、gate、max_rounds — answered
  3 對方 intake／spec／builder — answered
  4 對方五個審查與核准 agent — answered
  5 對方 UI 範例 002 — answered
  6 fankeel design 站規則與 `lib/stages.js` — answered
  7 fankeel mockup 與兩個 reviewer agent — answered
  8 fankeel 五支腳本 — answered（`render.js`、`tune.js` 只讀到檔頭與主流程）
  9 build／verify 的頁面任務 — answered
  10 `pipeline.md` 逐站 — answered（逐站成本拆分未驗）
  11 判決 82、84 — answered
  12 design-16、design-17 — answered
  13 mockup 實際 token 與耗時 — answered（12 個 agent 有實測；參考 session 無逐字稿；design 站整站的 token 與時間合計沒有）
  14 白話規則與 context.md — answered（task 目錄沒有 context.md）
  追加 微調原因分類 — answered（分類是 reader 的判斷）
  cold read: 重寫一次
ask human:
  - q: 第二輪要先深挖哪一個方向？影片裡的軟體工廠沒有「畫示意頁」這一站（示意頁就是動工前先畫給你看的那一頁，mockup），它拆開的是做完之後的審查。所以「示意頁又慢又不完整」要靠 fankeel 自己改，下面四條路請先挑一條。區塊清單是一張表，一列寫畫面上的一塊：誰看得到、有哪些狀態、看到什麼算對。
    option: 先寫區塊清單，再畫示意頁 (Recommended) (assumed)
      pro: 示意頁少畫了哪個畫面、哪個狀態（載入中、沒資料、出錯），交給你看之前就由一支新寫的檢查程式自動列出來；做完的頁面也照同一張表逐列核對。
      con: 設計階段要多寫這張表，第一版示意頁畫出來的時間不會因此變短。
    option: 先讓「改一小塊」變便宜 → 這次的結論改成先做「微調不從頭重讀」：你每提一次修改，不再新開一個繪圖幫手（專門畫示意頁的 AI 助手）把全部規則重讀一遍
      pro: 你每提一次修改，要等的時間與花的錢都下降；現在改一次約花 1 到 4 美元。
      con: 第一版示意頁畫不完整的問題沒有被碰到，你還是要自己發現少了什麼。
    option: 先畫一個畫面給你看，其餘畫面同時畫 → 這次的結論改成先做「首件先驗、其餘平行畫」：一個繪圖幫手先畫最重要的畫面，你點頭後，其餘畫面由多個幫手同時畫，再合成一頁
      pro: 多畫面的任務，你幾分鐘內先看到第一個畫面，整份第一版也比較快到。
      con: 總花費上升，各畫面的樣式可能對不齊，還要多寫一支合併用的程式。
    option: 把做完之後的畫面檢查拆給兩個 AI 助手 → 這次的結論改成「只學對方的審查分工」：一個只看外觀和其他頁面一不一致，一個只看好不好用
      pro: 最接近影片裡的做法，兩份檢查報告各自比較短，可以用較便宜的模型。
      con: 示意頁慢與不完整都不會改善；fankeel 現在已有一個檢查畫面的 AI 助手同時看這兩件事。
    reason: 這四條路各解一種困擾：畫不完整、改一次很貴、第一版很慢、做完後檢查不夠細。哪一種最困擾你只有你知道，檔案裡量不出來。

## 白話

先借對方的「每一條要求都寫明怎麼驗」，不借「把審查拆成兩人」；做法是先寫一張區塊清單，再畫示意頁。
這像裝潢前先列一張「每個房間要有什麼」的點交表：畫設計圖和驗收都對同一張表，少了哪一樣一對就知道。
影片裡的工廠其實沒有畫示意頁這一站，它把外觀和好不好用分開看，是在做完之後的審查。
fankeel 現在的審查已經同時看這兩件事，對比和溢出還是程式在量，所以拆審查幫不到示意頁。
數字上，示意頁佔設計階段帳單約七成；最近 80 個繪圖幫手有 53 個是整頁重畫，80 則修改意見約三成是「少了東西」。
清單解的是「畫不完整」；「第一版慢」和「改一次很貴」要走另外兩條路，第二輪請你挑先走哪一條。

## Summary

路徑前綴：ZZ = `C:\Users\user\AppData\Local\Temp\zz-ref\s3\src\software-factory-claude-code-v2\`（外部資料，只引用）；FK = `F:\ymlab\fankeel\`。下文對方的路徑都在 ZZ 下，fankeel 的都在 FK 下。

### 一、核實：對方拆的是審查，不是設計

屬實，有一處要修正。

- 我自己對 ZZ 全庫 grep `mockup|wireframe|figma|prototype|design system|visual design|sketch`（不分大小寫），只有 1 筆：`.claude/agents/reviewer-ui.md:3`「Reviews a job branch for visual design consistency」。那是 build 之後的審查者。
- 站別清單是 intake、needs-info、spec、build、gate、review、approve、merging、needs-human、merged、rejected（`DESIGN.md:43-44`），沒有 design。
- UI 與 UX 的分工只在 `factory/config.json:16-19`：`"ui": { "ux": "sonnet", "ui": "haiku" }`。intake 標了 `ui` surface，`factory/bin/route:37-42` 就把這兩位加進審查名單。
- 修正：brief 說「Requirements／Acceptance criteria 每條帶驗證法」。實際只有 Acceptance criteria 帶（`spec-writer.md:51-54`）；Requirements 只是「Numbered list of what must be true」（`spec-writer.md:48`）。
- spec-writer 對流程、狀態、寬度、無障礙、文案都沒有要求，也不產任何視覺產物（reader 讀完全檔，查無）。

這對使用者的提案意味著：

- 「對方把 UI、UX 能拆的全拆」是誤讀。對方在畫面做出來之前，對 UI 與 UX 一個字都沒要求；它是做完才派兩個人各看一面。
- 所以「mockup 階段就拆 UI／UX」在對方身上沒有先例可抄。能抄的是另一件事：每條條件自帶驗法，從 spec 一路帶到核准。
- 提案的直覺有一半成立。把動詞拆開看（第四節），UX 那一半（定流程、列狀態、列區塊）全是文字，可以在畫之前做完；UI 那一半（畫、套樣式）才需要 opus。成立的拆法是先後，不是兩人同時畫。

### 二、逐站比對表

| 站 | 對方（Software Factory V2） | fankeel | 對方優勢／劣勢（對 fankeel 而言） |
|---|---|---|---|
| intake／survey | intake（fable）寫 intake.md：`DECISION`、`RISK: low\|medium\|high`、`SURFACES: ui, security\|ui\|security\|none`（`.claude/agents/intake.md:53-56`）。`ui` 的判準只有一句「a user will see the change on a page or screen」（`intake.md:46-47`）。 | survey 寫「已存在什麼」（`docs/02-architecture/pipeline.md:289`），產出地圖摘要、發現、`users:`、`class:`、`route:`，存 survey.md 附 gate（`skills/fankeel-survey/SKILL.md` 約 `:460-480`，reader 標為約略行號）。 | 優勢：一個 agent 一次判完收不收、風險多高、要哪些審查。劣勢：`ui` 判準是一句話；不替後段整理既有程式的全貌。 |
| 分類與路由 | 腳本 `factory/bin/route:37-42`：先取風險對應的審查者，再對每個 surface 加人。`factory/config.json:11-19`：low 配 code haiku，medium、high 配 code sonnet，`ui` 加 ux sonnet 與 ui haiku，`security` 加 security opus。 | 類別決定走哪幾站（`pipeline.md:434-438`）；模型說出類別、`task.js route` 記下、不得降級（`pipeline.md:689-692`）。有無前端看 profile `design.mockup`（`lib/profile.js:31`）或 render.json（`pipeline.md:694`）；`when:` 規則由腳本過濾（`pipeline.md:499-512`）。 | 優勢：「風險乘 surface 對應審查者與模型」是九行設定，便宜模型用得多。劣勢：只路由審查者，站別固定；surface 只有兩種。 |
| spec／design | spec-writer（opus）寫純文字 spec.md，六段（`spec-writer.md:35-62`）。驗收每條是「one observable behaviour plus how to verify it: a command to run, a page and what it should show…」（`spec-writer.md:51-54`）。 | design 留主對話。有畫面時 design.md 以 `## Use` 開頭，每畫面一句（`skills/fankeel-design/SKILL.md:82-84`），再寫角色流程表與每畫面資料表（`SKILL.md:86-90`）。成功條件是「現在失敗、之後會過的測試」（`SKILL.md:195`）。沒有「哪一頁、看到什麼」的逐條驗法；verify 沒有對回 design 條件的規則（reader 查無）。 | 優勢：每條驗收自帶驗法，builder 逐條附證據，approver 逐條核，契約鏈完整。劣勢：前端只有文字，流程、狀態、角色都沒要求，想沒想過要到 build 後才知道。 |
| mockup | 沒有這一站（見第一節）。 | design 第 3 步、只限前端（`SKILL.md:75`）。一個 `fankeel-mockup`（opus、effort high，`agents/fankeel-mockup.md:4-6`）畫「one HTML page covering every screen the approach changes」（`SKILL.md:98`），每個改動區塊帶 `data-block`（`SKILL.md:101-102`）。畫前要讀 design-guide、規則模組、design skills、catalog、exclude.json、`## Use`、使用者地圖、真實 DOM 與樣式表（`fankeel-mockup.md:18-62`）。回來後每個規則模組派一位 reviewer（`SKILL.md:118-122`），再派 render-reviewer 存成 mockup-review.md（`SKILL.md:176-179`）。使用者用 tune 迴圈逐塊改，每個請求派一個新的 mockup agent（`SKILL.md:164-174`）。 | 優勢：沒有這站就沒有這站的帳單；範例 002 整件記 $0.14、約 3 分 33 秒（`examples/jobs/002-show-a-history-of/job.json:35-37`，秒數由起訖時間推算，主對話不計）。劣勢：使用者到 PR 才第一次看到畫面，方向錯要賠一整輪 build。 |
| build | builder（opus）在 worktree 實作、開 draft PR、寫 build.md。頁面上看得到的條件要自己起 dev server 用 agent-browser 看（`builder.md:74-78`）。第二輪起讀 checks.md 與該輪每份 `review-*.md`（`builder.md:34-38`）。Stop hook 跑 gate（`builder.md:10`）。 | implementer 先寫測試、不 commit，回狀態行與每個新測試的 red when（`skills/fankeel-build/SKILL.md:232-234`）。主對話 commit，每 task 一位 reviewer，修最多五輪（`pipeline.md:834-877`、`build/SKILL.md:485`）。改頁面的 task 同時派 render-reviewer（`build/SKILL.md:427-434`）。 | 優勢：Stop hook 直接擋住沒過 gate 的交件。劣勢：一個 builder 做完整件，沒有逐 task 測試先行與變異檢查。 |
| 確定性 gate | `factory/bin/gate:57` 在 worktree 跑 checks.sh，`gate:70` 以 exit code 與 protected paths 判定。`factory/checks.sh:17-18` 是 `exit 1` 的空殼，要採用者自己填。FAIL 時不派任何 reviewer（`.claude/skills/factory/SKILL.md:123-127`）。 | suite、ledger、review-check、lenses、docs-check、version、todo-check、land 與多個 hook（`pipeline.md:355-357,366-406`）。前端另有程式量測：`lib/probes/a11y.js:25-46`（對比、44×44 點擊目標、間距、320 reflow、focus）、`lib/probes/states.js:1-8`（缺 empty／loading／error）、`lib/layout.js:57-86`（溢出、重疊）、`scripts/design-lint.js:1-8`。ledger 沒拿到首行 `disposition: ship` 的 render 檔就拒絕完成頁面 task（`build/SKILL.md:439-445`）。 | 優勢：「gate 沒過就不花審查的錢」一句講完。劣勢：檢查內容是空殼；對比與溢出交給 haiku 用看的（`reviewer-ui.md:53-55`），fankeel 已是程式量。 |
| review | gate 過後一次派出全部路由到的 reviewer，全部等齊（`factory/SKILL.md:129-132`）。**UI（haiku）**：讀 theme、token、全域樣式、鄰近元件（`reviewer-ui.md:28-29`）；以 desktop 與 phone 寬度截圖（`:38-39`）；比顏色、字級、間距、圓角是否與周圍一致（`:49-50`）；標出新寫死的顏色（`:51-52`）；看 phone 寬有無溢出（`:53-54`）；看對比（`:55`）。**UX（sonnet）**：像訪客一樣用一遍（`reviewer-ux.md:33`）；流程做到 spec 承諾、無死路（`:47`）；loading、empty、error 存在（`:48`）；各種使用者有路可走（`:49-50`）；文案（`:51`）；無障礙（`:52-53`）；phone 寬（`:54`）。各寫一檔，首行 `VERDICT: PASS\|CHANGES`。CHANGES 只給「visible inconsistencies or breakage」（`reviewer-ui.md:75-76`）或「problems a visitor would actually hit that are in scope for the spec」（`reviewer-ux.md:74-75`），品味放 Notes。CHANGES 回 builder，`max_rounds` 3（`config.json:3`），用完轉人工（`factory/SKILL.md:138-140`）。 | 一位 render-reviewer（sonnet，`agents/fankeel-render-reviewer.md:4-6`）：照 render.json 拍每個角色乘頁面，同尺寸拍核准的 mockup（`:60`）；出矩陣，一列一個 `data-block`、一欄一個角色，格值 match／adaptation／missing／contradicted／added（`:83-84`），再按狀態分列（`:92`）；每個角色最常做的事走查一張表（`:96-107`）；首行 `disposition`（`:111-116`），次行 `quality: ship\|polish\|rework`（`:138-145`）；base 也有的舊問題不擋（`:124-134`）。build 只有 `quality: ship` 才過，polish 也退回 implementer（`build/SKILL.md:432-434`）。verify 再派一次（`skills/fankeel-verify/SKILL.md:265-270`）。 | 優勢：兩個鏡頭各自短、模型便宜；「訪客真的會撞到才擋，品味放 Notes」比 fankeel 寬（fankeel 連 polish 都退回）；派誰由設定表決定。劣勢：沒有稿可比，新畫面只能比「像不像旁邊的元件」；「Don't sign in or submit forms」（`reviewer-ux.md:38`），走查到不了登入後與送出後；寬度沒有固定數字（範例裡 UI 用 1280 與 375，UX 用 420 與 360）；對比用看的；兩人各起一次 dev server。 |
| approve／land | approver（opus）：每條驗收都過且抽查一條、gate PASS、全部 review PASS、在 scope 內才 APPROVE（`approver.md:39-43`）；碰錢、權限、DB、部署、schema、新依賴或產品決策就 ESCALATE（`:45-53`）。之後 `job merge` 同步 base、再 gate、`gh pr merge`（`factory/SKILL.md:144-146`）。 | 「Integration is the user's decision」（`skills/fankeel-land/SKILL.md:351`），除非 profile 設了 land.integration 或 land.push（`:345-348`）。land 前後各跑一次 suite（`pipeline.md:1027-1040`）。 | 優勢：低風險可無人值守合併，升級條件寫死。劣勢：作者自己寫「Start with concurrency: 1 and read every PR」（`README.md:146-147`）；測試檔不在保護清單（`DESIGN.md:90-92`）。 |
| 狀態與恢復 | 全在 job.json，`factory/bin/job` 是唯一寫者（`DESIGN.md:25`、`factory/bin/job:2`），轉移表拒絕非法轉移（`job:41-51,369`）。新 session 依 stage 接手，review 只補缺的那幾份（`factory/SKILL.md:176-183`）。 | 登記表只經 task.js（`pipeline.md:82-87`）；ledger 撐過濃縮（`build/SKILL.md:68-72`）；context.md 只經 context.js（`scripts/context.js:3-12`）；resume 與 carry 兩個 hook 補規則與入口（`pipeline.md:196`、`hooks/carry.js:3-25`）。 | 優勢：一個檔、一個寫者、一張轉移表，恢復規則一段講完。劣勢：沒有跨工作的記憶（判決、TODO、context）。 |
| 併發 | `concurrency` 3（`config.json:2`），滿了拒收新 job（`factory/SKILL.md:162-164`）。每 job 一個 worktree 與分支（`job:538-539`）、一把 flock（`job:115`）、一段埠號 5100+10n（`config.json:24`、`factory/SKILL.md:85-87`）。 | `task.js intends` 只警告鄰居、不擋（`build/SKILL.md:48-53`）；main 上開 worktree 要同意（`:42-44`）；站 agent 的 implementer 用隔離 worktree（`:256-269`）；`dispatch.inflight` 1 到 20 或 unlimited（`lib/profile.js:29`）。 | 優勢：每件工作自帶 worktree、鎖、埠號，互不踩。劣勢：上限寫死，沒有站內 fan-out 的概念。 |
| 成本追蹤 | job.json 記 `cost_usd`、`started`、`ended`（`job:541`），由 `job` 加總子代理逐字稿再乘單價表（`job:261-298`、`config.json:25-30`）。主對話不計（`DESIGN.md:123`）。 | record.js 的花費（`pipeline.md:1082`）、spend.js、station.js、usage-compare.js、budget hook。判決 82 的數字表取自 station cache（`docs/90-agent/judgements/2026-11-11-design-stage-agent-redesign.md:117`）。逐站拆分 reader 未驗。 | 優勢：每件工作一個金額與起訖時間，直接上看板。劣勢：不含主對話；範例裡 `job.json:25` 把 ux 記成 haiku，設定卻是 sonnet。 |

### 三、mockup 痛點的現況數字

有實測，但不完整。

判決 82 量的四個前端重設計 session（`docs/90-agent/judgements/2026-11-11-design-stage-agent-redesign.md`）：

- design 站合計 $277.87，mockup agent $202.28，佔 73%（`:67`）。
- 四個 session 的 mockup agent 個數是 7、4、36、18；花費 $10.36、$14.43、$89.27、$88.22；佔該站 64%、36%、76%、84%（`:126-131`）。
- 每個 mockup agent 都是新開的，「每次微調都從零重讀」（`:138`）。每次微調的中位花費 $1.0、$3.9、$2.2、$3.2（`:133`）。
- 其中一個 session 的七個依序是 $2.89（首畫，40 個 request）、$0.61、$0.77、$0.50、$1.84、$2.52、$1.22（`:139`）；首畫只佔 28%。

reader 從子代理逐字稿加總的 12 個 mockup agent（全是 claude-opus-5-5）：

- 一般的一次繪製：30 到 65 個 request，249 到 896 秒（4 到 15 分鐘），輸出 1.8 萬到 7.2 萬 token，快取讀取 176 萬到 658 萬 token，快取寫入 8.8 萬到 34 萬 token。
- 兩個極端：一個 127 個 request、輸出 11.5 萬 token、快取讀取 2,195 萬 token、3,725 秒（62 分鐘）；一個 7,920 秒，可能含閒置時間。
- 我自己重算了其中兩列，request 數、輸出、快取讀寫、秒數都相符（30 個 request、18,119、1,759,985、92,567、249 秒；55 個 request、50,959、5,592,046、168,667、662 秒）。工具使用次數我沒能獨立驗證。

從這些數字推算（不是實測）：

- 快取讀取除以 request 數，是每個 request 平均重讀的前綴：5.9 萬到 17.3 萬 token。「貴」主要來自這個前綴乘上 request 數。
- 秒數大致跟著輸出量走（7.2 萬 token 花 679 秒，1.8 萬 token 花 249 秒）。「慢」主要是整頁 HTML 加思考的輸出量。

微調為什麼發生（reader 依使用者原話分類，分類是它的判斷）：

- 最新 80 個 mockup agent（共 100 個，最舊 20 個沒讀）：整頁繪製 53 個，微調 27 個。一個 session 就有 22 次整頁繪製加 14 次微調；另一個是 10 次加 5 次。整頁繪製包含同一頁的多個版本（例如設定頁第一到第九版）。
- 27 個微調：少了東西 10、走不通 5、外觀 8、做錯 3、看不出 1。
- `.fankeel/build/tune/queue.jsonl` 有 233 行，80 則帶使用者意見：少了東西 24、走不通 13、外觀 30、做錯 10、看不出 3。

沒有的數字，照實說：

- 判決 82 的參考 session eaa7d23f 在磁碟上只剩一個 desktop-released 檔，沒有逐字稿。
- design 站整站的 token 與時間合計沒有，所以 mockup 的 token 佔比算不出來，只有金額佔比。
- 每個任務畫了幾個畫面沒量。
- 53 次整頁繪製各自為什麼重畫沒查（是方向沒對上，還是使用者主動要多個版本）。這一點會翻案。

一個要更正的印象：使用者說「mockup agent 每次只有一個」。每一次確實只派一個，但一個 design 站前後會派 4 到 36 個，而且多數是整頁重畫。痛點比較像「一再從頭來」，不只是「只有一人」。

### 四、把名詞換成動詞

| 動詞 | fankeel 現在誰做 | 對方誰做 | 最便宜的做法 |
|---|---|---|---|
| 定誰在用、要做什麼 | 主對話寫 `## Use`（`SKILL.md:82-84`） | 沒有 | 文字 |
| 定流程（步驟、入口、畫面增減） | 主對話寫流程表（`SKILL.md:86-87`） | build 後 UX 審查才看（`reviewer-ux.md:47`） | 文字 |
| 列狀態與極端資料 | 主對話寫資料表（`SKILL.md:88-89`）加規則模組 | build 後才看（`reviewer-ux.md:48`） | 文字表，程式對 |
| 列區塊並命名 | mockup agent 邊畫邊定（`fankeel-mockup.md:65-67`）— 缺口在這 | 沒有 | 應移到文字 |
| 畫出來、套專案樣式 | mockup agent（opus） | 沒有 | 模型，最貴 |
| 量對比、點擊目標、溢出、缺狀態 | 程式（`lib/probes/`、`lib/layout.js`） | haiku 用看的（`reviewer-ui.md:53-55`） | 程式 |
| 查有沒有寫死的樣式 | 程式（`scripts/design-lint.js`） | UI 審查（`reviewer-ui.md:51-52`） | 程式 |
| 走一遍任務 | render-reviewer 走查（`fankeel-render-reviewer.md:96-107`） | UX 審查（`reviewer-ux.md:33`） | sonnet |
| 比成品與核准稿 | render-reviewer 矩陣（`:83`） | 無稿可比 | sonnet 加截圖 |
| 逐條核驗收 | 條件是測試，verifier 核 | approver 逐條核（`approver.md:39-40`） | 清單加程式 |
| 分「會擋」與「品味」 | polish 也退回（`build/SKILL.md:432-434`） | CHANGES 與 Notes（`reviewer-ux.md:74-75`） | 規則一句 |

看得出兩件事。第一，對方兩位審查者做的動詞，fankeel 每一個都已有人或程式在做。第二，唯一還綁在最貴那位身上、其實是文字工作的，是「列區塊並命名」。

### 五、每個候選

**A 只借審查的形狀（拆成 UI 與 UX 兩位）**
- 解哪個痛點：mockup 的四個痛點都不碰。
- 多花或省：每個頁面 task 多一次截圖與一次 dev server。對方 UI 用 haiku 很便宜，但 fankeel 的同類檢查已是程式，零 token。
- 會破壞：render-reviewer 的單一回傳檔是 ledger 的鑰匙（`build/SKILL.md:439-445`），拆成兩檔要改 ledger 與 `task.js stage` 的檢查；走查的 `stuck:` 會影響 quality（`fankeel-render-reviewer.md:136`），矩陣與走查分家後要重接。
- 值得另記的一小件：對方「品味不擋」。fankeel 現在 polish 也退回 implementer。

**B 區塊清單先行（pick）**
- 借的是對方的契約鏈，換成 fankeel 自己的語言：對方每條驗收寫「哪一頁、看到什麼」，fankeel 每一列寫一個 `data-block`。
- 解哪個痛點：不完整。示意頁交給使用者之前，程式就能對表列出缺哪一列。方向也先在文字上對過，目標是少掉整頁重畫。
- 多花：design 多寫一張表（主對話每輪修改中位 $0.37 到 $1.39，判決 82 `:132`），新寫一支對表程式。
- 省：目標是「少了東西」那類微調，80 則裡 24 則，每則一個 mockup agent $1.0 到 $3.9。上限就是這三成；使用者看了才想到的新點子，清單擋不住。
- 會破壞：不破壞。`data-block` 契約反而前移成全程的編號。要改的形狀只有一處：render-reviewer 矩陣的列，現在取自「mockup 畫了什麼」（`fankeel-render-reviewer.md:83`），要改成取自清單；走查的任務來源現在是 ask 或 users.md（`:98-99`），也可改讀清單。tune 迴圈新增區塊時要回寫清單，否則清單會過期。
- 不解：第一版的輸出量，以及每次微調的重讀。

**C 平行拆 mockup**
- 依面向拆（流程／視覺／文案）不成立：流程決定有哪些區塊，視覺決定區塊長相，兩者寫進同一份 DOM，是先後關係。
- 依畫面拆：解「慢」，因為輸出量是瓶頸，多人同時寫可縮短等待。
- 多花：每多一個 agent 多付一次讀取。下限大約 $0.5（最便宜的一次微調 $0.50，判決 82 `:139`；這是推算）。
- 會破壞：單頁契約（`SKILL.md:98`；tune.js 一次快照一檔；render-reviewer 只吃一個 mockup 路徑）、頁內共用的 `<style>`（`fankeel-mockup.md:101-105`）、`data-block` 不能重名。沒有清單就沒有合併的依據。

**D 混合（B 加拆審查加 design 站先審）**
- design 站先審已經存在：每個規則模組一位 reviewer（`SKILL.md:118-122`），加 render-reviewer 出 mockup-review.md（`SKILL.md:176-179`）。拆審查那一半如 A。所以 D 實際只剩 B。

**E 首件先驗、其餘平行畫（借製造業的首件檢驗）**
- 借的實務：量產前先做一件，照編了號的圖面逐項量過，才開線做其餘。
- 做法：一個 agent 先畫殼與最重要的畫面，程式與 render-reviewer 驗過、使用者點頭；其餘畫面由多個 agent 照第一件同時畫，程式合成一頁。
- 解哪個痛點：慢（幾分鐘先看到一個畫面）、方向錯造成的整頁重畫、上下文堆疊（每人只畫一個畫面）。
- 多花與破壞：同 C，但第一件先定下頁內樣式，對不齊的風險較低。
- 前置：B 的清單就是那張「編了號的圖面」。

**F 微調不從頭重讀（借出版的校樣批改）**
- 借的實務：校對把修改標在校樣上，一批交回同一位排版者，不是每改一字就重排整本。
- fankeel 已有一半：一個請求可帶多個 `items` 一次改（`fankeel-mockup.md:107-110`）。缺另一半：每個微調 agent 都新開、從零重讀（判決 82 `:138`）。
- 解哪個痛點：貴，以及每提一次修改的等待。不解：不完整。
- 會破壞：沒有契約被破壞。要先查微調時哪些讀取可省；agent 檔的微調段只規定改哪裡（`fankeel-mockup.md:95-116`），沒有另列較短的讀取清單。判決 82 `:184` 已建議另判。

### 六、為什麼收斂到 B，以及可以失敗的驗收條件

- 題目問「從對方身上借哪一種形狀」。對方有、fankeel 沒有的只有契約鏈；審查分工 fankeel 已有更強的版本。
- 「慢」與「貴」對方教不了，因為它沒有這一站。這兩個要靠 E 與 F，而 E 需要 B 當前置。
- 所以順序是 B 先，第二輪由使用者挑接下來深挖哪一條。

驗收條件（任一不成立即失敗）：

1. 清單上線後接下來三個有畫面的任務，design.md 都有區塊清單，而且示意頁交給使用者之前，對表程式列出的缺列是 0。
2. 這三個任務的微調意見，用同一套分類順序重分一次，「少了東西」的佔比不超過 15%。基準是 `queue.jsonl` 80 則裡 24 則，30%。

與既有判決的關係：判決 84 定的三條規則已在 skill 裡（`## Use` 在 `SKILL.md:82-84`，prompt 帶 `## Use` 在 `:127-131`，走查在 `fankeel-render-reviewer.md:96-107`）。B 是在它上面多一張表，不推翻它。「三種模型並排比較」那張 TODO（design-16）仍卡在每週用量重置，與 B 不衝突。

### 七、抽查結果

每位 reader 引的行我各開了一處，內容都相符：

- `factory/config.json:1-31` — 路由、`max_rounds` 3、`concurrency` 3、單價表，相符。
- `spec-writer.md:44-58` — 驗收條件帶驗法，相符；也確認 Requirements 不帶。
- `reviewer-ux.md:28-80`、`reviewer-ui.md:26-79` — 兩份的檢查項、CHANGES 規則、不登入不送表單，相符。
- `skills/fankeel-design/SKILL.md:78-133,164-181` — `## Use`、單頁、派工、先審，相符。reader 把「每模組一位 reviewer」標在 `:119-123`，實際是 `:118-122`，差一行。
- `agents/fankeel-render-reviewer.md:81-146` — 矩陣、走查、disposition、quality，相符；走查的任務來源確實是「the ask or `users.md`」。
- `skills/fankeel-build/SKILL.md:424-451` — 第二位 reviewer、polish 也退回、ledger 的 `--render` 檢查，相符。
- 判決 82 `:117-141` — 數字表逐格相符。
- mockup 逐字稿 — 我重算兩列，相符；工具次數未驗。
- 微調分類 reader 與冷讀 reader 的回報沒有抽查（前者是判斷性分類，後者只重述文字）。

冷讀：四個選項都重述正確，但指出「改選」語意不清、「被程式點名」不知是哪支程式、「已有一個審查者」不知是誰、驗收與審查容易混。已改寫一次，改成上面 ask human 的版本。`(assumed)` 是格式標記，沒有動。

### 八、沒寫進 context.md 的事實（hook 擋下，請控制者代記）

- 對方沒有 design 或 mockup 站；UI 與 UX 只在 build 後的審查分開 — `C:\Users\user\AppData\Local\Temp\zz-ref\s3\src\software-factory-claude-code-v2\factory\config.json:17`
- 對方只有 Acceptance criteria 帶驗法，Requirements 不帶 — 同庫 `.claude\agents\spec-writer.md:51`
- fankeel 的 design 站已先審 mockup（每模組一位 reviewer 加 render-reviewer）— `F:\ymlab\fankeel\skills\fankeel-design\SKILL.md:176`
- render-reviewer 矩陣的列取自 mockup，不是取自 design — `F:\ymlab\fankeel\agents\fankeel-render-reviewer.md:83`
- 最新 80 個 mockup agent：整頁繪製 53、微調 27；`queue.jsonl` 80 則意見：少了東西 24、走不通 13、外觀 30、做錯 10 — `F:\ymlab\fankeel\.fankeel\build\tune\queue.jsonl`
- 一次 mockup 繪製實測 30 到 65 個 request、4 到 15 分鐘、輸出 1.8 萬到 7.2 萬 token — 來源是 `C:\Users\user\.claude\projects\F--ymlab-fankeel\` 下各 session 的 `subagents` 逐字稿

## 人類的回答

answered: 2026-11-13T14:14:00.994Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 第二輪要先深挖哪一個方向？影片裡的軟體工廠沒有「畫示意頁」這一站（示意頁就是動工前先畫給你看的那一頁，mockup），它拆開的是做完之後的審查。所以「示意頁又慢又不完整」要靠 fankeel 自己改，下面四條路請先挑一條。區塊清單是一張表，一列寫畫面上的一塊：誰看得到、有哪些狀態、看到什麼算對。 | 先寫區塊清單，再畫示意頁 (Recommended) | 先寫區塊清單，再畫示意頁 (Recommended) | 照 pick: |
decision: 照 pick:

