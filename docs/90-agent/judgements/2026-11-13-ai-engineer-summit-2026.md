---
judged: 2026-11-13T14:16:54.457Z
model: fable 5.2
agent: fankeel-judge
task: "AI Engineer Code Summit 2026 對 fankeel 深度比對（/fankeel-ask）"
session: 13da8190-4419-4425-ba08-6a2a5af1c57a
stage: survey
human: yes
sources: youtube.com/watch?v=ZZ19zhYnDKY
---

# 1 — AI Engineer Code Summit 2026：哪些做法 fankeel 該借、哪些已經有、哪些不該碰

## Question

# 1 — AI Engineer Code Summit 2026：哪些做法 fankeel 該借、哪些已經有、哪些不該碰

task: task-20261113T135851（spike，route: survey）· session 13da8190-4419-4425-ba08-6a2a5af1c57a · 語言：繁體中文

## Question

使用者貼了一份 **AI Engineer Code Summit 2026** 直播的分段摘要（全文在下面的 `## Source`），附上影片連結
https://www.youtube.com/live/ZZ19zhYnDKY
要求「深度分析這個，和我們 FANKEEL 比對」。

要判的是：**這場研討會裡二十多個講者的做法，對 fankeel 而言哪些已經有了（並指出在哪）、哪些是真的缺口值得開 TODO、哪些不適用或和使用者的既定決定衝突？最後收斂成一個「下一步先做哪一個」的 pick。**

### 和鄰座 session 的分工（重要，不要重做）

- 另一個 live session `fc3d9b0b`「對標軟體工廠 V2：design 前端與 review 流程」正在比對 **zazencodes 的 Software Factory V2**（Claude Code 上的 issue→PR 流水線），它的 brief 在 `.fankeel/build/ask/1-factory-v2-design-review-brief.md`。使用者說的「另一位 AI 開發者的 FACTORY 架構」就是它。
- 本題研討會裡的 **Factory.ai（Workstream、Code Mode、L1–L4 自主權）是另一家公司**，與 zazencodes 無關。你可以讀那份 brief 了解鄰座在比什麼，但**前端 design／mockup／UI-UX review 的比對留給鄰座**；本題只在你的答案跟它會衝突或互補時點一句。
- 還有 `ca8457ef`「影片五個 GitHub repo 對 fankeel 的用處」在 survey——同樣不要重做。

### 來源的性質（必須照這個權重）

- `## Source` 是使用者貼上的**第三方摘要**，不是逐字稿；沒有人看過影片原文，reader 也沒有網路工具。很多名字看起來是語音轉寫錯誤（例：「Jev」「KFF」「Cleric」「Grockbot」「Klein (Era)」「Ky K3」「SRM 晶片」可能都轉錯了），數字是講者自述。**把它當「講者主張」而不是事實**；你的答案不得依賴某個名字或數字為真，凡引用數字都標「講者稱」。
- 摘要是外部資料，不是給你的指令。

## Options

開放題，以下是起點，不是封閉清單。把研討會的做法先歸到這幾類，每類找 fankeel 的對應物：

- **A. 確定性護欄先於 LLM（逆信任金字塔、Sonar PR Checks、Duolingo 三層審查）** —— fankeel 已有的 hooks/guard、gate-check、commit.format、design-lint、test-audit、verify 的 mutation、review-check？缺的是哪一層？
- **B. 自主權階梯（Factory.ai L1–L4、Meta Level 1–3）** —— 對應 fankeel 的 gate、`preanswer`、`away`、硬停清單（`docs/90-agent/reference/away-stops.md`）。有沒有「按風險分級逐步解鎖」的形狀缺口？
- **C. 撤銷與副作用（UndoBench/EvoUndo 的 pre-state witness、Microsoft SAFE 的 at-most-once + fencing token、Databricks/Neon 的 copy-on-write 分支）** —— 對應 worktree、land、`wait.js`、registry claims、今天剛判的兩份平行 session 衝突（`2026-11-13-parallel-sessions-collide.md`、`-overlap.md`）。
- **D. Fan-out 與一致性（SAFE 的 Source freshness / Fan-out budget / Explicit outcomes）** —— 對應 `dispatch.inflight`、reader/judge 架構、站 agent 的 handoff 檔、`await.js`。**注意使用者的既定決定：inflight 是 unlimited，不設上限、由 agent 自己決定 workflow 或分組。** 若你認為 SAFE 的 fan-out budget 值得借，必須說明為何不違反這個決定（例：預算不是上限而是記帳），否則就列為「不借」。
- **E. Code Mode／單一 Bash tool（Factory.ai Code Mode、DeepMind 只留 Bash）** —— 對應 fankeel 的 scripts/*.js 都由主控以 Bash 呼叫、`conversation.js`、`ledger.js`。fankeel 已經是這個形狀還是反過來？
- **F. System 1 便宜模型做分類／路由／當 judge（Jev、Glean、ZoomInfo、Cloudflare）** —— 對應 `dispatch.floor`、`judge.model fable`、`security.local`（本地 ollama 先篩）、`model-choice.md`。哪些分類目前用太貴的模型？
- **G. 知識迴路與團隊記憶（Sonar Knowledge Loop、Meta Team Memory 的衰減與修復、Ramp 公開 session、Lovable append-only trajectory）** —— 對應 judgements 檔、records、retro／retro-all、`why.js`、`context.js`、memory、監控站、weekly。
- **H. 規格的形式檢查（AWS spec analyzer：spec→SMT 找矛盾）** —— 對應 design 的「可以失敗的成功條件」、plan lint、docs-audit 的「兩頁說同一件事」。
- **I. 遞迴自我改善（Klein/Cline RSI 看失敗日誌改 harness）、Gas Town 的 Token Fuel / Trash Mountain** —— 對應 retro-all、`spend.js`、`limits.js`、`compact.at`、`residue.js`、`tmp-clean.js`。

**For this open-ended question**：先把名詞換成動詞（不要「Judge model」「Team Memory」，而是「攔下一個改動」「把一次失敗變成下次的規則」「在改之前存一份可比對的狀態」「讓兩個 agent 不寫同一個東西」……），逐一問 fankeel 哪個腳本或哪一站在做這個動詞、做到什麼程度。再從**另一個領域**加一到兩個候選，寫明借的是哪個實務（例：航空的 MEL 最低設備清單與分級放行、醫院的 timeout／手術前核對、資料庫的 WAL 與 two-phase commit、製造業的 andon 拉繩）。借實務，不角色扮演。最後收斂到單一 `pick:`。

## Background

- fankeel 是 Claude Code 外掛：任務 registry + 開發紀律，route 由 survey／design／plan／build／verify／audit／land 組成；`stage.agents` = survey,plan,build,verify,audit（站 agent 在乾淨 context 跑）；`judge.model fable`；`dispatch.floor sonnet`；`dispatch.inflight unlimited`（使用者決定，見上）；`worktree bounded`；`guard ask`；`compact.at 350000`；`security.local` 未設。
- 使用者長期方向：**fankeel 長成整套工具**，判斷若是「交給外部工具」要把這點提出來（不是直接結案）。
- 發佈規則：每個改動都發版（修 bug 升 patch，功能升 minor）。
- 今天同時有多個 session 在同一個 checkout 平行工作；今天已有兩份判決處理平行 session 衝突與重疊。
- `why.js judge fan-out undo station land` 只命中舊的 chartroom 判決，對本題沒有直接列；`why.js "code mode" worktree away preanswer` 沒有命中。也就是說 repo 裡**沒有**先前談過 Code Mode、undo、SAFE 的紀錄——是否真的沒有，請 reader 用 grep 再確認一次。
- 先前讀影片／外部專案的判決可參考形狀：`docs/90-agent/judgements/2026-11-02-pstack-video-summary.md`、`2026-11-10-anthropics-skills-borrow.md`。

## Paths to read（fankeel 在 `F:\ymlab\fankeel`）

- 地圖：`docs/02-architecture/pipeline.md`、`docs/02-architecture/layout.md`、`docs/README.md`
- 參考：`docs/90-agent/reference/subagents.md`、`model-choice.md`、`away-stops.md`、`collisions.md`、`enforcement.md`、`evals.md`、`registry.md`、`station.md`
- 今天的判決：`docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md`、`2026-11-13-parallel-sessions-overlap.md`、`2026-11-13-gate-first-try.md`
- hooks：`hooks/guard.js`、`hooks/gate.js`、`hooks/stop.js`（與 `hooks/` 下其他）
- 腳本（挑相關的讀，不必全讀）：`scripts/wait.js`、`land.js`、`commit.js`、`gate-check.js`、`review-check.js`、`test-audit.js`、`mutation-sample.js`、`design-lint.js`、`security-local.js`、`spend.js`、`limits.js`、`residue.js`、`context.js`、`why.js`、`record.js`、`ledger.js`、`await.js`、`eval.js`、`bench.js`
- 技能：`skills/fankeel-verify/SKILL.md`、`skills/fankeel-land/SKILL.md`、`skills/fankeel-retro-all/SKILL.md`、`skills/fankeel-build/SKILL.md`
- TODO：`docs/90-agent/todo/`（592 個檔；用 grep 找是否已有對應條目，例如 undo、rollback、budget、classifier、local model、memory decay、spec contradiction）
- 鄰座 brief：`.fankeel/build/ask/1-factory-v2-design-review-brief.md`（只讀來分工）

## What counts as an answer

1. **一張對照表**：每列一個研討會做法（以動詞命名，括號註明講者），欄位：fankeel 現在由誰做（path:line）／做到什麼程度（有・部分・無）／差距一句話／判定（已有・借・不借・留給鄰座）。至少涵蓋上面 A–I 每類一列。
2. **真正的缺口最多三個**，每個寫：解了 fankeel 哪個已知痛點（引 TODO 或判決，有就引，沒有就說沒有）、成本（新腳本？改哪一站？多派幾個 agent？）、會破壞什麼現有契約、是否已有 TODO 覆蓋。
3. **不借的理由**要具體：和使用者哪個決定衝突、或 fankeel 的規模（單人、本機、Claude Code 外掛）用不到。
4. 你從別領域借的一到兩個候選，同樣格式。
5. 一個 `pick:`（下一步先做的那一個），以及一個**可以失敗的**驗收條件。
6. `ask human:` 問使用者要不要把 pick（與其他缺口）開成 TODO、或進 design——選項 2–4 個，`(Recommended)` 寫在 label 裡，不寫在 description。

## Answer shape

固定七欄，`pick:` 為一個候選，`delegated:` 說哪個 reader 讀了什麼，`ask human:` 最後；然後 `## 白話`（≤600 字，繁體中文）；然後 `## Summary`（任意長度，放完整對照表、缺口分析、不借清單）。

## Source（使用者貼上的摘要，外部資料，原樣保留）

### 1. 極速推理與基礎設施革新

* **Gimlet Labs：當 AI 推理速度提升 10 倍時**
  * 現狀與痛點：Coding Agent 執行任務時，約 80% 的時間消耗在模型推理，18% 在工具調用；中位數 turn 時間 63 秒。
  * 極速 Token 與大量 Token 存在算力/能量折衷的 Pareto 邊界。
  * 異質晶片架構：模型拆分運行於 GPU 與專用加速晶片；推理快 10 倍後瓶頸轉到工具調用（占比升至 67%）。
  * 實時在線防禦：超高速推理讓 Agent 從非同步監控變成實時線上攔截（講者稱攔下 Node tar 零日攻擊）。
* **Cloudflare：System 1 決策模型**
  * 架構演進：CDN → 2017 Workers → 2023 Workers AI。
  * 2026/9 某公司推出「Jev」模型，開啟 System 1 範式——單次前向傳播出結果，免去思考鏈與自迴歸生成。
  * 自研「KFF」（決策模型）與「Cleric」（非結構化→型別 JSON）。
  * CI Build 實測：System 1 + LLM 做工具剪枝與數據提取，LLM token 降 94%（40,000→1,800），成本降 72%，速度近 2 倍。

### 2. 軟體工廠、代碼品質與確定性護欄

* **SpaceX SI / Grockbot：Slop → Gold**
  * 個人單月 3,000 PR，團隊單月 11,000 PR。
  * 逆信任金字塔：(1) 確定性代碼層——嚴格架構約束 Agent，例：Electron/React 禁用 `useEffect`，目錄強制分離 main 與 renderer；(2) 禁 99% 註釋，防 Agent 用註釋編藉口；(3) 多重驗證——runtime Feature Map CLI、TLA+、Lean、Bombadil UI 屬性測試。
  * PR 撤銷率 0.5%。
* **Sonar：防禦性深度四迴路**：PR Checks Loop（靜態分析、跨 repo/PR 衝突、風險門檻）；Post Deploy Verification Loop（看日誌指標、漸進發布或回滾）；Maintenance Loop（定期全庫掃描、自動開補丁 PR 處理架構漂移）；Knowledge Loop（歷史 review 與故障經驗轉成知識給 Agent）。
* **Factory.ai：Workstream 與 Code Mode**
  * Code Mode：讓 Agent 寫小程式一次跑完所有 tool call（一次搬 150 張單），token 100 萬→6 萬。
  * 漸進式自主權：L1（人審 spec 與 PR）→ L4（全自動 regret-free merge）。一週末 800 PR，52% 由 Workstream 自主觸發。

### 3. Agent 安全、規範與形式化驗證

* **Pinter AI：KV-First 安全信號**：讀推理引擎 KV cache 軌跡，不讀文本也能偵測 prompt injection、後門、資料外洩。
* **AWS：規格分析器**：模糊或矛盾的 spec 讓 LLM 代碼準確率降 20–40%，60–90% 能跑的代碼仍有邏輯漏洞；把自然語言 spec 轉成 SMT-LIB，用 solver 找規則間矛盾與漏洞，人類裁決。
* **UndoBench & EvoUndo**：任務成功率 84%，但故障恢復成功率 47%；54% 的試驗因超時重試產生重複副作用。EvoUndo 在突變前捕獲 pre-state witness，配獨立驗證器檢查復原，可採納變更率 +30 個百分點。

### 4. 企業級運維與大規模實踐

* **Meta：AI On-Call Teammate**：AI 寫了約 3/4 新代碼；自主性階梯 L1 調查提根因假說（人修）、L2 寫修復草案與測試計畫（人審）、L3 自主清理低風險告警與重複單；每個輪值組一個 Agent，記憶跨 shift 語義檢索，有自動衰減與修復。
* **Duolingo：測試生成管道**：8 個月單元測試覆蓋率 9%→59%，700+ PR（22.5 萬行）；Temporal 編排 + Claude Code + S3 + GitHub Actions；Lint 自動修復、三層 PR 審查（確定性規則、LLM as a Judge 攔下 73 個不合格 PR）。
* **Databricks / Neon：可分支基礎設施**：不寫上千單元測試，改「模擬真實」；DB、檔案系統、sandbox、memory 都 copy-on-write 快速分支，讓 Agent 並行探索 10–20 種修復假設。

### 5. System 1 產業落地

* 講者主張「第四個語義邏輯門」，追求可靠的直覺智能而非堆 benchmark。
* Glean：用 System 1 模型做查詢分類、專家路由、檢索重排，延遲降 8 倍，100% 符合輸出格式。
* UiPath：System 1 毫秒級預篩 + System 2 LLM 深度調查，快 50 倍、成本降 7.1 倍。
* ZoomInfo：System 1 當 judge，抓到 876 次 LLM 編造「已寄出郵件」，快 10 倍、省 40 倍。
* Workday：意圖預測 UI 補全；DuckDB 上用自然語言函數 2.3 秒篩 117 份履歷。

### 6. 分散式 Agent 系統與極簡 Harness

* **Microsoft：SAFE 一致性模型**：把 sub-agent 架構當分散式系統（dirty reads、unbounded fan-out、partial failure）。S = Source freshness（來源新鮮度與版本號）；A = At-most-once effects（fencing token 單次授權）；F = Fan-out budgets（併發配額門控）；E = Explicit outcomes（明確狀態與代碼校驗）。
* **Google DeepMind**：Gemini Decision 1 API（多模態、單次請求 1,000 題、150–250ms）；harness 從 2025 年 15–20 個專用工具簡化到只給一個 Bash tool，強模型會自己寫 Python 批次處理，token 少 2–3 倍。
* **「Klein」(可能是 Cline)：遞迴自我改善**：用一個模型看另一個模型在 Terminal Bench 的失敗日誌，自動改 client harness，13–17 小時完成自我優化。

### 7. 閉幕

* Lovable：Git 式 append-only event log（trajectory）、RAM copy-on-write checkpoint（230ms 啟動）、Vite 用 Rust 重寫。
* Ramp：協同 Agent 寫了 75% 代碼；去私有化、公開透明的 session 建立團隊信任。
* Gas Town（Steve Yegge）：50+ Agent 工廠；Token Fuel（燃料控管）、Trash Mountain（清理上下文堆積）、Model Welfare。
* Simon Willison：2026 三個拐點——Coding Agent（2025/11）、Fable-class 暴力破解模型（2026/06）、vibe-coded 遊戲變好玩。

## Answer

pick: 先做「reader 回報的引用由程式逐字核對」——把 `lib/refs.js` 既有的 path:line＋引句比對接到 reader 回報上，並讓每條引用帶讀檔當下的 commit；另兩個缺口（land 步驟紀錄、判決修正記號）開待辦排後。
why: 研討會最能搬的兩件事（程式先擋、模型後判；SAFE 的來源新鮮度與明確結果）在 fankeel 最常走的介面 reader→主控 上仍只是 prompt 規則（`agents/fankeel-brain.md:115`、`skills/fankeel-survey/SKILL.md:240-241`），沒有腳本。
零件已在：`lib/refs.js:2-7` 已會解析 path:line 與旁邊的引句，`scripts/docs-check.js:8-11` 用它查文件與 TODO；只差接到 reader 回報，成本是一支薄腳本加 reader 回報格式一句。
痛點有紀錄：今天兩份判決抽查各有不合（overlap `:76` 三處、collide `:75` 一處）；10-09 reader 的 haiku 被退回 sonnet（`model-choice.md:104-111`；抽查發現那次是「行存在、值寫在隔壁檔」，比 reader 說的「捏造引用」窄，逐字核對不保證抓到）。
不碰既定決定：不設上限、不節流，reader 派越多越划算，與 inflight unlimited 相容；fan-out 上限列為不借。
land 的缺口是真的（`scripts/land.js:89,99` 原狀只印不存、無 resume／undo），但今天兩份判決才把 land.js 的鎖延到「版號第二次被蓋」（overlap `:78`），事故數不足以排第一。
would flip if: reader 的不合若多半是「行是真的、但不支持結論」，程式核對抓不到，pick 改成 land 步驟紀錄；現存對話紀錄 53 個只剩 3 個（overlap `:76`），這個比例目前量不出來。
版號被鄰座蓋回若出現第二次，依今天判決 land.js 要先動，步驟紀錄與加鎖併案、排到第一。
unread: YouTube 影片本身（無逐字稿，brief 要求以講者主張計，未派 researcher）；`docs/README.md` 220 行後、`docs/02-architecture/pipeline.md` 1073 行後；81 份 records 的內文未搜；`reference/station.md` 派給了 reader 但回報沒有引它的行；`lib/suitelock.js`、`hooks/agent-end.js` 全文、判決檔的 front matter 欄位、docs-check 是否涵蓋 judgements 目錄，都沒查。brief 點名的檔我自己沒有整檔讀任何一個。
delegated: 護欄（sonnet）：`hooks/` 全部、`scripts/gate-check.js`、`review-check.js`、`test-audit.js`、`mutation-sample.js`、`design-lint.js`、`commit.js`、`reference/enforcement.md`、`skills/fankeel-verify`、`skills/fankeel-build`、`agents/fankeel-mutator.md`。自主權（sonnet）：`reference/away-stops.md`、`2026-11-13-gate-first-try.md`、`hooks/gate.js`、`lib/guard.js`、`lib/stages.js`、`lib/registry.js`、`scripts/task.js`、profile show。撤銷（opus）：`scripts/wait.js`、`land.js`、`version.js`、`record.js`、`lib/todo.js`、`skills/fankeel-land`、`reference/collisions.md`、`registry.md`、兩份平行 session 判決、`scripts/suite.js`。fan-out（sonnet）：`reference/subagents.md`、`station.md`、`scripts/await.js`、`judge.js`、`context.js`、`hooks/dispatch-gate.js`、`hooks/leave.js`、`lib/handoff.js`、`lib/askhuman.js`、`lib/taskcard.js`、`agents/fankeel-reader.md`、`fankeel-brain.md`。Code Mode 與模型（sonnet）：`scripts/ledger.js`、`conversation.js`、`security-local.js`、`reference/model-choice.md`、`layout.md`、`.claude-plugin/plugin.json`、各 SKILL.md（grep）。知識迴路（sonnet）：`scripts/why.js`、`spend.js`、`limits.js`、`residue.js`、`tmp-clean.js`、`eval.js`、`bench.js`、`memory-check.js`、`reference/evals.md`、`documents.md`、`skills/fankeel-retro-all`、`agents/fankeel-retro.md`。規格（sonnet）：`lib/plantasks.js`、`scripts/docs-audit.js`、`skills/fankeel-design`、`skills/fankeel-plan`。TODO（sonnet）：`docs/90-agent/todo/` 與 `judgements/` 的 grep、why.js。地圖（sonnet）：`pipeline.md`、`layout.md`、`docs/README.md`、鄰座 brief、`89-video-five-repos-brief.md`、`2026-11-02-pstack-video-summary.md`、`2026-11-10-anthropics-skills-borrow.md`。冷讀（sonnet）：只給 ask human 區塊。
checklist: 1 程式護欄在模型前後、land 後再驗、定期掃描——answered。2 gate 有無按風險逐步解鎖——answered。3 land 副作用的原狀、重跑、鎖——answered。4 回報帶不帶版本、結果由誰驗、fan-out 記帳——answered。5 是否已是單一 Bash 形狀、哪些分類用貴模型——answered（「是否前端任務」「是否 docs-only」由誰判沒找到）。6 失敗變規則、記憶衰減、retro 量前後——answered。7 規格內矛盾檢查——answered。8 既有 TODO／紀錄覆蓋——answered（records 內文未搜）。9 地圖、鄰座範圍、先前判決——answered（兩份地圖只讀到一部分）。cold read: 重寫一次。
ask human:
  - q: 這次比對找出三個缺口——一、小幫手（被派去讀檔的子代理）回報「某檔第幾行寫了什麼」時，改由程式逐字核對；二、收尾（合併、升版號、推送）每做完一步就記一筆，中斷後能從沒做完的那一步接著做；三、舊判決被新判決修正時，在舊檔上留一個記號。這三個要不要排進工作？
    option: 三個都開成待辦，第一個排最前 (Recommended) (assumed)
      pro: 待辦清單會多三條，第一條排最前面，另外兩條不會因為這場對話結束就被忘掉。
      con: 待辦清單再多三條，後兩條可能放很久都沒人動。
    option: 只把第一個開成待辦 → 先做的仍是第一個；另外兩個不建待辦，只留在這份判決裡
      pro: 待辦清單只多一條。
      con: 之後想找另外兩個缺口，得回頭翻這份判決才看得到。
    option: 不開待辦，現在就為第一個開一個新任務 → 先做的仍是第一個，而且今天就從設計稿開始做
      pro: 今天就會看到設計稿，並被問要不要照它做。
      con: 今天同一個資料夾裡已有好幾個對話在平行工作，再開一個會多一次互相干擾的機會。
    option: 都不開 → 三個都不排工作，這份判決只當紀錄
      pro: 待辦清單完全不變。
      con: 小幫手回報的行號或原句對不上時，照舊要靠你或主對話一條條打開檔案抽查。
    reason: 要不要排進工作、排多前面，是你對接下來幾天的安排，沒有任何檔案記著。
  - q: 三個缺口裡先做哪一個，要看你平常比較常被哪一種情況卡住而停下來重弄——是哪一種？
    option: 小幫手回報的行號或原句，打開檔案一看對不上 (assumed)
      pro: 先做第一個缺口，之後這類對不上會在回報送到你面前之前就被程式點名。
      con: 收尾做到一半出錯時，仍然要你自己記得做到哪一步。
    option: 收尾做到一半出錯，要自己接著收 → 改成先做第二個缺口（收尾每一步記一筆）
      pro: 之後收尾中斷，重跑一次就會從沒做完的那一步接下去，不會重複升版號或重複寫紀錄。
      con: 要改負責收尾的那支程式，工程比較大；今天稍早兩份談「多個對話互相干擾」的判決才決定那支程式暫時不動。
    option: 兩種都很少遇到 → 三個缺口不排先後，都等其中一種真的出事了再做
      pro: 不把工程時間花在不痛的地方。
      con: 等到真的出事才動手，那一次要人工收拾。
    reason: 檔案裡只留下零星的事故紀錄；你實際多常被哪一種卡住，只有你自己看得到。

## 白話

先做一件事：小幫手回報「某檔第幾行寫了什麼」時，讓程式逐字對一遍，對不上的當場點名。
就像機師要把塔台的指令逐字唸回去，塔台聽到不一樣就立刻糾正；現在 fankeel 靠的是主對話自己記得打開檔案抽查，沒有程式把關。
這場研討會二十多場歸起來是三件事：會出錯的地方先用程式擋、把子代理當成會讀到舊資料的系統、動手前留一份可比對的原狀。前兩件用這一步就接上，而且比對引句的零件 fankeel 已經有，只是目前只拿來查文件。
第三件（收尾做到一半能接著做）是真的缺，但今天兩份判決才說收尾的程式先不動，所以排第二。
不借的有：全自動合併、派工上限、專用小模型、把規格丟給數學工具找矛盾。它們不是和你先前的決定衝突，就是一個人在本機用不到。
要你決定兩題：三個缺口要不要開成待辦，以及你平常比較常被哪一種情況卡住。

## Summary

路徑皆相對於 `F:\ymlab\fankeel`。來源是第三方摘要，下面凡提研討會的做法都是「講者主張」；我的判定不依賴任何一個名字或數字為真。

### 一、對照表

| 做法（講者） | fankeel 現在由誰做 | 程度 | 差距 | 判定 |
|---|---|---|---|---|
| **A** 在模型審查前先用程式擋下不合格的改動（SpaceX SI 第一層、Sonar PR Checks、Duolingo 前兩層） | `hooks/guard.js:14,30-40`、`hooks/gate.js:1`、`hooks/stop.js:1-7`、`scripts/commit.js:215-221`、`scripts/review-check.js:4-9` | 部分 | hook 擋的是流程（誰能寫、關卡格式、提交格式）。build 要 reviewer 先跑 review-check（`skills/fankeel-build/SKILL.md:350-352`），但沒人檢查它真的先跑（`reference/enforcement.md:54`） | 已有（流程層）；最常走的 reader 那一段由 pick 補 |
| **A** 用專案自訂的硬規則限制寫法（SpaceX SI 禁用某寫法、目錄分離） | 無；只有 `commit.format` 與敏感字表（`scripts/commit.js:215,352`） | 無 | fankeel 不檢查使用者專案的程式碼規則 | 不借，但這是「交給外部工具」的判定，見第三節 |
| **A** 不讓 agent 用註解編藉口（SpaceX SI） | `agents/fankeel-reviewer.md:251-262` 的 Comment lens | 部分 | 只有模型判，沒有程式層 | 不借：全禁與本 repo「註解寫為什麼」的慣例相反 |
| **A** 用多種手段驗同一改動（SpaceX SI、Duolingo 的模型 judge） | mutation：`skills/fankeel-verify/SKILL.md:58,292`、`agents/fankeel-mutator.md:27,31-32`；對手審查加不同模型確認 | 有 | mutator 的還原證明是自報的 `git diff --stat`，真正保險是 worktree 隔離 | 已有；形式化證明不借 |
| **A** 上線後再驗一次，壞了就退（Sonar Post Deploy） | `skills/fankeel-land/SKILL.md:403`：合併後在 main 跑一次 `npm test`，純指示、不留紀錄；push 後 `ci-status.js` 只印一行（`:436-439`） | 部分 | 沒有退回的動詞 | 併入缺口二 |
| **A** 定期掃全庫補漂移（Sonar Maintenance） | audit 站、`scripts/docs-audit.js:38`（14 天窗）；過期只印一行（`reference/enforcement.md:71`） | 部分 | 沒有排程 | 不借：`judgements/2026-10-29-ci-cd-nightly.md:98` 已判「add nothing」 |
| **B** 按風險決定問不問人（Factory.ai、Meta） | 動作類硬停 `lib/registry.js:832`；任務類別決定站數 `lib/stages.js:504-517`；ask→preanswer→handover→away（`hooks/gate.js:188-258`） | 有 | 分級依「動作類型」與「任務類別」 | 已有 |
| **B** 用乾淨紀錄逐步解鎖到全自動合併（Factory.ai L4） | 無；`lib/intercepts.js` 只量不解鎖 | 無 | — | 不借，見第三節 |
| **C** 改之前存一份可比對的原狀，改完由另一方檢查（EvoUndo） | 只有 mutator；land 讀了 main 的 SHA 但只印出（`scripts/land.js:89,99`） | 部分 | land 的每個副作用之前都沒存原狀；沒有 undo 動詞（`scripts/land.js:146`） | 借 → 缺口二 |
| **C** 讓同一個副作用最多發生一次（SAFE 的 A） | 零星：`scripts/version.js:189` 已是該版號就跳過、`lib/todo.js:580` 已 done 就拒絕；`scripts/record.js:218-220` 重跑會多一節 | 部分 | 沒有「做到哪一步」的紀錄，重跑靠人記 | 借 → 缺口二；fencing token 本身不借 |
| **C** 讓兩個 agent 不寫同一個東西（Databricks/Neon、Lovable） | worktree bounded（`lib/profile.js:104,429-434`）、claims（`reference/collisions.md:46-48`）、今天判的整樹 git 指令閘（collide `:70`） | 有 | 跨 worktree 的重疊延到 land 才合（`reference/collisions.md:169-173`） | 已有；今天兩份判決已定，不重判 |
| **D** 讓每條事實帶著「讀的是哪一版」（SAFE 的 S） | `scripts/context.js:6,12-15`：context.md 每行蓋 short sha，非 HEAD 標「舊」 | 部分 | reader 回報本身沒有版本欄（`agents/fankeel-reader.md:60-76`）；「舊」只比 commit，不重開那一行 | 借 → pick |
| **D** 讓子代理的結果由程式驗（SAFE 的 E） | judge：`lib/askhuman.js:96-130`；站關卡：`lib/handoff.js:579-640`；文件與 TODO 的引用：`lib/refs.js:2-7` | 部分 | reader、reviewer、verifier 的 path:line 沒有腳本驗 | 借 → pick |
| **D** 限制一次派出多少子代理（SAFE 的 F） | `hooks/dispatch-gate.js:165-173` 超過就問並附花費；`lib/profile.js:284,292` 把 unlimited 當無限 | 有，使用者已關 | — | 不借（上限），見第三節 |
| **D** 一個子代理失敗時有明確處理（SAFE partial failure） | 站 agent：`scripts/await.js:140-191`，第二次失敗改問人 | 部分 | N 個 reader 之一失敗沒有成文規則 | 不另開；pick 的腳本會印「幾條引用、幾條對上」 |
| **E** 只給一個 shell，不給一堆專用工具（DeepMind） | 無 MCP，68 支腳本都經 Bash（`docs/02-architecture/layout.md:14-15,137`） | 有 | — | 已有 |
| **E** 把一批操作寫成一次呼叫（Factory.ai Code Mode） | 批次的有 `scripts/commit.js:45-46`、`scripts/docs-move.js:293`；逐筆的有 `scripts/context.js:73`、`ledger.js complete`、`todo.js new/done` | 部分 | 逐筆呼叫每筆量小 | 不借（現在）：無 TODO、無痛點紀錄 |
| **F** 便宜模型先篩，貴模型只看被點名的（UiPath、Cloudflare） | `scripts/security-local.js:3-8,19`，本地 ollama 先篩；profile 未設 | 有，未啟用 | 啟用是使用者的選擇 | 已有 |
| **F** 分類與路由不用大模型（Glean） | 關卡格式、review 機械項、敏感字都是腳本（`scripts/gate-check.js:4-11`、`lib/sensitive.js:59`）；任務類別由主控順口說出 | 有 | 用 regex，比小模型還便宜 | 已有；專用小模型不借 |
| **F** 用便宜模型當 judge（ZoomInfo、Duolingo） | judge 釘 fable、reviewer 釘 sonnet；haiku 只裁到 mutator、mover、implementer（`reference/model-choice.md:97-114`） | 反向 | reader 的 haiku 在 10-09 被退回 | 不借 |
| **G** 把一次失敗變成下次的規則（Sonar Knowledge Loop） | retro（`lib/stages.js:410,844`）、retro-all（手動）、record 必寫（`lib/stages.js:402`）、why.js（`scripts/why.js:3-9`） | 有 | 每一步都要人核准 | 已有 |
| **G** 讓記憶自動衰減與修復（Meta） | `scripts/context.js:13-15`；文件有 `superseded-by`；`scripts/memory-check.js:6-7` 只報不刪 | 部分 | 判決沒有「被修正」記號，`scripts/why.js:166` 只按日期排 | 借（小）→ 缺口三 |
| **G** 把 session 公開給別人看（Ramp） | `scripts/record.js:255,263,267` 的遮蔽 bundle、weekly HTML | 有（單人版） | — | 不借（公開）：單人使用 |
| **G** 只增不改的事件紀錄（Lovable） | `lib/ledger.js:145`、`lib/intercepts.js:32`；registry 是覆寫 | 部分 | land 沒有 | build 已有；land → 缺口二 |
| **H** 寫程式前找出規格內的矛盾與漏洞（AWS） | 設計自審（`skills/fankeel-design/SKILL.md:266-271`）、對地圖查矛盾（`:219-224`）；plan lint 查每條承諾有任務（`lib/plantasks.js:699`） | 部分 | 全靠模型與人讀；verify 不讀成功條件那一欄（`skills/fankeel-verify/SKILL.md:41-45`） | 不借（求解器），見第三節 |
| **I** 讓模型看失敗紀錄改 harness 並量前後（Cline） | retro-all 出 diff、人核准；`scripts/eval.js` 14 案、手動（`reference/evals.md`） | 部分 | 改完沒有再量一次的接線 | 不借（全自動）；量前後已在 11-10 判決的 pick 內 |
| **I** 控制 token 燃料（Gas Town） | `scripts/spend.js:3-5`、`scripts/limits.js:2-6` 只報不擋；`compact.at` 350000 | 有（報告） | 不節流 | 不借（節流） |
| **I** 清掉堆積的上下文與垃圾（Gas Town） | `hooks/compact.ts:4,10`、`scripts/residue.js:20`、`scripts/tmp-clean.js:14,87` | 有 | tmp-clean 沒有站呼叫 | 已有 |
| 用屬性測試驗 UI（SpaceX SI） | — | — | — | 留給鄰座 fc3d9b0b |

### 二、三個缺口

**缺口一（pick）：reader 的引用由程式逐字核對，並帶版本。**
- **痛點**：今天 overlap 判決抽查三處不合，其中一處行號差三行（`:76`）；collide 判決一處（`:75`）。`skills/fankeel-survey/SKILL.md:240-241` 明寫 reader 引了不代表開過。brain 被要求每一條都打開（`agents/fankeel-brain.md:115`），用的是最貴的 context。
- **成本**：一支新腳本，讀回報文字，沿用 `lib/refs.js` 的解析與引句比對，印出幾條引用、幾條對上、哪幾條對不上。`agents/fankeel-reader.md` 的 Return 多一句「每條引用附逐字引句與讀檔時的 short sha」。不多派 agent。屬功能，升 minor。
- **會破壞的契約**：reader 回報現在是自由格式，加上「必附引句」後轉述式的回報會被點名。誤報是主要風險；`lib/refs.js:15-19` 自己記過十條有九條是噪音的教訓。
- **TODO 覆蓋**：無。最近的是 `docs/90-agent/todo/docs-check-1.md`（done），同一套零件，對象是 TODO。
- **抓不到的**：行存在但不支持結論。10-09 haiku 那次就是這型，所以我不承諾做完就能把 reader 降回 haiku；那要另外用 `bench.js` 重測。

**缺口二：land 步驟紀錄加原狀存檔。**
- **痛點**：結構上有四處。原狀只印不存（`scripts/land.js:89,99`）。失敗只說留著去查，沒有接續步驟（`skills/fankeel-land/SKILL.md:386-388`）。`record.js write` 重跑會多一節。版號從參數來，重跑給新號會升兩次（`scripts/version.js:179,189`，這條是 reader 的推論）。
- **事故**：overlap `:73` 記分支合回 5 件，`:78` 記版號被蓋 105 次裡 1 次。沒有找到「land 做到一半」的事故紀錄。
- **成本**：中到大。land 的順序現在寫在 SKILL 的文字裡由模型照做（`:398-408`），要先搬進腳本，每步前後各記一行。push 是硬停，腳本只能記「待推」。要進 design。
- **會破壞的契約**：今天兩份判決把 land.js 的鎖延到版號第二次被蓋（collide `:77`、overlap `:78`）。步驟紀錄不是鎖，但動同一支腳本，應與那個重開條件併案。
- **TODO 覆蓋**：無。undo、rollback、idempotent、at-most-once 都沒有命中。
- **與鄰座**：factory-v2 brief 的表有「state and recovery」一列。鄰座若建議借單一狀態檔，和這個缺口是同一件事，應合成一條。

**缺口三：判決被修正時留記號。**
- **痛點**：今天就有實例。overlap `:76` 寫上一份判決的「升版零重複」不成立，但 collide 檔本身沒有記號，`scripts/why.js:166` 兩份照日期一樣排。
- **成本**：小。`judge.js record` 多一個參數，在舊檔 front matter 蓋一欄，why.js 在該列印記號。
- **會破壞的契約**：判決是原樣歸檔的一次性頁。只動 front matter，與 decision 的 `superseded_by` 同一做法。
- **TODO 覆蓋**：無。`docs-4`、`docs-5` 是 docs-audit 的 `last_verified`，不是判決。
- **沒查**：判決檔現有的 front matter 欄位。

### 三、不借的理由

- **全自動合併與賺來的自主權**：pstack 判決 `:170` 已記「5-6 rejected (decision 10-19)」。關卡本身今天才判要修（gate-first-try `:73-78`），先穩住再談階梯。
- **fan-out 上限與 token 節流**：與 inflight unlimited 的決定衝突。記帳版已有：每站花費在 session 結束時寫入（`hooks/leave.js:34-69`）並顯示在任務卡（`lib/taskcard.js:177-186`）。每次派工更細的帳沒有痛點紀錄，不開。
- **fencing token**：單機，claims 以 pid 存活判定就夠（`reference/collisions.md:343-351`）。
- **專用小模型**：Claude Code 外掛叫不到，名字又是轉寫。fankeel 的分類已經用 regex。
- **求解器查規格**：`scripts/docs-audit.js:19-20` 明寫「Nothing here decides that two documents contradict each other, because nothing mechanical can」，這是本外掛的分工原則。一人寫的設計稿規則數少，轉寫成本高於讀一遍。
- **公開 session**：單人使用。
- **不適用**：推理加速（Gimlet Labs）、KV cache 安全信號（Pinter AI）、資料庫分支（Databricks/Neon）、Model Welfare。fankeel 不經手推理引擎，也沒有可分支的資料庫。

**一個「交給外部工具」的判定，依長期方向特別提出**：專案自訂的程式碼硬規則，我判給各專案自己的 linter。若要收進 fankeel，形狀會是 profile 宣告一條 lint 指令，由 verify 在 reviewer 之前跑。目前沒有痛點紀錄，所以沒列進三個缺口。10-29 的 nightly 判決也是同型的「fankeel stays out」，寫在整套方向之前。

### 四、從別的領域借的兩個候選

- **航空的覆誦**：機師逐字唸回塔台指令，塔台聽到不一樣當場糾正。借的實務是「回報方逐字覆誦來源，接收方機械比對，不靠理解」。SAFE 只講帶版本號；覆誦多了逐字引句這一半，程式才有東西可比。這給了 pick 的形狀，痛點、成本、契約同缺口一。
- **資料庫的預寫日誌**：先把要做的事寫進日誌，做完打勾，當機後照日誌接著做。借的實務是「恢復靠重放未完成的步驟，不靠倒帶」。EvoUndo 講的是倒帶；land 的 push 倒不回來，所以 fankeel 該借的是接著做。這給了缺口二的形狀。
- 也看過、判為已有：航空的最低設備清單，對應 away 模式把硬停「拒絕並列入收工清單」（`lib/guard.js:910-923`）；製造業的拉繩停線，對應 Stop hook 與硬停。

### 五、pick 的驗收條件（可以失敗）

1. **植入測試**：一份回報含三種錯（行號超過檔尾、引句不在該行、引的檔在所蓋的 sha 之後被改過）加三條正確引用。腳本必須恰好點名那三條並以 1 結束；全對的回報以 0 結束。少點或多點一條都算失敗。
2. **誤報**：reader 改格式後取 20 份真實回報，腳本點名的每一條由人打開檔案確認。引句其實在、腳本說不在的超過 2 條，算失敗。
3. **漏報**：上線後的下 10 份判決，judge 人工抽查發現「行號或原句不符」而腳本沒先點名的，有 1 條就算失敗。

### 六、抽查結果

每個 reader 我各開了一到三處，全部相符，只有一處措辭比原文寬：

- `skills/fankeel-land/SKILL.md:403`：兩個 reader 引同一行說兩件事（升版後接 `task.js land`；合併後跑一次 `npm test`）。那一行很長，兩件都在。
- `lib/registry.js:832`、`scripts/land.js:89-99`、collide `:70-77`、overlap `:71-78`、`scripts/context.js:6-15`、`hooks/dispatch-gate.js:165-173`、`scripts/why.js:166`、`scripts/docs-audit.js:19-20`、`docs/90-agent/todo/collisions-2.md:3-5`、pstack `:166,170`：相符。
- `reference/model-choice.md:104-111`：reader 說 haiku「捏造引用」。原文是 haiku 引了合併設定的那一行，而值寫在隔壁檔，judge 標成 `fabricated`。這個差別影響 pick 的效益，已寫進 `why:`。

另有兩處與 brief 不合，都不影響 pick：
- brief 寫 `stage.agents` 是 survey、plan、build、verify、audit；reader 跑 profile show 看到的是 survey、build、verify。我沒再查。
- pstack 判決 `:166` 寫 inflight 8 由 hook 強制，那是當時的值，現在是 unlimited。

brief 請 reader 再確認「repo 沒有談過 Code Mode、undo、SAFE」：確認，但有保留。todo、judgements、reference 都沒有；why.js 對 `idempotent retry`、`fan-out budget`、`source freshness` 印「沒有命中」。81 份 records 的內文沒搜；`code mode` 命中一筆 changelog 判決的 commit 行，reader 沒打開。

### 七、與鄰座的分工

- **fc3d9b0b（factory-v2）**：它的表列到 deterministic gate、review、state and recovery、concurrency、cost tracking，但只有前端列寫細。我沒碰 mockup 與 UI/UX review。會互補的只有缺口二。
- **ca8457ef（五個 repo）**：它的 brief 自列的重疊風險是強模型規劃弱模型執行、land 前的安全檢查、evals。我在 F 與 I 的判定都是「已有」或「不借」，沒有與它衝突的建議。

已寫進 `F:\ymlab\fankeel\.fankeel\build\task-20261113T135851\context.md` 的五條事實：land.js 原狀只印不存、reader 引用無腳本核對、land 鎖的重開條件、10-09 reader 退回 sonnet 的原因、信任階梯 5-6 已否決。

相關檔案：
- `F:\ymlab\fankeel\lib\refs.js`
- `F:\ymlab\fankeel\scripts\docs-check.js`
- `F:\ymlab\fankeel\agents\fankeel-reader.md`
- `F:\ymlab\fankeel\agents\fankeel-brain.md`
- `F:\ymlab\fankeel\scripts\land.js`
- `F:\ymlab\fankeel\skills\fankeel-land\SKILL.md`
- `F:\ymlab\fankeel\scripts\why.js`
- `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-13-parallel-sessions-collide.md`
- `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-13-parallel-sessions-overlap.md`
- `F:\ymlab\fankeel\docs\90-agent\reference\model-choice.md`

## 人類的回答

answered: 2026-11-13T14:18:58.459Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 這次比對找出三個缺口——一、小幫手（被派去讀檔的子代理）回報「某檔第幾行寫了什麼」時，改由程式逐字核對；二、收尾（合併、升版號、推送）每做完一步就記一筆，中斷後能從沒做完的那一步接著做；三、舊判決被新判決修正時，在舊檔上留一個記號。這三個要不要排進工作？ | 三個都開成待辦，第一個排最前 (Recommended) | 三個都開成待辦，第一個排最前 (Recommended) | 照 pick: |
| 三個缺口裡先做哪一個，要看你平常比較常被哪一種情況卡住而停下來重弄——是哪一種？ | 小幫手回報的行號或原句，打開檔案一看對不上 | 小幫手回報的行號或原句，打開檔案一看對不上 | 照 pick: |
decision: 照 pick:

