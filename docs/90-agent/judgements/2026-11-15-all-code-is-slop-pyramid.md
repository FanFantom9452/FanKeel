---
judged: 2026-11-15T20:27:07.709Z
model: fable 5.2
agent: fankeel-judge
task: "參照 Lauren Tan〈All Code Is Slop〉演講：深度分析並設計 fankeel 該取的高信任做法"
session: 27982090-7aba-40a1-ac31-890e051253f3
stage: design
human: yes
sources: talk:all-code-is-slop-lauren-tan-spacexsi
---

# 97 — Lauren Tan〈All Code Is Slop (Except Mine)〉：深度分析他的做法，並設計 fankeel 該取的那一件

## Question

sources: talk:all-code-is-slop-lauren-tan-spacexsi@2026-11-16

# 97 — Lauren Tan〈All Code Is Slop (Except Mine)〉：深度分析他的做法，並設計 fankeel 該取的那一件

## Question

使用者貼了 Lauren Tan（poteto，SpaceXSI，Graphbot；pstack 作者）這場演講的中文分段摘要（全文在下面 Background），要求：
「深度分析他的做法……先參照他的設計去設計，可以和我討論。」使用者還沒看過任何任務卡，這是第一次把這場演講當成設計輸入。

要你判的是：**這場演講的核心做法（Inverse Pyramid：能寫成確定性程式／lint 的規則就不要寫進 `AGENTS.md`），在 fankeel 裡最該落成哪一件設計？** 只挑一件，給出形狀（動哪些檔、誰在什麼時候跑、擋或只報、怎麼證明做完）。

先做深度分析，再收斂到一個 `pick:`：
1. 把演講拆成可借的做法（不是名詞），每一條對到 fankeel 現況：已有（指路徑:行）／部分有／沒有／以前判過拒絕（指判決或決定紀錄）。
2. 特別區分兩個層次：(a) fankeel **自己**的規則有多少還停在 prose（SKILL.md、agent 檔、CLAUDE.md、stage rules 注入），可以下沉成 hook／script；(b) fankeel **給使用者專案**（例如 Trovara 這類長期 SaaS）提供的能力——讓專案自己的規範從 CLAUDE.md 下沉成確定性檢查。演講講的主要是 (b)。
3. 收斂成一件設計。

### 候選（可以推翻、合併或另提）

- **A. 專案宣告的確定性護欄（`guardrails`）**：profile 或 `.fankeel/guardrails.json` 宣告專案自己的檢查指令（lint、dependency graph、型別檢查、banned-API grep），build 每個任務落地後與 verify 派 reviewer 之前跑；不過就退回、不讓模型去「解釋為什麼可以」。這正是 11-13 判決第 268 行判給「各專案自己的 linter」、並說「若要收進 fankeel，形狀會是 profile 宣告一條 lint 指令，由 verify 在 reviewer 之前跑；目前沒有痛點紀錄」的那一條。使用者的長期方向是 fankeel 長成整套工具（遇到「交給外部工具」的判定要特別提出）。
- **B. 寫入當下就擋的禁用清單（banned patterns）**：`.fankeel/banned.json` 每條 = 樣式（regex 或 import 邊界 `from → to`）+ 允許的路徑 + 理由；`hooks/guard.js`（或新 PreToolUse hook）在 Write/Edit 時就拒絕，對應演講的「禁 `useEffect`、`electron/main` 不准被 `electron/renderer` import」。比 A 早（寫的時候擋，不是 verify 才擋），但只能做 grep 等級的規則。
- **C. 金字塔下沉（retro 與 reviewer 的出口改道）**：`fankeel-retro` 現在提的是 skill／CLAUDE.md 的 prose diff（金字塔第四層）。改成：同一個缺陷提案時，必須先回答「能不能寫成 test／lint／hook」，能就提確定性形式，不能才寫 prose；audit 再多一個鏡頭點名「prose 規則有對應程式檢查可下沉」。這是對 fankeel 自己與使用者專案都適用的流程改變，不新增執行期機制。
- **D. 驗證產出物當成 gate 的審查對象**（影片／截圖／statechart／形式驗證結果）：fankeel 已有 render reviewer、gate 頁、flows.js 圖、verify feature map（verify-3 done），請判斷還缺什麼，或判為已有。
- **E. 外層迴圈自動化**（release 時自動 fuzz、開 PR、auto-merge）：10-19 `no-unattended-gate`、10-29 ci-cd-nightly 判過。演講若沒有給出那些判決沒看到的新理由，就維持拒絕；有的話指出來。

### 這是開放題，請這樣想

先把名詞換成動詞：不是「lint」「AGENTS.md」「Feature Map」，而是「在寫的時候拒絕」「在合併前證明」「讓下一個 agent 只抄得到好樣子」「把人的判斷變成可重跑的檢查」。再從其他領域借一兩個做法當候選，並寫出借的是哪個做法（例如：製造業的 poka-yoke 防呆治具、航空的 checklist 下沉成聯鎖 interlock、建築法規的 code-as-inspection）。借的是做法，不是角色扮演。最後仍收斂成單一 `pick:`。

## Background

### why.js / seen.js（已跑）

- `seen.js find`：`pstack` → not seen；near: `pstack 介紹影片（使用者貼的中文摘要） — 影片 — 2026-11-02`。`Lauren Tan`、`All Code Is Slop` → not seen。
- `why.js "feature map"`：
  - 2026-11-13 判決 `docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:107` 已摘到這場演講的一句話版本：「逆信任金字塔：(1) 確定性代碼層——禁用 `useEffect`、目錄強制分離 main 與 renderer；(2) 禁 99% 註釋，防 Agent 用註釋編藉口；(3) 多重驗證——runtime Feature Map CLI、TLA+、Lean、Bombadil」。
  - 2026-11-02 判決 `docs/90-agent/judgements/2026-11-02-pstack-video-summary.md:192` 的比較表：Create Verification → verify feature map（verify-3 done，已採）；Potato Mode 23 SOP → kind-lenses（build-11 done，已採）；Blast Radius → 缺口 → 選 A（之後已做成 `verify.blast` profile key）。
  - `docs/90-agent/todo/verify-3.md:14`：來源 10-19 判官比較 cursor/plugins 的 pstack。
- `why.js "state machine"`：2026-11-10 `state-machines-time-waste` 與其 rejudge（statechart 對應的前一次判決）。
- `why.js lint`：11-15 away-handover 判決提到 review／verify 的 lint（`gate-check.js`、`review-check.js`）；11-15 紀錄：`design-lint` 會報中文頁行高。
- `why.js statechart`、`property`：沒有相關命中。

### 已判過、與這場演講重疊的判決（必讀它們的 pick 與比較表，不要重判）

- `docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md` — pick 是「reader 回報引用由程式逐字核對」；第 43 行候選 A 就是「確定性護欄先於 LLM（逆信任金字塔）」；第 228 行規格形式檢查不借求解器；**第 268 行：專案自訂程式碼硬規則判給各專案的 linter，形狀若收進 fankeel 是 profile 宣告 lint 指令、verify 在 reviewer 前跑，沒痛點紀錄所以沒列**。
- `docs/90-agent/judgements/2026-10-18-cursor-plugins-pstack.md` 與 `2026-11-02-pstack-video-summary.md` — pstack 逐條比較；11-02 註明影片裡「SpaceX AI」「2,500 PR」等數字在紀錄裡查不到，不拿來當依據（這次的摘要寫 3,000／11,000 PR、0.5% revert，同樣是使用者貼的二手摘要）。
- `docs/90-agent/judgements/2026-10-28-uncle-bob-measure-not-read.md` — pick B：借 mutation 殺率等，多 agent 架構不動。
- `docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md`、`-rejudge.md`。
- `docs/90-agent/judgements/2026-10-29-ci-cd-nightly.md`、`docs/03-decisions/2026-10-19-no-unattended-gate.md`、`docs/03-decisions/2026-11-02-ci-tiers.md` — 外層迴圈／無人值守。
- `docs/90-agent/judgements/2026-10-26-karpathy-skills.md`、`2026-10-29-anthropic-review-practice.md`、`2026-11-08-tester-army-e2e.md`、`2026-11-10-sdlc-lectures-*.md`。
- `docs/90-agent/judgements/2026-11-15-trovara-branch-skill-gaps.md` — 使用者正在用 fankeel 做長期 SaaS（Trovara），這次的 (b) 層要以那種專案為對象想。

### 使用者貼的演講摘要（原文照貼）

### 一、 核心背景與願景：從「程式碼垃圾 (Slop)」到「高信任軟體工廠」

* **講者與背景**：講者為 **Lauren Tan**（又名 **Potato**），於 **SpaceXSI** 負責 **Graphbot** 開發。他在單月內個人成功發布了 3,000 個 Pull Request (PR) 到 Production。
* **軟體工程範式轉移 (Paradigm Shift)**：
  * 過去軟體業依賴極少數個人能力極強的「Coding Machines」（例如 Brett Taylor 於一個週末重寫 Google Maps）。
  * 在 AI Agent 時代，透過 Agent 輔助，**每位工程師都能帶領成百上千個 Agent 運作**，所有人都能成為 Coding Machine。
* **軟體工程的元任務 (Meta)**：工程師的核心職責在於**如何大幅提升生產力的同時，維持甚至改善程式碼品質**。
* **核心哲學：信任機制 (Trust)**：
  * 建立「軟體工廠 (Software Factory)」的關鍵在於將環境從**低信任 (Low-Trust)** 轉變為**高信任 (High-Trust)**。
  * 不是盲目信任，而是透過對 Agent 運行的環境進行投資，確保 Agent 預設就能做對的事。

### 二、 高信任架構：倒金字塔模型 (Inverse Pyramid Model)

1. **第一層：程式碼架構與設計 (Codebase & Architecture - Deterministic)**：良好的 API 設計、架構重構。
2. **第二層：確定性工具 (Deterministic Tooling)**：Lint Rules、型態系統 (Type Systems)、編譯器 (Compilers)、測試框架。
3. **第三層：驗證機制 (Verification Layer)**：執行期驗證 (Runtime Verification) 與形式驗證 (Formal Verification)，用以確保系統的不變量 (Invariants) 與屬性成立，並檢查 Agent 是否理解意圖。
4. **第四層：自然語言規範 (Pros / Soft Rules)**：Rules、Skills、`AGENTS.md` 等需要人類判斷力的軟性規範。

* **核心規則**：**優先將規範轉化為程式碼或 Lint Check，而非寫進 `AGENTS.md`**。在程式碼中進行確定性檢查可重複性更高、可信度最強。
* **核心隱喻：程式庫即花園 (Codebase as a Garden) 與有機架構 (Organic Architecture)**：
  * 程式碼提交速度已從 2024 年的每日 3 個 PR，遽增為每日約 300 個 PR 的連續動態流動。
  * Agent 產出高度依賴輸入，程式庫中的變通做法 (Workarounds)、反模式 (Anti-patterns)、棄用程式碼與技術債會像花園中的「雜草/害蟲」一樣被 Agent 複製並迅速蔓延。
  * 工程師必須維護好水泥基礎 (Concrete Foundations) 與防護欄，確保程式庫極度潔淨，使 Agent 永遠只複製優良模式。

### 三、 確定性防護欄與架構設計實踐 (Deterministic Guardrails & Implementation)

1. **實踐一：自研框架 Dune 與禁用高複雜度 API**
   * 為 Graphbot 打造了 **Dune** 客戶端框架（定位類似於 **Next.js for Electron apps**）。
   * **禁用機制**：凡是需要極高細節與微妙判斷 (Nuance) 才容易用好的 API 直接全面禁用。例如在 React 產品程式碼中完全禁用 `useEffect`（僅允許在 Dune 內部 API 使用），從根源消除此類代碼審查負擔。
2. **實踐二：透過目錄結構傳遞上下文 (Context through Directory Structure)**
   * 解決 Cursor 等 Electron App 常發生的反模式：Agent 將 Main Thread 程式碼誤匯入 Renderer Thread 導致卡頓 (Jank)。
   * **結構設計**：建立明確的頂層目錄 `electron/renderer` 與 `electron/main`。搭配 **Dependency Graph Analyzer** 與 Lint Rules，完全禁止跨線程的不當 Import。
3. **實踐三：消除 Agent 的自我合理化與效能引導**
   * 觀察到 Agent 喜歡利用 Markdown、代碼註解、Rules 或 Skills 來「寫下自我合理化的藉口」。
   * **實例**：Agent 偏好使用命令式定時器（如 `setInterval`、`setTimeout`、`requestAnimationFrame`、`requestIdleCallback`）來修補 VS Code 命令式風格與 React 宣告式風格的架構衝突，並寫下註解解釋合理性。這會造成頻繁的垃圾回收 (Garbage Collection, GC) 與嚴重 Lag。透過架構重構與強制禁用法，完全消除此問題。

### 四、 驗證層機制：多維度自動化驗證機制 (Multi-dimensional Verification)

傳統 Code Review 轉型為審查**驗證產出物 (Verification Artifacts)**（包含影片、截圖、圖表與形式驗證結果）：

1. **執行期驗證 (Runtime Verification)**：Chrome DevTools Protocol；**Feature Map**（用戶視角的 Site Map，Agent 與工程師共用詞彙）；**Custom CLIs**（在 Skill 中提供專用 CLI 驅動，降低 Token 並提升可測性）。
2. **形式驗證 (Formal Verification)**：**TLA+** 對跨裝置通知系統做 Model Checking；**Lean** 證明自研 Virtualization Library 不會 Flickering/Jittering。
3. **UI 屬性測試**：**Bombadil** 對 UI 做 Property-based Testing。
4. **狀態視覺化與 Token 策略**：引用 Cindy 推文，每日 70% Token 用於 Verification；**PSAC (Potato Stack)** 的 **`statechart`** Skill 把用戶視角的狀態機視覺化，搭配影片與截圖快速審查。

### 五、 外層迴圈自動化與成果 (Outer Loop Automation & Impact)

1. 指標：10 月單月 11,000 PR 上 Production、227 名貢獻者、每日約 1 個 Stable、Revert 率 ~0.5%、Electron 效能持續提升。
2. **前提法則**：必須先清理好內層開發迴圈 (Inner Coding Loop)；若內層產出 Slop，自動化只會加速產生昂貴的 Slop。
3. 機制：**Warp** 的 Connectors 與 Routines 觸發 **Cursor Cloud Agents**；每次切 Release 自動對 Build 做 Fuzzing、自動開修復 PR 並 **Auto-merge**。

**總結**：精確的確定性 guardrails、健全的 Organic Architecture 與強大的 Verification 基礎設施，把 Slop 轉成黃金。

## Paths to read

- fankeel 自己的確定性層：`hooks/`（全部，特別是 `hooks/guard.js`、`hooks/gate.js`、`hooks/stop.js`、`hooks/inject.js`）、`lib/guard.js`、`docs/90-agent/reference/enforcement.md`（哪些規則是程式擋、哪些只是 prose）。
- 現有的檢查腳本：`scripts/design-lint.js`、`scripts/gate-check.js`、`scripts/review-check.js`、`scripts/test-audit.js`、`scripts/skills-check.js`、`scripts/docs-check.js`、`scripts/cite-check.js`、`scripts/mutation-sample.js`、`lib/lenses.js`（含 `verify.blast`）。
- stage 怎麼用它們：`skills/fankeel-build/SKILL.md`（每任務 review）、`skills/fankeel-verify/SKILL.md`（reviewer 前做什麼、lens 列表）。
- prose 出口：`agents/fankeel-retro.md`、`skills/fankeel-retro-all/SKILL.md`、`agents/fankeel-implementer.md`（註解規則）。
- profile：`docs/01-guide/profile.md`、`node <plugin>/scripts/task.js profile show`（已知有 `verify.blast`、`sensitive.mode`、`commit.format`、`schema.snapshot` 這類「專案宣告、腳本執行」的先例）。
- 地圖：`.fankeel/map.md`、`docs/README.md`。
- 上面列的所有前次判決與決定紀錄。

## What counts as an answer

- 深度分析：演講每個可借做法一行，標「已有／部分／沒有／已拒」並附 path:line 或判決行號；指出摘要裡哪些說法無法查證（二手摘要），不拿來當 pick 的依據。
- 一個 `pick:`，是一件可以進 design → plan → build 的設計：動哪些檔、新增的 profile key 或檔案格式（若有）、在 fankeel 流程的哪一刻執行、失敗時擋還是報、使用者專案怎麼開始用。
- 一條會失敗的成功條件：現在會失敗、做完會通過的那顆測試或那個可觀察行為。
- `would flip if:` 寫清楚什麼證據會改判。
- 若需要使用者決定（例如「擋」或「只報」、先做 fankeel 自己的下沉還是先做給專案的護欄、要不要拿 Trovara 當第一個試用專案），用 `ask human:` 問，最多三題，每題有一個你假定的選項。使用者明說想討論，可以問。

## Answer shape

照 `fankeel-judge` agent 檔的七個欄位，`ask human:` 最後（不問就寫 `nothing`），然後 `## 白話`（600 字以內，繁體中文，先結論），然後 `## Summary`（長度不限，繁體中文，含演講做法 × fankeel 現況的完整比較表；可用 chartroom fence 畫一張金字塔對照圖）。

## Answer

pick: 候選 A 的改版，只做這一件——「任務交件聯鎖」：專案在 `.fankeel/suite.json` 多宣告一層每任務檢查（lint、型別、邊界測試、自寫的禁用寫法腳本），build 每個任務提交後、派 reviewer 之前由程式跑；紅了不派 reviewer、輸出直接退回 implementer，`ledger.js complete` 沒有該 sha 的綠紀錄就拒絕；同一步數出這次改動新加的「跳過檢查」註解並列到 gate。B、D、E 不做，C 記成後續。
why: 11-13 判決擱下這條的唯一理由是「目前沒有痛點紀錄」（2026-11-13-ai-engineer-summit-2026.md:268），現在有了：Trovara 三次到 verify 才發現 lint／型別沒過而退回 build，一次是 build 報告寫 tsc 過、實際 17 個錯（Trovara docs/90-agent/records/task-20261110T005523/verify.md:3）。
洞在 build 不在 verify：verify 已有「Always run: build, test and lint」（skills/fankeel-verify/SKILL.md:69），build 每任務卻沒有任何一步跑專案的檢查，而 reviewer 被明文告知不報 linter 會抓的、也不報被 `eslint-disable`／`noqa` 關掉的行（agents/fankeel-reviewer.md:69-74）。
兩個先例都在：專案宣告指令是 `.fankeel/suite.json` 的 `{dir, run}`（lib/suite.js:158-164）；程式拒絕完成是 render 的 `disposition: ship`（skills/fankeel-build/SKILL.md:440-448）。profile 沒有任何指令型的鍵，所以不走 11-13 說的 profile 鍵。
B 等於用 regex 重寫一個較差的 linter，而且 guard 出錯就放行；C 是再加一條文字規則，沒有這件就沒有地方跑它提出的檢查；D 大半已有；E 三份決定已拒，演講自己的前提「先清內層」支持先做這件。
演講的核心句有一手來源（會議頁與逐字稿）；數字是講者自述，不當依據。所有抽查的行都與 reader 回報相符。
would flip if: Trovara 的 lint 加型別檢查跑一次要好幾分鐘（沒量）→ 同一層檢查改成 build 收尾跑一次，不是每任務。
使用者要的是「寫的當下就擋」，而且規則是 linter 寫不出來、只能 grep 的那種 → 改做 B（寫入當下的禁用清單）。
unread: 簡報點名的路徑都有 reader 讀過。三處沒讀全：`hooks/` 的 carry、resume、budget、title、relay-cap、wrap-up 幾支 hook 本體 reader 沒開；10-18 pstack 判決的 42 列比較表 reader 回的是節錄不是逐字；網路部分影片沒看、X 貼文打不開（402）。簡報寫的「11-15 away 紀錄」實際檔名是 `docs/03-decisions/2026-11-16-away-stuck.md`。repo 內沒有被追蹤的 CLAUDE.md。
delegated: `hooks/*`、`lib/guard.js`、`.claude-plugin/plugin.json`（sonnet）；`docs/90-agent/reference/enforcement.md`（sonnet）；`scripts/design-lint.js`、`gate-check.js`、`review-check.js`、`test-audit.js`、`skills-check.js`、`docs-check.js`、`cite-check.js`、`mutation-sample.js`、`lib/lenses.js`、`lib/suite.js`、`scripts/suite.js`（sonnet）；`skills/fankeel-build/SKILL.md`、`skills/fankeel-verify/SKILL.md`、`agents/fankeel-reviewer.md`、`agents/fankeel-verifier.md`（sonnet）；`agents/fankeel-retro.md`、`skills/fankeel-retro-all/SKILL.md`、`agents/fankeel-implementer.md`、`skills/fankeel-audit/SKILL.md`、`agents/fankeel-slimmer.md`（sonnet）；`docs/01-guide/profile.md`、`lib/profile.js`、`docs/01-guide/development.md`、`task.js profile show`（sonnet）；`.fankeel/map.md`、`docs/README.md`、`docs/90-agent/todo/`（grep）、`docs/03-decisions/`（grep）、why.js 八個詞（sonnet）；`judgements/2026-11-13-ai-engineer-summit-2026.md`（opus）；`judgements/2026-10-18-cursor-plugins-pstack.md`、`2026-11-02-pstack-video-summary.md`、`todo/verify-3.md`（sonnet）；`judgements/2026-10-28-uncle-bob-measure-not-read.md`、`2026-11-10-state-machines-time-waste.md`、其 rejudge（sonnet）；`judgements/2026-10-29-ci-cd-nightly.md`、`03-decisions/2026-10-19-no-unattended-gate.md`、`2026-11-02-ci-tiers.md`、`2026-11-16-away-stuck.md`（sonnet）；`judgements/2026-10-26-karpathy-skills.md`、`2026-10-29-anthropic-review-practice.md`、`2026-11-08-tester-army-e2e.md`、`2026-11-10-sdlc-lectures-vs-fankeel.md`、`2026-11-10-sdlc-lectures-rejudge.md`（sonnet）；`judgements/2026-11-15-trovara-branch-skill-gaps.md` 加 Trovara 的 checkout `F:\ymlab\SBIR\ProjectWorkspace\Trovara`（架構文件、package.json、eslint 設定、任務紀錄）（opus）；`scripts/flows.js`、`agents/fankeel-render-reviewer.md`、`lib/judgepage.js`、`lib/gatereport.js`（sonnet）；網路（fankeel-researcher，sonnet，寫成 `F:\ymlab\fankeel\.fankeel\build\task-20261115T200411\scratch\97-all-code-is-slop-research.md`）；`lib/chartroom/`（sonnet，編碼並驗證圖）；冷讀（sonnet）。
checklist: 1 hooks 寫入當下擋什麼——answered（對寫入內容零檢查）；2 enforcement 文字與程式各幾條——answered（reader 自己數的 9／12／42，頁面沒寫總數）；3 八支檢查腳本與 lenses——answered（沒有一支檢查使用者專案的程式碼規則）；4 build／verify 的步驟——answered；5 retro、implementer、audit 的文字出口——answered；6 profile 鍵與先例——answered（沒有指令型的鍵，先例是 suite.json）；7 地圖、索引、todo、context——answered（verify-10 是 watch；context.md 原本不存在，已寫入七條）；8 11-13 判決原文——answered；9 pstack 兩份判決——answered（10-18 表為節錄）；10 uncle-bob 與狀態機——answered（statechart 從沒判過）；11 外層迴圈三份紀錄——answered（演講沒有新理由）；12 另外四組判決——answered（這個做法從沒被提過）；13 Trovara 與痛點紀錄——answered（有；Trovara 自己的 todo、判決沒查）；14 驗證產出物——answered（影片、statechart 沒有）；15 網路——answered，部分（一手來源找到，影片沒看；找不到對照實驗）；cold read: 重寫一次
ask human:
  - q: 這次要做的是：專案在自己的 fankeel 設定資料夾裡列出幾條「跑一下就知道對錯」的檢查指令（例如程式碼規則檢查、型別檢查），fankeel 在 build 這一站每個任務寫完時跑。某個任務沒過時，fankeel 要怎麼辦？
    option: 只列出來，不擋 → 任務照樣算完成；沒過的檢查列在 build 這一站結束、請你核准的那個畫面上，由你決定要不要退回
      pro: 任務不會卡住不動，每一站都照常走到請你核准的那一題。
      con: 你會像 Trovara 在 11 月 10 日那個任務一樣（build 報告寫型別檢查過了，下一站驗收才發現 17 個型別錯誤），整個任務退回重做一輪。
    option: 沒過就不算完成，把錯誤訊息直接退回給寫程式的那個 agent 修 (assumed)
      pro: 你在 build 結束時看到的每個任務，都已經通過你專案自己列的檢查，不會再有「報告說過了、實際沒過」。
      con: 退回去修一次算一輪；連修五輪還是沒過時，這個任務會停下來等你決定，你不在電腦前它就卡在那裡。
    reason: 這是你要多嚴的取捨：寧可卡住等人，還是先放行晚點再看。紀錄只看得出兩種各有代價，看不出你比較能接受哪一種。
  - q: 做完之後，第一個拿來試的專案要用哪一個？（Trovara 的紀錄裡有三次，是到驗收那一站才發現程式碼規則或型別檢查沒過，退回重做。）
    option: fankeel 自己 → 第一份檢查清單改成列 fankeel 自己的檢查腳本（技能檔裡提到的指令存不存在、文件裡的路徑有沒有壞），做完的證明改成「fankeel 自己的一個任務被這個機制擋下一次」
      pro: 你不用動 Trovara，一切在 fankeel 自己的資料夾裡完成，壞了也只影響 fankeel。
      con: Trovara 在你另外幫它列檢查清單之前不會有任何改變，那三次的情況還會再發生。
    option: Trovara (assumed)
      pro: 你會直接看到 Trovara 那三次的情況，改成在 build 這一站就被攔下。
      con: 要在 Trovara 的 fankeel 設定資料夾多放一份檔案，列出它前端和後端各自的檢查指令；Trovara 的每個任務會多花跑這些檢查的時間。
    option: 兩個一起 → 兩邊各列一份檢查清單，做完的證明要兩邊各擋下一次
      pro: 你一次確認它對「fankeel 自己的規則」和「你專案的規則」都有用。
      con: 這個任務會變大，要多等一段時間才做完，而且任何一邊出問題都會拖住另一邊。
    reason: 要不要讓一個還在試的功能去動 Trovara，是你對那個專案的安排，檔案裡查不到。
  - q: 如果上一題的檢查會擋人，agent 最省事的過關方法是在程式碼裡加一行「這一行不要檢查」的註解（例如 eslint-disable、@ts-ignore、# noqa，意思都是叫檢查工具跳過這一行）。這次改動新加了這種註解時，fankeel 要怎麼處理？
    option: 一律擋下 → 只要這次改動新加了任何一行這種註解，任務就不算完成，要等你在 build 的核准畫面上逐一同意才放行
      pro: 你可以確定沒有任何檢查是被 agent 自己關掉的。
      con: 真的有正當理由要跳過的那幾行，每一次都會停下來等你同意。
    option: 列在 build 的核准畫面上，由你看 (assumed)
      pro: build 結束時你會看到一行「這次新加了 N 處跳過檢查」，每處附檔名和行號，幾秒鐘就能掃完。
      con: 你沒有仔細看那一行的話，被關掉的檢查就會跟著合併進去。
    option: 不處理，維持現狀 → 這次的設計拿掉這一項
      pro: 這個任務比較小，比較快做完。
      con: 你不會知道 agent 關掉了哪些檢查：fankeel 裡負責讀程式碼改動的審查 agent，現在的規則是「已被這種註解關掉的行不用回報」。
    reason: 這是你想自己看、還是交給程式一律擋的偏好。紀錄裡只查得到演講主張幾乎全禁註解、fankeel 在 11 月 13 日的判決拒絕全禁，查不到你對「跳過檢查」這一種註解的立場。

## 白話

結論：只做一件。讓專案自己列出「跑一下就知道對錯」的檢查指令，fankeel 在 build 每個任務寫完時跑；沒過就不算完成，直接退回去修，不派審查員、也不聽解釋。
好比工廠的防呆治具：零件裝反了就是放不進去，不必等品管看到再爭論。現在 fankeel 像是出貨前才量尺寸，而且審查員被交代「檢查工具會抓的不用報」，可是 build 這一站沒有人跑檢查工具。
Trovara 已經付過三次代價：最明顯的一次，build 報告寫型別檢查過了，驗收才發現 17 個錯誤，整個退回重做。那個專案自己也寫過「註解攔不住第三次」，把規則改成一支會跑的程式，正是演講的主張。
演講其他做法：驗證地圖、截圖審查、突變測試 fankeel 已有；形式驗證、全禁註解、自動合併以前判過不做，這場演講沒給新理由。演講的數字是講者自述，不當依據。
想跟你討論三件事：沒過要擋還是只報、先拿 Trovara 還是 fankeel 自己試、agent 新加的「跳過檢查」註解怎麼處理。

## Summary

專案根目錄是 `F:\ymlab\fankeel`，以下相對路徑都從這裡算；樹在 `baa4af6a7`。

```chartroom
{"chartroom":1,"title":"倒金字塔：演講 × fankeel 現況","root":"main"}
{"view":"main","title":"倒金字塔：演講 × fankeel 現況","dir":"LR"}
{"node":"h1","in":"main","label":"層","shape":"text","weight":"bold","lane":"0","to":["h2"]}
{"node":"h2","in":"main","label":"演講的做法","shape":"text","weight":"bold","lane":"0","to":["h3"]}
{"node":"h3","in":"main","label":"fankeel 現況","shape":"text","weight":"bold","lane":"0","to":["h4"]}
{"node":"h4","in":"main","label":"判定","shape":"text","weight":"bold","lane":"0"}
{"node":"a1","in":"main","label":"第一層 程式庫本身","lane":"1","to":["a2"]}
{"node":"a2","in":"main","label":"自研框架、目錄分開 main 與 renderer","lane":"1","to":["a3"]}
{"node":"a3","in":"main","label":"專案自己的事；audit 有三個刪減鏡頭","lane":"1","to":["a4"]}
{"node":"a4","in":"main","label":"部分","lane":"1"}
{"node":"b1","in":"main","label":"第二層 確定性檢查","fill":"#fde68a","lane":"2","to":["b2"]}
{"node":"b2","in":"main","label":"禁用難用的 API、import 邊界 lint","fill":"#fde68a","lane":"2","to":["b3"]}
{"node":"b3","in":"main","label":"自己的流程有 hook 擋；專案的檢查 build 不跑","fill":"#fde68a","lane":"2","to":["b4"]}
{"node":"b4","in":"main","label":"缺口，本次要做","fill":"#fde68a","lane":"2"}
{"node":"c1","in":"main","label":"第三層 驗證","lane":"3","to":["c2"]}
{"node":"c2","in":"main","label":"功能地圖、專用 CLI、形式驗證、屬性測試、statechart","lane":"3","to":["c3"]}
{"node":"c3","in":"main","label":"驗證地圖、render CLI、截圖、突變殺率已有；形式驗證已拒","lane":"3","to":["c4"]}
{"node":"c4","in":"main","label":"大半已有","lane":"3"}
{"node":"d1","in":"main","label":"第四層 文字規則","lane":"4","to":["d2"]}
{"node":"d2","in":"main","label":"最後才寫進 AGENTS.md","lane":"4","to":["d3"]}
{"node":"d3","in":"main","label":"63 條階段規則有 42 條只有文字；retro 只出文字修改","lane":"4","to":["d4"]}
{"node":"d4","in":"main","label":"後續","lane":"4"}
{"node":"e1","in":"main","label":"外層迴圈","lane":"5","to":["e2"]}
{"node":"e2","in":"main","label":"切版自動 fuzz、自動合併","lane":"5","to":["e3"]}
{"node":"e3","in":"main","label":"三份決定已拒絕無人值守","lane":"5","to":["e4"]}
{"node":"e4","in":"main","label":"維持拒絕","lane":"5"}
```

這張圖由 reader 用 `lib/chartroom/core` 的 parse 與 `lib/board.js` 的 renderBoard、checkBoard 跑過，回 `{"ok":true,"problems":[]}`；格式沒有表格種類，所以每列是一條泳道、四個節點用箭頭串起來，版面沒有人眼看過。

### 0. 抽查

每個 reader 我各開了一段，全部相符：

- `hooks/guard.js:250-258`：Write／Edit 分支只算 `brainWriteReason` 與 `handoffWriteReason` 再 `refuse(reason)`，沒有任何對寫入內容的檢查。
- `docs/90-agent/reference/enforcement.md:13-18`：「enforced by」是不管模型記不記得都會擋；「checked by」是「Nothing makes it run but the rule naming it」。
- `lib/suite.js:158-164`：`.fankeel/suite.json` 是「the project's own declaration of which directory runs which command」，`TIERS = ['daily', 'nightly']`。
- `skills/fankeel-verify/SKILL.md:69-77`：「Always run: build, test and lint」，用名稱慣例找（package.json script 或 Makefile target）。
- `skills/fankeel-build/SKILL.md:418`、`:440-448`：派 reviewer 前跑 `lenses.js`；render 的 `disposition: ship` 是 `ledger.js complete` 的拒絕條件。
- `agents/fankeel-retro.md:52-56`：需要程式的候選「is not a hunk; it is one `backlog:` line」。
- `docs/01-guide/development.md:39-47`：suite.json 的格式與「停在第一個紅」。
- `docs/90-agent/todo/verify-10.md:1-16`：state watch；`:16`「目前沒有痛點紀錄…出現第一次就轉 ready」。
- `2026-11-13-ai-engineer-summit-2026.md:204-207`、`:268`：逐字相符。
- `2026-11-02-pstack-video-summary.md:141`、`:165`：數字查不到不當依據；「the ordering (mechanical before prose) in retro is unverified」。
- `2026-10-28-uncle-bob-measure-not-read.md:124`：零依賴硬規矩。
- `03-decisions/2026-10-19-no-unattended-gate.md:16`、`:22`、`:31`。
- `2026-10-29-anthropic-review-practice.md:89`、`:99-101`。
- Trovara `docs/90-agent/records/task-20261110T005523/verify.md:3` 與 `frontend/scripts/check-color-tokens.mjs:23`。
- `lib/gatereport.js:261`。
- 研究檔第 11、12 列（會議頁與逐字稿）與 researcher 回報一致；網頁本身我無法自己開。

一處 reader 說「找不到」但其實在：Trovara 那位 reader 用英文 "no pain record" 搜，回報找不到 11-13 判決的那句；原句是中文「目前沒有痛點紀錄」，在 `:268`，我開過。

### 1. 這場演講能查證到哪裡

一手來源找到了：會議頁 `ai.engineer/code/2026/talks/lauren-tan`（AI Engineer CODE 2026，2026-11-11，講者頭銜 Principal Engineer, SpaceXSI）與會議提供的逐字稿。逐字稿是機器辨識，researcher 的抓取工具回的是摘要不是原文，影片沒看。

- 一手來源有的：「inverse pyramid of investment」；「make that a deterministic check instead of adding another line to your rules or your agents.md… far more reproducible when it's in code」；Dune 與禁 `useEffect`；`electron/main` 與 `electron/renderer` 加 lint；agent 用註解替 quick fix 辯護、註解大多被禁；命令式 timer（setTimeout、requestAnimationFrame、requestIdleCallback）；Feature Map、skill 裡的 CLI、TLA+、Lean、Bombadil、statechart skill；11,000 PR、227 人、約 0.5% revert、70% token；connectors 與 routines 啟動 cursor cloud agents；每次 release fuzz 後自動開修復 PR 並 auto-merge。
- 對不上或只在二手的：「四層」的切法只在二手摘要，一手文字把架構、lint、型別、測試併成一個確定性底層；「Dependency Graph Analyzer」只在二手；`setInterval` 沒出現；「Warp」沒出現；個人 3,000 PR 只有一句辨識錯亂的話；摘要裡的「Graphbot」是辨識錯字，另一場逐字稿寫 Grokbot；「PSAC」是 pstack，「Pros」是 prose。「每日 3 個 PR 變 300 個」沒查到。
- 數字即使在一手來源，也是講者自述；一份二手摘要指出 11,000 含自動產生的修復 PR。沿用 11-02 判決的做法，不拿來當依據。
- pstack 實際出貨的是文字技能：statechart（檢查 TLA+ 模型並畫 Mermaid）、create-／maintain-verification-skill、create-／maintain-formal-verification-skill、no-comments、type-system-discipline、correct、unslop，以及原則 encode-lessons-in-structure。沒有 lint 規則，也沒有 hook（10-18 判決 `:130`「沒有 hooks、沒有會 spawn 的腳本」）。演講講的確定性層在他公司的 repo 裡，不在 pstack。fankeel 能借的是「什麼時候跑、誰不准放行」，不是 pstack 的檔案。

### 2. 演講的做法 × fankeel 現況

| # | 做法（動詞） | 演講怎麼做 | fankeel 現況 | 狀態 |
|---|---|---|---|---|
| 1a | 把規則做成會跑的檢查，不多寫一行文字：fankeel 自己的規則 | 倒金字塔 | 原則已有：`03-decisions/2026-09-05-anchor-tiers-design.md:19-21`「A rule takes the first tier that can hold it」，script 是第一層；`enforcement.md:13-18` 每條規則要寫明誰強制，`tests/enforcement.test.js` 缺列就紅。63 條裡 9 條程式擋、12 條程式只報、42 條只有文字（reader 數的），其中 reader 推斷 23 條可機械判定 | 部分：原則在，還沒下沉完 |
| 1b | 同上：使用者專案的規則 | 同上 | `2026-11-13…:205`「fankeel 不檢查使用者專案的程式碼規則」；八支檢查腳本沒有一支看專案的程式碼規則 | 沒有 → pick |
| 2 | 寫的當下就拒絕難用對的 API | 禁 `useEffect`、禁命令式 timer | `hooks/guard.js:250-258` 只看路徑、階段、agent；沒有 PostToolUse 跑檢查 | 沒有；11-13 判給專案 linter，`todo/verify-10` watch |
| 3 | 用目錄加 import 邊界檢查傳達架構 | `electron/main`、`electron/renderer` 加 lint | 沒有執行者。Trovara 前端有文字邊界規則（`docs/agent/architecture/frontend-architecture.md:227`、`:350`、`:352`），eslint 設定沒有任何限制 import 的規則；後端已用 `backend/tests/test_module_boundaries.py` 守 | 沒有 → pick 讓這種檢查每任務跑 |
| 4 | 不讓 agent 用註解替權宜做法辯護 | 幾乎全禁註解 | 全禁已拒：`2026-11-13…:206`「全禁與本 repo『註解寫為什麼』的慣例相反」。implementer 的註解規則（`agents/fankeel-implementer.md:82-84`）與 reviewer 的 Comment lens 都是模型判。新看到的洞：`agents/fankeel-reviewer.md:72-74` 明文不報被 `eslint-disable`、`noqa` 關掉的行 | 已拒（全禁）；pick 內含「數出新加的跳過檢查註解」 |
| 5 | 讓下一個 agent 只抄得到好樣子 | 花園、除草 | 部分：收尾清掉自己造成的孤兒（karpathy 判決 `:98` 引 `lib/stages.js:312`）、audit 三個刪減鏡頭（`skills/fankeel-audit/SKILL.md:243`）、`scripts/test-audit.js`。沒有「會被後來 agent 抄走的反模式」鏡頭 | 部分；不在這次，沒有痛點紀錄 |
| 6 | 合併前證明：審查驗證產出物，不讀 diff | 影片、截圖、圖、形式驗證結果 | gate 頁是解析過的報告不是 diff（`lib/gatereport.js:3-8`）；mockup 截圖（`:261`）；render 矩陣與 walkthrough（`agents/fankeel-render-reviewer.md:88`）；證據格是指令原始輸出（`skills/fankeel-verify/SKILL.md:63-67`）；突變殺率（`:58`）。影片沒有；verify 的 gate 頁不放截圖 | 已有（缺影片） |
| 7 | 用專用 CLI 驅動執行期驗證 | CDP、custom CLI | render reviewer 只准用 `node scripts/render.js`（`agents/fankeel-render-reviewer.md:19`）；`--act` 步驟加 `expect`（`todo/test-23` done 2026-11-10） | 已有 |
| 8 | 人與 agent 共用的功能地圖 | Feature Map | `todo/verify-3` done 2026-10-19；`.fankeel/verify/` 每功能一檔，`verify-map.js --range`（`skills/fankeel-verify/SKILL.md:184-200`） | 已有（誰寫這些檔 reader 沒確認） |
| 9 | 形式驗證 | TLA+、Lean | 10-18 表 #11「專案特定，不進外掛」（`:181`）；`2026-11-13…:207`「形式化證明不借」、`:228`、`:264` | 已拒 |
| 10 | UI 屬性測試、fuzz | Bombadil | `2026-11-13…:232`「留給鄰座」；fankeel 內 grep 無 | 沒判過；專案有這種測試可自己列進檢查層或 nightly |
| 11 | 把使用者視角的狀態機畫給人看 | statechart skill | 沒有，也沒判過：11-10 兩份判的是「找隱性狀態機」的 audit 鏡頭（`2026-11-10-state-machines-time-waste.md:101` 不收）；三份判決裡 statechart 0 命中。`scripts/flows.js:4` 畫的是 fankeel 自己的流程 | 沒有；不在這次 |
| 12 | 把人的每次糾正變成可重跑的檢查 | pstack 的 correct、encode-lessons-in-structure | `2026-11-02…:165` 當時記為「順序未查證」。這次查了：retro 的修改只能是 skills 或 CLAUDE.md 的文字，需要程式的只寫一行可有可無的 `backlog:`（`agents/fankeel-retro.md:52-56`；`skills/fankeel-retro-all/SKILL.md:49-50`）；`2026-10-29-anthropic…:89`「沒有自動把重複發現變成 lint 的路」 | 部分 → 候選 C，後續 |
| 13 | 外層迴圈自動化 | 切版 fuzz、自動開 PR、auto-merge、排程器啟動雲端 agent | `2026-10-29-ci-cd-nightly.md:98`「add nothing」；`2026-10-19-no-unattended-gate.md:16`、`:22`；`2026-11-02-ci-tiers.md:15`；`2026-11-16-away-stuck.md:26`、`:33` | 已拒，維持 |
| 14 | 先清內層迴圈再自動化 | 前提法則 | 前判沒考慮過這條 | 支持先做 pick，不翻 13 |
| 15 | 七成 token 花在驗證 | 引述 | 無對應 | 講者引述，不當依據 |

### 3. 兩個層次

(a) fankeel 自己的規則。原則早就有了，而且比演講說得更硬：九月的 anchor-tiers 決定把「script 能擋的先給 script」寫成第一層，enforcement 表逼每條規則說明誰在強制。沒做完的是執行：42 條只有文字，reader 自己推斷其中 23 條可以機械判定（階段狀態、紀錄、長度、有沒有讀過某檔）。那是一串小項目，不是一件設計；每站注入也已貼著 2400 字上限（`2026-09-05-anchor-tiers-design.md:13-15`），所以下沉只能往 script 走。

(b) 給使用者專案的能力。這裡才是空的。verify 有「Always run」那一步，但它只認名字叫 build、test、lint 的 script，是 session 讀文字後自己去跑；build 每個任務只有 implementer 跑自己的測試、reviewer 讀 diff。reviewer 的規則假設 linter 在別處跑，於是「linter 會抓的」在 build 沒有任何人抓。

Trovara 的紀錄（都在 `F:\ymlab\SBIR\ProjectWorkspace\Trovara`）：

- `docs/90-agent/records/task-20261110T005523/verify.md:3`：build 報告說 tsc 過，實際 17 個型別錯誤，退回 build。
- `task-20261108T182406/verify.md:29`：「lint 乾淨」不成立（react-refresh 規則），多一輪 build-2、verify-2。
- `task-20261101T081750/verify.md:30`：對手審查擊倒「ruff 沒有新增違規」。
- `task-20261103T133407/build.md:15`：suite.js 找不到測試指令（前後端分兩個資料夾）。
- `frontend/scripts/check-color-tokens.mjs:11-24`：同一個坑踩三次，前兩次都留了註解，第三次後改成一支會跑的檢查，檔頭寫「註解攔不住第三次」。這是專案自己走完了演講的那條路，而 fankeel 不會幫它跑這支檢查（script 名是 `check:tokens`，不在 verify 認的三個名字裡）。

Trovara 沒有 CLAUDE.md，規則在 `docs/agent/architecture/*.md`；reader 抽 15 條，自己分類為 10 條 grep 可判、2 條要 linter 或型別、3 條要判斷。

### 4. 五個候選

- A，取，但改三處。(1) 時機從「verify 派 reviewer 前」提前到「build 每任務、派 reviewer 前」：verify 那一步已經存在（`todo/verify-1` done 2026-09-29），11-13 判決與 verify-10 把它寫成缺的，與現況不符；痛的是 verify 退回 build 的那一輪。(2) 宣告放 `.fankeel/suite.json`，不放 profile：profile 46 個鍵沒有一個是指令，suite.json 已有 `{dir, run}`、壞檔拒絕、進版控、分資料夾。(3) 紅了由程式拒絕，不是「把輸出列進 brief」：verify 現在紅了是問人，build 沒有任何檢查型的拒絕，唯一的程式拒絕是 render。
- B，不取。guard.js 今天對寫入內容零檢查，要新增的是一個 regex 等級的 linter；Edit 的 `new_string` 只是片段，import 邊界要看整檔與路徑。guard 出錯一律放行（reader 引 `hooks/guard.js:379`，我沒開這一行），timeout 5 秒。researcher 查的四家工具，每次編輯後的槽多半只報不擋，能逼模型重來的是收尾的槽。Trovara 的邊界規則用 ESLint 的限制 import 規則就能寫，寫好後由 pick 每任務跑。
- C，後續。它是文字層的流程改動；retro 今天把需要程式的教訓放進可有可無的 backlog 行。沒有 pick，retro 提出「加一條檢查」也沒有地方跑。pick 落地後值得開一張 todo：retro 的 backlog 行改成必答「能不能做成一條每任務檢查」。
- D，判為已有。缺影片與 statechart；statechart 建立在已拒的形式驗證上，沒有痛點紀錄，是下一個值得另開判決的題目。
- E，維持拒絕。四個理由（先清內層、切版 fuzz、低 revert 率、外部排程器）沒有一個回答得了 `no-unattended-gate.md:22`「代答等於讓下一站建立在沒人看過的報告上」；away-stuck 紀錄的 17 個交棒 session 停了 20 次，內層還沒乾淨。

### 5. 從別的領域借的做法

- 鐵路號誌的聯鎖：道岔沒扳到位，號誌開不了綠燈；不是提醒司機檢查，是做不到。借來的做法是把「記得跑 lint」這條清單換成「沒有綠紀錄，complete 不成立」。這是 pick 的核心。
- 製造業的檢查分級（新鄉重夫）：出貨前挑不良，不如下一站檢查，不如自己檢查，不如源頭防呆。fankeel 對專案規則今天只有前兩種（reviewer 讀、verify 跑）。pick 加第三種（implementer 交件前自己跑）與站內聯鎖。B 是第四種，級別最高但只做得到 grep。
- 建築分段查驗：封板前先驗配筋。借來的是「每任務驗」，不是 build 收尾或 verify 才驗。

### 6. pick 的形狀

層的名字暫定 `task`。不叫 guard：profile 已有 `guard` 鍵，`hooks/guard.js` 是另一回事。

檔案格式：`.fankeel/suite.json` 加第三層，與 daily、nightly 同形。Trovara 的第一份大致如下（示意；後端指令以它的 README:159-161 為準）：

```json
{ "task": [
  { "dir": "frontend", "run": "npm run typecheck" },
  { "dir": "frontend", "run": "npm run lint" },
  { "dir": "frontend", "run": "npm run check:tokens" },
  { "dir": "backend", "run": "uv run --extra dev ruff check src" }
] }
```

誰在什麼時候跑：

1. build 每個任務：parent 提交 implementer 的成果後、跑 `lenses.js <BASE>..<sha>` 的同一步（`skills/fankeel-build/SKILL.md:418`）、派 reviewer 之前，由 session 跑 `suite.js` 的新旗標加 `--range`。只跑 `dir` 底下有檔案被這個 range 改到的項目；每一項都跑完，不像 daily 停在第一個紅；寫一筆以 sha 為鍵的紀錄。
2. 紅：不派 reviewer。紅的那幾項的輸出尾段就是退回 implementer 的修正內容，算進既有的五輪上限。
3. `ledger.js complete`：專案宣告了這一層時，沒有該 sha 的綠紀錄就拒絕，與 render 的拒絕同一種（`lib/ledger.js:118-124`）。規則放在 script 層，不加注入句。
4. implementer 的 brief 尾端列出這幾條指令，要它交件前自己先跑。
5. verify 的「Always run」在專案有宣告時改讀這一層，名稱慣例留給沒宣告的專案。
6. 同一步用固定清單對 diff 新增行數出新加的跳過檢查註解，照 `lib/lenses.js:34-35` 既有的做法印成一段，進 reviewer 的 brief 與 build 的 gate；`agents/fankeel-reviewer.md:72-74` 的「不報」加一個例外。

擋或報：假定擋（問題一）。兩個邊界要在 design 定：起點就紅的項目只報不擋（build 開始時跑一次當基準）；五輪仍紅時任務不標完成，成為 gate 上的一題，不由模型寫 ruling 放行。

專案怎麼開始用：放一份有 `task` 層的 `.fankeel/suite.json`。沒宣告的專案行為不變。init scout 之後可以從 package.json 草擬，不是這次必要。

會動到的檔：`lib/suite.js`、`scripts/suite.js`、`lib/ledger.js`、`scripts/ledger.js`、`lib/lenses.js`、`scripts/lenses.js`、`skills/fankeel-build/SKILL.md`、`skills/fankeel-verify/SKILL.md`、`agents/fankeel-implementer.md`、`agents/fankeel-reviewer.md`、`docs/01-guide/development.md`、`docs/90-agent/reference/enforcement.md`、新測試、`docs/90-agent/todo/verify-10.md`（watch 轉入這個任務）。

會失敗的成功條件：

- 測試：暫存 repo 放 `{"task":[{"dir":".","run":"node -e \"process.exit(1)\""}]}` 與一個改了檔的 range，`ledger.js --plan <file> --range <BASE>..<sha> complete 1 "x"` 要非零結束並印出那一項。今天會成功結束：`TIERS` 只有 daily 與 nightly（`lib/suite.js:164`），ledger 不看任何檢查紀錄。把指令換成 `process.exit(0)` 並先跑過檢查後，complete 要成功。
- 可觀察行為：在 Trovara 重現 11-10 的情況，一個讓 `tsc -b` 出錯的任務在 build 就標不了完成；今天它到 verify 才被發現。

### 7. 與前次判決的關係

- verify-10 的 watch 條件有兩種寫法。`:8` 的字面是「漏過 reviewer、到 land 後才被發現而重做」，嚴格說沒發生：Trovara 三次都在 verify 被攔下。`:16` 是「沒有一次因專案規則漏網而重做的事故，出現第一次就轉 ready」，這個發生了三次。我取 `:16` 的讀法。另外那三次是標準的 lint 與型別規則，不是「專案自訂的禁用寫法」；Trovara 的自訂邊界規則還只是文字，我沒找到它被違反的紀錄。
- `2026-10-29-anthropic…:101` 拒絕「Prettier via hooks，是專案的事」與 `2026-10-28-uncle-bob…:124` 的零依賴都不衝突：fankeel 不帶任何 linter 或規則，只跑專案宣告的指令。
- sdlc 判決 `:487` 當時的答案是「分層規則寫在專案 CLAUDE.md 就會經 plan 流進每個 task」。不推翻，只補上：專案若已把規則做成檢查，fankeel 會跑。
- `2026-11-13…:268` 自己標了這是「交給外部工具」型的判定，依長期方向特別提出。這次把「跑與擋」收進 fankeel，linter 本身仍是專案的。

### 8. 別家怎麼做（researcher）

| 工具 | 怎麼宣告 | 什麼時候跑 | 失敗時 |
|---|---|---|---|
| aider | `--lint-cmd`、`--test-cmd` | 每次編輯後（預設開） | 非零結束，自動嘗試修 |
| Claude Code hooks | settings | PostToolUse 每次編輯；Stop | 編輯後只報；Stop 可擋住收尾 |
| Cursor hooks | `.cursor/hooks.json` | afterFileEdit；stop | 編輯後無決定權；stop 可追加一輪，上限 5 |
| Codex CLI | hooks.json | PostToolUse；Stop | 只有事前可拒；Stop 強制再一輪 |
| Factory（部落格） | 由 AGENTS.md 轉成 ESLint 規則 | 存檔、commit 前、CI、agent | lint 綠才能合併；新規則先警告後升級 |

證據強度：一篇單一作者的預印本說可執行檢查的遵守率 88.3%，只靠提示 67.0%；找不到「每次編輯 lint」對「文字規則」的對照實驗。已知的失敗模式都是同一種：agent 整檔加 `eslint-disable` 或改 lint 設定。這是 pick 內含「數出新加的跳過檢查註解」的理由，也是第三題要問的。

### 9. 沒查到、沒做的

- Trovara 的 lint 與型別檢查跑一次多久，沒量。
- Trovara 自己的 todo、判決、決定紀錄沒查。
- 每任務檢查要不要沿用 suite「一次只跑一個」的鎖，沒查。
- `skills/fankeel-build/SKILL.md:279`（parent 提交）與 `:486`（五輪上限）是 reader 回報，我沒開；五輪上限另有 `2026-10-29-anthropic…:88` 佐證。
- context.md 原本不存在；我用 `context.js add` 寫入七條，在 `F:\ymlab\fankeel\.fankeel\build\task-20261115T200411\context.md`。

## 人類的回答

answered: 2026-11-15T20:36:28.747Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 這次要做的是：專案在自己的 fankeel 設定資料夾裡列出幾條「跑一下就知道對錯」的檢查指令（例如程式碼規則檢查、型別檢查），fankeel 在 build 這一站每個任務寫完時跑。某個任務沒過時，fankeel 要怎麼辦？ | 沒過就不算完成，把錯誤訊息直接退回給寫程式的那個 agent 修 | 你建議怎麼做 我希望 就是按照需求做到好 | 分支外 |
| 做完之後，第一個拿來試的專案要用哪一個？（Trovara 的紀錄裡有三次，是到驗收那一站才發現程式碼規則或型別檢查沒過，退回重做。） | Trovara | Trovara | 照 pick: |
| 如果上一題的檢查會擋人，agent 最省事的過關方法是在程式碼裡加一行「這一行不要檢查」的註解（例如 eslint-disable、@ts-ignore、# noqa，意思都是叫檢查工具跳過這一行）。這次改動新加了這種註解時，fankeel 要怎麼處理？ | 列在 build 的核准畫面上，由你看 | 你推薦怎麼做 | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-15T20:37:43.172Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 我那個結論是影片的 這裡 https://youtu.be/O_zcc6Xl12g?si=CcDz3Ht-PmUhW9bg
decision: 重問 — 寫第二份 brief

