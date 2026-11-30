---
judged: 2026-11-25T07:52:34.231Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 5f3ad367-626a-44bd-a414-2d819cd31d3c
stage: ask
human: no
sources: meta/astryx@749abef577ab3ef158f950ccee5ba632a88f7dfa, GoogleChrome/modern-web-guidance@2b4aa13a72dd47cd135b06ce5abfccd92e19b24f
---

# 判官 brief：任務收工的任務卡有沒有每次產生？design skill 下一步怎麼變好？

## Question

sources: meta/astryx@749abef577ab3ef158f950ccee5ba632a88f7dfa, GoogleChrome/modern-web-guidance@2b4aa13a72dd47cd135b06ce5abfccd92e19b24f

# 判官 brief：任務收工的任務卡有沒有每次產生？design skill 下一步怎麼變好？

## Question

使用者原話（照錄）：

> 我們 每個任務結束會不會產生任務卡?
> github 裏面有 astryx , modern-web-guidance 都是 UI 的方面 skills 這些 另一邊 SESSION 在處理 但是我是希望 DESIGN SKILL 可以更好 你建議呢?

兩件事，一個 pick：

1. **事實題（不進 pick，但答案必須寫在 Summary 第一段，附證據）**：每個任務結束會不會產生任務卡（`docs/90-agent/records/task-<stamp>/card.md`）？主控粗數：`docs/90-agent/records/` 下 117 個 `task-*` 目錄，只有 38 個有 `card.md`。要判：哪些路線／哪種結束方式會寫卡（只有走到 land？`task.js done`？spike 不寫？被放棄的不寫？），剩下 79 個沒有卡是設計如此還是漏寫（例如卡片機制 2026-11-11 才加，之前的任務本來就沒有）。若有漏寫，指出漏在哪一行、修法一句。
2. **建議題（pick）**：另一個 session（2dc50c12）今天已判 astryx／modern-web-guidance 用在「架構圖」：pick D，以 `.board` 為唯一載體、借做法不裝外部 skill（`docs/90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md`）。使用者要的是更大的：**fankeel 的 design skill 整體要更好**。不要重做那份判決的架構圖題；判的是那份判決以外，design skill 最該改的一兩件事是什麼，以及 astryx／modern-web-guidance 在架構圖以外（元件規格、token、a11y、現代 web API、agent-ready 的設計系統寫法）有沒有值得借的做法。

## Options

- **A. 規則模組加厚**：從 astryx／modern-web-guidance 借具體條目，補進 `skills/fankeel-design/rules/*.md`（a11y、motion、mobile-web、universal…），每條帶 `## Review` 可檢查項。
- **B. 設計系統層**：讓 design 站為有前端的專案產出／維護一份專案自己的設計系統檔（token、元件清單、狀態），mockup 與 build 都從它讀——學 astryx「agent-ready design system」的形狀。
- **C. 流程層，不是內容層**：design skill 弱的不是規則條數，是「從使用者出發」的思考（見 `2026-11-12-design-ux-thinking-weak.md`、記憶 design-starts-from-users、app-design-how-user-wants-it），改的是 design 站的步驟與關卡，不加規則。
- **D. 驗證層**：mockup 已有 render reviewer 與每模組 reviewer；缺的是 build 後回頭對照（verify 站跑模組審查，`2026-11-04` 紀錄說 verify 還不跑），把 modern-web-guidance 的檢查變成可跑的 check。
- **E. 先不動**：等另一個 session 的板子工作 land、試用後再判。

可以混合，但 pick 只能一個主方向，並給順序。

## Background

- design skill 本體：`F:/ymlab/fankeel-dist/skills/fankeel-design/SKILL.md`（也在 `F:/ymlab/fankeel/skills/fankeel-design/`，source repo 是 `F:/ymlab/fankeel`）、`direction.md`、`design-guide.md`、`catalog/`、`rules/`（a11y、app、data-extremes、landing、mobile-web、motion、operate、saas、screen-jobs、universal）；mockup agent `agents/fankeel-mockup.md`；`lib/designtraits.js`。
- 過去關於 design 的判決（讀前先挑相關的，不必全讀）：`docs/90-agent/judgements/2026-11-04-design-skills-survey.md`（71 個 skill 比較；結論「改寫成自己的模組、依專案特徵載入，不安裝第三方 skill」）、`2026-11-12-design-ux-thinking-weak.md`、`2026-11-19-design-diverge-first.md`、`2026-11-19-design-entry-gate.md`、`2026-11-11-design-stage-agent-redesign.md`、`2026-11-15-trovara-branch-skill-gaps.md`、`2026-11-09-ux-snacks-design-capability.md`、`2026-11-08-janm-ux-design-skills.md`、`2026-11-04-od-design-checks.md`。
- 使用者已表達的設計偏好（記憶）：設計從使用者出發——誰用、user stories＋驗收、規模，再談做法；設計跟著產品走、研究可比的 app、沒有固定食譜；設計題先畫方向再問。長期方向：fankeel 長成整套工具，判斷若說「交給外部工具」要提出來。
- 任務卡：`scripts/record.js:768-798` 寫 `card.md`；`lib/gatepage.js:120-240` 讀它；設計來源 `docs/90-agent/judgements/2026-11-11-task-closing-card.md`。
- seen.js：`meta/astryx`、`GoogleChrome/modern-web-guidance` 今天（2026-11-25）都已被另一份判決讀過（near 命中），sha 見 sources 行；可直接用那份判決的 Summary 與 delegated 讀過的內容，必要時 `gh api repos/<owner>/<name>/contents/...?ref=<sha>` 補讀，不要整個 clone。
- dispatch.inflight: unlimited；dispatch.workflow: true。

## Paths to read

- `F:/ymlab/fankeel/scripts/record.js`（card.md 何時寫：呼叫端、條件）、`F:/ymlab/fankeel/scripts/task.js` 的 done／land 路徑、`skills/fankeel-land/SKILL.md` 提到 card 的段落
- `docs/90-agent/records/`：哪些 task 有 card.md、沒有的那些的 stamp 分布（2026-11-11 前後）與它們的路線／結束狀態（task 檔或 registry）
- `docs/90-agent/judgements/2026-11-11-task-closing-card.md`
- `docs/90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md`（全文，含 Summary）
- `skills/fankeel-design/` 全部與 `agents/fankeel-mockup.md`
- 上列過去 design 判決中的相關幾份
- `docs/90-agent/todo/` 中與 design 相關的未關 TODO（避免建議已排的事）

## Open-ended

這題是開放題：先把名詞換成動詞（「design skill」→ 它實際在做的動作：問使用者、發散方向、畫 mockup、審查、交給 build…），找出哪個動作最弱；再從另一個領域借一兩個做法當候選（例如工業設計的 design review、出版業的 style guide、醫療的 checklist），寫明借的是哪個做法。借做法，不角色扮演。最後收斂成一個 `pick:`。

## What counts as an answer

- 事實題：一句結論（會／不會／只在某條件下），附 `path:line` 與計數；若有漏寫，指出漏處與一句修法。
- 建議題：一個主方向、具體到可開 TODO 的第一步（動哪個檔、加什麼、怎麼驗證它變好了——一個能失敗的成功標準），以及不做什麼。與另一份判決重疊的部分明說「交給那邊」。
- 不建議裝第三方 skill，除非給出比 2026-11-04 判決更強的理由。

## Answer shape

照 fankeel-judge 的七個欄位，`ask human:` 最後（沒有就 `nothing`），再 `## 白話`（≤600 字，繁體中文，第一句先答任務卡那題，再給建議），再 `## Summary`。

## Answer

pick: C（流程層），但不再加提問關卡：① 先把「設計重來幾次」算出來寫上任務卡並回算基準；② 再把「畫方向草圖前先查三個同類產品怎麼做」寫進 direction.md 並由 guard 檢查；③ 規則只借一條（狀態分人、系統、agent 三類）。專案設計系統檔與成品逐模組審查現在不做，架構圖交給另一份判決。
why: 規則不是瓶頸：10 個模組共 271 條、214 個審查項；讀得到的 11-12 之後紀錄裡，畫面精緻度與無障礙的抱怨是 0，「沒從使用者出發」7、「重畫成本」4、「方向不對」3（F:/ymlab/fankeel/docs/90-agent/reports/2026-11-24-station-history.md:71-81）。
  流程兩週內至少落地 14 項修正，最後一批 11-25 才進（F:/ymlab/fankeel/docs/90-agent/todo/design-19.md:5-9），卻沒有一項被量過：design-18 等「三個有畫面的任務」，11-15 後已歸檔 9 份帶 `## Use` 的 design.md，數字仍沒算（F:/ymlab/fankeel/docs/90-agent/todo/design-18.md:4-12）。
  使用者 11-22 講的做法「先看同類、好用的 app 怎麼解再提案」只在本機記憶裡（C:/Users/user/.claude/projects/F--ymlab-fankeel/memory/app-design-how-user-wants-it.md:14），F:/ymlab/fankeel/skills/fankeel-design/ 搜不到；現有 researcher 只查平台與函式庫（F:/ymlab/fankeel/skills/fankeel-design/SKILL.md:79-80）。
  astryx 值得借的是「量」與「取用方式」，不是元件規格：固定題庫評 agent 做的 UI（internal/vibe-tests/README.md:3）、狀態依驅動者分三類（docs/design/README.md:7-16）；modern-web-guidance 是寫程式前查的逐元件指引（skills/modern-web-guidance/SKILL.md:4、17-36），倉庫裡沒有可跑的檢查，屬於 build。
  抽查更正 brief 的前提：build 與 verify 已經拿設計稿比成品（F:/ymlab/fankeel/skills/fankeel-verify/SKILL.md:279-286），D 只剩「模組審查不跑在成品上」且無事故紀錄；B 要的色票已在專案樣式表（F:/ymlab/fankeel/agents/fankeel-mockup.md:96-103）。
would flip if: 使用者說的「更好」其實是畫面不夠精緻或不夠現代 → 主方向改成補規則（先補狀態三類，再核對 11-09 判決那四個沒做的畫面模組）。
  ① 的數字顯示 11-19 之後每個任務設計重來已不到 1 次 → ② 不做，改成先不動，等板子工作落地。
unread: 兩個上游讀者因這台機器沒有 gh 而一行都沒讀到；我改用 curl 只讀了兩個倉庫的目錄樹與 12 個檔的開頭（astryx 8、modern-web-guidance 4），元件規格內文、token 定義、a11y-spec 全文、其餘 200 多份指引都沒開。
  本地沒讀全的：catalog 兩個 JSON 只讀部分；rules/a11y.md:21-31 與 rules/saas.md:21-114；direction.md 我沒親自開；fankeel-land/SKILL.md 提到 card 的段落只 grep；lib/taskcard.js、task.js 的 clear 與 release；janm、trovara 兩份判決只讀 pick；fankeel-dist 的 skill 只比檔名。
  沒能證實：task-20261112T033902 為何 land 有記錄卻沒卡；task-20261114T182415 有沒有跑過 `task.js land`；registry 的 gates 欄位長相；11-15 到 11-23 的對話紀錄不在硬碟。context.js add 沒跑（這個 session 沒有進行中的任務）。
delegated: scripts/record.js、scripts/task.js、lib/gatepage.js、scripts lib hooks 的 card.md grep（sonnet）；skills 與 agents 的 card grep、skills/fankeel/SKILL.md、reference/station.md、judgements/2026-11-11-task-closing-card.md（sonnet）；docs/90-agent/records/ 117 個目錄、.fankeel/sessions/*.json、records/2026-11.md（sonnet）；judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md（sonnet）；skills/fankeel-design/SKILL.md（opus）；direction.md、design-guide.md、catalog/、fankeel-dist 檔名（sonnet）；rules/ 十個模組（sonnet）；agents/fankeel-mockup.md、lib/designtraits.js（sonnet）；fankeel-build 與 fankeel-verify 的 SKILL.md、agents/fankeel-render-reviewer.md、2026-11-04-od-design-checks.md、lib/probes/ 與 scripts/design-lint.js、render.js 檔頭（sonnet）；2026-11-04-design-skills-survey.md、11-08-janm、11-09-ux-snacks、11-15-trovara（sonnet）；2026-11-12-design-ux-thinking-weak.md、兩份 11-19、11-11-design-stage-agent-redesign.md、三份記憶檔、lib/situation.js 與 hooks/guard.js 的 grep（opus）；docs/90-agent/todo/ 開著的 67 條（sonnet）；11-12 後的設計類判決、records 的 design.md 與 card.md、reports/2026-11-24-station-history.md（sonnet）；meta/astryx 與 GoogleChrome/modern-web-guidance（sonnet，兩個都沒讀到）。
checklist: 1 record.js 何時寫卡：answered。2 task.js 收尾路徑：answered（沒有 done 子指令，只有 land 與 down）。3 哪個 skill 叫人寫卡：answered（沒有，寫卡在程式裡）。4 11-11 判決的涵蓋範圍：answered（沒有列排除項）。5 records 普查與原因：answered（8 個漏寫裡 6 個由我對 registry 證實，2 個原因未證實）。6 另一份判決已決定什麼：answered。7 design 站的動作與最弱處：answered（讀者一句「在選做法之後」被我抽查更正）。8 direction、design-guide、catalog：answered。9 規則模組厚度與缺詞：answered。10 mockup 與 designtraits：answered。11 成品有沒有回頭比對：answered。12 四份舊判決與落地情形：answered（ux-snacks 是否被 saas.md 涵蓋未核）。13 流程類判決與記憶：answered。14 開著的 TODO：answered。15 astryx 上游：讀者 not answered；我自己讀了目錄樹與 8 個檔頭，部分 answered。16 modern-web-guidance 上游：讀者 not answered；我自己讀了目錄樹與 4 個檔頭，部分 answered。17 實務上哪裡出錯：answered（二手資料為主）。cold read：未派，因為 ask human 是 nothing。
ask human: nothing

## 白話

不是每個任務都有任務卡：只有走到收尾站、而且真的跑了收尾指令的任務才寫。功能 11-12 才上線，之前 70 個本來就沒有；之後 47 個有 38 張，缺 9 個：1 個還在做，8 個到了收尾站卻沒寫到（多數是沒跑收尾指令就收工），補一行讓收工時也寫卡就好。
設計的建議：先別加規則。像餐廳常被退菜，通常不是食譜不夠厚，而是沒先看客人平常吃什麼，也沒記每道菜被退幾次。
所以先做兩件：一、把每個任務「設計重來幾次」寫上任務卡；二、畫方向草圖前，先查三個同類產品怎麼做。這是你 11-22 講過的做法，現在只存在這台電腦的筆記裡，設計流程本身沒有。
那兩個 GitHub 專案值得學的是「用固定考題量 AI 畫得好不好」和「規則用到才拿」，不是把規則搬進來；其中一個其實是寫程式時查的手冊，該給實作那一站。
架構圖交給另一個 session；專案設計系統檔和成品比對先不做，等數字出來再決定。

## Summary

### 一、任務卡（事實題）

**結論：不會每個任務都有。卡只在 land 站跑了 `task.js land <merge|pr|keep|direct|stay>` 時寫，沒有任何 hook、lint 或 skill 文字強制它。**

- 寫卡的函式是 `fileClosing`（F:/ymlab/fankeel/scripts/record.js:764-786），第 770 行寫 `card.md`，失敗只回一行字、不丟錯。
- 呼叫端只有兩個：`cmdLand` 結尾（F:/ymlab/fankeel/scripts/task.js:2207-2211，註解寫「Said, never blocking」）與 `land.js clean`。後者在沒有 land 記錄時直接返回（F:/ymlab/fankeel/scripts/land.js:296，註解「The card is a land product」）。
- 機制在 2026-11-12 09:54 +0800 才進（commit 42e284339，`feat: land composes and commits card.md`）。
- 計數我重數過：117 個 `task-*` 目錄，38 張卡，全部在 git 裡。

| 區間 | 目錄 | 有卡 | 沒卡 | 原因 |
|---|---|---|---|---|
| 11-01 到 11-11 | 70 | 0 | 70 | 機制還不存在，沒有回補，屬設計如此 |
| 11-12 之後 | 47 | 38 | 9 | 1 個還開著，8 個到了 land 站卻沒卡 |

那 8 個漏寫，我用 `.fankeel/sessions/*.json` 逐一對過：

- **6 個沒有 `land` 欄位**，也就是 `task.js land` 從沒跑過就收工：task-20261115T015517、task-20261116T202620、task-20261119T031644（由 session 4496f155 接手到 land）、task-20261121T050038、task-20261121T152016、task-20261121T160736。其中 4 個連月紀錄都寫了。
- **1 個無法證實**：task-20261114T182415，同一 session 的前一個任務，registry 只留最新一筆。
- **1 個 land 有記錄卻沒卡**：task-20261112T033902，機制上線當天，session 版本 0.210.0，寫卡那個 commit 的 plugin.json 也還是 0.210.0。推論是跑到還沒有寫卡程式的那一版，未證實。
- 還開著的是 task-20261125T045906（另一個 session，停在 design）。

**漏在哪一行**：F:/ymlab/fankeel/scripts/task.js:1736-1760。`task.js down` 發現「在 land 站、路線含 land、卻沒有 land 欄位」時只印一行 `land: not recorded`，註解明寫「Said once, never refused」；之後 `cmdLand` 需要 active 的項目，再也跑不了，`land.js:296` 也因為沒有 land 欄位而不補寫。

**修法一句**：在 `task.js:1757` 的 `unlanded` 分支也呼叫 `fileClosing`（卡上註明 land 未記錄），並放寬 `land.js:296` 的提早返回。兩點要在那個任務的 survey 先確認：
- `taskcard.cardInputs` 沒有 land 欄位時能不能組卡（lib/taskcard.js 我沒讀）。
- 那 6 個 session 是不是都經過 `down`（5 個 `ended.reason` 是 other，1 個是 clear）；若有直接關視窗的，還要在 land 站寫月紀錄時一併寫卡。

其他：沒有 land 的路線（spike 是 `survey,build`，F:/ymlab/fankeel/skills/fankeel/SKILL.md:143；改錯字是 `build,verify`，:135）本來就不寫卡。11-11 判決沒有列排除項。沒有卡的任務，station 會退回用 registry 的時間畫（docs/90-agent/reference/station.md:369，讀者引用）。目前沒有任何開著的 TODO 提到任務卡。

### 二、design 站在做哪些動作，哪個最弱

| 動作 | 現況 | 證據 |
|---|---|---|
| 問（誰用、什麼情境） | 有，guard 會擋；11-12、11-19、11-25 三次補強 | F:/ymlab/fankeel/skills/fankeel-design/SKILL.md:43-56 |
| 發散方向 | 有，四張草圖須在「以什麼組織、怎麼進出、首屏最大塊」差兩項 | direction.md:122-125（讀者） |
| 選做法 | 有，六階梯子，純文字 | SKILL.md:62-80 |
| 寫用途與流程表 | 有，`done when` 當驗收；plan lint 11-25 起會查 | SKILL.md:89-105 |
| 畫設計稿 | 有，連專案真的樣式表與 DOM | F:/ymlab/fankeel/agents/fankeel-mockup.md:96-103 |
| 審 | 有，render reviewer 加每模組一個 reviewer，修一輪 | fankeel-mockup.md:215-238（讀者） |
| 成品回頭比 | 有，build 與 verify 各派一次 render reviewer | F:/ymlab/fankeel/skills/fankeel-verify/SKILL.md:279-286 |
| 看別人怎麼做 | **沒有** | 設計資料夾 grep 無命中；SKILL.md:79-80 的 researcher 只查平台與函式庫 |
| 量自己有沒有變好 | **沒有** | design-18 自 11-14 掛著；records/task-20261119T031644/design.md:201「未收集：審查退回重做」（讀者） |

最弱的是最後兩列。前七列兩週內被改了至少 14 次，每次都是使用者抱怨後加規則或關卡，沒有一次回頭量。

### 三、各讀者找到什麼，抽查結果

- **card-code**：寫卡只有兩個呼叫端、無強制。抽查 record.js:764-786、task.js:2207-2211 相符。
- **card-skills**：沒有任何 skill 文字叫人寫卡。抽查路線表相符，行號差一行（讀者說 :134-135，實際 :135-136）。
- **card-census**：117 與 38 正確。它列「真漏寫 7、換路線 1」；我對 registry 後改成 8 個都到了 land 站，並補上它沒能查的原因。
- **other-judgement**：那份判決 pick 是「以板子為唯一載體」，`ask human: nothing`（抽查 :80、:91 相符）。它對兩個倉庫架構圖以外的部分沒有下判斷，所以這份沒有重做它。
- **design-steps（opus）**：SKILL.md 350 行、16 個動作。**一處更正**：它說「使用者、故事、規模在選做法之後」，那是檔案裡的位置；照 SKILL.md:50-56，情境確認與關卡 A 都排在做法之前。「每條故事的驗收」確實沒有獨立產物，但那是 11-24 判決明確決定不加的（F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-24-workflow-users-first.md:69）。
- **design-guide**：色彩已要求語意 token 與雙主題（抽查 design-guide.md:79、:82 相符）。沒有任何地方把 token 寫成跨任務的專案檔。catalog 有 96 筆，來源是風格類 skill，不是具名的真實產品。
- **rules-modules**：十個模組都有 `## Review`；只有 a11y 每條寫明何時算失敗（抽查 a11y.md:32-44 相符）。搜不到的詞：popover API、anchor positioning、container queries、view transition、INP、CLS、LCP、aria-live、skip link 等。
- **mockup-traits**：設計稿連真的樣式表，沒有前端的專案根本不畫。只留下 HTML 與審查檔，不留 token 或元件清單。
- **build-verify**：build 與 verify 都把設計稿路徑交給 render reviewer，逐 `data-block` 比對，跑 a11y、stress、states、layout 探針並走流程。沒有像素差異程式；規則模組不在成品上跑。brief 說「2026-11-04 紀錄說 verify 還不跑」，文件裡找不到這句。
- **past-survey**：11-04 的結論落成「蒸餾成自己的模組」。**11-09 ux-snacks 判決選的四個畫面模組與三條 lint 沒做、也沒有 TODO**（抽查 2026-11-09-ux-snacks-design-capability.md:73 相符）；後來加的 saas.md 有 230 行，是否已涵蓋沒核。
- **past-flow（opus）**：四份判決開的流程修正 13 項落地、1 項沒做也沒 TODO（關卡拒收沒有 `## Use` 的 `quality:`）。design-19 已關，但 F:/ymlab/fankeel/docs/90-agent/todo/design-19.md:47 自己寫著四件還沒做，沒有條目接。
- **todo-design**：開著 67 條，補規則與設計系統檔兩類都沒有；流程類有 design-18（watch）。astryx 與 modern-web-guidance 沒有任何 TODO。
- **practice-evidence**：分類計數如 why 第一行。抽查 station-history.md:71-73、:78-81 相符（「11 次 mockup，每次一種排法」「都沒有考慮使用者」「同一個意思重複三次」）。
- **astryx-upstream、mwg-upstream**：gh 沒裝，兩個都停下，沒讀到任何內容。

### 四、兩個倉庫在架構圖以外有什麼可借

我用 curl 讀了目錄樹與檔頭，深度有限。

**meta/astryx@749abef**（MIT，13,127 檔的設計系統倉庫）

| 做法 | 上游位置 | 借不借 |
|---|---|---|
| 狀態依「誰驅動」分三類：人、系統、agent | docs/design/README.md:7-16 | 借，第③步。fankeel 只要求 loading、empty、error（design-guide.md:101），而 Station 正是顯示 agent 工作的畫面 |
| 固定題庫評 agent 做出的 UI，答案不給 agent 看、只變動受測系統 | internal/vibe-tests/README.md:3、:19-20、:59-83 | 借「改設計規矩要有數字」這個做法，落在第①步；題庫本身先不做，一輪要跑多張 opus 設計稿 |
| 改一個路徑前先問哪些規則管它 | AGENTS.md:41-45 | 記下。fankeel 依專案特徵挑模組（lib/designtraits.js:39-72），saas.md 整份載入；和 design-19 任務二同方向 |
| 每條規則帶核可人、日期、驗證它的測試，編號加 MUST | docs/design/user-states.md:1-42、:55 | 現在不搬；日後若做「使用者核可過的設計決定」清單，照這個形狀 |
| 無障礙寫成元件樣式的契約，由瀏覽器實測 | internal/a11y-spec/README.md:13-25 | 記下。fankeel 的探針是頁面層六項，沒有元件層 |
| lint 對人警告、對 agent 直接失敗 | internal/eslint-plugin-astryx/README.md:5-17 | 不用動，design-lint 已是失敗制 |

元件規格、token 表、visual baseline 都綁它自己的元件庫，不借。

**GoogleChrome/modern-web-guidance@2b4aa13**（Apache-2.0，267 檔）

- 它是「寫 HTML、CSS、JS 之前先查」的檢索型 skill：`search` 再 `retrieve`（skills/modern-web-guidance/SKILL.md:4、:17-36），要連網跑 `npx …@latest`（:23）。
- 指引 211 份分 17 類：ui-behaviors 40、performance 26、ui-components 23、visual-design 22、forms 19、css 18、security 17、ui-atoms 13、accessibility 4 等。
- 單份是散文加程式碼範例（guides/ui-components/checkbox.md:1-50）。目錄樹裡沒有 lint、測試或外掛，所以選項 D 說的「把它的檢查變成可跑的 check」沒有現成檢查可轉。
- 它涵蓋的正是 fankeel 規則搜不到的那批詞，但那是實作寫法，對應 design 梯子的第 4 階（SKILL.md:75）與 build 的實作者，不是設計稿審查。要借就替 build 自己蒸餾一張「這個需求平台原生怎麼做」的查表，是另一個任務，不在本 pick。這也符合「fankeel 長成整套工具」的方向：不裝它，自己做。

### 五、為什麼不是其他選項

- **A 規則加厚**：讀得到的紀錄裡沒有精緻度或無障礙的抱怨；每多一個模組就多一個 reviewer 的花費；使用者兩次抱怨整串規則注入（design-19.md:17、station-history.md:72）。只借一條狀態分類。
- **B 設計系統檔**：色票已在專案樣式表；跨任務不一致的抱怨 11-12 後是 0；11-04 普查看過同類檔案後一個都沒採用，現在沒有更強的理由。
- **D 驗證層**：成品比對已存在，缺口只剩模組審查不跑在成品上，找不到事故。
- **E 先不動**：等於讓 design-18 再掛下去。第①步不花模型費用，沒有理由等。
- **C 的另一種做法（再加提問）**：11-24 判決才定案、11-25 才落地，它自己的翻案條件要等兩個 Station 畫面任務（2026-11-24-workflow-users-first.md:75）。現在再加提問會混掉那個試驗，所以②選的是「agent 自己去查」，不多問使用者一題。

### 六、可開 TODO 的第一步

**① 設計重來次數上卡（bounded）**
- 動 F:/ymlab/fankeel/lib/taskcard.js（`cardInputs` 與 `cardMd`，由 record.js:770 呼叫）：在「各站」表下加一行設計重來次數。卡片已經有每個關卡的問答與各站重複列（F:/ymlab/fankeel/docs/90-agent/records/task-20261124T130719/card.md:9-35）；設計稿重畫次數的資料來源要在 survey 確認。
- 用同一段程式回算 11-12 以後有畫面的任務當基準，順手把 design-18 的數字算掉。
- 驗證：假紀錄裡有兩次「留在 Design」的回答（registry entry `gates` 裡 `stage: design`、`outcome: stay` 的列——hooks/leave.js:161-163 用 `gates.gatesFrom` 從對話紀錄寫入；session 還活著時從 `transcript` 現算），卡上要寫 2（停留）；`gates` 沒有 design 列時改數 `moves` 重新進入 design 的次數，卡上註明（退回）；沒有 design 站的任務不出現這一行。數法在 lib/redocount.js 的 `redoCount`，測試 tests/redocount.test.js。
- 試數（2026-11-29，task-20261129T022603）：對話紀錄檔已不在磁碟，registry 存下的 `gates` 有 7 列 design、0 次留下，數得出，所以主來源用回答、`moves` 只當退路。答案檔不當來源。

**② 同類產品先例（bounded，只動步驟檔，SKILL.md 只剩 55 bytes）**
- 動 F:/ymlab/fankeel/skills/fankeel-design/direction.md：關卡 A 之後、四張草圖之前，派一個 `fankeel:fankeel-researcher` 查三個做同一件事、口碑好的產品，各自首屏以什麼為主、怎麼進出、什麼藏起來。結論寫成 design.md 的 `precedents:` 三行；四張草圖至少兩張註明借自哪一個，至少一張刻意不借。
- 動 F:/ymlab/fankeel/lib/situation.js：要畫方向草圖卻沒有 `precedents:` 就拒絕派草圖，寫法比照 `volume:`；規模是「只改既有畫面裡的區塊」時不要求。
- 借的是建築與工業設計的先例研究：動手前攤開三個既有解法並寫明取捨。
- 驗證：兩支先紅後綠的測試（缺 `precedents:` 被拒；refine 規模不被拒）。

**會失敗的成功標準**：②落地後接下來三個畫了方向草圖的任務，卡上的設計重來次數中位數要比①的基準少一半以上。沒降就撤掉②，並照 11-24 判決的翻案條件回頭檢討提問。

**③** 在 rules/operate.md 的 Draw 與 Review 各加一條 agent 驅動的狀態（思考中、串流中、執行工具、等待、同步）。

### 七、不做什麼，交給那邊

- 不裝 astryx、modern-web-guidance 或其他第三方 skill；11-04 的理由仍成立（2026-11-04-design-skills-survey.md:77，讀者引用）。
- 不新增設計系統檔，不在 verify 加逐模組審查，不再加提問關卡，不做評測題庫。
- 架構圖與 `.board` 的五步全部交給 F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md:80。

### 八、順帶發現，建議各開一條

1. 任務卡漏寫的修法（第一節）。
2. design-19 已關，但四件沒做、沒有條目：沒有 plan 的路線不認領 flow、plan skill 沒寫 `**Budget:**`、任務二、Station 實地驗收（design-19.md:47）。
3. 11-09 ux-snacks 判決的四個模組與三條 lint 沒做也沒 TODO；先對 saas.md 核一次再決定關掉或補。
4. 11-12 判決第 7 項（關卡拒收沒有 `## Use` 的 `quality:`）沒做也沒 TODO。
5. 判官照 agent 檔用 heredoc 送 fanout，超過約 8,000 字元在這台機器會被截斷（11-24 判決也記過同一件事）。這次我把 15 個讀者的題目分四段寫進 F:/ymlab/fankeel/.fankeel/build/task-20261125T072902/scratch/ 的 `judge-items-1..4.json` 與 `judge-items.json` 再組起來；這是我唯一寫過的檔案。
6. 讀者拿到「用 gh」的指示，但機器沒有 gh；之後的 brief 應改寫 curl。

另有 4 張卡對不到有 land 欄位的 session（看起來是同一任務換 session 接手），沒有追。讀者讀的是 HEAD 16a89ade2，比對話開始時的 0bace82fe 新。
