---
judged: 2026-11-10T02:46:22.716Z
model: fable 5.2
agent: fankeel-judge
task: "整理兩份 AI 輔助軟體工程 PDF 並與 fankeel 比較"
session: d206b0e7-cee3-478a-bb0b-e3b5e68bde80
stage: survey
human: yes
---

# 72 — 兩場「AI 輔助軟體工程／SDLC」講座：重點全整理，與 fankeel 比較，該借什麼、不要什麼

## Question

# 72 — 兩場「AI 輔助軟體工程／SDLC」講座：重點全整理，與 fankeel 比較，該借什麼、不要什麼

html: yes

## Question

使用者原話：「整理一下這兩份的重點 不要缺漏 然後和我們 FANKEEL 比較看看 看看有沒有哪裡可以參考 那些不要」

兩份都是 2026-11-09 同一位講者（或同一系列）的講座錄音整理（evenrealities 自動摘要 + 逐段詳情，AI 生成，可能有錯字與 OCR 斷字）：

- A：〈AI 辅助软体工程与系统架构开发经验分享〉71 頁 — 跨 Session 接續、OWASP 安全稽核 Loop（20 包 Skill、Opus 5 派工、Hook 觸發、3 次未過指派 Revisor）、ESP32 + 毫米波雷達 + LINE LIFF IoT、Hermes 自理平台（Docker、SQL Server 2025）、ERP 上線前 Playwright E2E 抽樣 10–20 組交 Agent 驗證…
- B：〈AI輔助軟體開發生命週期與架構設計教學〉178 頁 — SDLC + Scrum、規格 Delta 累積、OpenSpec vs SuperPulse（TDD）、CLAUDE.md 限 200–300 行、骨幹先於功能、SoC／MVC 分層（Controller/Service/Repository）、前端離線打包禁 CDN、Android→iOS 用 Multi-Agent Fork-Join、OpenSpec Proposal 產四份規格文件含任務包…

問題分兩半，兩半都要答：

1. **重點整理，不要缺漏**：把兩份每一個主題段落（A 與 B 各自的「重點」與「詳情」所有小節，含問答）都列出，一個主題一行以上，帶頁碼。合併重複，但不能丟主題。
2. **與 fankeel 比較**：fankeel 是這個 repo 本身——Claude Code plugin，任務路線 survey→design→plan→build→verify→audit→land、站 agent（fankeel-brain）、判官、reader、reviewer、verifier、mutator、render-reviewer、gate、ledger、監控站、TODO、retro、CLAUDE.md 瘦身（slimmer / input-check）、guard。逐項判定講座裡每個做法：**已有**（指出 fankeel 的 path:line）、**值得借**（改哪個檔、改成什麼、怎麼驗證有效）、**不要**（理由，含每輪注入成本，或與 fankeel 既有決策衝突）。

## Options

每個講座做法是一個候選；判官挑出最值得先借的一個當 `pick:`，其餘排序。初步候選（判官可增刪，必須涵蓋兩份裡所有可比較的做法）：

- A. 規格 Delta 累積（每次變動留規格並合併差異，成為系統規範記憶）vs fankeel 的 design/plan 頁封存到 docs/99-archive、decisions 頁、map。
- B. OpenSpec Proposal → 四份規格文件 + 任務包 vs fankeel design→plan 的 `## Task N:`。
- C. SuperPulse（TDD 全面品管）vs fankeel build 的 test-first implementer、verify 的 mutator。
- D. CLAUDE.md 200–300 行上限 vs fankeel 的 slimmer / input-check.js。
- E. 骨幹先於功能、SoC／MVC 分層「憲法規則」vs fankeel 的 plan constraints「從專案產生而非記憶」、design 對 project map 的檢查。
- F. 前端離線打包禁 CDN（供應鏈安全）vs fankeel verify 的 security lens / design rules。
- G. OWASP 20 包安全 Skill + Hook 觸發稽核 + 3 次未過升級 Revisor vs fankeel 的 security lens、verify bounce、fixer。
- H. Multi-Agent Fork-Join（跨平台轉版）vs fankeel 的 dispatch.inflight、build 並行、worktree。
- I. 跨 Session 接續靠 Task 勾選狀態而非 Memory vs fankeel 的 ledger.js、registry、compact 後 resume。
- J. 任務不按 WBS FS 循序、依部署／測試需求跳躍返回 vs fankeel 的 route 與 `task.js route`。
- K. ERP 上線：Playwright 編排 E2E 與測試資料，抽樣 10–20 組交 Agent 批量驗證 vs fankeel 的 render-reviewer、render.json、E2E 判決（見過去 tester-army-e2e）。
- L. Hermes 式平台（數百 Web API、Docker、免原生 UI）、IoT、LINE LIFF——多半是講者自己的產品，判斷有沒有可借的「做法」而非「產品」。
- M. 都不借——fankeel 已涵蓋。

對這個開放題：先把各做法的名詞換成動詞（例如「規格 Delta」→「讓下一次變動讀得到上一次為何這樣決定」），再從軟體以外的領域補一兩個做同一動作的實務（指名借的是哪個實務，例如法規修訂的 redline 合併、航空的 checklist 升級鏈），借做法，不是角色扮演。最後仍收斂到一個 `pick:`。

## Background

- 兩份的全文已抽成純文字（pypdf，每頁以 `===== page N =====` 分隔）：
  - A：`C:\Users\user\AppData\Local\Temp\pdfx\a-experience.txt`（66 KB，71 頁）
  - B：`C:\Users\user\AppData\Local\Temp\pdfx\b-lifecycle.txt`（155 KB，178 頁）
  - 原檔：`C:\Users\user\Desktop\AI 辅助软体工程与系统架构开发经验分享_full_record.pdf`、`C:\Users\user\Desktop\AI輔助軟體開發生命週期與架構設計教學_full_record.pdf`（Read 讀 PDF 需要 poppler，這台沒有；用上面的 txt）。
  - 每份前幾頁是「概覽／重點」，之後「詳情」逐小節帶時間戳，後半可能是逐字稿。讀到檔尾，不要只讀摘要頁——使用者要「不要缺漏」。B 較長，可分段派多個 reader（例如每 40 頁一個）。
- fankeel 的長期方向：長成一整套工具（不要輕易說「交給外部工具」）。每多一條每輪注入的規則都有成本。

## Paths to read

- 兩份 txt（上面），全文。
- fankeel：`skills/*/SKILL.md`（尤其 fankeel、fankeel-design、fankeel-plan、fankeel-build、fankeel-verify、fankeel-audit、fankeel-land、fankeel-init）、`agents/*.md`、`lib/stages.js`、`hooks/guard.js`、`scripts/ledger.js`、`scripts/input-check.js`、`skills/fankeel-design/rules/`、`docs/90-agent/reference/subagents.md`、`docs/README.md`。
- 過去的借鏡判決 `docs/90-agent/judgements/`（如 pace-workflow-vs-fankeel、karpathy-skills、anthropic-review-practice、tester-army-e2e、dsh-superagent-vs-fankeel、ambition-articles-borrow、zed-delta-vs-fankeel、agent-teams），避免重提已拒絕或已做的。
- 既有 TODO `docs/90-agent/todo/`，避免重複。

## What counts as an answer

- 第一半：兩份各自完整的主題清單（帶頁碼），讀者能據此確認沒漏；標出兩份重疊的主題。
- 第二半：每個候選一行判定 **已有／值得借／不要**，已有附 fankeel path:line，值得借附要改的檔與可以失敗的驗證方式，不要附理由。
- `pick:` 是最值得先借的一項，附一個可以失敗的成功準則。
- 講座裡的口號（「憲法」「骨幹先行」）不直接變成規則；只有能改變 fankeel 某一站產出的才算值得借。

## Answer shape

judge 的七個欄位，`ask human:` 最後；`## 白話` ≤600 字（說 pick、主要理由、哪些不要）；`## Summary` 放：(1) A 的完整重點清單、(2) B 的完整重點清單、(3) 候選 × 已有/值得借/不要 × 證據 path:line × 成本 的比較表，可以用 ```chartroom 畫一張候選定位圖。全部用繁體中文。

## Answer

pick: A（收窄版）——只借「封存前把這次變動的承諾併回現行文件」這一個動作：`scripts/archive.js` 封存 design 頁之前，每條編號承諾都要指到一份現行頁、一個具名測試，或寫明放棄，否則不封存；動手前先量 20 份封存 design，缺口不到一成就不做。成功準則（可以失敗）：一份缺指標的 design 送進 `archive.js`，必須非零退出且不搬檔。
why: 兩份講座的中心做法是「每次變動留規格差異，封存時併回現行規範」（B p.2、p.44–45；上游 OpenSpec concepts.md 同義），fankeel 對不上的只有這個動作。
  fankeel 封存只搬檔：reader 回報 `scripts/archive.js:46-60` 只查檔案在不在；docs-check 的失敗類別全是「既有頁壞了」，沒有「該有的頁沒有」；survey 預設不掃封存頁（`skills/fankeel-survey/SKILL.md:177`，我開過）。
  自家抽樣：最近 3 份有編號承諾的封存 design、8 條承諾，3 條在現行頁、3 條只在實作或索引列、2 條找不到。樣本小，特徵詞是 reader 挑的，所以 pick 先量再做。
  其餘候選：B／C／升級鏈／H／I／J 已有且較嚴（`skills/fankeel-build/SKILL.md:482-498`、`:646-648`、`lib/stages.js:490-514`，我開過）；F、D 是小借；K 兩天前判過（tester-army `:83`）；OWASP 20 包加每次改動觸發，與既往判決衝突。
  不加任何每輪注入：改的是 land 站與 `archive.js`，只有 architectural 類任務會碰到。
would flip if: 量 20 份封存 design 的編號承諾，九成以上已能在現行頁或具名測試找到 → A 改判「已有」，pick 變 F（禁 CDN 從字型擴到 script／樣式，Security lens 加一類）。
  出現一次多步流程 bug 逃過 verify 的實例 → K（verify 功能檔加案例表）升到第一。
unread: 兩份原始 PDF（照 brief 用 txt）；`skills/` 裡 ask、explain、phone、retro-all、station、upgrade、weekly 的內文與 `agents/` 其餘檔的內文（只讀 frontmatter）；`docs/README.md` 第 1–964 行；`lib/guard.js` 內部；各判決的 .html 孿生檔；56 項未結 TODO 的正文（只讀清單與 description）；patrol 計畫第 25 行以後；`lib/chartroom/README.md`（所以沒畫 chartroom）。
delegated: 全部 sonnet，共 30 個 reader、1 個 researcher。
  `C:\Users\user\AppData\Local\Temp\pdfx\a-experience.txt`：p.1–24、25–48、49–71；第二輪細分重讀 p.4–7、8–11、12–15、16–24。
  `C:\Users\user\AppData\Local\Temp\pdfx\b-lifecycle.txt`：p.1–30、31–60、61–90、91–120、121–150、151–178；第二輪重讀 p.6–10、11–15、16–20、21–25、26–30、35–47、48–60。
  `skills/fankeel/SKILL.md`、`lib/stages.js`、`scripts/ledger.js`、`scripts/task.js`、`hooks/`、`lib/render.js`、`lib/plantasks.js`。
  `skills/fankeel-design/SKILL.md`、`skills/fankeel-design/rules/*`、`skills/fankeel-design/design-guide.md`、`skills/fankeel-plan/SKILL.md`、`skills/fankeel-survey/SKILL.md`。
  `skills/fankeel-build/SKILL.md`、`skills/fankeel-verify/SKILL.md`、`agents/` 的 implementer、mutator、fixer、render-reviewer（verifier、reviewer 只 grep）。
  `skills/fankeel-audit|land|init/SKILL.md`、`agents/fankeel-slimmer.md`、`scripts/input-check.js`、`hooks/guard.js`、`hooks/hooks.json`、`.claude-plugin/plugin.json`、`docs/README.md:965-976`、`docs/90-agent/reference/subagents.md`。
  16 個 skill 與 16 個 agent 的 frontmatter、`task.js profile show`；全庫關鍵字 grep。
  `docs/90-agent/judgements/`：karpathy-skills、anthropic-review-practice、pace-workflow-vs-fankeel、tester-army-e2e、dsh-superagent-vs-fankeel、ambition-articles-borrow、zed-delta-vs-fankeel、agent-teams-for-fankeel，加資料夾 grep。
  `docs/90-agent/todo/`（`todo.js list`，56 項未結）、`docs/90-agent/plans/2026-11-10-patrol-*.md` 前 25 行。
  `scripts/archive.js`、`scripts/docs-check.js`、`docs/99-archive` 最近 5 份 design 的抽樣。
  網路（researcher）：OpenSpec README 與 concepts.md、obra/superpowers README 與 TDD SKILL.md、code.claude.com/docs/en/memory → `F:\ymlab\fankeel\.fankeel\build\research\2026-11-10-openspec-superpowers.md`。
checklist: 1–3 A 全文：answered（p.1–24 首輪回傳被壓縮，p.4–24 第二輪細分重讀；p.1–3 我自己開）。
  4–9 B 全文：answered（p.1–30、p.35–60 同樣重讀；p.1–5 我自己開；p.31–34 只有首輪較粗的一遍）。
  10 候選 I、J：answered。
  11 候選 A、B、E、F：answered。
  12 候選 C、G、H、K：answered。
  13 候選 D、A 的 land 半邊、G 的 hook 半邊：answered。
  14 能力清單與模型分派：answered。
  15 關鍵字落點：answered（fankeel 自己產生 HTML 的程式碼沒逐檔查）。
  16–17 過去判決：answered。
  18 TODO 與 patrol：answered（TODO 正文未逐檔讀）。
  19 上游文件：answered（引句經抓取工具轉述，只有 CLAUDE.md 那句是原頁文字）。
  20（第二輪新增）design 承諾落地追蹤：answered，樣本 8 條偏小。
ask human:
  - q: 開新任務動到舊功能時，你有沒有為了知道「當初承諾了什麼」而去翻封存的 design 頁或舊對話？
    option: 有，發生過 (assumed)
      pro: 表示洞是真的，先量 20 份只是確認有多大。
      con: 記憶可能只有一兩次，不代表常態，所以仍要先量。
    option: 沒有，看程式碼和現行頁就夠 → pick 變成 F（「字型不從 CDN 抓」擴到 script 與樣式表，Security lens 加一類外部資源）
      pro: 省掉 land 站多一個步驟。
      con: 抽樣裡找不到落點的承諾仍在，只是目前沒人痛。
    option: 不確定 → pick 仍是 A，但只做第一步「量 20 份」，量完再回來判
      pro: 不改任何檔就能拿到數字。
      con: 多一輪等待。
    reason: 這是你自己的工作經驗；repo 沒有紀錄誰為了什麼翻過封存頁。

## 白話
建議先借一件事：設計頁封存前，確認它的每條承諾都已寫進現行文件，沒寫就不准封存。
像修法：修正案通過後要併進現行條文，不然每次都得翻整疊修正案才知道現在怎麼規定。fankeel 現在封存完就結束，下一個任務預設不讀封存頁；抽查 8 條承諾，只有 3 條在現行文件找得到。
動手前先量 20 份舊設計頁；九成以上都找得到，就不必做。
大多數做法 fankeel 已有而且更嚴：先寫測試、斷線後接續、多個 agent 並行、修不好換高一級、每輪規則有上限、每站驗收。
可順手借的小事：「字型不從外部網站抓」擴大到程式和樣式檔；CLAUDE.md 行數對照官方建議的 200 行。
不要的：20 包安全檢查每改一次就跑（講者自己說太耗時）、四份規格文件的格式、把 MVC 分層寫成 fankeel 的規則、Scrum、抽十幾組全對就當邏輯沒問題、講者自己的產品。

## Summary

### 0. 怎麼讀的，哪裡要打折

- 兩份 txt 分 20 段讀完，每段回報行號：A 行 1–1800、B 行 1–4436，沒有空頁。
- A 的結構：p.1 概覽與重點；p.2–3 詳情與後續行動；p.4–15 提示清單；p.16–71 逐字稿（00:00:05–00:28:35，句中截斷）。
- B 的結構：p.1 概覽與重點；p.2–4 詳情；p.4–5 後續行動；p.6–34 提示清單；p.35–178 逐字稿（00:00:09–01:06:40）。B 只錄到中場休息，OpenSpec 的 Explorer／Proposal 實作在下半場，不在這份裡。
- 提示清單是摘要工具自己加的補充與糾錯，不是講者的話，下面標「補充」。
- 錯字對照：
  - SuperPulse＝Superpowers（researcher 查無 SuperPulse 這個工具，屬推論）。
  - OpenStack／open space／open scale＝OpenSpec。提示清單有幾條把它當成 OpenStack IaaS 或另一個叫 OpenSpace 的產品去解釋，那幾條與講座無關。
  - steers／scale／HSK＝skills；Context Segment＝Context7；MVN＝MVVM；RAID＝RAG；WPS＝WBS；Sonet＝Sonnet。
  - Fable 是真的模型名，不是錯字；A p.25–48 的 reader 猜它是錯字，猜錯了。
- 打折處：
  - 兩個 reader 自報條數與回傳行數差一（A p.8–11 報 25 回 24；B p.6–10 報 30 回 29），可能各漏一條。
  - B p.31–34 只有首輪較粗的一遍（17 條）。
  - A p.1–24、B p.1–30 首輪的 reader 說回傳被 3000 字上限壓縮，所以第二輪細分重讀；其他 reader 沒受這個上限影響，上限的來源我沒查。
- 過程註記：第一次派 19 個 agent 全被 auto mode 以「no verdict，hook 改了輸入」退回，照 hook 改過的輸入重送才過。這與未結 TODO stage-agents-10 是同一現象。

### 1. A〈AI 辅助软体工程与系统架构开发经验分享〉完整清單

**A-1 跨 Session 接續與任務順序**（詳情 p.2；逐字稿 p.16–20）
- 聽眾問：CLI 一段沒跑完，下次能不能繼續（p.16）。
- 做完的 task 會被勾起來；算力用爆或做一半，隔天開新 session 下同一指令，它找出沒勾的接著做（p.2 00:00:41、p.16–17、p.20）。
- 不必煩惱 memory 怎麼存，「系統是可維運的」（p.16–17）。
- 牽涉部署、測試的 task 不會自動勾，要先部署、設定好再回來叫它做（p.17–18）。
- 起跑後會連續做；session 之間要交接，有時會停（p.18–19）。聽眾問 task 表在哪（p.18）。
- 任務包不一定照順序，一包可能跨兩三個 session；不照 WBS 的 FS 先後，會跳過再回來（p.2 00:01:14、p.19）。
- 模型：畫面是 Opus 5，講者常用（p.20）。
- 補充：
  - 勾選≠完成，可能停在 0/7，要看實際產出（p.4）。
  - 起跑後是自動迴圈但會停等（p.7）。
  - 執行順序由依賴圖決定，循環依賴開跑前被拒（p.7）。
  - 部署測試屬後段觸發步驟（p.8）。
  - 新 session 不繼承舊狀態，要 resume 加持久狀態檔（p.9）。
  - 額度中斷≠狀態遺失，但停在工具呼叫途中的步驟不會自動重跑（p.10）。
  - `claude --continue`／`--resume`（p.10）。
  - FS 只是四種依賴之一（p.11）。
  - WPS 甘特排依賴、定時不排序（p.15）。

**A-2 Loop 工程、安全稽核、升級鏈**（詳情 p.2；逐字稿 p.20–28）
- Loop 工程以前做，現在不太需要；用途之一是安全稽核（p.20–21）。
- 依 OWASP 與 Web API Top 10 做成 20 包 skill，放進 loop（p.2 00:02:41、p.21）。
- 程式碼生成後由 hook 觸發稽核；不足就校正再稽核；通過才開綠燈並寫 log 檔當稽核報告（p.22）。
- loop 很耗時，有時跑一半就不讓它跑（p.23）。
- 改用 OpenSpec 的 SDLC 後，驗收與檢查內置在每階段末端，loop 減輕（p.2 00:04:20、p.23–24）。
- 每步可派子代理做，做完驗收；工頭是 Opus，派 Sonnet（p.24）。
- Sonnet「會掉」；另有 Revisor 的 loop（p.25）。
- 程式沒寫好不強迫稽核；校正三次不過才開紅燈（p.25）。
- 品管另寫一個 skill 做單元與整合測試進 loop，測試不夠綠燈不開（p.25–26）。
- 三次不過就不再用那個 model，丟給高階「顧問」，再不行叫 Fable，或直接指定 Revisor；這條寫在 skill 裡（p.2 00:05:20、p.26–27）。
- 每次校正依紅燈 log 查；20 項有一項不過就要調查（p.28）。
- 補充：
  - 三次門檻改變稽核時點（p.4）。
  - 生成後 hook 屬靜態原始碼稽核（p.5）；自動掃描與整套稽核互補（p.5）；SAST 與 DAST 兩層（p.5）。
  - 紅燈 log 要先定位到檔案行號（p.5–6）。
  - 紅燈未必是程式沒寫好，API6／API8 需執行期檢查（p.6、p.8）。
  - 停用模型≠問題已修，要指定接手（p.7）。
  - 單元與整合測試不同層（p.8）。
  - 綠燈門檻要綁可判定條件：測試全過、退出碼 0、覆蓋率、CI（p.9）。
  - 稽核日誌只附加、分開存（p.9）；修訂迴圈要設終止條件（p.9）；轉交顧問要帶交接產出（p.9）。
  - 驗收是迴圈內獨立階段，共觸發、執行、驗證、產出、改進五階段（p.10）。
  - OWASP 基金會 2001 年成立（p.12）；Revisor 與顧問是不同層級（p.12）。
  - SDLC 兩種展開、迴圈按階段切、是流程不是配置工具（p.13）。
  - Top Ten 是類別，Web 加 API 共 20 類（p.14）。

**A-3 未答的提問**：素人沒有程式底子，怎麼學這種架構（p.28，主持人預告，講者先收尾，沒回答）。

**A-4 LINE LIFF 地圖與職缺系統**（詳情 p.2 00:07:57、00:08:06；逐字稿 p.29–32）
- 學校工程已做好；四個後台入口加一個地圖網站，第五個系統在 LINE 裡（p.29–30）。
- 查職缺（例：Python 職缺）後端用 MCP 調資料；LINE Button（p.30）。
- Flex Message 開 LIFF；桌機版 LINE 看不到；Menu 要註冊才進平台（p.31）。
- LIFF 從下往上開瀏覽器，像網頁型 App，不覺得跳出 LINE（p.31–32）。
- 補充：LIFF 內外瀏覽器功能不同（p.11）；LIFF 是 LINE 內網頁平台（p.11）；reply token 約 60 秒，過期才用計費 Push（p.12）；MCP 是標準介面（p.12）；MCP 連線靠設定與 RBAC（p.12）。

**A-5 ESP32 毫米波雷達健康偵測**（詳情 p.2–3；逐字稿 p.33–44）
- ESP32 加毫米波雷達 UWP3000（60GHz），兩塊板，偵測心跳呼吸（p.33–34）。
- 走 Wi-Fi；韌體用 SDLC 由 AI 寫；自做雲端平台（p.34）。
- 平台開 Web API 收設備訊息；燒錄後偵測到啟動（p.35）。
- 示範「阿公房」；每台有 ID；感測資料要帶 Token（p.36）。
- 通知鏈：雲端 → Hermes Channel → LINE Button → 前端，沒人在呼吸才發（p.37）。
- 這條鏈不經 LLM，只推固定訊息（p.2–3 00:12:39、p.38）。
- 平台、韌體、LINE Channel 全由 SDLC 開發，講者自稱沒寫程式；跨太多領域必須拆解；Token 燒不多（p.39–40）。
- 韌體三支 C；兩個授權碼要安全認證（p.40）。
- 雲端平台還沒部署；OpenSpec 有空才寫、擱置可延續；已歸檔的有時間點，另有一個未歸檔（推送到 LINE Critical 與 Hermes 整合）（p.41）。
- 9 月 10 日啟動，兩個月零碎時間一段段寫（p.3 00:14:51、p.42）。
- 要盯著它、逐處告訴它做什麼；起初獨立 LINE Button，後來整合 Hermes；偵測不準要測試微調；毫米波會穿透棉被（p.43）。
- 可熱插拔；這是持續開發的典型；SDLC 做法今年 1 月開始，2–3 月發表（p.44）。
- 補充：
  - 即時告警靠規則，LLM 做事後關聯（p.5）。
  - 都卜勒測心跳（p.7）；授權碼是 UUID 加 authkey（p.7）；授權碼不是 Token 用量（p.7）。
  - 毫米波驗收看 OTA 量測（p.8）；「裝置已回報」與「未上線」說法相反（p.9）。
  - Token 會過期，401 後換發（p.14）；Token 管授權、HTTPS 管加密（p.14）。
  - Web API 要設備端主動推送，STA 模式與 NVS（p.14–15）。

**A-6 Hermes 與 Docker**（詳情 p.3；逐字稿 p.45–56）
- 寫過更長的系統，確認可持久維護；建議把 Common LINE 做成 Agent；講者也用 Hermes 做維護（p.45）。
- 把 Hermes 架構解析成類似 OpenSpec 來維護；Hermes 不純是 Agent；3D 列印外殼（p.46）。
- Hermes 有 UI，但講者不操作（p.47）。
- 用工作區加 SDLC 控制並配置環境，不用 Hermes 的 Tool；後來發現可寫它的自理平台（p.3 00:17:56、p.48）。
- Hermes 根本是一套完整的 Web API，「大概幾百個」；用程式呼叫來建自理平台；改了一套要開源（p.49、p.54–56）。
- 都用 Docker：沙盒，隨時可搬（搬到 Mac mini），沒有相容性問題（p.3 00:18:36、p.49–51）。
- SQL Server 2025 做 RAG；MCP 調企業資料庫與偵測資料庫，全放 SQL Server 一起搬（p.51–52）。
- 主持人轉述：換電腦後連回 SQL Server 繼續做；記憶體要對位（p.52–53）。展示本機 Container（p.54）。
- 補充：
  - 容器化 Hermes 兩個防護：8642 埠必填 API_SERVER_KEY，9119 儀表板要驗證（p.6）。
  - 容器搬家受平台與架構限制（p.6）；容器共用主機核心（p.6）；預設不限記憶體，可用 `-m`（p.6）。
  - 幾百個端點要 API 閘道集中管（p.8）；搬架構≠搬使用者資料（p.8–9）。
  - Docker 靠 namespaces 與 cgroups（p.11）；Hermes 是代理框架（p.11）；Hermes 儀表板底層是 HTTP API（p.11）。
  - OpenSpec 是規格驅動流程（p.12）。
  - SQL Server 2025 向量索引仍為預覽（p.13）；RAID 是磁碟層（p.13）；容器資料靠資料卷（p.13–14）。
  - Web API 與 Agent 差在決策層（p.14）。

**A-7 問答一：上線前人把關在哪**（詳情 p.3 00:22:42；逐字稿 p.57–63）
- 問：AI 很快，已不 review 程式碼；ERP 這種大專案怎麼確保可上線，人留在哪一步（p.58）。
- 答：做稽核，最在意安全；自動 SDLC 檢核，最後稽核整套系統安全並出報告（p.58–59）。
- 大模型加 Agent 有兩層把關，程式品質已符合需求，Code Review 很少做（p.59）。
- 只確認符合工程：每套系統請 AI 畫完整架構圖，人對照需求檢查，出錯時看從哪裡掉；提問者要 PNG（p.60–61）。
- 架構弄好後一句話讓它跑，不來回對話（p.62–63）。
- 補充：把關落在階段間的品質閘門（p.4）；上線看整備清單，如 UAT、cutover、go/no-go（p.4）；架構圖把模組邊界外顯（p.5）；AI 審查取代不了架構判斷（p.10）。

**A-8 問答二：人為操作才出現的邏輯 Bug**（詳情 p.3 00:25:24；逐字稿 p.63–67）
- 問：ERP 增刪改查都正常，但人為操作才出現邏輯 Bug；目前用無頭模式模擬，很蠢（p.63–64）。
- 答：也用無頭加測試資料；Playwright 一對一，編排範例數據丟給 Model 跑、看答案對不對（p.64–66）。
- 抽十幾二十組，都對就代表邏輯不是問題（p.66）。
- Agent 會自己派多個；列很多測試點，每點一個 Opus 去攻擊；編成一個 Skill，把先後資料餵進去（p.66–67）。
- 補充：小樣本全過≠邏輯正確，要看狀態轉換與邊界值（p.4）；用真實操作軌跡重播成回歸腳本（p.5）；邏輯 Bug 是判斷與計算寫錯（p.10）；常源自需求與設計（p.10）。

**A-9 收尾**（p.3、p.54、p.67–71）
- 9 點要收、講不完（p.54）；YouTube 頻道「阿普」與課程網站，約下次（p.3 00:27:06、p.68）。
- 閒談：頭痛藥、結束錄製、USB 3、Agent 做交易策略、接腳連線（p.69–71）。
- 後續行動：分享毫米波雷達架構 PNG（p.3）。
- 補充：USB 標示 3 不保證滿速（p.14）。

### 2. B〈AI輔助軟體開發生命週期與架構設計教學〉完整清單

**B-1 開場：自然語言的風險**（逐字稿 p.35–38）
- 想用自然語言跟 AI 溝通；但 AI 是機率推理，同一句結果不同；程式差一個符號就不行（p.35）。
- 音訊、鏡頭、麥克風閒談（p.36–37、p.39–40）。
- Harness、skill、憲法都是在框住 LLM；講者在意的是系統龐大、有新規格時，怎麼持續遵守前面的規範（p.38）。
- 補充：取樣機制造成不一致（p.10）；提示詞不改參數，規範要隨需求更新（p.16）；程式要可重現，LLM 輸出會變（p.17）。

**B-2 SDLC 加敏捷，規格累積**（詳情 p.2 00:04:15、00:05:13；逐字稿 p.39–46）
- PMP 那套不適合軟體，變化太快；回到 SDLC（p.39–40）。
- 國外有人用 skill 做成整套 framework，符合 SDLC 循環（p.41）。
- 循環用敏捷（Scrum、Azure）；先做雛形再加工（p.41–42）。
- 每一步留規格文件，AI 讀得到以前做了什麼；這是「系統規範」的 memory，不是 AI 的 memory（p.42）。
- OpenSpec 輕量，約 74.5K（p.42）；SuperPulse 嚴謹，做 TDD 全面品管，花時間花 token 但穩（p.43）；有既定 framework 時 OpenSpec 就夠（p.43）。
- AI 是加速器，SDLC 是方向盤（p.43–44）。
- 每次變動留規格；規格會迭代；差異叫 delta，多個 delta 合併成統一規格（p.44–45）。
- AI 聰明但不可控、不受控；人人可當架構師；細到看不見的 bug 怎麼在規格內找出來（p.45–46）。
- 補充：
  - 人工審碼與自動測試互補（p.6）；不可控屬技術、不受控屬治理（p.7）。
  - 持續評測當品質關卡（p.8）；多輪迭代要可回退（p.9）；每階段規格是下一輪基準（p.10）。
  - 架構師職能在取捨與問責（p.11）；迭代規格要版本化（p.11）；Scrum 衝刺 1–4 週（p.11）。
  - 規格要成為 AI 可讀的在地指引（p.15）；驗收條件轉測試（p.20）。
  - AI 放大流程優劣（p.21）；AI 的專案記憶來自外部文件（p.21）；AI RMF 含測量（p.22）；AI 嵌入各階段（p.22）。
  - Azure DevOps 是工具、Scrum 是流程（p.23）；delta 分新增、修改、移除，封存時併回主規格（p.25）。
  - Keystone（p.27）；OpenStack 是 IaaS（p.30 兩條，屬誤解講者原意）。
  - SDLC 與 PMP 層級不同（p.31）；需求規格驗證一致、完整、正確（p.31）；SDLC 是流程層（p.32）；TDD 紅綠重構（p.32）。

**B-3 三合一工作區**（詳情 p.3 00:08:17；逐字稿 p.47–49）
- IDE 加 Claude 命令列加工作區，看得到框架的變化；講者會看每支程式碼（p.47–49）。
- 補充：三合一含 IDE（p.6）；工作區是目錄、專案是容器（p.6）；IDE 內嵌終端（p.27）。

**B-4 骨幹先行、Rules 與 Skills**（詳情 p.3 00:10:59、00:11:48；逐字稿 p.49–57）
- SDLC 第一步先建骨幹，像房子的結構體（p.49–50）。
- 只靠 Agent Skills 蓋骨幹會偏，因為是按需抽調，第一次可能抽不到（p.50）。
- 所以訂 Rules：CLAUDE.md／AGENT.md 是強制性的 Memory，每個提示詞都套上（p.51）。
- 主張不超過 200 行，也有人說 300；超過每次都耗 token 又不一定用得到（p.51–52、p.54）。
- Skills：YAML 的 description 加 Markdown 流程；AI 用意圖比對 description，不是關鍵字；太重就切 Reference 漸進載入；圖書館比喻（p.52–54）。
- 範例 CLAUDE.md 是純描述框架架構（p.54–55）。
- 任何 App 都用 Framework 寫，很少自己搭（p.55–56）。
- 沒學過程式，憲法容易寫偏；先有框架再讓它長大（p.57）。
- 補充：
  - 200 行是建議，截斷只發生在 MEMORY.md（200 行或 25KB）（p.6）。
  - 技能包窄，取不到整體骨幹（p.9）；技能按需載入才生效（p.9）；技能靠描述比對（p.10）；意圖比對仍靠描述關鍵字（p.17）。
  - 框架分前端、後端、行動（p.12）；框架多為開源，差在控制權（p.12）；框架是 OS 上的基礎層（p.12）；框架是骨架（p.13）；API、函式庫、框架不同（p.22）。
  - 骨幹指架構設計（p.13）；常駐成本每輪都付，只留硬規則（p.13）；規則常駐、記憶按需（p.15）。
  - 規則檔依代理有不同檔名：CLAUDE.md、AGENTS.md、`.cursor/rules/*.mdc`、`.kiro/steering/*.md`（p.15）。
  - 憲法寫範圍、標準與邊界，塞太多會 context rot（p.19）；Skills 只給流程不保證行為（p.20）。
  - Agent Skills 是資料夾（p.21）；AGENTS.md 與 MCP 推高 token（p.21）。
  - CLAUDE.md 分專案與個人兩層（p.23）；依目錄分層載入（p.24）；不是硬性強制層，settings 才是（p.24）。
  - SKILL.md 格式（p.34）。

**B-5 探索階段與 OpenSpec**（詳情 p.2 00:15:19；逐字稿 p.58–63）
- SDLC 第一階段可以探索；想很多之後要收斂（p.58）。
- OpenSpec 用一問一答收斂，骨幹先出，多的放第二、三階段（p.58–59）。
- 探索不留文件；講者認為探索像開會要有紀錄，建議用提示詞留成流程 Markdown（p.59–60）。
- 還沒定位時，把文件調回來加議題再探索、修訂（p.61）。
- 從小到大慢慢養，但骨幹要先出來（p.61–62）。
- 一句話蓋不了摩天大樓；需求不清，AI 一定自由發揮（p.62–63）。
- 補充：
  - 探索脈絡到 propose 才落檔（p.14）；探索產出是規格與原型（p.14）；探索資訊只在對話裡（p.14）；探索價值靠後續轉換保存（p.14）。
  - 需求留白由模型補完（p.18）；Demo 會動≠需求清楚（p.25）。
  - `/opsx:explore` 不產檔（p.26）；explore 會提議是否記錄（p.26）。
  - 社群提案 Idea 產物（p.29）；proposal → specs → design → tasks → implement（p.29–30）；SDLC 起始含探索（p.31）。

**B-6 會動不等於正確、架構圖、技術債**（詳情 p.2 00:17:53；逐字稿 p.63–66）
- Demo 會動不代表正確，要測、找盲點（p.63）。
- 做完請 AI 把系統架構畫成圖、留文件，檢查是否符合需求（p.64–65）。
- 就算框了 Skills 和憲法，AI 還是會亂做（p.64）。
- 不急著上線；技術債「不是欠錢但天天收利息」；現在做完就上線很恐怖（p.65–66）。
- 補充：技術債的利息（p.10）；技術債定義（p.10）；AI 自承技術債 27.0% 在需求、17.3% 在程式碼、15.6% 在設計（p.21）。

**B-7 示範開始：語言與工作區層級**（詳情 p.3 00:21:05；逐字稿 p.67–78）
- 先決定程式語言與 Rules（p.67）；JS／TS、後端定義、Node.js，講者建議 Python（p.68–69）。
- 指定建在工作區；不指定會建在開機帳號的 Users 層（p.69–70）。講者用四五種語言，怕混亂（p.70）。
- 建 CLAUDE.md；學員問是不是 Word，答先寫 MD（p.71）；工作區就是專案，也可多專案（p.71–72）。
- 工具會寫進 `C:\Users` 的隱藏資料夾；Claude、Codex、Antigravity 都會，使用者不知道（p.73–74）。
- 每次 Prompt 它會補寫，Token 越用越多；一啟動先讀一大堆，記憶混亂（p.74–75）。
- 專案規範放工作區；通用 Skills 才放 Users 層（p.76–78）。學員問隱藏檔（p.77）。
- 補充：家目錄空 `.git` 會改變專案根（p.12）；Codex 可寫範圍預設 workspace-write（p.24）；Codex 有 CLI 與 IDE 兩種（p.24）；Codex 設定兩層（p.24）；JS／TS 也能跑後端（p.27）；Node.js 適合 I/O 密集（p.29）；Python 與 Node.js（p.31）；Windows 使用者目錄（p.33）。

**B-8 框架選型**（詳情 p.3 00:26:06；逐字稿 p.79–85）
- 語言定了還要定 Framework，不能讓 AI 一盤散沙（p.79）；框架依應用類型不同（p.80）。
- 不知道就問 ChatGPT，但列出來也難選（p.80–81）。
- Django 最完整但很重；學員問「重」的意思，答功能完整、寫法嚴謹（p.81–82）。
- 要漸進堆、要效能就選輕量；博弈公司做 API 都用輕量框架（p.83–85）。
- 補充：先定系統類型再篩框架（p.8）；輕量框架元件自選（p.18）；線上交換多需即時推送（p.19）；Django 完整來自內建（p.25）；Django 是網站用高階框架（p.26）；Flask 同步、FastAPI 走 ASGI（p.26）。

**B-9 MVC 與關注分離**（詳情 p.2 00:27:18；逐字稿 p.85–90）
- 要架 MVC 網站；手機 App 都用 MVC（p.85–86）。
- 關注分離：不要讓 AI 不分段從頭寫到完；功能到位但之後一改就整個打掉（p.87–88）。
- 沒做關注分離，簡單動作燒半小時，才發現它在打掉重來（p.89）。
- 補救：事後下指令請它做 SOC；會員註冊例（p.90）。
- 補充：切分讓改動只落單一層（p.7）；註冊表單歸 View、Console 不是 MVC 層（p.17）；慢在重寫整包（p.18）；三層各自可測（p.20）；MVC 不是 MVN（p.28）；C 是 Controller（p.28）；MVC 是模式不是框架（p.28）；是通用模式（p.28）；「MVC 網站」的意思（p.28–29）；SOC（p.32）。

**B-10 驗證、資料存取、非同步 API**（詳情 p.2 00:30:13–00:33:58；逐字稿 p.91–104）
- 帳號重複不能新增，這是上位邏輯規則；資料庫增刪修是另一套規則，要切開（p.91–92）。
- 在「內部憲法」決定骨幹（p.92）。
- Web API 非同步；Google 地圖例；ChatGPT API 也是 Web API（p.93–94）。
- 非同步非阻塞：丟 Worker 排 Queue、Callback、前端輪詢（p.95–96）。
- 一開始就要定，不給 AI 會寫成同步；一秒十人通知進來就垮（p.96–97）。
- 後端關注分離：CRUD 不加邏輯規則，因為規則常變、資料結構不常變（p.98–99）。
- Repository 只管增刪修查（p.100）；Service 放驗證、邏輯、統計，也負責呼叫外部 API，因為 API Key 會換（p.101–102）；驗證完才呼叫 Repository（p.102）。
- 給 AI 這個架構，微調才不會牽一髮動全身（p.103–104）。
- 補充：
  - 外部 API 再包一層介面（p.7）；同步寫法卡住請求路徑（p.8）；回傳資料由前端 JS 渲染（p.8）。
  - Callback 與輪詢（p.9）；並行卡在執行緒佔用（p.10）；非同步局部更新即 AJAX（p.11）；非同步≠非阻塞（p.11）。
  - 重複檢查屬業務規則（p.12）；驗證分輸入格式（回 400）與業務規則兩層（p.20）；驗證規則與 CRUD 變動原因不同（p.20）。
  - API 是大類（p.22）；API Key 換新屬設定，不進 Service（p.22，與講者說法相反）。
  - CRUD 的分類（p.25）；CRUD 歸資料存取層（p.25）；Web-Queue-Worker（p.31）；Repository（p.31）；各層只依賴下層抽象（p.32）。

**B-11 Controller 與路由**（詳情 p.3 00:35:57、00:38:58；逐字稿 p.104–114）
- Controller 接畫面送來的請求，叫 Service，Service 再叫 Repository（p.104–106）；可變性大、不易重用（p.105、p.109–110）。
- 不切這層，AI 會把 UI 和程式混寫；換手機面板不必連模組一起換（p.106–108）。
- Front Controller 推到第一線（p.109）；換版面靠換控制器，網址不變（p.110–111）。
- 網址是假位置，叫路由；不讓瀏覽器直接對程式碼，有安全問題（p.111–113）。台積電例（p.113）。
- Web API 也有控制器（p.114）。
- 補充：
  - 不切控制器層的代價（p.6）；只有入口腳本放根目錄（p.7）；假位置就是路由樣式（p.13）。
  - 控制器綁畫面，重用性在下層（p.14）；控制器選檢視、不畫畫面（p.14）；Front Controller（p.15）。
  - 換面板≠換模組（p.16）；換檢視不動網址（p.16）；畫面改動落在檢視層（p.16）。
  - 路由樣板 `{controller=Home}/{action=Index}/{id?}`（p.17）；路由擋原始碼外露（p.18）；模型繫結（p.18–19）；Controller 解讀輸入並轉發（p.24）。

**B-12 前端：框架、離線、CDN**（詳情 p.3 00:42:30；逐字稿 p.114–125）
- 前端要採離線架構（p.114）。
- Google AI Studio 做網站不用自家 Angular，調 React，因為 Angular 太重（p.115–117）。
- 畫面是多層技術；DOM；MVVM；React 與 Next.js；Vue 3.0；共三個框架（p.117–120）。
- 不給離線架構，AI 會亂調框架、走 CDN（p.120）；Netflix 例（p.121）。
- 駭客往開源套件植毒，拖到某版才發作，AI 分不出，可能把有毒版本連進系統（p.121–122）。
- 對策：離線規範，生成時把用到的 JS 與樣式框架裝進專案（p.123）。
- 好處：可檢查依賴碼；用 MCP 接 Context7 過濾 API 的合法性與最新版（p.124–125）。
- 補充：
  - 元件展開成 DOM（p.7）；畫面多層（p.17）；標籤變 DOM 節點（p.18）；DOM 是介面（p.26）。
  - 離線只擋第三方 CDN，上游被竄改仍受影響，要建置階段靜態掃描（p.19）。
  - AI 分不出汙染套件，防線是 SRI 與來源審查（p.21）；CDN 外部腳本無 SRI 可被替換（p.23）。
  - AI Studio 本來就支援 React（p.22）；CDN 全名（p.23）；CDN 容錯與 Anycast（p.23）；Netgen 不是 Meta 專案（p.29）。
  - MCP 不內建 API 過濾（p.27，與講者說法相反）；MCP 是取用上下文的通道（p.28）；MCP 權杖受眾分離（p.28）。

**B-13 指定前端技術堆疊**（詳情 p.3–4 00:45:08–00:46:47；逐字稿 p.126–131）
- Bootstrap 5.3 做響應式（p.126）；MVVM 用 Vue 3.0 的 JavaScript 版（p.126–128）；AJAX 做非同步（p.128–129）；對話框用 SweetAlert（p.4、p.129）。
- Tailwind 管風格；該公司從 8 人變 1 人、被收購的軼事（p.129–131）。
- 補充：綁定是宣告式自動同步（p.17）；Bootstrap 12 欄 5 斷點（p.23）；MVVM 三角色（p.29）；Vue 3 響應式（p.33）。

**B-14 用 Prompt 產憲法、VS Code、換工具**（詳情 p.4 00:48:05；逐字稿 p.132–141）
- 用 Prompt 請 Claude 把憲法（專案規範）做出來（p.132、p.139）。
- 問答：畫面是自己跑的嗎，答工具是 VS Code（p.133）；語句會貼 LINE 群（p.134）；寫 Prompt 要懂框架與一點架構（p.135）。
- VS Code 裝 Claude Code 擴充（p.135–136）；用 Codex 就全用 Codex（p.137）。
- Codex 的 Token 爆了可以換 Claude，因為都在同一個工作台（p.138）。
- 問：是直接改 CLAUDE.md 嗎，答直接進（p.140）；不同用途讀不同的 CLAUDE.md（p.141）。
- 補充：擴充內建 CLI 但指令要另裝（p.19）；額度各自獨立，換手要帶上下文（p.19–20）；Visual Studio 不是 VS Code（p.33）。

**B-15 影片自動化與 team agents**（詳情 p.4 00:52:36；逐字稿 p.141–149）
- 講者的 YouTube 影片也是 AI 生成，全自動（p.141–142）。
- CLAUDE.md 裡配整套 skills 與 hook，「一個勾一個」走下一步（p.142–143）；提示詞要細到每個步驟（p.144）。
- 用 Playwright 把程式跑起來截圖，再依規範編教學影片（p.145）；做影片與做網頁是兩套規範（p.145–146）；邊跑邊錄，拆步驟（p.146）。
- team agents 做 TTS 與字幕稿；另一個 agent 驅動剪映做開場、配樂、變調、匯出（p.147–148）。
- 一個一個 agent 做太久，所以用 multi-agent（p.148–149）。
- 補充：多工受依賴鏈限制（p.8）；剪映自動化只搭時間軸（p.13）；規範管不同產出物（p.15）；截圖可指定範圍（p.18）；Playwright 錄影選項（p.30）；Playwright 驅動的是瀏覽器（p.30）；TTS 取時間戳產字幕（p.32）。

**B-16 workflow、動態多 agent、轉版**（詳情 p.4 00:57:15；逐字稿 p.149–158）
- workflow 是一個動作下去它幫你拆，agent 管 agent（p.149–150）。
- PM2.5 手機 app 一支程式都沒寫（p.151–152）。
- 先做 Android 版並測完，再用 workflow 拆多 agent 轉 iOS 並合併（p.152–153）。
- 不能一支一支轉，會失敗，要同時並行；地圖圖示兩平台完全不同（p.153）。
- workflow 有治理概念，不是各做各的；也是一個 slash command（p.153–154、p.156）。
- 聽眾問是不是像 cowork，答是 dynamic workflow（p.155）。聽眾的 cowork 訂飯店經驗：一步一步，沒並發（p.157）。
- 現在一次派五六個或十幾個（p.157）；這叫 concurrency，框架是 fork-join，拆下去再 join 回來（p.158）。
- 補充：
  - 平行 agent 用 worktree 隔離（p.7）；地圖跨平台差異（p.8）。
  - 主 agent 寫編排程式，sub-agent 不能再開 workflow（p.11）；動態 agent 執行期才決定（p.13）；逐步流程屬序列式（p.16 兩條）。
  - 整批轉換交同一 agent 才一致（p.19，與講者說法相反）。
  - Cowork 同樣拆解（p.25）；fork 與 join（p.26）；join 由內而外、相依要是 DAG（p.27）。
  - slash command 與 hook 可啟動 workflow（p.32）；workflow 是背景跑的 JS 腳本（p.33）。

**B-17 憲法成品與 skills 管理**（逐字稿 p.159–161）
- 憲法出來了，約兩、三、四百多行（p.159）；應更嚴謹，其餘指向 skills；每個功能的技術方案放 skills，憲法這邊較簡單（p.160）。
- 問：skill 是依需求匯入還是指定，答整套先定義好會用到哪些（p.160–161）。
- skills 放私有 GitHub 重複用（p.161）。

**B-18 OpenSpec 安裝與流程**（詳情 p.4 01:02:47、01:05:43；逐字稿 p.162–175）
- 還沒進 OpenSpec 議題；在投影片第 64 張；連結在群組（p.162–163）。
- 要裝到電腦，用 npm；先裝前置，可叫 AI 幫裝；有 Windows 版（p.164–168）。
- 裝好跑 init 測試（p.168–169）；要到自己的工作區裝，技術包變工具（p.169–170）。
- OpenSpec 有七八個 skills，等於指令（p.170）；初始化時選工具，不同 agent 的 skills 開頭不同（p.171）。
- 可同時裝兩三套（Claude、Codex）以便換方案換算力；規格只有一份，skills 各自分開（p.172–173）。
- 流程：explore → proposal → 四個規格文件 → 規格裡產生任務包 → AI 依任務包生成程式碼（p.174–175）。
- 匯入 OpenSpec 才分得出這種層次（p.175）。
- 補充：多版本共用技能池（p.9）；安裝慢卡在暫存解壓（p.9）；首次啟動即安裝驗證（p.12）；規格共用、skills 依 agent 分層（p.15）；多版本並存（p.29）；pip 多版本要獨立 venv（p.30）。其中 p.9、p.12、p.29、p.30 講的是另一個叫 OpenSpace 的產品，不是講者的 OpenSpec。

**B-19 中場**（p.4–5、p.176–178）：休息 10 分鐘，接著講 Explorer 與 Proposal；烤雞閒談。

### 3. 兩份重疊的主題

| 主題 | A | B |
|---|---|---|
| 規格留檔、歸檔、可延續 | p.41–42、p.46 | p.2、p.42–45 |
| OpenSpec 的 SDLC 把驗收內置 | p.2、p.23–24 | p.58–60、p.174–175 |
| 不靠模型記憶，靠檔案狀態 | p.16–17 | p.42 |
| 強模型派工、多 agent 並行 | p.24、p.66–67 | p.147–158 |
| Hook 觸發下一步 | p.22 | p.142–143 |
| Playwright | p.65–66（邏輯測試） | p.145（截圖做影片） |
| MCP | p.30、p.52 | p.124–125 |
| Skills | p.21（20 包） | p.50–54、p.160–161 |
| 請 AI 畫架構圖，人來核對 | p.60–61 | p.64–65 |
| 不急著上線，先測 | p.58–59 | p.65–66 |

只在 A：三次升級鏈、Docker、IoT、LIFF、Hermes。只在 B：CLAUDE.md 行數、MVC 分層、禁 CDN、框架選型、OpenSpec 安裝。

### 4. 候選 × 判定 × 證據 × 成本

行號標「＊」的是我自己開過的，其餘是 reader 回報。

| 候選 | 講座做法換成動詞 | 判定 | fankeel 證據 | 借：改哪、怎麼驗／不要：理由 |
|---|---|---|---|---|
| A 規格 Delta 累積 | 封存一次變動前，把它改掉的規定併回現行全文 | **值得借（第一）** | design 編號承諾 `skills/fankeel-design/SKILL.md:228`＊、「不歸為 reference」`:255`＊；plan 每條承諾一列 `skills/fankeel-plan/SKILL.md:355`；verify 只問「讓哪頁變假」`skills/fankeel-verify/SKILL.md:108`；land 只在「選過方案或推翻舊決定」才留 decision `skills/fankeel-land/SKILL.md:184-185`＊；封存後不再被讀 `:199-201`＊；`scripts/archive.js:46-60` 無內容檢查；survey 預設不掃封存 `skills/fankeel-survey/SKILL.md:177`＊ | 改 `scripts/archive.js` 的前置檢查，加 `skills/fankeel-land/SKILL.md:192-202` 一句；指標放 plan 的 Coverage 表或 design 頁，留給 design 站決定。驗證見第 5 節。成本：零每輪注入，architectural 任務的 land 多一步 |
| B 四份規格文件加任務包 | 動工前把提案、規格、設計、任務分開寫定 | 已有，格式不要 | design 輸出 `skills/fankeel-design/SKILL.md:282-289`＊；plan 的 Task 必填 Files `:157`、Interfaces `:206`、Dispatch `:226`＊、缺 Dispatch 即失敗 `:347`（皆 `skills/fankeel-plan/SKILL.md`） | 不要：fankeel 每個 task 的欄位比任務包細；OpenSpec 上游自己寫「no rigid phase gates」，fankeel 的 gate 較嚴 |
| C TDD 全面品管 | 先寫會失敗的測試，並證明測試抓得到錯 | 已有 | `agents/fankeel-implementer.md:12-13`、`:64-65`、`:90`（每個新測試要寫 red when）；`scripts/ledger.js:161`；缺 red-when 是 finding `skills/fankeel-build/SKILL.md:233-234`；mutator `agents/fankeel-mutator.md:12-13`；未結 TODO test-22 與 patrol-h 在量突變殺率 | 不借：Superpowers 的「先寫了就刪掉重來」只是對 agent 的指示，fankeel 用 red-when 行加 review 檢查，較可查 |
| D CLAUDE.md 200–300 行 | 限制每輪必讀檔的大小 | 已有（量法較細），可小借 | `scripts/input-check.js:29-30` 每段 4000 位元組、`:37` MEMORY 20 條、`:295` 只列不判；`agents/fankeel-slimmer.md:32`；每輪注入塊上限 2400 字（karpathy 判決 `:54`） | 可借：input-check 多印一行整檔行數對照官方「under 200」。驗：201 行的假檔要出現那行，199 行不出現。講座的 300 高於官方值，不採。成本近零 |
| E 骨幹先行、SoC／MVC 憲法 | 先定模組邊界，之後每個任務都受它約束 | 機制已有，內容不要 | 約束「generated, not remembered」`skills/fankeel-plan/SKILL.md:110-127`；「split by responsibility rather than by technical layer」`:135`；design 對 map 檢查 `skills/fankeel-design/SKILL.md:213-217`＊；`rules/` 10 檔全是畫面規則 | 不要：分層是各專案自己的規則，寫在該專案 CLAUDE.md 就會經 plan 約束流進每個 task；寫進 fankeel 會變成每個專案都背的口號 |
| F 前端離線、禁 CDN | 外部來源的程式不直接連進產品 | 部分已有，**值得借（小，第二）** | 只管字型：`skills/fankeel-design/design-guide.md:57`＊、`agents/fankeel-mockup.md:35`；Security lens 四類沒有外部資源 `agents/fankeel-reviewer.md:135-140`＊；jsdelivr、unpkg、googleapis 全庫 0 命中；TODO `docs/90-agent/todo/security-1.md:4`＊ 正在等四類清單對齊 | 借：design-guide 那句從 font 擴成 font、script、stylesheet；lens 加一類（第三方 `<script>`／`<link>` 無 integrity），併進 security-1。驗：一份加了無 integrity 的 CDN script 的 diff，帶 lens 的 reviewer 要回一條 finding，現在會回 nothing。成本：reviewer 表多一列 |
| G OWASP 20 包、hook 觸發、3 次升級 | 每次改動後自動稽核；同一人修不好就換人 | 升級鏈已有；20 包加逐次觸發不要 | 修正輪上限五、第三輪前先寫前兩輪共用的前提 `skills/fankeel-build/SKILL.md:482-486`＊；不再縮小就換高一級重派 `:646-648`＊；五輪後記 ruling `:496-498`＊；Security lens 每分支一次 `skills/fankeel-verify/SKILL.md:250-252`；Edit 後的 hook 只記檔 `hooks/touch.js:4` | 不要：講者自己說 loop 很耗時、後來不太用（A p.20、p.23）；獨立的安全審查關卡在 anthropic-review-practice 判決已拒；OWASP 類別對齊已有 security-1 |
| H Fork-Join 並行 | 拆給多個 agent 同時做，再合流 | 已有 | 依 Files 不重疊分組 `skills/fankeel-build/SKILL.md:244-248`；`dispatch.inflight` `:269`；worktree `:254-260`；衝突重派一次 `:263-266`；收尾跑 suite `:536-542`；Agent Teams 已判不採（agent-teams 判決 `:68`） | 不借 |
| I 靠勾選狀態跨 session | 把做到哪寫在檔案裡，新 session 讀檔接續 | 已有，較嚴 | registry `skills/fankeel/SKILL.md:20`；`scripts/ledger.js:341` 的 `Task N: complete`；「never redo a task it lists complete」`lib/stages.js:314`；compact 後照讀 `lib/render.js:513` | 不借。講座補充自己也說勾選≠完成（A p.4）；fankeel 的完成要有 verify 證據 |
| J 不照 FS 順序 | 依相依關係決定先後，可跳可回 | 已有 | 路線逐任務選 `lib/stages.js:486-490`＊；三種 class `:501-514`＊；`Back to <Stage>` `skills/fankeel/SKILL.md:187`；`ledger.js groups`／`ready` 依 Files 與 Interfaces（`lib/plantasks.js:9-10`） | 不借 |
| K Playwright 抽 10–20 組 | 用成對的「輸入→預期」資料走真畫面逐筆比對 | 部分已有，暫不借 | `--act` 步驟含 `expect`：`agents/fankeel-render-reviewer.md:44-52`、`lib/act.js:6`；`.fankeel/verify/` 的 Drive 步驟 `skills/fankeel-verify/SKILL.md:184-199`；覆蓋率要寫分母 `:124-125`；tester-army 判決 `:83-89`＊ | 暫不借：兩天前才判過，唯一借的 expect 已做完（test-23）；沒有自家的漏網實例。講座補充也說抽十幾組全對≠邏輯正確（A p.4）。真有流程 bug 逃過 verify 再做「功能檔加案例表」 |
| L Hermes、IoT、LIFF、Docker | （產品） | 不要 | — | 是講者的產品。其中兩個做法：「請 AI 畫架構圖給人核對」fankeel 有 `.board`（`skills/fankeel-design/SKILL.md:239-247`＊），as-built 圖已有 TODO docs-1、verify-8、ready-1；「固定告警不經 LLM」是 fankeel 既有原則（能決定性做的不叫模型） |
| M 都不借 | — | 不成立 | — | A 有一個自家量得到的洞 |
| Opus 派工 Sonnet | 貴的模型分派，便宜的做事 | 已有 | 每個 task 的 Dispatch 行 `skills/fankeel-plan/SKILL.md:226-240`＊；profile 的 `dispatch.floor`、`judge.model` | 不借 |
| 探索要留紀錄 | 討論過程留檔 | 已有 | 每任務紀錄與判決原樣歸檔 `docs/README.md:965-976` | 不借；OpenSpec 的 explore 才不留檔 |
| 規則放專案層 | 專案規則不寫到使用者層 | 已有 | init 跑 input-check `skills/fankeel-init/SKILL.md:199`；init-scout 查兩層 CLAUDE.md 是否矛盾 | 不借 |
| 先指定語言、框架、版本 | 動工前把版本寫死 | 已有 | 「Copy exact values」`skills/fankeel-plan/SKILL.md:127` | 不借；Context7 MCP 是外部依賴，與零依賴衝突 |
| Hook 一個勾一個、無人值守 | 上一步完成自動叫下一步 | 另一形式已有 | 每站 gate；無人值守是 watch 中的 TODO away-6 | 不借 |
| 影片自動化 | 截圖配音剪輯自動化 | 不要 | TODO explain-2（watch） | 與開發紀律無關 |
| 中途換工具 | 規格共用，換 agent 接著做 | 不要（watch） | TODO entry-1 | 條件未變 |
| Scrum 衝刺 | 固定週期重排待辦 | 不要 | Sprint、Scrum 全庫 0 命中 | 單人；多人流程既往判決皆拒 |
| 少做 Code Review | 只看架構圖與安全報告 | 不要 | 逐 task 審查加 verify adversary | 與 fankeel 的核心相反 |
| 綠燈綁硬條件、迴圈設終止（補充） | 完成由可判定條件決定 | 已有 | land 的 `suite.js --check` 紅燈即停 `lib/stages.js:409-410`；五輪上限 | 不借 |

### 5. 為什麼是 A，以及怎麼驗

- 動作：講座的名詞是「規格 Delta」，動詞是「封存一次變動前，把它新增、修改、移除的規定併回現行全文」。
- 借的外域實務：
  - 法規的合併本。修正案通過後併進現行條文，讀法的人不必翻歷次修正案。
  - 製造業的工程變更單。主圖面改版後才算結案。
- fankeel 的對照：
  - 「修改、移除」兩類有人管：build 的 reviewer 與 verify 都問「這次改動讓哪一頁變假」。
  - 「新增」沒人管：design 明文不歸為 reference，封存後也不再被讀。
  - decision 紀錄 111 份，`binding: true` 不超過 1 份（我 grep 是 0，reader 寬鬆 grep 是 1）。所以 design 第 5 步能讀到的「上次為何」幾乎只有現行頁。
- 不借的部分：不另開 OpenSpec 式的 `specs/` 目錄。現行 reference 頁就是 fankeel 的主規格，再開一份是第二份。
- 驗證，三步都可以失敗：
  1. 先量，不改檔：最近 20 份有編號承諾的封存 design，逐條標現在住哪（現行頁、具名測試、只在實作、找不到）。後兩類合計不到一成，就不做。
  2. 做了之後：假 design 有一條承諾沒指標，`archive.js` 要非零退出且不搬檔；指標指向不存在或已封存的頁也要非零；全有才搬。
  3. 之後 5 次 architectural land，重跑第 1 步，無家可歸的承諾要是 0。

### 6. 抽查

每個 reader 我各開一處：

- A：p.1–3、p.27、p.66。
- B：p.1–5、p.51、p.87、p.100、p.123、p.174。
- fankeel：`lib/stages.js:486-515`、`skills/fankeel-survey/SKILL.md:177`、`skills/fankeel-build/SKILL.md:478-499` 與 `:642-650`、`skills/fankeel-land/SKILL.md:156-227`、`skills/fankeel-plan/SKILL.md:222-241`、`skills/fankeel-design/design-guide.md:57`、`agents/fankeel-reviewer.md:126-142`、`skills/fankeel-design/SKILL.md:210-291`。
- 判決與 TODO：tester-army `:82-89`、zed-delta `:65-73`、`security-1.md:1-14`。
- research 檔：第 1–38 行。

內容都與 reader 說的一致。小出入有四處：

- Fable 被 reader 猜成錯字。
- binding 數是 0 還是 1。
- `SECTION_BYTES` 兩個 reader 報 `:29` 與 `:30`，我沒開。
- 兩處提示清單條數差一。

### 7. 沒查到的

- `scripts/archive.js`、`scripts/docs-check.js` 我沒親自開，靠 reader。
- 抽樣只有 8 條，特徵詞是 reader 挑的。「找不到」的 2 條可能只是用詞不同。
- fankeel 自己產生 HTML 的程式碼有沒有外部網址，只有 grep 0 命中，沒逐檔看。
- researcher 的引句經抓取工具轉述，不是逐字；「SuperPulse 不存在」只是搜尋無結果。
- 沒畫 chartroom：格式檔沒讀，不猜格式。

### 8. 沒寫進 context.md 的事實

沒寫的原因：brief 沒帶 session id，`.fankeel/sessions/` 有兩個候選（`2465b003-…`、`d206b0e7-…`），我不猜。後面的站會再用到這三條：

- survey 預設不掃 archive、plan、decision、report 四種頁 — `skills/fankeel-survey/SKILL.md:177`。
- land 只在 design 選過方案或推翻舊決定時留 decision；封存後 docs-audit 不再讀 — `skills/fankeel-land/SKILL.md:184-185`、`:199-201`。
- 封存 design 169 份、decision 111 份、`binding: true` 不超過 1 份；`archive.js` 的檢查不看內容 — `scripts/archive.js:46-60`（reader 回報）。

相關檔案：
- `F:\ymlab\fankeel\.fankeel\build\ask\72-sdlc-lectures-vs-fankeel-brief.md`
- `C:\Users\user\AppData\Local\Temp\pdfx\a-experience.txt`
- `C:\Users\user\AppData\Local\Temp\pdfx\b-lifecycle.txt`
- `F:\ymlab\fankeel\.fankeel\build\research\2026-11-10-openspec-superpowers.md`
- `F:\ymlab\fankeel\scripts\archive.js`
- `F:\ymlab\fankeel\skills\fankeel-land\SKILL.md`
- `F:\ymlab\fankeel\skills\fankeel-design\SKILL.md`
- `F:\ymlab\fankeel\skills\fankeel-plan\SKILL.md`
- `F:\ymlab\fankeel\skills\fankeel-survey\SKILL.md`
- `F:\ymlab\fankeel\skills\fankeel-design\design-guide.md`
- `F:\ymlab\fankeel\agents\fankeel-reviewer.md`
- `F:\ymlab\fankeel\docs\90-agent\todo\security-1.md`

## 人類的回答

answered: 2026-11-10T02:50:19.197Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 開新任務動到舊功能時，你有沒有為了知道「當初承諾了什麼」而去翻封存的 design 頁或舊對話？ | 有，發生過 | 目前自己翻不到 全部都是靠 FANKEEL ASK 這個 SKILL 請他去找 還有看看當初是為甚麼這樣 | 分支外 |
decision: 分支外 — 第二次 /fankeel-ask 帶 --record F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-10-sdlc-lectures-vs-fankeel.md

