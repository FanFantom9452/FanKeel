---
judged: 2026-11-25T08:29:08.187Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: a1437f48-fd1c-4aae-a159-21105c7a3fd3
stage: ask
human: yes
sources: stablyai/orca@87046d329f0f1715da0ce5a354c0b441fa858d8b, aiposthub.com/stablyai-orca-parallel-coding-agents/@2026-11-19
---

# Orca（平行 coding agent 桌面 app）對使用者「一次開好幾個對話研究很多東西」值不值得用、fankeel 該借什麼

## Question

sources: stablyai/orca@87046d329f0f1715da0ce5a354c0b441fa858d8b, https://www.aiposthub.com/stablyai-orca-parallel-coding-agents/@2026-11-19

# Orca（平行 coding agent 桌面 app）對使用者「一次開好幾個對話研究很多東西」值不值得用、fankeel 該借什麼

## Question

使用者原話：「深度分析 這個我們瞞需要的 你看我現在需要多開好幾個 對話 一次要研究很多東西」。

Orca（stablyai/orca）是一個桌面 app：每個 task 一個 git worktree + branch + agent terminal，支援 Claude Code 等約 35 種 CLI agent，有 diff 審查、AI 解衝突、手機 app 在 agent 需要人時推播。使用者現在的痛點是：同時要研究很多題目，要手動開好幾個 Claude Code 對話。

要判的是：對這位使用者（Windows 11、主要用 Claude Desktop 的 Code 分頁 + fankeel 插件、已有 station 監控站與手機 /m 頁、已有 bounded 以上自動開 worktree），**該怎麼處理 Orca**？

## Options

- **A. 直接裝 Orca 當主力**：多開對話改在 Orca 裡開，fankeel 照常當插件在每個 Claude Code 裡跑。
- **B. 不裝，只借 Orca 的做法進 fankeel/station**：例如「一題一 worktree 的研究工作區」、agent 需要人時推播、Annotate AI Diff 式回送註記，由 station 或 Desktop 既有的 start_session / 分割視窗承接。
- **C. 兩者都不要：現有 Desktop 多 session + fankeel 已夠**，問題出在別處（例如研究型任務不該開對話而該是一個對話裡派多個 researcher / Workflow），補一條使用說明或小功能即可。
- **D. 先試用 Orca 一週再決定**（附具體試用題目與量測什麼）。

這是開放式問題：請先把名詞換成動詞（「多開對話」→「同時追幾條研究線、各自產出、最後收斂」），再從別的領域加一兩個候選（說明借的是哪個實務，例如新聞編輯部的 assignment desk、實驗室的平行實驗記錄本），但最後只收斂成一個 `pick:`。

## Background

- 使用者的需求重點是**研究**（看文章、repo、影片、帳號，產出判決或摘要），不一定是平行寫 code。研究多半不改檔，撞檔風險低；Orca 的核心賣點（worktree 隔離、合併/衝突）主要解決的是**改 code** 的衝突。
- fankeel 已有：station 監控站（看所有 session）、手機 /m、`dispatch.inflight unlimited`、`dispatch.workflow true`（判官把 reader 扇出寫成 Workflow）、fankeel-researcher agent、bounded 以上自動開 worktree（fk/<id8>）、Desktop 的 start_session / split view。
- 長期方向：fankeel 要長成一整套（記憶：「Fankeel grows into a whole suite」—— 判決說「交給外部工具」時要提出這點）。
- 記憶：平行 session 共用一個 checkout 時，鄰座 commit 會落到你的分支（已用 worktree 緩解）。
- Orca 讀取結果（含文章哪些說法 repo 沒證實）：`.fankeel/build/ask/118-orca-parallel-agents-research.md`。判官的 reader 不能上網，以此檔為準。
- seen.js：這篇文章與 repo 都沒分析過；同站另一篇 2026-11-18 有分析過（pydantic-ai）。

why.js（平行 session worktree）相關列：
- 2026-11-25 紀錄 docs/90-agent/records/2026-11.md:982 — bounded 以上自動開 worktree（fk/<id8>），鄰座 commit 不再混進分支
- 2026-11-19 判決 docs/90-agent/judgements/2026-11-19-session-dispatch-efficacy.md — 近 200 個 session 的平行化 × 多模型派工成效
- 2026-11-19 現行 docs/01-guide/design.md:212 — 平行處理與動態分配
- 2026-11-15 判決 docs/90-agent/judgements/2026-11-15-parallel-split-quality-cost.md
- 2026-11-13 判決 2026-11-13-parallel-sessions-collide.md（已被 parallel-sessions-overlap 修正）

## Paths to read

- `.fankeel/build/ask/118-orca-parallel-agents-research.md`（Orca 事實）
- `docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md`
- `docs/90-agent/judgements/2026-11-17-two-live-sessions-cause.md`
- `docs/90-agent/judgements/2026-11-19-session-dispatch-efficacy.md`
- `docs/90-agent/judgements/2026-11-15-parallel-split-quality-cost.md`
- `docs/90-agent/judgements/2026-11-01-agent-desktop.md`
- `docs/90-agent/judgements/2026-11-08-agent-teams-for-fankeel.md`
- `docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md`、`2026-11-08-dsh-superagent-vs-fankeel.md`（先前比過的同類工具）
- `docs/90-agent/judgements/2026-11-24-worktree-gc-open-points.md`
- `docs/01-guide/design.md`（§平行處理與動態分配）
- `docs/03-decisions/2026-11-07-worktree-bounded.md`
- `F:/ymlab/fankeel-dist/agents/fankeel-researcher.md`、`F:/ymlab/fankeel-dist/skills/fankeel/SKILL.md`（station、多 session 相關段落）

## What counts as an answer

- 一個 `pick:`（A/B/C/D 或你加的候選），說清楚**對「一次研究很多東西」這個具體痛點**，使用者明天起實際怎麼做（幾個步驟、在哪個介面）。
- 指出 Orca 哪些賣點對**研究型**工作無關、哪些相關；與先前 zed-delta、dsh、agent-desktop 判決的結論是否一致，不一致要說為什麼。
- 若選 B 或 C，列出要開的 TODO（每條一行：做什麼、在哪個檔、完成怎麼驗）。
- 若需要使用者決定的事（例如願不願意多裝一個桌面 app、研究結果要不要都進 git），放 `ask human:`，選項附假設值。

## Answer shape

七個欄位（`ask human:` 最後），然後 `## 白話`（600 字內，繁體中文），然後 `## Summary`（可長，含 Orca 與現有做法的對照表）。

## Answer

pick: E（新增候選「調度台」，借新聞編輯部的採訪調度台）— 不裝 Orca、也不試用；在 fankeel 裡做「一個對話一次收多題、同時派判官、由一個寫手收斂」，Orca 只借「需要人時主動叫人」這一件（已有待辦 notify-3）。
why:
  1. 痛點的根在 fankeel 自己：`/fankeel-ask` 寫死一次一題，第二題要使用者再打一次（F:/ymlab/fankeel-dist/skills/fankeel-ask/SKILL.md:36），所以 N 題只能開 N 個對話。
  2. Orca 的功能都綁在 worktree、diff、PR 上（118-orca-parallel-agents-research.md:6-10）；那份 17 行的研究檔沒提到任何「不改檔的任務」或跨任務彙整功能。研究各寫各的判決檔，撞的是共用的索引表與版號，一題一 worktree 只會把它變成合併衝突。
  3. 自家數據：扇出越寬越省時（5–8 寬 speedup 3.49），慢的是等人答 gate 的 156 分鐘（2026-11-19-session-dispatch-efficacy.md:229-235）。該加寬的是一個對話裡的扇出，不是對話數。
  4. 監控站已有「等你決定」卡片、手機可直接作答（docs/01-guide/station.md:26,:76），只缺主動推播（station.md:68；notify-3 維持 watch 是使用者 11-12 的決定）。
  5. 與既往方向一致（不裝、只借有自家證據的）。不同處：Orca 與 fankeel 同類（一人多 agent），所以理由不是「不同產品」，而是「隔離單位不合研究」；這次有使用者自己的痛點，值得開功能級 TODO。
would flip if: Orca 文件證實它認得 fankeel 的關卡、且有跨任務彙整結果的功能（Notifications & Inbox 與 Claude Code 啟動方式研究檔沒讀到）→ 改成先試用一週。
  一個對話同時跑 N 個判官實測撐不住（主對話 context 再過 400k 警戒，docs/01-guide/design.md:237 有前例）→ 退成「多對話＋單一收斂者」的使用說明版。
unread: brief 點名的路徑都有 reader 讀，但三處只讀了部分：`F:/ymlab/fankeel-dist/skills/fankeel/SKILL.md` 只 grep 相關段；`docs/01-guide/design.md` 只讀 §平行處理（:212-238）；`docs/90-agent/records/2026-11.md` 只讀 960–1010，而且 reader 沒有引出 :982 的原文。沒人讀的：Orca 的 Notifications & Inbox 文件與它怎麼啟動 Claude Code（reader 不能上網）；`scripts/judge.js`、`scripts/fanout.js` 原始碼（`write --agents` 模式我只看到 usage 一行）；`docs/90-agent/reference/station.md`；`2026-11-09-neighbour-wait-no-wake.md`。
delegated: `.fankeel/build/ask/118-orca-parallel-agents-research.md`（opus）；`2026-11-13-parallel-sessions-overlap.md`、`2026-11-17-two-live-sessions-cause.md`（sonnet）；`2026-11-19-session-dispatch-efficacy.md`、`2026-11-15-parallel-split-quality-cost.md`（sonnet）；`2026-11-01-agent-desktop.md`、`2026-11-08-agent-teams-for-fankeel.md`、`2026-11-08-zed-delta-vs-fankeel.md`、`2026-11-08-dsh-superagent-vs-fankeel.md`（sonnet）；`docs/03-decisions/2026-11-07-worktree-bounded.md`、`2026-11-24-worktree-gc-open-points.md`、`docs/90-agent/records/2026-11.md:960-1010`、`docs/01-guide/design.md` §平行處理，另自行引了 `lib/profile.js`、`lib/stages.js`、`scripts/task.js`（sonnet）；`F:/ymlab/fankeel-dist/agents/fankeel-researcher.md`、`skills/fankeel-ask/SKILL.md`、`agents/fankeel-judge.md`、`docs/README.md:869-873`、`docs/90-agent/reference/seen.md` 前 12 行（sonnet）；`docs/01-guide/station.md`、`docs/01-guide/profile.md:95`、`docs/03-decisions/2026-10-21-station-remote.md:30`、`station-ui/src` grep（sonnet）；記憶檔 `fankeel-whole-suite-direction.md`、`inflight-unlimited-agents-decide.md`，`docs/90-agent/todo/`（notify-3、land-21、station-103、`todo.js list`）（sonnet）；ask human 冷讀（sonnet，不讀檔）。
checklist:
  1. 118-orca-parallel-agents-research.md — Orca 實際做什麼、Windows、未證實說法、研究功能：answered（檔內對「不改檔任務」「怎麼啟動 Claude Code」「怎麼偵測需要人」沒有內容）
  2. 2026-11-13-parallel-sessions-overlap.md — 平行 session 撞什麼：answered
  3. 2026-11-17-two-live-sessions-cause.md — 根因、是否已修：answered
  4. 2026-11-19-session-dispatch-efficacy.md — 多開 session 對 session 內扇出：部分 answered（沒有直接對照，只有扇出寬度與等 gate 的數字）
  5. 2026-11-15-parallel-split-quality-cost.md — 平行拆分品質與成本：answered
  6. 2026-11-01-agent-desktop.md — pick 與理由：answered
  7. 2026-11-08-agent-teams-for-fankeel.md — 採不採用：answered
  8. 2026-11-08-zed-delta-vs-fankeel.md — pick、借了什麼：answered
  9. 2026-11-08-dsh-superagent-vs-fankeel.md — pick、借了什麼：answered
  10. 2026-11-24-worktree-gc-open-points.md — worktree 未解：answered
  11. docs/01-guide/design.md §平行處理 — 對多條研究線怎麼說：answered（只管一個任務內的 subagent，沒有多個頂層 session 的規則）
  12. 2026-11-07-worktree-bounded.md＋records :982 — 研究類開不開 worktree：部分 answered（small 任務在 main 上做；研究 ask 起始屬哪一級沒追到，:982 沒引出）
  13. fankeel-researcher.md — 一次研究什麼、寫到哪：answered
  14. SKILL.md 分析／ask 段 — 一個對話能否收多題：answered（不能；流程定義在 skills/fankeel-ask/SKILL.md，插件內沒有任何地方寫「深度分析」）
  15. station 段與文件 — 會不會通知、能不能開新 session：answered（不推播、不能開；「分割視窗」在 repo 裡沒有任何文字）
  16. todo 與 whole-suite 記憶 — 已有 TODO、方向原文：answered
  抽查：8 位 reader 各一處，8/8 與回報相符
  cold read: 重寫一次
ask human:
  - q: 要不要先把 Orca（一個桌面程式，每件工作各開一份程式碼副本和一個 AI 視窗）裝起來試用一週，再決定要不要用它？
    option: 先裝 Orca 試用一週 → 結論改成「先試用一週再決定」：拿 6 個真的研究題目，3 個照舊在 Claude Desktop 開對話、3 個在 Orca 裡開，量三件事：從貼題目到拿到結論花多久、中途 AI 停下來等你回答幾次、每題的結論有沒有照常出現在研究結論總表和監控站（列出所有進行中對話的那個網頁）
      pro: 一週後你手上有自己用過的感受和數字，不是靠一篇文章判斷。
      con: 這一週你要在 Claude Desktop 和 Orca 兩個程式之間切換；而且 fankeel（你裝在 Claude 裡的那套流程插件）在 Orca 裡會不會照常記錄還沒有人驗過，可能有幾題的結論沒進總表。
    option: 不裝，直接在 fankeel 裡做「一個對話收多題」 (assumed)
      pro: 你繼續只用 Claude Desktop；做好之後貼一張題目清單就會同時跑，結論排在同一頁。
      con: 這個功能還沒排期，做好之前，彼此不相干的題目你還是得一題開一個對話。
    reason: 願不願意多裝一個程式、多學一套介面，是你自己的意願，沒有任何紀錄能代你回答。
  - q: 你人不在電腦前、手機鎖著的時候，需不需要手機自己響一下，告訴你「有題目在等你回答」？
    option: 需要 → 結論不變，另外把已經記著的那條待辦「AI 停下來等你回答時，手機收不到通知」從「先觀察」改成「排進來做」
      pro: 做好之後，你放著好幾條研究在跑、人離開，手機會主動通知你，不用記得去打開頁面。
      con: 11 月 12 日你已決定這條先觀察，因為當時找不到不必交給別家公司伺服器轉送的通知做法；改成要做就得先解這個問題，會排擠「一個對話收多題」的時間。
    option: 不需要，照現在自己用手機瀏覽器打開監控頁看 (assumed)
      pro: 不用多做東西；手機監控頁的「等你」那一格已經會列出每個在等你的題目，點一下就能回答。
      con: 你沒打開那一頁就不會知道有題目卡著，那條研究會一直停在那裡等你。
    reason: 這是你離開座位時的習慣和能忍受的等待，而且 11 月 12 日是你親自決定先觀察的，只有你能改這個決定。

## 白話

不用裝 Orca；該做的是讓 fankeel「一個對話一次收好幾個研究題目」，Orca 只學它「需要你時主動叫你」這一招。
打個比方：Orca 是給每位記者各配一間獨立辦公室，免得大家改同一份稿子打架。但你的研究是各寫各的報告，本來就不打架；卡住的是「一次只能交代一位記者」，還有最後大家都要去寫同一張總表。
報社的做法是設一張調度台：一個人拿著題目清單同時派出去，稿子回來由他一個人登上總表。fankeel 現在規定一次只能問一題，你才得開好多對話；這是自己改得掉的。
明天起先這樣做：同一主題的多個來源合成一題，在一個對話貼完；不相干的題目仍各開對話，但只看監控站的「等你決定」；研究對話都先不存進版本，最後由一個對話一次收。

## Summary

以下 path:line 除另註外都相對於 `F:/ymlab/fankeel`，版本 cf88537bb。

### 1. 把名詞換成動詞

「多開對話」拆開是四個動作：派出（同時起 N 條研究線）、各自產出、需要人時叫人、收斂。逐項看現況：

- **派出**：缺。`/fankeel-ask` 一次一題，「A second question in the same stage is a second `/fankeel-ask`, typed by the user」（`F:/ymlab/fankeel-dist/skills/fankeel-ask/SKILL.md:36`），而且「It interrupts; it does not run alongside」（同檔 :39）。N 題就是 N 個對話。
- **各自產出**：已有。每題一份判決 md 加 html，落在 `docs/90-agent/judgements/`；reader 回報 11 月共 130 份（含各站中途提問，不全是外部研究；這個數我沒有複查）。
- **叫人**：一半。監控站有「等你決定」卡片與鈴鐺數字，手機頁可直接點選項回答（`docs/01-guide/station.md:26,:72,:76`）；但「監控站目前不推播通知」（station.md:68）。
- **收斂**：有索引、沒有單一寫手。每題都寫 `docs/README.md` 的 Judgements 表（:869）並各自升版。平行時的事故正是這一類：11-10 鄰座升版把 0.195.0 蓋回去、11-07 升版 commit 掃進 13 個未追蹤檔（`2026-11-13-parallel-sessions-overlap.md:144-145`，reader 回報）。本次 session 起始的 git 狀態也看得到：一份別條研究線的判決檔（astryx-mwg-dts）未 commit、`docs/README.md` 有未提交的修改，就躺在同一個 checkout 裡。

所以 brief 背景裡「研究多半不改檔，撞檔風險低」只對一半：研究不改程式碼，但每題的結論都要寫進同一張索引表、動同一個版號。

### 2. 各 reader 找到什麼

- **orca（opus）**：研究檔只有 17 行。Orca 是桌面 app，「每個 task 一個 git worktree、branch、檔案與 agent terminal」（research.md:6）；不在 app 內合併，走 commit → push → PR（:8）；有 Resolve with AI（:9）、Annotate AI Diff（:10）；手機 app「pinged when an agent needs you」，但「Notifications & Inbox 文件未讀」（:11）；Windows 有簽章安裝檔（:12）；MIT、136.8k stars、v1.4.274（:13）；匿名 telemetry（:15）。文章說了而 repo 沒證實的列在 :16（星數、terminal engine、中央 control panel 的核准提醒、merge back to mainline、Ghostty、16GB／一次 2–3 個 agent）。檔內沒有：價格、要不要帳號、怎麼啟動 Claude Code、插件與 hooks 能否運作、怎麼偵測「需要人」、手機怎麼配對、任何不改檔任務的功能。
- **collide（sonnet）**：15 天 109 個 session、123 組時間重疊、同一刻最多 8 個、84 組在同一 checkout、12 組碰過同一檔、11 件事故（overlap.md:126）。11-17 那件是混合原因、沒有 agent 死掉（two-live-sessions-cause.md:67）。兩份都沒說唯讀 session 安全，也沒有事故是唯讀 session 造成的。
- **efficacy（sonnet）**：扇出寬度 2–4 speedup 1.68、5–8 是 3.49、9 以上 4.03；「慢的是預答 gate 的等待（156 分鐘）」（efficacy.md:229-235）。reader 回報每份被用到的讀者回報 $0.11–0.15（:122）、判官每次 $1.85–4.01（:156）。兩份都沒有「多個頂層 session 對一個 session 內扇出」的直接對照。
- **tools（sonnet）**：agent-desktop 判「不裝、不借、不開 TODO」（:51），準則「先有自己的問題再看對方」（:56）。Agent Teams 不採用（:68），理由之一是「隊友也是同一 checkout 的完整 session，鄰座問題直接乘上隊伍人數」（:123）。zed-delta 判 B，只借兩件有自家證據的小東西（:68），理由是不同產品類（:69）。dsh 判「不同產品，沒有新東西可借」（:78）。
- **worktree（sonnet）**：`worktree` 值為 bounded 時 bounded 以上才開（`lib/profile.js:139`），「small 任務照舊直接在 main 上做」（worktree-bounded.md:14）。design.md §平行處理只管一個任務內的 subagent（:218-234）。reader 推論：兩條平行任務都改 records 或判決索引時，會在 `land.js merge` 衝突。這句是推論，不是檔案原文。
- **pipeline（sonnet）**：流程定義在 `skills/fankeel-ask/SKILL.md`（四步驟從 :47 起）。researcher 一次一個問題，寫一份 `.fankeel/build/research/<日期>-<主題>.md`（fankeel-researcher.md:26,:48）。索引有兩處：`docs/README.md:869` 的 Judgements 表與 `docs/90-agent/reference/seen.md`。插件裡沒有任何地方寫「深度分析」。
- **station（sonnet）**：看得到每個 session 的狀態、站、花費、在不在等你；能回答 gate、送一句話、停止 session，不能開新 session（station.md:76-93）。沒有照主題分組，也沒有把多份判決並排的頁面。brief 說的「分割視窗」在 repo 內沒有任何文字；`start_session` 只在 11-17 判決出現一次（:46）。
- **todo（sonnet）**：開著 68 條。notify-3「通知｜gate 開出時手機收不到」是 watch，使用者 11-12 決定維持（`docs/90-agent/todo/notify-3.md:3,:5,:14`）。「一個 session 多題」「研究索引」「註記回送 agent」「station 開 session」都沒有現成 TODO。whole-suite 記憶：使用者寧可這些工具在 fankeel 裡面，但那是方向不是命令，零依賴等限制仍在（記憶檔 :11-15）。

### 3. 抽查

八處都與 reader 回報相符：research.md:5-17、overlap.md:126、efficacy.md:227-236、zed-delta.md:68-74、design.md:216-238、fankeel-ask SKILL.md:26-47、station.md:66-93、notify-3.md:1-15。

### 4. Orca 與現有做法對照

| 動作 | Orca | 現有（Claude Desktop＋fankeel） | 對研究 |
|---|---|---|---|
| 一次派出 N 條線 | 每條新增一個 task，各一個 worktree 與 terminal（research.md:6） | 手動開 N 個對話；ask 一次一題；一題之內讀者扇出無上限 | 有用，是真缺口，但 Orca 也還是一條一條開 |
| 互不干擾 | 每 task 一份 repo 副本 | bounded 以上自動 worktree；小任務在 main | 無關，研究各寫各的檔 |
| 需要人時叫人 | 手機 app ping（:11，機制未讀） | 「等你決定」卡片、手機可答；無推播 | 相關，fankeel 少主動叫人 |
| 看產出 | diff viewer、Git Graph（:10） | 判決 md＋html、Judgements 表、seen.md | 無關，研究沒有 diff |
| 回饋給 agent | Annotate AI Diff（:10） | 手機回覆框、「問判官」快捷（station.md:85） | 無關 |
| 收斂 | PR 由託管端合併、Resolve with AI（:8-9） | 落地時升版 | 反效果，N 條都改同一張表 |
| 宿主 | 自己的 app 加 CLI terminal，約 35 種 agent（:5,:7） | Claude Desktop Code 分頁加插件 hooks | 要換宿主；插件在裡面是否正常未查 |
| 平台與授權 | Windows 簽章安裝檔、MIT、匿名 telemetry | — | 裝得起來，不是阻礙 |

對研究相關的賣點只有兩個：一次起多條線、需要人時叫人。無關的：worktree 隔離、diff 審查、Annotate AI Diff、AI 解衝突、Git Graph、35 種 agent。

### 5. 候選與收斂

- **A 直接裝當主力**：否。要離開 Claude Desktop 改用它的 terminal；fankeel 的 hooks、registry、自動 worktree 在 Orca 的 worktree 裡會怎樣沒有任何證據。11-17 已有前例：session 開在別人管的 worktree 裡，registry 沒記到，`task.js` 讀回主 checkout（two-live-sessions-cause.md:172，reader 回報）。
- **B 只借做法**：三件借法裡只有推播成立；一題一 worktree 與 Annotate AI Diff 都不合研究。
- **C 現有已夠、補說明**：診斷對（問題不在對話數），但「補一條說明」不夠，因為規則白紙黑字禁止一次多題。
- **D 試用一週**：研究檔找不到 Orca 有任何研究功能，試用多半只驗證相容性；留給使用者在 ask human 第一題決定。
- **E 採訪調度台（新增，選這個）**：借的是報社 assignment desk 的做法——一個人拿題目清單、同時派出、稿子回到同一張桌、只有這張桌登總表。對應：一個對話收 N 題、N 個判官平行、主對話逐份登記、一次 commit 一次升版。
- **F 平行實驗記錄本（新增，併入 E）**：每個實驗一頁固定表頭，最前面的索引由一個人在收工時寫。fankeel 的判決七欄與 Judgements 表已經是這個；缺的「當天索引頁」就是下面的 TODO 2。

whole-suite 方向：這個 pick 沒有把事情交給外部工具，與方向一致；A 與 D 會把「平行工作台」放到 fankeel 外面，選它們時要記得這個方向存在。

### 6. 與先前判決一致嗎

方向一致：agent-desktop、agent-teams、dsh 都不裝，zed-delta 只借有自家證據的。兩處不同，都有理由：

1. zed-delta 與 dsh 的理由是「不同產品類」。Orca 不是，它跟 fankeel 一樣是一個人管多個 agent，所以這次不能用那個理由；不裝的理由是它的隔離單位（worktree、diff、PR）服務的是改 code，而 fankeel 對改 code 已有 bounded 以上自動 worktree。
2. agent-desktop 是「我們沒有這個問題」。這次有：使用者自己說了痛點，規則也確實擋著。所以不是小修，而是開一條功能級 TODO。

### 7. 明天起怎麼做（功能做好之前，三步，都在 Claude Desktop 的 Code 分頁與監控站）

1. 同一主題的多個來源合成一題：一個對話、一次 `/fankeel-ask`，把網址貼在同一則訊息。brief 的 `sources:` 本來就能列多個（本題就列了 repo 與文章），讀的部分會同時派出去。
2. 彼此不相干的題目，目前仍是一題一個對話。開完不要逐個分頁巡，只看監控站最上面的「等你決定」，或手機 `/m` 的「等你」格，在那裡直接點選項。
3. 每個研究對話先講「先不要 commit、不要升版」。全部答完後回其中一個對話，講「把今天的判決一次收進 git、升一版」，讓索引表與版號只有一個寫手。

TODO 1 做好後，第 2 步變成：一個對話貼一張題目清單。

### 8. 要開的 TODO

1. **ask｜一次收多題（調度台）** — `/fankeel-ask` 收到 N 題或一張清單時，每題各開 brief、N 個判官同時跑、主對話逐份 `judge.js record`、最後一次 commit 一次升版；「深度分析 加多個網址」也走這條。在哪：`skills/fankeel-ask/SKILL.md`（:36 與 :47 起的四步驟）、`scripts/judge.js`、`scripts/fanout.js`（已有 `write --agents` 模式，用途未讀）。驗：一則訊息貼 3 個不相干網址，`docs/90-agent/judgements/` 多 3 份 md 與 html、Judgements 表多 3 列、`git log` 只多一組 docs commit 加一次升版；加一支 `node --test` 鎖住「N 份 brief 得 N 列」。
2. **ask｜一批判決的對照頁** — 同批 N 份判決多畫一頁，每題一張卡（題目、pick、白話），連到全文。在哪：`lib/judgepage.js`、`scripts/judge.js record`。驗：3 題批次後印出一條批次頁路徑，頁上 3 張卡的 pick 與各判決檔的 `pick:` 行逐字相同。
3. **docs｜「一次研究很多題」使用說明** — 寫上面第 7 節的三步與一個可照抄的例子。在哪：`docs/01-guide/getting-started.md` 新增一節（guide 目前 12 頁，沒有 ask 專頁）。驗：`version.js` 與 `todo-check.js` 通過。
4. **notify-3（既有，不新開）** — 在條目下補一行「2026-11-25：多線研究是第二個需要鎖屏通知的情境」；狀態維持 watch，除非 ask human 第二題改答。在哪：`docs/90-agent/todo/notify-3.md`。驗：`todo-check.js` 通過。

不借、不開 TODO：一題一 worktree 的研究工作區、Annotate AI Diff、Resolve with AI、由監控站開新對話的按鈕（有了一次收多題就不必開 N 個）。

### 9. 沒查到、不確定的

- 「Orca 沒有研究功能」是「17 行的研究檔沒提到」，不是「證實沒有」。
- Orca 裡 Claude Code 的插件與 hooks 是否正常、它怎麼判定 agent 需要人、手機 app 要不要經它的雲端：都沒有資料。
- 一個對話同時跑 N 個判官，今天的 `judge.js` 是否只容一份開著的 ask：沒讀原始碼，留給 TODO 1 的設計。
- 用 Desktop 的 `start_session` 由一個對話開出 N 個對話：repo 內沒有說明，只有一次孤兒 session 的紀錄（two-live-sessions-cause.md:46），所以沒寫進明天的做法。
- 第 7 節第 3 步假設 `judge.js record` 自己不 commit；依據是工作樹裡有未提交的判決檔，沒有讀程式確認。
- 130 份判決、每份回報 $0.11–0.15、判官 $1.85–4.01 是 reader 回報，我沒有抽查這幾行。

### 10. 過程中遇到的問題

- 派讀者的 `fanout.js write` 命令，JSON 約 15,000 字元時 shell 報「unexpected EOF」。從兩次錯誤的行號推斷，命令在約 8,000 到 13,000 字元之間被截斷；確切上限沒量。改用 `node -e` 展開共用前言被 hook 擋下（判官是唯讀）。最後把 9 個讀者併成 8 個、每則提示壓短才寫出去。這可能值得一條 TODO：判官的扇出項目多時，`--items -` 的 heredoc 會超過命令長度。
- `context.js add` 寫了一條：fankeel-ask 現行一次一題（`skills/fankeel-ask/SKILL.md:36`）。

### 相關檔案

- `F:/ymlab/fankeel/.fankeel/build/ask/118-orca-parallel-agents-brief.md`
- `F:/ymlab/fankeel/.fankeel/build/ask/118-orca-parallel-agents-research.md`
- `F:/ymlab/fankeel/.fankeel/build/ask/118-workflow-result.json`
- `F:/ymlab/fankeel/.fankeel/build/task-20261125T080820/workflow-ask-1.js`
- `F:/ymlab/fankeel-dist/skills/fankeel-ask/SKILL.md`
- `F:/ymlab/fankeel-dist/agents/fankeel-researcher.md`
- `F:/ymlab/fankeel-dist/scripts/fanout.js`
- `F:/ymlab/fankeel/docs/01-guide/station.md`
- `F:/ymlab/fankeel/docs/01-guide/design.md`
- `F:/ymlab/fankeel/docs/90-agent/todo/notify-3.md`
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md`
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-19-session-dispatch-efficacy.md`
- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md`

## 人類的回答

answered: 2026-11-25T08:39:20.538Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 要不要先把 Orca（一個桌面程式，每件工作各開一份程式碼副本和一個 AI 視窗）裝起來試用一週，再決定要不要用它？ | 不裝，直接在 fankeel 裡做「一個對話收多題」 | 不裝，直接在 fankeel 裡做「一個對話收多題」 | 照 pick: |
| 你人不在電腦前、手機鎖著的時候，需不需要手機自己響一下，告訴你「有題目在等你回答」？ | 不需要，照現在自己用手機瀏覽器打開監控頁看 | 需要 | 結論不變，另外把已經記著的那條待辦「AI 停下來等你回答時，手機收不到通知」從「先觀察」改成「排進來做」 |
decision: 照 需要 → 結論不變，另外把已經記著的那條待辦「AI 停下來等你回答時，手機收不到通知」從「先觀察」改成「排進來做」

