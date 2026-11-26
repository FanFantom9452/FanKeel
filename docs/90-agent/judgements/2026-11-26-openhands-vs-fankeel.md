---
judged: 2026-11-26T09:43:59.125Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 14da3a68-15db-4ec0-81cf-205925146277
stage: ask
human: no
sources: All-Hands-AI/OpenHands@6deb332c3602329306180fd7a99b3534753909df, aiposthub.com/openhands-opendevin-autonomous-ai-software-engineer-guide/@2026-11-22
---

# OpenHands（自主 AI 軟體工程師）和 fankeel 工作流比一比：哪裡像、哪裡不同、fankeel 該借什麼

## Question

sources: All-Hands-AI/OpenHands@6deb332c3602329306180fd7a99b3534753909df, https://www.aiposthub.com/openhands-opendevin-autonomous-ai-software-engineer-guide/@2026-11-22

# OpenHands（自主 AI 軟體工程師）和 fankeel 工作流比一比：哪裡像、哪裡不同、fankeel 該借什麼

## Question

使用者原話：「這個和我們工作流應該很像 要不要參考看看 和我們 FANKEEL 做比較 先做分析就好不用馬上分析」——意思是**這次只要分析比較，不要動手實作**。

OpenHands（前身 OpenDevin，MIT，All Hands AI）是「給一個 Issue，agent 自己在 Docker 沙箱裡規劃、改檔、跑測試、開 PR」的自主 agent 平台。fankeel 是跑在 Claude Code 上的插件：任務登記 + 階段路由（survey/design/plan/build/verify/audit/land）+ 每階段末的人工 gate + 監控站。

要判的是：**兩者真的「很像」嗎？差在哪一層？fankeel 該從 OpenHands 借哪幾件（若有），哪些明確不借？**

## Options

- **A. 借它的「沙箱執行」**：build/verify 的 implementer、mutator 改在容器或隔離環境跑（類 OpenHands Runtime）。
- **B. 借它的「Skills 觸發機制」**：OpenHands 的 `paths`（讀/改到某檔才注入）與 `triggers`（關鍵字注入），對照 fankeel 的 skill/CLAUDE.md/記憶每回合全讀的成本，看能否做「碰到哪個檔才載入哪條規則」。
- **C. 借它的「無人值守 headless 模式」**：一個 Issue 進、一個 PR 出、全程 always-approve，對照 fankeel 的 away/交班模式與 gate。
- **D. 不借：表面像、實則不同類**（OpenHands 是「代替工程師」的執行引擎，fankeel 是「管住工程師（agent）的流程與紀錄」），只在 seen.md 記一筆比較即可。
- 可組合（例如 B + D 的其餘部分），但最後收斂成一個 `pick:`。

這是開放式問題：請先把名詞換成動詞（「自主 agent」→「接單、自己做、自己驗、交件」；「工作流」→「把一件事拆成幾段、每段誰拍板、留下什麼紀錄」），再從別的領域加一兩個候選（說明借的是哪個實務，例如工廠的 andon 拉繩停線、外科的 time-out 核對表、出版社的編輯/排版分工），但最後只收斂成一個 `pick:`。

## Background

- OpenHands 事實全在 `.fankeel/build/ask/1-openhands-compare-research.md`（文章 + 官方 repo/文件，已標出無出處與未證實項）。判官的 reader 不能上網，以此檔為準；檔中標「未證實」的（condenser、委派、security analyzer、SWE-bench 現值）不得當成事實引用。
- 文章本身偏行銷：SWE-bench 只說「超過五成」，無確數；文章自承缺全局架構理解、重試會燒錢、金流/認證/DB migration 不建議全自動——這幾條恰是 fankeel 的 gate 與 design/verify 想管的。
- fankeel 現況要點：每階段末 AskUserQuestion gate、判官一次性判決（本流程）、reader/reviewer/verifier/mutator 分工、bounded 以上自動開 worktree（fk/<id8>）、監控站與手機 /m、away/交班模式、`dispatch.inflight unlimited`、`dispatch.workflow true`。
- 長期方向（記憶「Fankeel grows into a whole suite」）：判決若說「交給外部工具」要提出這點。
- seen.js：這篇文章與 OpenHands repo 都沒分析過；同站 2026-11-19 的 Orca 文章分析過（判決 2026-11-25-orca-parallel-agents.md，pick：不裝，只借「需要人時主動叫人」）。
- 先前同類比較：pace-workflow、zed-delta、dsh-superagent、sdlc-lectures、agent-desktop、agent-teams、orca——結論是否一致要對照。

## Paths to read

- `.fankeel/build/ask/1-openhands-compare-research.md`（OpenHands 事實）
- `docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md`
- `docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md`
- `docs/90-agent/judgements/2026-11-08-dsh-superagent-vs-fankeel.md`
- `docs/90-agent/judgements/2026-11-03-pace-workflow-vs-fankeel.md`
- `docs/90-agent/judgements/2026-11-10-sdlc-lectures-vs-fankeel.md`
- `docs/90-agent/judgements/2026-11-01-agent-desktop.md`
- `docs/90-agent/judgements/2026-11-08-agent-teams-for-fankeel.md`
- `docs/01-guide/design.md`（fankeel 整體設計、階段與 gate）
- `F:/ymlab/fankeel-dist/skills/fankeel/SKILL.md`（路由、away/交班）
- `F:/ymlab/fankeel-dist/skills/fankeel-build/SKILL.md`、`F:/ymlab/fankeel-dist/skills/fankeel-verify/SKILL.md`（執行與驗證怎麼做）
- `F:/ymlab/fankeel-dist/hooks/`（每回合注入什麼；對照 OpenHands Skills 的 paths/triggers）
- `F:/ymlab/fankeel-dist/scripts/input-check.js`（每回合讀入量的量測）
- `docs/90-agent/reference/seen.md`

## What counts as an answer

- 一個 `pick:`，並用一張對照表回答「像在哪、不像在哪」：至少涵蓋 接單方式、規劃、執行環境、驗證、人工介入點、長任務/context、紀錄與可追溯、多 agent、成本控制、失敗模式。
- 對每個「借」：借的是哪個具體機制、對應 fankeel 哪個檔、預期解決 fankeel 已有證據的哪個痛點（引自家判決或紀錄的 path:line）；沒有自家證據的不借。
- 明確列出「不借」及理由。
- 因為使用者說**先只分析**：若有值得做的，以「之後可開的 TODO 候選」列出（一行一條：做什麼、在哪個檔、怎麼驗），本次不開。
- 與先前同類比較判決的結論是否一致，不一致要說為什麼。
- 需要使用者決定的事放 `ask human:`，選項附假設值；沒有就寫 `nothing`。

## Answer shape

七個欄位（`ask human:` 最後），然後 `## 白話`（600 字內，繁體中文），然後 `## Summary`（可長，含 OpenHands 與 fankeel 的對照表）。

## Answer

pick: 不借為主（選項 D），外加選項 B 的一小塊當「先量再決定」的候選：OpenHands 和 fankeel 不在同一層（它是代替工程師動手的執行引擎，對應的是 Claude Code 那一層），沙箱（A）與無人值守（C）都不借；只留一條候選「規則改成碰到那個檔才給」，本次不開 TODO、不實作。
why:
  1. 層不同：OpenHands 已證實的三樣（每個對話一個 Docker 容器、Skills 的 triggers 與 paths、headless 一律 always-approve，1-openhands-compare-research.md:22-24）都屬引擎層。fankeel 管的是分段、誰拍板、留什麼紀錄。
  2. 沙箱不借：自家 11-13 判決數過，隔離這條路的事故沒有比較少、而且比較重（2026-11-13-parallel-sessions-overlap.md:73）；mutator 已在自己的 worktree 跑（fankeel-verify/SKILL.md:310-311）；要多裝 Docker，和現行「零相依」限制相抵（記憶 fankeel-whole-suite-direction.md:15）。
  3. 無人值守不借：自家交棒的毛病是停住沒人知道（17 個 session 停 20 次、最久等 632 分鐘，2026-11-15-away-handover-self-stop.md:111-114），不是不夠自動。它早已是方向性 watch TODO（2026-11-08-dsh-superagent-vs-fankeel.md:230-231），OpenHands 沒有一條已證實的事實能補那五個先決條件（同檔 :185）。
  4. 「碰檔才給規則」只留候選：省 token 這個理由 09-10 已判撐不起工程（2026-09-10-section-loading.md:69-70）。但每回合固定注入已頂滿（land 塊 2,661 字超過上限 2,640、記憶 20/20，我實跑 input-check），而 fankeel 沒有任何「碰到某檔才注入規則」的通道（唯一以路徑為鍵的注入是 hooks/gate-write.js:83-89 的錯誤訊息）。
  5. 與先前七份比較判決同向（不裝、只借有自家證據的、先量再做）。抽查有四處 reader 回報與原文有出入，已在 Summary 更正，不影響結論。
would flip if: 量出每回合注入塊與 MEMORY.md 裡「只在碰特定檔或腳本時才需要」的行不到一成 → 撤掉候選，變成純不借；超過三成 → 升成正式 TODO（一成、三成是我建議的門檻）。
  使用者解除「零相依」、或有專案留下「測試要每個任務各一套服務環境」的痛點紀錄 → 沙箱改列觀察；沒人讀的 OpenHands software-agent-sdk 文件若證實有硬成本上限與「誰可下令」的模型 → 無人值守那條 watch TODO 拿它當範本。
unread: brief 點名的路徑都有 reader 讀，我自己一個都沒整檔開。只讀到部分的：`F:/ymlab/fankeel-dist/hooks/`（reader 讀了每支 hook 的輸出處，沒逐行讀；*.ts 面板與 lib/ 的 renderer 沒讀；注入塊只知道字數，沒看內文）。沒人讀的：OpenHands 的 software-agent-sdk repo 與 llms.txt（研究檔自己標未讀）；`docs/90-agent/records/`；記憶資料夾（grep 被 hook 擋下，負責無人值守的 reader 只讀了 away-no-queued-asks.md）；`docs/90-agent/todo/away-6.md`、`guard-20.md`（我只確認檔案存在）；Claude Code 文件的 hooks 頁與 skills 頁各只讀前 100,000 字。
delegated: `.fankeel/build/ask/1-openhands-compare-research.md`（opus）；judgements 的 orca、agent-teams、agent-desktop 三份（sonnet）；zed-delta、dsh-superagent、pace-workflow、sdlc-lectures 四份（sonnet）；`docs/01-guide/design.md` 與 `fankeel-dist/skills/fankeel/SKILL.md`（sonnet）；`fankeel-build/SKILL.md` 與 `fankeel-verify/SKILL.md`（sonnet）；`fankeel-dist/hooks/` 與 `.claude-plugin/plugin.json`（sonnet）；`scripts/input-check.js` 加 `docs/90-agent/` 的每回合成本紀錄（sonnet）；`docs/90-agent/` 加記憶資料夾的隔離事故（sonnet）；`docs/90-agent/`、`docs/03-decisions/` 的無人值守紀錄（sonnet）；`docs/90-agent/reference/seen.md` 與記憶 fankeel-whole-suite-direction.md（sonnet）；Claude Code 官方文件，上網（researcher，sonnet，寫了 `.fankeel/build/ask/1-openhands-compare-host-rules-research.md`）。
checklist: 1 OpenHands 十個面向與 Skills／headless／runtime 的機制、哪些未證實 — answered。2 orca 判決 — answered。3 agent-teams、agent-desktop 判決 — answered。4 zed-delta、dsh-superagent 判決 — answered。5 pace-workflow、sdlc-lectures 判決 — answered。6 design.md 的十個面向 — answered。7 fankeel/SKILL.md 的路由與交班 — 路由 answered；交班細節（哪些 gate 跳過、什麼排隊、會不會自動 merge 或 push）兩個檔都沒寫，改由自家判決補上。8 build、verify 的執行位置與回合上限 — answered。9 hooks 每回合注入什麼、有無條件注入 — answered。10 input-check 量什麼、現值 — answered，我另外實跑一次。11 seen.md 與長期方向 — answered（seen.md 沒有 pace-workflow、agent teams 兩列）。12 自家證據：每回合讀入成本 — answered。13 自家證據：隔離事故 — answered。14 自家證據：無人值守與 gate 的價值 — answered。15 宿主是否已有依路徑載入 — answered（「外掛不能帶 rules」是從文件沒列推得）。cold read: 免，ask human 是 nothing，沒有題目可讀。
ask human: nothing

## 白話

結論：這次不用從 OpenHands 搬東西進來，只留一條「之後可以先量一量」的小候選。
打個比方：OpenHands 像一位自己接單、自己做、自己驗、做完才交件的外包師傅，還自帶一間隔離的工作間；fankeel 像工地的監工本和簽核表，管的是一件事拆成幾段、每段誰點頭、留下什麼紀錄。中間「動手做」那段很像，但兩者不在同一層。
它的隔離工作間（Docker 沙箱）不借：我們自己的紀錄數過，隔得越開事故沒有變少、反而更重，而且還得多裝 Docker。
它的「全程不問人」也不借：我們交班模式的毛病是停住了沒人知道，不是問太多；這個方向你 11 月 8 日已說要列觀察，OpenHands 沒補上新東西。
唯一值得留的：它的規則是「碰到某個檔才唸那一條」，我們是每回合整包唸、而且已經唸到上限。先量有多少規則其實只跟特定檔案有關，夠多再做。
這次沒有要你決定的事，也沒有改任何程式。

## Summary

路徑縮寫：R = `F:/ymlab/fankeel/.fankeel/build/ask/1-openhands-compare-research.md`；J = `F:/ymlab/fankeel/docs/90-agent/judgements/`；P = `F:/ymlab/fankeel-dist/`；D = `F:/ymlab/fankeel/docs/01-guide/design.md`。標「親查」的行我自己開過；其餘是 reader 回報、我沒開。

### 一、先把名詞換成動詞

- 「自主 agent」＝ 接單、自己做、自己驗、交件。一個角色從頭做到尾，人只在最後看 PR。
- 「工作流」＝ 把一件事拆成幾段、每段誰拍板、每段留下什麼紀錄。

換完之後答案就清楚：兩者只在「自己做」那一段像（改檔、跑測試、讀錯誤、再改）。OpenHands 是引擎加工作間，位置等於 fankeel 腳下的 Claude Code；fankeel 是蓋在引擎上面的分段與簽核。所以選項 A、B、C 三樣都是引擎層的功能，問題其實是「fankeel 有沒有用到宿主已有的那一份」：

- 隔離：有，用 git worktree（P`skills/fankeel-verify/SKILL.md:310-311`，親查）。
- 叫用才載入：有，宿主的 skill 本來就是先列描述、叫用才載入全文（宿主研究檔 :19，親查）。
- 碰檔才載入：沒有。這是唯一的缺口。
- 全程不問人：刻意不做（見下）。

### 二、對照表

| 面向 | OpenHands | fankeel | 像不像 |
|---|---|---|---|
| 接單方式 | 給 Issue 網址或一段需求（R:9，文章）；headless 用 `-t` 或 `-f task.txt`（R:24，已證實）；GitHub Action 與 resolver 未證實（R:14、R:27） | 人在會話裡開工：列待辦標題、`task.js start` 登記，分 spike、bounded、architectural 三級（D:35-37；P`skills/fankeel/SKILL.md:141-145`） | 都收一段文字需求。它可由外部事件無人開工；fankeel 一定有人在場，外部叫醒只是「方向」（J`2026-11-08-dsh-superagent-vs-fankeel.md:230-231`，親查） |
| 規劃 | 只有文章一句「agent 規劃」（R:9）；官方頁沒讀到規劃步驟（R:27，未證實）；沒有「計畫先給人核可」 | design、plan 各是一站，站末由人選第一個選項才算核可（fankeel/SKILL.md:176、:203；D:112） | 不像 |
| 執行環境 | 每個對話可各自一個 Docker 容器；另有直接跑在主機、完整檔案權限的模式（R:22，已證實）；「只掛載專案資料夾」未證實（R:8） | 使用者自己的機器；主 checkout 或 git worktree，profile 是 `worktree: bounded`（J`2026-11-13-parallel-sessions-overlap.md:71`，親查）；guard hook 擋危險指令；沒有容器 | 目的像（別讓 agent 弄髒現場），單位不像：容器對 worktree 加守門 |
| 驗證 | 同一個 agent 自己跑測試、讀錯誤、重試（R:9）；建議合併前人工審（R:10）；檔中沒有獨立驗證者 | 每個任務由另一個 reviewer agent 審（P`skills/fankeel-build/SKILL.md:434`）；verify 站出證據表（verify SKILL:165）；mutator 改壞一行看測試會不會紅（verify SKILL:310-311，親查） | 不像：它自己驗自己，fankeel 換人驗 |
| 人工介入點 | 暫停鍵、手動改檔、中途提示、Confirmation Mode（R:10，文章）；headless 一律 always-approve（R:24，已證實） | 每站站末一個 gate（fankeel/SKILL.md:176）；build 只在四種情況停（D:210）；交班模式預答 gate、取選項一（D:129；fankeel/SKILL.md:196） | 都有「繼續跑」的模式，但預設相反：它預設跑到底，fankeel 預設每站停 |
| 長任務與 context | 工具輸出撐大 context；建議 prompt caching、30 步上限、拆小任務（R:12，文章，無出處）；condenser 未證實（R:27） | 已提交的 plan 當帳本，壓縮後還在（D:170）；各站可交給乾淨 context 的 stage agent；子 agent 有 token 軟硬上限（J`2026-11-11-agent-token-cost.md:122`） | 撞同一堵牆；fankeel 的解法是分站加紀錄 |
| 紀錄與可追溯 | `--json` 出 JSONL 事件（R:24，已證實）；最後的 PR | session 登記檔（fankeel/SKILL.md:20）、判決檔、月紀錄、land 報告（D:343）、監控站 | 不像：它記「做了什麼動作」，fankeel 記「誰在哪一站核可了什麼」 |
| 多 agent | 文章說沒寫內建委派，使用者可自己平行開多個沙箱（R:11）；委派未證實（R:27） | reader、implementer、reviewer、verifier、mutator、判官，各有不同權限（fankeel/SKILL.md:606） | 不像 |
| 成本控制 | 30 步上限（R:12，未證實）；budget 上限未證實（R:27）；文章自承重試一下午可燒幾十美元（R:16） | 每個角色指定模型與下限（fankeel/SKILL.md:568）；修正回合上限五輪（build SKILL:522）；子 agent 超過軟上限後每次工具呼叫都提醒（P`hooks/budget.js:194`） | fankeel 的上限較多層；它已證實的上限我一條都沒讀到 |
| 失敗模式 | 文章自列：缺全局業務與架構理解、小模型繞圈、重試燒錢、prompt injection、金流／認證／DB migration 不建議全自動（R:16） | 等人答 gate：牆鐘 5 小時 22 分裡 4 小時 50 分在等（D:247，親查）；交棒後停住沒人知道（J`2026-11-15-away-handover-self-stop.md:111-114`，親查）；共用 checkout 與合回分支的事故（parallel-sessions-overlap:73，親查） | 正好相反：它壞在自己衝太遠，fankeel 壞在停下來等人 |

### 三、逐項：借或不借

**A 沙箱執行：不借。**
- 自家證據反對更重的隔離。11-13 判決從 git 查到 11 件事故：共用 checkout 6 件（其中 2 件只是月紀錄多一行），分支合回 5 件（4 次衝突、1 次合併後才紅四個測試），結論是「隔離這條路的事故沒有比較少，而且比較重」（parallel-sessions-overlap:73，親查）。容器是更重的隔離，合回的麻煩一樣在。
- 可借的那一小塊已經借過：zed-delta 判決提的「mutator 用自己的 worktree」（J`2026-11-08-zed-delta-vs-fankeel.md:151-154`，親查）已落在 verify SKILL:310-311。
- 紀錄裡的機器層事故（整顆硬碟的 find 卡住機器數小時）是用守門規則修的（`docs/90-agent/todo/guard-20.md`，有沒有落地沒查）。`--root` 寫錯地方、`git add -A` 掃進別人檔案這兩件是邏輯錯，容器擋不住。
- 相依：要使用者裝 Docker。記憶寫現行限制是「zero dependencies」（fankeel-whole-suite-direction.md:15，親查）；這句原本指的是不是也涵蓋 Docker，我沒有原文可證。先前也有「Docker／Hermes 不要」（J`2026-11-10-sdlc-lectures-vs-fankeel.md:494`）與「沙箱寫入白名單延後」（J`2026-11-10-agent-write-path-rules.md:233`）。
- 唯一往 A 靠的自家證據：Trovara 的 E2E 打主樹的容器，worktree 裡的改動看不到（J`2026-11-15-trovara-branch-skill-gaps.md:77`，親查）。但同一份判決說環境在 Trovara 還沒有痛點證據、排最後（:78，親查）。所以它是翻案條件，不是現在的理由。

**C 無人值守 headless：不借。**
- OpenHands 的 headless 就是「一律 always-approve」，而且官方頁寫 CLI 不再積極維護（R:24，親查）。
- fankeel 的對應物是交班模式，它的毛病在另一頭：17 個真的交棒過的 session 共停 20 次，7 次是刪檔被擋又沒別的事可做，停下後沒有東西通知人，最久等 632 分鐘（away-handover-self-stop:111-114，親查）。該修的是「停了要叫人」，Orca 判決已借這件（J`2026-11-25-orca-parallel-agents.md:81`，親查）。
- 把關是有用的：40 個任務裡 23 個至少被 verify 退回 build 一次（J`2026-11-08-agent-fanout-worth.md:163`）。always-approve 會把這些直接交出去。
- 方向早有紀錄：11-08 使用者回答「要，列為方向」，開一條 watch TODO 寫五個先決條件（dsh:230-231，親查）：誰可下令、持久狀態、對外只送一次、宿主的 server 模式、無人時的硬成本上限（dsh:185，親查）。OpenHands 已證實的事實裡，沒有一條回答這五項；可能回答的（budget、resolver）都在沒人讀的文件裡。
- 文章自己說金流、認證、DB migration 不建議全自動（R:16），這正是 fankeel 的 gate 在管的。

**B Skills 觸發機制：只留一條「先量再決定」的候選。**
- 機制：`paths` 是讀、改、建到符合的檔案時才注入，優先於關鍵字的 `triggers`；根目錄的 AGENTS.md 永遠進 system prompt（R:23，親查）。
- fankeel 現況：沒有任何「碰到某檔才注入規則」。唯一以路徑為鍵的注入在 P`hooks/gate-write.js`，只在子 agent 寫的檔等於該站的交接檔、而且 gate 區塊不合格時才出聲，是錯誤回報不是規則（:68、:80-89，親查）。也沒有依提示關鍵字選規則的邏輯。
- 自家痛點證據：
  - 每回合固定注入已頂滿。我實跑 `input-check.js`：上限 2,640 字，design 2,611、plan 2,619、audit 2,617、land 2,661（超過上限）；記憶 20 條滿 20 條。
  - 主對話 3 天 9,106 回合，每回合重讀平均 230K 前綴（J`2026-10-18-main-session-cost.md:87`，親查）。
- 為什麼只是候選：
  - 09-10 判決已經判過「不做節粒度條件載入」，理由是 24,400 bytes 約 6k tokens，對 1M context 不到 0.3%，「token 這條理由怎麼算都撐不起工程」（J`2026-09-10-section-loading.md:69-70`，親查）。這次不能再拿省 token 當理由。
  - 能站得住的理由只有「固定通道滿了，要加規則就得先砍」。但注入塊裡有多少行真的只跟特定檔案有關，沒人量過。
- 宿主做得到嗎：
  - 專案層的 `.claude/rules/` 加 `paths` 會在碰到符合的檔時才載入（宿主研究檔 :17，親查）。
  - 外掛不能帶 rules（從文件的目錄表沒列推得，沒有明文禁止，:21）。
  - 外掛的 PostToolUse hook 可以回 additionalContext，落在工具結果旁邊；超過 10,000 字會變成檔案路徑加預覽；文件建議寫成陳述句（:20，親查）。出處兩頁：
    https://code.claude.com/docs/en/memory
    https://code.claude.com/docs/en/hooks
- 不建議的變體：把記憶條目搬去專案的 `.claude/rules/`。記憶總共才約 778 tokens；而且記憶裡的事故多半是「跑某支腳本」觸發的（version.js、`--root`），宿主的 paths 只認讀寫檔，不認執行腳本。
- `triggers`（關鍵字注入）不借：沒有自家需求證據。

### 四、別的領域的候選

- **外科 time-out 核對表**：動刀前全隊停下來核對病人、部位、術式，借的實務是「動到特定部位才啟動的核對」。這就是 B 的 paths 換成 fankeel 的話，也是我把 B 留成候選的框架。
- **工廠 andon 拉繩**：誰看到異常誰就拉繩停線、燈亮叫班長。對應 fankeel 的硬停加通知，Orca 判決已借。OpenHands 的 headless 等於把繩子拆了，這是 C 不借的一句話版。沒有新東西可借。
- **出版社的編輯與排版分工**：作者不校自己的稿。對應 fankeel 的 implementer 與 reviewer 分開，已有；OpenHands 在讀到的資料裡沒有。沒有新東西可借。

三個都收斂回同一個 pick。

### 五、之後可開的 TODO 候選（本次不開）

1. 量「綁路徑的規則」佔多少。做什麼：把七個階段的注入塊與 MEMORY.md 逐行標「只在碰某檔或某腳本時才需要」。在哪：`F:/ymlab/fankeel-dist/scripts/input-check.js` 加一個計數，或一次性報告放 `docs/90-agent/reports/`。怎麼驗：印出行數與佔比；低於一成就關掉第 2 條。
2. 只在第 1 條過門檻才做：路徑觸發的規則注入。在哪：`F:/ymlab/fankeel-dist/hooks/` 新增一支 PostToolUse hook（仿 gate-write.js:83-89 的回傳形狀），在 `.claude-plugin/plugin.json` 註冊；規則檔放各 skill 的 rules 資料夾。怎麼驗：一條測試餵「符合」與「不符合」兩種 `tool_input.file_path`，斷言有、無 additionalContext；再跑 input-check，每回合塊字數要下降。
3. 無人值守的 watch TODO 補一行來源：OpenHands 的 headless 是 always-approve、CLI 標示不再維護。在哪：sdlc 判決 :500 點名的 `docs/90-agent/todo/away-6.md`（我沒打開確認就是那條）。怎麼驗：`todo-check.js` 通過。
4. seen.md 記一筆（選項 D 的本體）。在哪：由本判決的 sources 行產生。怎麼驗：`docs/90-agent/reference/seen.md` 出現 OpenHands repo 與 aiposthub 文章兩列。
5. 順手發現，與 OpenHands 無關：land 階段的注入塊 2,661 字，超過上限 2,640。在哪：`F:/ymlab/fankeel-dist/lib/render.js` 的 BLOCK_CAP 與 land 的注入行。怎麼驗：`input-check.js` 七個階段都不超過上限。輸出標的是「sample entry」，是不是樣本造成的我沒查。
6. 順手發現：seen.md 沒有 pace-workflow、agent teams 兩列（reader 回報，我沒抽查）。在哪：那兩份判決的 frontmatter。怎麼驗：`seen.js gen` 之後出現兩列。

### 六、與先前同類判決是否一致

| 判決 | 結論 | 與本次 |
|---|---|---|
| agent-desktop（11-01） | 不裝、不借、不開 TODO | 同向 |
| pace-workflow（11-03） | 只借一句，零每回合成本 | 同向：不往每回合塊加東西 |
| zed-delta（11-08） | 只借兩件有自家證據的小東西；不同產品類別 | 同向；其中 mutator 用 worktree 已落地，是 A 不必再借的原因 |
| dsh-superagent（11-08） | 沒有新東西可借；使用者改成開 watch TODO | 同向；C 直接接在那條 watch TODO 上 |
| agent-teams（11-08） | 不採用，列觀察 | 同向 |
| sdlc-lectures（11-10） | 收窄後借一件，先量 20 份再做 | 同向：B 的候選也是先量 |
| orca（11-25） | 不裝；新增「調度台」候選；只借「需要人時叫人」 | 方向同，力道不同 |

兩處要說明：
- 和 Orca 的差別：Orca 與 fankeel 同類（一人多 agent），而且撞到使用者自己的痛點，所以開了功能級候選。OpenHands 不同層，這次沒有浮出使用者的痛點，所以只到「先量」。
- 和 09-10 section-loading 表面相抵、實際不抵：那份否決的是以 class 為鍵、以省 token 為由的條件載入。本次候選以路徑為鍵、理由是固定通道滿了，而且先量；量不出來就撤。

### 七、長期方向（Fankeel 長成一整套）

記憶寫：判決若以「fankeel 只是流程外掛」為由說交給外部工具，要提出這個方向；它是方向不是命令，現行限制（不連資料庫、零相依）在使用者解除前仍有效（fankeel-whole-suite-direction.md:11-15，親查）。本判決在 A 上確實說了「隔離交給宿主的 worktree」，所以在此提出：若 fankeel 之後要連「agent 在哪裡跑」都自己管，A 是第一個該重看的；重看的條件已寫在 would flip if。

### 八、每位 reader 找到什麼

- OpenHands 事實（opus）：研究檔 27 行，§A 文章全部當未證實，§B 官方頁當已證實，:27 是明列的未證實清單。
- 判決 a、b（sonnet）：七份判決的 pick、借與不借、引的自家證據，如第六節。
- design 與路由（sonnet）：三級分類、站末 gate、交班取選項一；兩個檔都沒寫交班時哪些 gate 跳過、會不會自動 merge 或 push。
- build 與 verify（sonnet）：reviewer 是另一個 agent；修正五輪上限；mutator 在 worktree；兩個檔沒點名任何機械式阻擋，沒寫 mutator 的還原怎麼證明。
- hooks（sonnet）：六支 hook 會注入文字，其餘只放行、拒絕或寫狀態；注入看 session 狀態，不看路徑或關鍵字。
- 每回合成本（sonnet）：如第三節 B；兩個 repo 都沒有根 CLAUDE.md、沒有 `.claude/rules`。
- 隔離事故（sonnet）：十件事故與各自的修法；沒找到 mutator 還原失敗的事故；沒有任何判決或待辦提過把 agent 指令放進容器或 VM。
- 無人值守（sonnet）：如第三節 C；另有 `docs/03-decisions/2026-10-19-no-unattended-gate.md:12`（後被交班模式部分推翻）；自動開 PR、自動合併在三份判決裡都沒採用。
- seen 與方向（sonnet）：OpenHands、OpenDevin、All-Hands 全庫 0 筆（.fankeel/ 內被忽略的檔沒涵蓋）。
- 宿主文件（researcher，sonnet）：五項裡四項證實，一項（外掛帶 rules）由缺席推得為否。

### 九、抽查結果

每位 reader 各開一處以上，共 15 處。相符的：R:22-24、orca:81、zed:151-154、verify SKILL:310-311、main-session-cost:87、parallel-sessions-overlap:71-73、trovara:75-77、away-handover-self-stop:109-114、記憶 :11-15、宿主研究檔 :17-21、input-check 的數字。

四處有出入：
1. design reader 說「6 小時 30 分裡 4 小時 50 分在等」；原文是牆鐘 5 小時 22 分（D:247）。等待時間沒錯，總時數錯。
2. hooks reader 引 gate-write.js:70 為路徑比對那行；實際在 :68，:70 是別的。內容沒錯，行號差兩行。
3. 判決 b 的 reader 說 dsh:185 列了一條無人值守的 watch TODO；該行寫的是「C（不開 TODO）」，watch TODO 來自使用者在 :230-231 的回答。
4. 每回合成本的 reader 說沒有任何判決考慮過條件載入；它自己引的 section-loading:69 就是否決「節粒度條件載入」的判決。「沒有」只對「以路徑為鍵」成立。

### 十、限制

- reader 的派工說明被迫縮短：前兩次約 17,000 字的派工指令在這台機器的 shell 被截斷而失敗，第三次壓到約 6,600 字才過。每位 reader 拿到的問題比我原本寫的精簡。
- OpenHands 的規劃、condenser、委派、budget、resolver、security analyzer、SWE-bench 現值都沒當事實用。
- 我在任務的 context.md 加了一行（宿主依路徑載入的事實）；researcher 寫了一個研究檔。除此之外沒有改任何檔。

相關檔案：
- `F:/ymlab/fankeel/.fankeel/build/ask/1-openhands-compare-brief.md`
- `F:/ymlab/fankeel/.fankeel/build/ask/1-openhands-compare-research.md`
- `F:/ymlab/fankeel/.fankeel/build/ask/1-openhands-compare-host-rules-research.md`
- `F:/ymlab/fankeel/.fankeel/build/task-20261126T092057/workflow-ask-1-result.json`
- `F:/ymlab/fankeel/.fankeel/build/task-20261126T092057/context.md`
- `F:/ymlab/fankeel-dist/hooks/gate-write.js`
- `F:/ymlab/fankeel-dist/scripts/input-check.js`
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-09-10-section-loading.md`
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md`
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-15-away-handover-self-stop.md`
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-08-dsh-superagent-vs-fankeel.md`
