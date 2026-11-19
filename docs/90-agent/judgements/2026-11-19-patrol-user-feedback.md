---
judged: 2026-11-19T01:55:55.089Z
model: fable 5.2
agent: fankeel-judge
task: "TODO 全表盤點"
session: a69eaf73-e105-4d18-b35d-dae83c1b519c
stage: plan
human: yes
---

# Brief — 盤點中途收到的四條使用者回饋，各該怎麼改、放進哪裡

## Question

# Brief — 盤點中途收到的四條使用者回饋，各該怎麼改、放進哪裡

## Question

使用者在 TODO 全表盤點的 plan 關卡（還沒進 build）一次給了四條回饋。對每一條：fankeel 該改什麼、改在哪個檔，以及要併進這一輪盤點的計畫（docs/90-agent/plans/2026-11-19-todo-patrol-2-index.md，5 組 14 task，還沒開工），還是另開任務或記成 TODO？

使用者原話（照錄）：

> 不覺得survey和design stage同時出現的時候很尷尬嗎 因為有時候survey掃描後 大概知道專案在幹嘛 然後進design 階段 然後和使用者討論 發現有些地方沒有讀取到 或是疏漏細節 然後使用者要求你再去讀 又要派survey agent 應該說 工作流上面感覺沒有這麼順暢 卡了一些 但是還是可以用這樣 但我希望順手 另外 station 標題就寫 Fankeel就好 不要寫測站 很難聽 然後station mobile 版本非常難用 我們之前提取的那些 ux snack 那些app設計沒有提煉到fankeel skill裡面嗎 另外 每次有前端改動都要問使用者 這個專案有沒有需要手機版面 問一次就好 然後他之後要做可以再打開

拆成四條：
1. **survey→design 的接縫**：design 和使用者討論時發現 survey 沒讀到的東西，要回頭再派 survey agent，流程卡。使用者要「順手」。
2. **station 標題**：品牌字寫「Fankeel」，不要「測站」。
3. **station 手機版很難用**：之前從 @ux_snacks 等帳號提取的 app 設計規則，有沒有提煉進 fankeel 的 skill？若有，為什麼 station 手機版仍難用？
4. **手機版面只問一次**：每次前端改動都問「這專案要不要手機版面」，應該每專案問一次、記下來，之後要再打開。

## Options

只對第 1 條給候選；2–4 的形狀由你判斷。

- **A. design 自己派 reader 補讀**：design 階段發現缺口時，直接派 `fankeel-reader` 讀，結果寫進 design.md 的 `added at gate:`/補讀區，不回 survey、不重派 survey agent。
- **B. 回 survey 但變便宜**：保留回頭，但 `Back to Survey` 只補讀指定的缺口（delta survey），不重跑全量掃描。
- **C. bounded 類合併**：bounded 路線把 survey 與 design 併成一站（先讀後談，同一個 context），architectural 保持分開。
- **D. 不改流程，改 survey 的交棒**：survey 報告多一欄「沒讀到、可能要讀」的清單，design 一進站先看它。

## Background

- 路線與 class：`skills/fankeel/SKILL.md`（bounded = survey,design,build,verify,land；ratchet 只升不降）。各站規則在 `lib/stages.js`；survey/design 由 stage agent 代跑時看 `stage.agents`（`lib/stages.js:906-919`）。
- design 已有「使用者在關卡把範圍擴到既有檔案」的機制：`skills/fankeel-design/SKILL.md:306-309`，`added at gate: <path>`，audit 的 `survey.js --miss` 不把它算 survey 的漏。
- 手機只問一次的現況：`skills/fankeel-design/SKILL.md:173-182`，「Widths follow the project」——以 `.fankeel/render.json` 是否宣告 ≤480px 的頁決定，「Ask once, before writing the prompt」是跑一個 node 檢查，不是問使用者。使用者卻感覺每次都被問——要查實際是哪裡在問（design skill、mockup agent、render reviewer、build、profile key？）。`lib/profile.js` 目前沒有手機版面的 key（只有 `phone.hold`、`station.remote` 等）。
- UX 規則來源：`docs/90-agent/reference/tiktok-sources.md`——四個帳號的統整在 `docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md`，落地成 `skills/fankeel-design/rules/universal.md`、`landing.md`、`app.md`（0.194.0）；另有 `docs/90-agent/reference/ui-guide.md`、`skills/fankeel-design/rules/screen-jobs.md`。
- station 手機版：`station-ui/src/components/Mobile.tsx`、`Mobile.css`；這輪 B 組改間距與 44px、C 組 Task 3 派 render reviewer 重判 /m。另有 TODO `docs/90-agent/todo/station-103.md`（station 版面重新設計，等任務開）。
- 「測站」字樣：`station-ui/src/components/Shell.tsx:1,107,109,110`，另有 Mobile.tsx、MobileMedia.tsx、Session.tsx、scan.ts 與其測試都含「測站」；文件裡（docs/、skills/）可能更多。這輪 B、C 組 own 的檔不含 Shell.tsx、Mobile.tsx。
- 本輪計畫：index 與 a–e 五份組計畫在 `docs/90-agent/plans/2026-11-19-todo-patrol-2-*.md`；每個 plan 檔最多 3 task、每 task 最多 3 個 Modify（`lib/planindex.js`、`lib/plantasks.js`）。盤點路線固定為 survey,plan,build,verify,land，survey 可加 design（`skills/fankeel-survey/SKILL.md` 的 `## The patrol`）。
- 版本規則：每次改 fankeel 都要 bump（bug fix patch、功能/UI minor）。

## Read

- `skills/fankeel/SKILL.md`（路線、class、ratchet、gate 選項）
- `skills/fankeel-survey/SKILL.md`、`skills/fankeel-design/SKILL.md`
- `lib/stages.js` 的 survey、design 規則與 `controlRules`
- `docs/90-agent/reference/rationale-design.md`、`rationale-survey.md`（若存在）
- `docs/03-decisions/`、`docs/90-agent/judgements/` 裡關於 survey/design 分站、回頭重讀的決策（`grep -ril "back to survey\|Back to Survey"`）
- `skills/fankeel-design/rules/app.md`、`universal.md`、`screen-jobs.md`；`docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md`
- `station-ui/src/components/Mobile.tsx`、`Mobile.css`、`Shell.tsx`；`docs/90-agent/todo/station-103.md`
- `grep -rn "手機\|mobile\|phone" skills/fankeel-design skills/fankeel-build agents/fankeel-mockup.md agents/fankeel-render-reviewer.md lib/stages.js` 找出「每次前端改動都問手機版面」實際從哪裡來
- `grep -rln "測站" station-ui/src docs skills lib scripts hooks` 估改名範圍
- `docs/90-agent/plans/2026-11-19-todo-patrol-2-index.md`

## What counts as an answer

- 第 1 條：一個 pick（A/B/C/D 或你提的另一個），附它改哪些檔、怎麼不破壞 ratchet 與 audit 的 `survey.js --miss`。這題是開放題：先把名詞換成動詞（「讀」「談」「補讀」「確認範圍」），再從別的領域借一兩個做法（例如軟體以外的訪談、研究或設計流程裡「邊談邊查」的做法），點名借的是什麼做法，最後收斂成一個 pick。
- 第 2 條：改名範圍（檔案數、哪些只是文件），併進本輪或另開。
- 第 3 條：規則有沒有進 skill（path:line 為證）；station 手機版為何仍難用（規則沒被套用、沒有 design 站跑過 station 手機版、或規則本身缺什麼）；下一步是什麼。
- 第 4 條：實際在問的地方（path:line）與要改成的形狀（例如一個 profile key，首問後寫入、之後不再問、可以再打開）。
- 最後：哪幾條併進本輪計畫（併到哪一組、還是新增 F 組，守住每檔 3 task、每 task 3 Modify），哪幾條另開任務，哪幾條記 TODO。

## Answer shape

照 fankeel-judge 的七個欄位，`ask human:` 最後；`pick:` 一行寫第 1 條的選擇加 2–4 條的去向。`## 白話` 600 字內。

## Answer

pick: 第 1 條選 A：design 談到缺口時自己派 fankeel-reader 補讀，記成 `read at design:`；第 2 條只換標題，併本輪新開 F 組；第 4 條加 profile key `design.phone`（未設先問一次），與第 1 條同放新開 G 組；第 3 條另開 station 重新設計任務，本輪只在 E 組 Task 2 記一行。
why: design 的可派清單本來就含 reader（lib/stages.js:931），design skill 卻沒有「談到缺口」這一步，只剩整站回頭；A 補一段文字就通，B、C 要新造回頭規則或改路線。
  補讀的檔另立欄位、不寫 `added at gate:`，`--miss` 照算（scripts/survey.js:726-745 只扣 added at gate），audit 仍看得到 survey 漏讀；路線與 class 不動，ratchet 不受影響。
  當標題用的「測站」只在 Shell.tsx:107、109、110 與 lib/mobile.js:377，沒有任何一組佔用這些檔；C 組 Task 3 重建 bundle 要排在它後面。
  沒有任何規則叫 session 問手機版面：design 每次從 render.json 重推（skills/fankeel-design/SKILL.md:173-180），答案沒地方存；profile 已有「未設先問」的寫法（lib/profile.js:20-24）。
  UX 規則有進 skill，但只在 design 畫 mockup 時載入，app.md 還要 users.md 有 `nature: app`（lib/designtraits.js:67），docs/02-architecture/users.md 沒這行。行號出入：survey reader 引 `skipped:` 為 :472，實際 :470；miss reader 行號差 1–2 行；內容都相符。
would flip if: 實際執行時 hook 擋下 design 站派 reader（清單允許，guard 沒人追過）→ 仍是 A 但要多改 hooks；若缺口多半是「survey 整塊讀錯地方」而不是少讀幾個檔 → 改 B。
  測試檔若也算進每個 task 3 個 Modify 的上限 → F 組拆成兩個 task（Shell 一個、manifest 一個）。
unread: docs/90-agent/reference/rationale-design.md、rationale-survey.md 不存在（只有 rationale-audit、build、plan）；docs/03-decisions/ 只 grep（零命中），除 2026-09-04-stage-division-design.md 外沒開；docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md 的 reader 回報沒有引它任何一行，無法確認有開；Mobile.tsx 第 61–240、330–362 行沒讀完；rules/mobile-web.md、landing.md 沒開；含「測站」的 47 個 docs 檔只數不讀；hooks/guard.js 對 design 派 reader 的實際攔截沒追；lib/plantasks.js:446、:718 與 lib/planindex.js:125 只有 reader 引述，我沒開。
delegated: skills/fankeel/SKILL.md、lib/stages.js（survey/design 規則、stage.agents）、hooks/gate.js 數行 — sonnet；skills/fankeel-survey/SKILL.md — sonnet；skills/fankeel-design/SKILL.md、lib/designtraits.js、lib/shots.js — opus；scripts/survey.js、tests/survey-miss.test.js、tests/survey-module-miss-skills.test.js、skills/fankeel-audit/SKILL.md — sonnet；docs/02-architecture/pipeline.md、docs/90-agent/judgements/2026-11-12-survey-module-miss.md、2026-11-11-design-stage-agent-redesign.md、2026-11-11-stage-agents-all.md、docs/99-archive/2026-11-12-survey-module-miss-design.md、docs/03-decisions/2026-09-04-stage-division-design.md — sonnet；station-ui/src/components/Shell.tsx、Mobile.tsx、MobileMedia.tsx、Session.tsx、station-ui/src/lib/scan.ts 與各自測試、lib/mobile.js、lib/peers.js、scripts/station.js（grep 命中行）— sonnet；docs/90-agent/reference/tiktok-sources.md、ui-guide.md、skills/fankeel-design/rules/app.md、universal.md、screen-jobs.md、agents/fankeel-mockup.md、agents/fankeel-render-reviewer.md、agents/fankeel-implementer.md — sonnet；station-ui/src/components/Mobile.tsx（部分）、Mobile.css、docs/90-agent/todo/station-103.md、.fankeel/render.json、.fankeel/build/*/design.md（grep）— sonnet；lib/profile.js、skills/fankeel-build/SKILL.md:468、skills/fankeel-verify/SKILL.md:280 — sonnet；lib/handoff.js、.fankeel/build/*/survey-answer.md、docs/90-agent/judgements/2026-11-08-uxerflow-ux.md、2026-11-09-uxerflow-frontend.md — sonnet；docs/90-agent/plans/2026-11-19-todo-patrol-2-index.md 與 a–e 五份組計畫、lib/planindex.js、lib/plantasks.js — sonnet；docs/90-agent/todo/ 300 個條目檔 — sonnet；ask human 區塊的 cold read — sonnet。
checklist: 1 skills/fankeel/SKILL.md 路線、ratchet、gate 標籤 — answered（Back to Survey 會重跑什麼：檔裡沒有寫）
  2 skills/fankeel-survey/SKILL.md 報告欄位、重入、patrol 規則 — answered（中途新項目怎麼處理：檔裡沒有寫，不准也不禁）
  3 skills/fankeel-design/SKILL.md 缺口、added at gate、Widths、rules 載入 — answered
  4 lib/stages.js survey/design 規則與 stage.agents — answered
  5 scripts/survey.js --miss 與 added at gate — answered
  6 rationale 與既有決策 — answered（兩份 rationale 不存在；四個做法都沒有先前判決）
  7 「測站」改名範圍 — answered
  8 UX 規則有沒有進 skill、誰載入 — answered
  9 station 手機版為何難用 — partly answered（規則衝突有量；「哪幾個畫面難用」檔案裡沒有，station-103 也寫使用者還沒說）
  10 手機版面的問句從哪來、profile key 形狀 — answered
  11 實際問過幾次 — answered（嚴格算 survey 1 次、judge 2 次；寬鬆再加 survey 3 次）
  12 計畫還放不放得下 — answered
  13 既有 TODO 有沒有重複 — answered（只有第 3 條有：station-103）
  cold read: 通過
ask human:
  - q: 你說「測站」難聽。只把 station 的標題換成「Fankeel」，還是畫面上其他句子裡的「測站」也一起換掉？
    option: 標題換成「Fankeel」，其他句子裡的「測站」改說「電腦」 → 這一輪除了改標題，還要多做兩件工作：改手機頁的訊息，改其餘頁面的訊息
      pro: 手機頁上「連不到測站」「測站沒收下」這類訊息不再出現這個詞，和頁首已經在用的「電腦連著」說法一致。
      con: 要多改十幾句訊息和二十幾條自動檢查，這一輪會晚一點收工。
    option: 只換標題 (assumed)
      pro: 只動桌面版頁首的字、滑鼠停在上面時的提示，和手機主畫面上的 App 名稱，一件工作就做完。
      con: 手機頁出錯時還是會看到「連不到測站」這類句子。
    reason: 你只點名了標題；其他句子要不要跟著換、換成哪個詞，是你的用詞喜好，專案的檔案裡查不到。

## 白話

四條裡三條併進這一輪：邊談邊補讀、標題改成 Fankeel、手機版面每個專案只問一次；手機版難用則另開重新設計任務。
補讀像看診：醫生問到一半發現少一項數據，當場加驗一項就好，不必叫病人回櫃檯重新掛號。design 談到沒讀到的地方，直接派一個讀檔的小幫手去查那幾個檔，查到的記在設計稿裡；事後檢討時仍算 survey 漏讀，不會被藏起來。
手機版面現在其實沒有人問你，也沒有地方記，每次都從截圖設定重新推一遍。改成第一次有前端改動時問一次，答案存進專案設定，之後想做再把設定打開。
之前提煉的 UX 規則有進 skill，但只在畫設計稿時才拿出來用；專為 App 寫的那一份要專案自己標明「是 App」才會載入，fankeel 沒標。量到的違規都是小地方，真正難用的是版面怎麼排，要靠重新設計。
要你決定的只有一件：只換標題，還是其他句子裡的「測站」也換。

## Summary

以下路徑都相對於 F:/ymlab/fankeel。十二個 reader 一次派出，回來後每個抽查一處，全部對得上內容，只有行號小幅出入（見各條）。

### 第 1 條：survey 與 design 的接縫

先把名詞換成動詞。survey 做的是「讀」：讀碼、把讀到的寫成報告。design 做的是「談」：和使用者談、定下要做什麼。卡住的動作是「談到一半要補讀」，而現在唯一寫明的路是「回頭」：整站退回 survey，再派一次 survey agent，它會重新定位、重讀地圖、重掃。

檔案怎麼說：

- design skill 沒有「發現 survey 沒讀到」這一步。opus reader 讀完全檔的結論是沒有 fankeel-reader、沒有 Back to Survey、沒有 read more files；唯一相關的是 `added at gate:`（skills/fankeel-design/SKILL.md:306-309，我抽查相符），而它只管「使用者在關卡把範圍擴大」。
- design 其實可以派 reader：lib/stages.js:928 `BRAIN_AGENTS = ['fankeel:fankeel-reader', 'fankeel:fankeel-reviewer']`，:931 `design: BRAIN_AGENTS.concat(['fankeel:fankeel-researcher'])`（抽查相符）。也就是允許，只是 skill 從沒叫它這樣做。
- `Back to <Stage>` 只是一個通用的關卡標籤（skills/fankeel/SKILL.md:187-188）；它重跑什麼、是不是只補缺口，flow 與 survey 兩個 reader 都回報檔裡沒有寫。
- survey 報告已經有「沒讀到」的欄位：`not found:`、`unknown:`、`skipped: <what, why — not N>`（skills/fankeel-survey/SKILL.md:468-470；reader 引成 :472，實際在 :470）。所以選項 D 想加的那一欄已經在了。
- 先前沒有任何判決選過或否決過這四種做法（rationale reader：docs/03-decisions 與 judgements grep 零命中）。survey 獨立成站的理由只找到間接的一句，docs/02-architecture/pipeline.md:693-696「description of the code is the specific failure survey exists to prevent」（reader 引述，我沒開）。

從別的領域借的做法。這三個來自我的一般知識，沒有為這題另外查資料：

1. 門診的「當場加驗」。醫生問診到一半缺一項數據，當場驗一項，結果寫進同一份病歷，註明誰開的、為什麼；不會把病人送回掛號重新初診。借的是「負責談的人自己下針對性的檢查」。
2. 圖書館的參考諮詢。館員和讀者談清楚問題、自己去查、回來問「這有回答到嗎」；查找發生在同一次對談裡。借的是「查在談裡面，不是談之前的另一關」。
3. 營建的疑義澄清單（RFI）。施工方發現圖說有缺，發一張編號的小問題給設計方，答覆進登記簿；不重做測量，而登記簿的張數本身就是原圖品質的指標。借的是「窄問題加一本帳，帳留著當原始調查的成績單」。

收斂：1 和 2 指向 A（談的人自己補讀），3 補上 A 最大的風險——補讀如果不留帳，survey 漏讀就從 audit 眼前消失。所以 pick 是 A，加一本帳。

- B（回 survey 但只補缺口）還是要換站、換 agent，而且得先定義「回頭只重跑什麼」，這個定義現在完全不存在。
- C（bounded 把兩站併成一站）要動路線、gate 與 stage.agents，為了一個補一段 skill 文字就能解的接縫，代價不成比例，也拿掉 survey 那道獨立的讀碼檢查。
- D 單獨做不解決問題：缺口是談的時候才冒出來的。但它便宜的一半已經存在，順手用上。

A 改哪些檔（三個 Modify，剛好一個 task）：

- skills/fankeel-design/SKILL.md，在 306-309 那段旁邊加一步：進站先看 survey.md 的 `not found:`、`unknown:`、`skipped:` 三行；談的途中發現沒讀到、而且說得出「哪幾個路徑」或「一個 grep 能答的問題」，當場派一個 fankeel-reader，只收決定性的行；每個補讀的既有檔在 design.md 寫一行 `read at design: <path>`；後面各站還會用到的事實用 context.js add 記下。明寫不可借用 `added at gate:`。
- scripts/survey.js 的 missReport：照 :726-728 的寫法多解析 `read at design:`，在輸出多印一行「其中 design 補讀到的 n 個」，主數字不扣。
- skills/fankeel-audit/SKILL.md:314 附近加一行說明這個小計。
- 測試：tests/survey-miss.test.js（:82、:102、:140 已有 added at gate 的 fixture 可照抄）、tests/survey-module-miss-skills.test.js:23-24。

不破壞 `--miss`：抽查 scripts/survey.js:742-746，漏讀的算法是「被改到的檔」扣掉略過目錄、扣掉 `added at gate:`、扣掉 survey 列過的。新欄位不在扣除名單，所以補讀的檔照樣算 survey 漏讀，這正是 audit 該看到的；多印的那行只是告訴 audit「這幾個在 build 前就被 design 接住了」。miss reader 建議把它們從主數字扣掉再另列，我不採用：扣掉就等於替 survey 遮掉。

不破壞 ratchet：A 不換站、不改路線、不動 class。補讀後若發現任務比想的大，照既有規則升級（skills/fankeel/SKILL.md:149「complexity found mid-task upgrades the route」）。Back to Survey 留著當退路：缺口說不出路徑、等於對專案在做什麼的理解整個錯了的時候才用。

沒查到的：design 進站時原本會不會開 survey.md（rationale reader 引 judgements/2026-11-12-survey-module-miss.md:43 說 design 對的是 `.fankeel/map.md`，我沒開）；hooks 會不會在執行時擋 design 派 reader。

### 第 2 條：station 標題

抽查 station-ui/src/components/Shell.tsx:107-110 與 lib/mobile.js:377，和 reader 說的一致。當標題或品牌用的「測站」共四處：

- Shell.tsx:107 `title="fankeel 測站：回到「現在」"`
- Shell.tsx:109 桌面頁首可見的 `測站`
- Shell.tsx:110 給讀屏軟體的 `fankeel 測站 首頁`
- lib/mobile.js:377 手機 manifest 的 `name: 'fankeel 測站'`

會跟著紅的測試兩處：Shell.test.tsx:49、tests/mobile-model.test.js:120。瀏覽器分頁上的字是「fankeel station」（scripts/station.js:314，reader 引述），沒有「測站」，這次不動。

當一般名詞用的另有十幾句：Mobile.tsx:379-396、:620、:636，MobileMedia.tsx:280，Session.tsx:393，station-ui/src/lib/scan.ts:92，lib/peers.js:194，連同約二十條測試斷言。全部範圍是 station-ui 程式 5 檔、測試 5 檔，repo 測試 2 檔，lib 2 檔，scripts 1 檔（註解），skills 與 agents 0 檔，docs 47 檔（24 個在封存區）。docs 是歷史紀錄，不改。

去向：只換標題，併本輪，新開 F 組一個 task（Modify：Shell.tsx、lib/mobile.js）。這兩個檔與兩個測試檔在現有五份計畫裡都沒出現（我 grep 過）。一個排序限制要寫進 index：C 組 Task 3 會重建 bundle（它擁有 app.js、app.css），Shell.tsx 在 bundle 裡，所以 C Task 3 要排在 F 之後；F 自己不可重建 bundle，否則兩組同擁一檔會被 lint 擋。其他句子換不換是使用者的用詞喜好，放在 ask human。

### 第 3 條：station 手機版難用，UX 規則有沒有進 skill

有進。docs/90-agent/reference/tiktok-sources.md:18 寫落地成 rules/ 的 universal.md、landing.md、app.md（0.194.0）；三檔 2026-11-10 加入（commit 7215eb4a2），screen-jobs.md 是 11-09。和手機畫面有關的規則例如 app.md:15（底部列只放頂層目的地）、app.md:16（主要動作在下三分之一）、app.md:28-29（44pt、48dp）、app.md:32（文字換行不截斷）、screen-jobs.md:22（phone-home 的工作是 first、act）。

為什麼仍然難用，四個原因，依證據強度排：

1. 規則只在 design 畫 mockup 時被拿出來。design 跑 design-traits.js 決定載入哪些模組（skills/fankeel-design/SKILL.md:146-152），mockup agent 讀（agents/fankeel-mockup.md:21）。build 的 implementer 不讀；render reviewer 判的是 design-guide.md，不是 rules/（agents/fankeel-render-reviewer.md:178）。沒過 design 站的前端改動一條都碰不到。
2. 專為 App 寫的 app.md 從來沒對 station 載入。抽查 lib/designtraits.js:67：`nature.includes('app')` 才載入；我 grep docs 下的 users.md（只有 docs/02-architecture/users.md 一份），沒有 `nature:` 這一行。station 的 design 拿到的是 universal、a11y、data-extremes、operate、mobile-web（render.json 有手機頁），沒有 app。
3. 量得到的規則衝突都很小。mobile reader 逐條比對只找到：多處用省略號截斷而規則要換行（Mobile.css:40 對 app.md:32）、等待時顯示文字而不是骨架（Mobile.tsx:549 對 universal.md:42）、4px 間距（Mobile.css:28、:113）。44px、底部列、圓角都沒找到衝突。所以「非常難用」多半不在這些可量的小處，而在版面層次：首頁一個畫面有數字磚、配對、三個子分頁（卡你、額度、進度）與各自的面板，底下還有四個主分頁（Mobile.tsx:752-799）。這一層沒有任何規則模組在量。reader 沒讀完 Mobile.tsx，「一個畫面一個主要動作」那條沒核對。
4. 上一輪審查判了要修，卻照出。這已在 context.md：第二輪 render 審查原判 fix/polish，ship 是 stage agent 自己裁的。

下一步：

- 本輪照原計畫：B 組 Task 1（4px 改 8px、選項點擊區 44px）與 C 組 Task 3（獨立重判 /m）。
- E 組 Task 2 本來就要在 station-103.md 加一行（docs/90-agent/plans/2026-11-19-todo-patrol-2-e-todo-wait.md:131、:162）；那一行改成記下 11-19 的原話「station mobile 版本非常難用」與上面原因 1、2。不佔新的 Modify。
- 盤點落地後另開「station 版面重新設計」任務，就是 station-103 等的那個（抽查 station-103.md:5-7：`state: blocked`、`timing: after: station 版面重新設計的任務開出並做完`）。從手機 /m 開始，要有 design 站；survey 時向使用者確認 users.md 的 `nature:` 要不要含 app，design 第一題照 station-103 寫的問哪幾個畫面、哪幾個動作難用。不併進本輪：它需要 mockup 與來回調整。

### 第 4 條：手機版面只問一次

這句原話有兩種讀法：抱怨「每次都被問」，或要求「前端改動時要問，但只問一次」。檔案顯示的是後者的現況：

- 沒有任何一條指示叫 session 問使用者。phone reader grep 了 design、build、plan、verify 四個 skill、mockup 與 render-reviewer 兩個 agent、lib/stages.js，只有 design 有相關文字。抽查 skills/fankeel-design/SKILL.md:173-180：「Ask once, before writing the prompt」後面接的是一行 node 檢查，看 render.json 有沒有寬度 480 以下的頁；沒有 render.json 就是 false，只畫桌面，不問任何人。
- 答案不存。每個任務重新推一次。這是 design-4（2026-10-30 已關，「design 依專案決定手機版」）當時的做法。
- 實際被問到的是 survey 關卡臨場出的題：本任務的「…要加大還是記成只給桌面用？」（.fankeel/build/task-20261119T011018/survey-answer.md:76，抽查相符），更早有三題較鬆的 survey 題與兩題 judge 題。

兩種讀法導向同一個形狀：

- lib/profile.js 加一個 key `design.phone`，`values: ['true','false'], builtin: null`。`builtin: null` 就是「未設先問」，land.push 等三個 key 已經這樣用（抽查 lib/profile.js:20-24）；reader 說通用驗證會接住，不必另寫 parser（我沒核對）。
- skills/fankeel-design/SKILL.md:173-180 改寫順序：render.json 已宣告手機頁或 users.md 有 `kind: phone-home` → 當作 true，不問；否則讀 key，true 畫手機框、false 只畫桌面；未設才問使用者一次，答完用 `task.js profile set design.phone <答案>` 寫進專案設定，之後不再問。關卡上照舊用一句話說這次是開還是關。
- lib/designtraits.js:62：key 為 true 時也載入 mobile-web，不必等 render.json 先有手機頁。
- 再打開：`node scripts/task.js profile set design.phone true`，或使用者在任何關卡說一聲，由 session 代跑。答 true 而 render.json 還沒有手機頁時，plan 要補一頁，build 與 verify 的 render reviewer 才拍得到。

沒查到的：列出 profile key 的說明頁或測試有沒有「每個 key 都要有文件」的檢查；若有，這個 task 會超過三個 Modify，要拆成兩個。

### 併進本輪的方式

限制：每份計畫最多 3 個 task（抽查 lib/planindex.js:13 `TASK_CAP = 3`）；每個 task 最多 3 個 Modify、一個檔最多兩個 task 寫、兩組不可同擁一檔（lib/plantasks.js:446、:718，lib/planindex.js:125，reader 引述）。A、B、C、E 四組都滿，D 有一個空位但整組只動 TODO 條目檔。index 的組數沒有上限。patrol 規則對「中途來的新項目」與「能不能帶功能或流程改動」都沒有寫。

| 條 | 去向 | 放哪 | Modify |
|---|---|---|---|
| 2 標題 | 併本輪 | 新 F 組 Task 1，排在 C 組 Task 3 之前 | Shell.tsx、lib/mobile.js |
| 4 手機版面只問一次 | 併本輪 | 新 G 組 Task 1 | lib/profile.js、skills/fankeel-design/SKILL.md、lib/designtraits.js |
| 1 補讀 | 併本輪 | 新 G 組 Task 2，排在 G Task 1 之後 | skills/fankeel-design/SKILL.md、scripts/survey.js、skills/fankeel-audit/SKILL.md |
| 3 手機版難用 | 另開任務 | E 組 Task 2 既有的那一行帶上原話 | 不新增 |

第 1、4 條都要寫 skills/fankeel-design/SKILL.md，所以必須同組、先後做。G 組動的是 lib/profile.js 的 key 定義，不碰 `.fankeel/profile.json`，和那個檔上別人沒 commit 的改動不衝突。沒有哪一條要另記 TODO：四個題目裡只有第 3 條已有開著的條目（station-103；另外 station-ui-4、station-ui-9、render-8 本輪 B、C 組已在處理）。兩個新組都是功能與流程改動，land 時升 minor。

本輪計畫由 14 個 task 變 17 個。若使用者在 ask human 選了「其他句子也換」，F 組變三個 task（標題；Mobile.tsx、MobileMedia.tsx、Session.tsx；scan.ts、lib/peers.js），共 19 個。

### 過程中寫進 context.md 的事實

七條，位置分別是 lib/stages.js:931、scripts/survey.js:726、station-ui/src/components/Shell.tsx:109、lib/mobile.js:377、lib/profile.js:20、skills/fankeel-design/SKILL.md:175、lib/designtraits.js:67。

相關檔案：
- F:/ymlab/fankeel/skills/fankeel-design/SKILL.md
- F:/ymlab/fankeel/scripts/survey.js
- F:/ymlab/fankeel/lib/profile.js
- F:/ymlab/fankeel/lib/designtraits.js
- F:/ymlab/fankeel/station-ui/src/components/Shell.tsx
- F:/ymlab/fankeel/lib/mobile.js
- F:/ymlab/fankeel/docs/90-agent/todo/station-103.md
- F:/ymlab/fankeel/docs/90-agent/plans/2026-11-19-todo-patrol-2-index.md

## 人類的回答

answered: 2026-11-19T01:57:00.544Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你說「測站」難聽。只把 station 的標題換成「Fankeel」，還是畫面上其他句子裡的「測站」也一起換掉？ | 只換標題 | 只換標題 | 照 pick: |
decision: 照 pick:

