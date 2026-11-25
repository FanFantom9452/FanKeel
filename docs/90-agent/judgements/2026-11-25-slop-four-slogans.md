---
judged: 2026-11-25T06:09:53.958Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 0e176dab-b1cc-43d5-8152-3faddf73522f
stage: ask
human: no
sources: youtube.com/watch?v=O_zcc6Xl12g, threads.com/@pbw2049/post/DfvGttzAQ1T
---

# 115 — Lauren Tan 演講的四句口號，對照 fankeel 現在：哪幾句還沒做、該不該做

## Question

sources: youtube.com/watch?v=O_zcc6Xl12g, threads.com/@pbw2049/post/DfvGttzAQ1T

# 115 — Lauren Tan 演講的四句口號，對照 fankeel 現在：哪幾句還沒做、該不該做

## Question

使用者貼了一則 Threads 貼文（@pbw2049），把 Lauren Tan〈All Code Is Slop (Except Mine)〉濃縮成四句：

> This is a good talk:
> 1) Delete almost all comments and markdown files
> 2) Spend 70% of your tokens on verifying changes
> 3) Ban APIs that agents struggle with
> 4) Use TLA/Lean for the tricky bits

並附上同一支影片（youtu.be/O_zcc6Xl12g）與一份中文摘要（下方原文照貼），要求「深度分析這個」，補一句「不一定要全部都參考 和我們」——意思是：不必照單全收，要跟 fankeel 對照。

**這支影片 11-15 已經判過兩次**（見 Background），pick 是「任務交件聯鎖」，已在 0.230.0（c513917a9，2026-11-16）落地。所以這次不是重判那份 pick，而是：

- **A. 四句口號逐句對照 fankeel 現在**（11-16 之後的現況，不是 11-15 判決當時）：每句 fankeel 做到哪、前判怎麼判、這次有沒有新事實讓判定改變。特別注意前判沒處理到的兩處：
  - 口號 1 多了 **「and markdown files」**——前判只判了「註解」（第 4 列，全禁已拒），沒判「刪掉大部分 markdown 文件」。fankeel 是重文件的系統（docs/ 樹、SKILL.md、agents/*.md、CLAUDE.md、judgements、records、TODO）。演講的意思到底是「刪文件」還是「把寫在文件裡的規則改成程式檢查」？對 fankeel 意味什麼？
  - 口號 2 「70% token 花在驗證」——前判第 15 列只寫「講者引述，不當依據」。但 fankeel 有 `scripts/spend.js` 與每站花費紀錄，**可以量自己現在的比例**（build vs verify/review/reviewer/verifier/mutator 的花費）。量得出來嗎？量出來是多少？這個比例該不該成為 fankeel 的一個指標？
  - 口號 3 「禁難用對的 API」——交件聯鎖給了執行點（suite.json task 層），但 fankeel 有沒有讓專案**宣告禁用寫法**的現成方式？Trovara 的 task 層實際列了什麼？「你想糾正 agent 的規則改成 lint，不要只寫在 agents.md」——fankeel 自己的 retro 只能產出 skills／CLAUDE.md 的文字修改（前判第 12 列），這是不是正好違反這句？
  - 口號 4 「TLA/Lean 用在難的地方」——前判「已拒、專案特定」。fankeel **自己**有沒有「tricky bits」（例如 `lib/guard.js`、registry 鎖、ledger、session 存活判定 `presumedGone`、gate 狀態）是值得用模型檢查或屬性測試（property-based）的？成本與收益。
- **B. 給一個 pick**：這四句裡，fankeel 下一步最值得做的**一件**（可以是「都不做」）。說清楚形狀、成功條件（能失敗的）、與前判/已落地的關係，不要重做已有的。

### 這是開放題，請這樣想

把名詞換成動詞（例：「刪 markdown」→「讓規則只有一個會執行的家」；「70% token」→「把預算從生成移到證明」；「禁 API」→「在寫的當下拒絕」；「TLA/Lean」→「窮舉狀態而非抽樣」），再從別的領域借一兩個做法（說明借的是哪個實務，例如航空的檢查表 vs. 互鎖、會計的分錄借貸平衡、晶片設計的形式等價檢查、製藥 GMP 的 batch record），借的是做法，不是角色扮演。最後收斂到單一 `pick:`。

## Background

### seen.js / why.js（已跑）

```
youtube.com/watch?v=O_zcc6Xl12g — 影片 — 第一次看 2026-11-15，最近一次看 2026-11-15
  2026-11-15  docs/90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md
not seen: threads.com/@pbw2049
```

why.js（註解 markdown spend）相關列：
- `docs/README.md:349` 任務交件聯鎖（11-16）定了什麼：suite.json 加 task 層，build 開頭記基準、每任務提交後跑 suite.js --task，紅、起點就紅卻變多或擋級跳過註解就不派 reviewer，ledger.js complete 拒絕。
- `docs/90-agent/judgements/2026-11-11-agent-token-cost.md`、`2026-10-19-weekly-token-composition.md`：前面量過 token 組成的判決，可用來回答口號 2。
- `docs/90-agent/records/2026-11.md:106`：最近一次任務的花費列（$29.23，67 個 agent）——每站花費紀錄的樣子。

### 已判過、已落地（必讀，不要重判）

- `docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md`：第一份。`## Summary` §2 的 15 列對照表（第 2 禁 API、第 3 目錄邊界、第 4 註解、第 9 形式驗證、第 10 屬性測試、第 12 糾正變檢查、第 15 七成 token）是這次的起點。
- `docs/90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md`：第二份，看了影片原檔（自動字幕），核對「對不上」清單；pick 定了擋/跳過註解分級，Trovara 為首試專案。
- `docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md`：:206 註解全禁已拒、:207 形式化證明不借。
- `docs/90-agent/todo/verify-10.md`：done 2026-11-16 sha c513917a9（交件聯鎖落地）。
- 使用者長期方向：fankeel 會長成整套工具；判決若寫出「交給外部工具」要點出來（memory: fankeel-whole-suite-direction）。

### 使用者貼的中文摘要（原文照貼）

Lauren Tan 在影片中提出一個核心觀點：若要實現高效、可靠的 AI 代理開發（軟體工廠），必須先建立一個**高信任度的軟體工程基礎**。若基礎不穩，自動化只會產生更多需要修復的「垃圾代碼」（Slop）。以下是她建議的技術架構與具體實作方向：

1. 架構約束與決定論（Deterministic Constraints）
   - 禁止高複雜度 API：若某個工具（如 `useEffect`）因需要極高專業知識才能用好，應直接在產品代碼中禁止，僅限於框架底層使用 (5:26-6:02)。
   - 強制性目錄結構：透過目錄結構（如 `electron-main` vs `electron-renderer`）賦予代碼脈絡，並結合 Lint 規則禁止跨區非法調用 (6:12-6:55)。
   - 實作建議：將你想糾正代理的「規則」轉化為 Lint 規則或編譯檢查，而非僅寫在 `agents.md` 中。
2. 刪減註解（Ban Comments）：99% 的代碼註解是過時的垃圾訊息，且給代理逃避寫出乾淨代碼的藉口 (8:20-8:56)。若代碼需要長篇註解，代表設計有誤；應把這些解釋轉為 Lint 錯誤訊息 (8:43-9:10)。
3. 驗證機制（Verification Story）：人工審查已不可行，轉向驗證產出物。
   - 執行時期驗證：代理用與開發者相同的工具（Chrome DevTools），建立特徵地圖（Feature Map）(9:40-10:50)。
   - 形式驗證：TLA+ 模型檢查，或 Lean 證明演算法正確性（如虛擬化列表）(10:50-11:51)。
   - 屬性測試：如 Bombadil，對 UI 屬性驗證 (11:41-11:51)。
4. 建立順序：改善 codebase → 嚴格 Lint 與架構規範 → 大部分 token 投入驗證 → 基礎穩固後才建外迴圈（自我 fuzzing、自動修 PR）(15:11-16:56)。

## Paths to read

- `docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md`（整份，尤其 Summary §2、§3、§6）
- `docs/90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md`（整份，含影片字幕核對；口號 1 的「markdown」與口號 2 的「70%」在字幕的哪個時間點、原話是什麼）
- `docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:200-270`
- `docs/90-agent/judgements/2026-11-11-agent-token-cost.md`、`docs/90-agent/judgements/2026-10-19-weekly-token-composition.md`
- `scripts/spend.js`、`lib/suite.js`、`scripts/suite.js`、`.fankeel/suite.json`（fankeel 自己有沒有宣告 task 層）
- Trovara 的 `.fankeel/suite.json`（F:/ymlab/SBIR/ProjectWorkspace/Trovara）：task 層實際列了哪些檢查，有沒有禁用寫法
- `agents/fankeel-retro.md`、`agents/fankeel-implementer.md`（註解規則）、`agents/fankeel-reviewer.md`
- `docs/90-agent/reference/enforcement.md`（哪些規則有程式執行、哪些只是文字）
- `lib/guard.js`、`lib/stages.js`、ledger 與 registry 鎖相關檔（口號 4：fankeel 自己的難處）
- `docs/90-agent/records/2026-11.md`（近期任務每站花費，口號 2 用）
- 可選：Threads 貼文 https://www.threads.com/@pbw2049/post/DfvGttzAQ1T（多半要登入；打不開就記「未讀」，不影響判定）

## What counts as an answer

- 四句口號每句一列：演講原話（有字幕時間就附）、fankeel 現況（path:line）、前判判定、這次改不改與理由。
- 口號 2 要有**實測數字**或明說量不出來的原因（缺哪個欄位）；不可用引述代替。
- 口號 1 要把「刪 markdown」與「規則改成程式檢查」分開判，並對 fankeel 自身的文件量給出具體說法（例：哪一類文件是規則、哪些已有程式執行、哪些只有文字）。
- 一個 `pick:`，有能失敗的成功條件；若 pick 是「都不做」，說明什麼事實出現時會翻（would flip）。
- 不重判已落地的交件聯鎖。

## Answer shape

照判官 agent 檔的七個欄位（`pick:` 起、`ask human:` 最後；不問時寫 `nothing`），然後 `## 白話`（≤600 字，給使用者看的白話），然後 `## Summary`（長度不限，含四句對照表、口號 2 的量測、借用的做法、pick 的形狀）。

## Answer

pick: 只做口號 3，而且先用在 fankeel 自己身上：fankeel 宣告自己的 task 層，第一條檢查是一張「禁用寫法表」（哪個寫法、只准在哪裡用、該改用什麼、出過什麼事），由已落地的交件聯鎖在每個任務交件時跑；口號 1、2、4 這次都不做成功能。
why: 交件聯鎖 11-16 落地九天，沒有任何專案宣告 task 層：fankeel 自己的 suite.json 只有 nightly 與 docs，Trovara 的只有一條 daily vitest，紀錄裡零次真實觸發。
fankeel 自己就有一條「難用對的寫法」：`lib/registry.js:409-414` 的註解寫明鎖是勸告性的、沒有東西強制，並承認 `scripts/task.js` 曾有九處直接繞過，這正是演講說該改成檢查的那種註解。
retro 今天只能提 skills／CLAUDE.md 的文字 diff，需要程式的教訓只是一行可有可無的 backlog（`agents/fankeel-retro.md:55-56`）；一張表的一列是第一個「會執行、又跟一句話一樣便宜」的出口。
口號 2 量得出來：有分型別花費的 14 筆紀錄共 $822.38，檢查類 agent 佔 9.3%、產生類 41.2%（reader 寫 15 筆，我重算是 14 筆，金額相同）；確定性檢查不花 token，所以只當讀數、不當目標。
口號 1 的「刪 markdown」與口號 2 的「70%」在前判引到的字幕裡都沒有原話，字幕檔已刪、無法重查；口號 4 的 TLA／Lean 不引進，白話版（窮舉測試）排下一件。
would flip if: 設計階段找不到三列各有事故依據的禁用寫法，或落地 30 天後表仍不到三列且紀錄裡沒有一次紅 → 改做口號 4 的白話版：對 guard 的指令判定、換站路線、存活判定做窮舉測試（`lib/guard.js` 自 9 月起 96 次提交約 70 次是修補）。
使用者要先在 Trovara 驗 → pick 變成「跑完已排給使用者的 Trovara task 層驗收」，沒有新功能。
unread: Threads 貼文（要登入；brief 已全文照貼四句）。影片字幕原檔（11-15 的暫存目錄已不存在，四句原話只能引前判的轉述）。
delegated: `2026-11-15-all-code-is-slop-pyramid.md`（sonnet）；`2026-11-15-all-code-is-slop-rejudge.md`（sonnet）；`2026-11-13-ai-engineer-summit-2026.md:190-275`（sonnet）；`2026-11-11-agent-token-cost.md`、`2026-10-19-weekly-token-composition.md`（sonnet）；`scripts/spend.js`、`lib/usage.js`、`hooks/leave.js`、`docs/90-agent/records/2026-11.md` 花費列（opus）；`lib/suite.js`、`scripts/suite.js`、`.fankeel/suite.json`、`lib/lenses.js`、`lib/sensitive.js`、`docs/01-guide/development.md`（sonnet）；Trovara 的 `.fankeel/suite.json`、`frontend/eslint.config.js`、`frontend/tsconfig.app.json`、`backend/pyproject.toml`（sonnet）；`agents/fankeel-retro.md`、`agents/fankeel-implementer.md`、`agents/fankeel-reviewer.md`、`docs/90-agent/records/2026-10.md`（sonnet）；`docs/90-agent/reference/enforcement.md`（sonnet）；`lib/guard.js`、`lib/stages.js`、`lib/ledger.js`、`scripts/ledger.js`、`lib/registry.js`、`lib/live.js`、`scripts/task.js`，皆部分讀（sonnet）；這幾個檔的 git 歷史、`tests/`、`package.json`、`CONTRIBUTING.md`（sonnet）；全庫 markdown 計數、`scripts/*-check.js` 檔頭、`agents/fankeel-slimmer.md`、`hooks/inject.js`（sonnet）；`docs/90-agent/todo/verify-10.md`、`docs/README.md:335-365`、`docs/90-agent/todo/`（sonnet）；`docs/90-agent/reference/plain-language.md`、`scripts/judge.js`、`lib/askhuman.js`、`lib/chartroom/`（sonnet）。
checklist: 1 第一份判決各列怎麼判 — answered
2 第二份判決與字幕原話 — 部分：前判引句拿到；字幕檔已刪，「markdown」「70%」「TLA／Lean」的原話查不到
3 11-13 判決拒絕的理由 — answered
4 前面量過什麼 — answered（兩份都沒算過產生對檢查）
5 現在的產生／檢查比例 — answered（我自己重算一次，金額相同）
6 fankeel 自己有沒有 task 層、有沒有禁用寫法的宣告 — answered（都沒有）
7 Trovara 的 task 層 — answered（沒有這一層）
8 retro 的出口與註解規則 — answered
9 哪些規則有程式執行 — answered
10 fankeel 自己的難處 — answered（`hooks/gate.js` 與 `taskCheckRefusal` 本體沒讀）
11 修補歷史與測試 — answered（修補分類只看提交標題）
12 markdown 的量與分類 — answered
13 已落地什麼、之後變了什麼、已開哪些 TODO — answered
14 回覆格式的規則 — answered
cold read: 不適用（ask human: nothing，沒有題目可冷讀）
ask human: nothing

## 白話

四句裡只做第三句，而且先拿 fankeel 自己開刀：把「這個寫法不准用、要改用哪個」列成一張表，每個任務交件時由程式對一次。
理由像工廠安全：貼一張「請小心」的告示，不如裝一個手伸不進去的護罩。fankeel 現在糾正 agent 的出口幾乎都是告示，63 條規則裡 40 條只有文字。
九天前做好的「交件時自動檢查」至今沒有任何專案在用，fankeel 自己和 Trovara 都沒開。fankeel 的程式裡還有一段註解自己寫著「這條規矩沒有東西強制」，而且以前被繞過九次。
第一句不刪文件：三千多份 markdown 絕大多數是紀錄，不是每次都餵給 agent 的規則。該刪的是「已經有程式把關的那句話」。
第二句量出來了：最近 14 筆工作共 822 美元，花在檢查的佔 9%，花在產生的佔 41%。這個數字只當儀表看，不當目標，因為程式檢查不花 token。
第四句講的是用數學工具證明程式不會走進壞狀態（TLA、Lean）。fankeel 不引進，改成把少數狀態全部列出來測，排在下一件。

## Summary

根目錄 `F:\ymlab\fankeel`，樹在 dbe46da2d。派了 14 個 reader（13 個 sonnet，花費量測用 opus）。每個 reader 我各開一處抽查，內容都與 reader 說的相符；唯一出入是 §3 的筆數。

### 0. 跟前兩判的關係

沒有重判交件聯鎖。這次能動判定的新事實有三件。

1. **聯鎖沒有用戶。** fankeel 自己的 `.fankeel/suite.json:1-8` 只有 `nightly` 與 `docs` 兩層。Trovara 的 `.fankeel/suite.json:1-6` 只有 `clean:false` 與一條 daily vitest，是 11-17 的提交 adbdd4a7 加的，在聯鎖落地之後。`docs/90-agent/records/2026-11.md:1855` 自己寫「沒驗過：條件 7（Trovara 真實專案驗收）」，`:1857` 把它排成給使用者親手做的一條。reader 在 11-16 之後的紀錄裡搜不到任何一次聯鎖真的擋下任務。brief 稱 Trovara 為首試專案並問它的 task 層列了什麼，答案是沒有這一層；它的 lint 設定自 11-16 起也沒有提交。
2. **口號 2 第一次量得出來。** 11-19 的設計起，每筆工作紀錄多了分 agent 型別的花費（`hooks/leave.js:71-75`）。
3. **口號 4 從沒看過 fankeel 自己的程式。** 前判拒絕的理由是「目標專案的事」與「規格求解器不划算」。第一份判決在 `2026-11-15-all-code-is-slop-pyramid.md:306` 明寫 statechart「是下一個值得另開判決的題目」。

### 1. 四句對照

| 口號 | 演講原話（查得到的） | fankeel 現況 | 前判 | 這次 |
|---|---|---|---|---|
| 1a 刪註解 | 「ban 99% of comments」08:20；理由是會過期、沒人讀、是逃生口、無法強制（`2026-11-15-all-code-is-slop-rejudge.md:129`） | implementer 只准寫「為什麼」（`agents/fankeel-implementer.md:82-84`）。lib 與 scripts 共 28,375 行，註解 5,739 行，佔 20.2%。沒有檢查限制註解，只有跳過檢查的註解會分級 | 全禁已拒，理由是與本庫「註解寫為什麼」的慣例相反（`2026-11-13-ai-engineer-summit-2026.md:206`） | 不改。新增一個實例：有一段註解該變成檢查（§4） |
| 1b 刪 markdown | 查不到原話。最接近的是 03:12「make that a deterministic check instead of adding another line to your rules」（`…rejudge.md:131`） | 追蹤中的 markdown 3,404 份，規則類只有 71 份；63 條注入規則裡 40 條只有文字 | 沒判過 | 刪文件：不做。規則改成檢查：方向採納，pick 是第一步 |
| 2 七成 token 驗證 | 查不到原話。前判只引到「Verification, both runtime and formal, are great tools to layer on」02:03–02:59 | 實測檢查類 9.3%、產生類 41.2%（§3） | 「講者引述，不當依據」（`…pyramid.md:283`） | 量了。當讀數，不當目標 |
| 3 禁難用對的寫法 | `useEffect` 在產品程式碼被禁、只准在 Dune 內部 API 用，靠 lint，05:52（轉述）；09:10「every time we correct our agents, it turns into one of these deterministic checks」 | task 層的一條是 `{dir, run}`（`lib/suite.js:176`、`:194`）；沒有禁用寫法的宣告方式；hook 不看寫入內容；fankeel 沒有任何 linter；retro 只出文字 | 11-13 判給專案自己的 linter（`…summit-2026.md:205`、`:268`）；11-15 pick 交件聯鎖；「糾正變檢查」列為後續（`…pyramid.md:305`） | **pick** |
| 4 難處用 TLA／Lean | 查不到原話。brief 的摘要寫 10:50–11:51 | 這幾塊共 822 個測試案例，沒有一個窮舉狀態、產生隨機輸入或模擬兩個 session 交錯；`package.json` 零相依 | 已拒：專案特定（`…pyramid.md:277`）、轉寫成本高於讀一遍（`…summit-2026.md:264`） | TLA／Lean 不引進。純函式窮舉測試是新判定，排下一件 |

```chartroom
{"chartroom":1,"title":"四句口號對照 fankeel 現況","root":"v"}
{"view":"v","dir":"LR"}
{"node":"s1","in":"v","shape":"round","label":"1 刪掉註解與 markdown"}
{"node":"s2","in":"v","shape":"round","label":"2 七成 token 花在驗證"}
{"node":"s3","in":"v","shape":"round","label":"3 禁掉難用對的寫法"}
{"node":"s4","in":"v","shape":"round","label":"4 難處用 TLA / Lean"}
{"node":"n1","in":"v","label":"63 條規則，40 條只有文字"}
{"node":"n2","in":"v","label":"實測：檢查 9%，產生 41%"}
{"node":"n3","in":"v","label":"交件聯鎖落地九天，沒有專案開"}
{"node":"n4","in":"v","label":"822 個測試，沒有一個窮舉狀態"}
{"node":"d1","in":"v","shape":"note","label":"不刪文件；規則有了檢查才刪句子"}
{"node":"d2","in":"v","shape":"note","label":"只當讀數，不當目標"}
{"node":"d3","in":"v","shape":"hexagon","label":"這次做：fankeel 自己的禁用寫法表"}
{"node":"d4","in":"v","shape":"note","label":"不用 TLA；純函式窮舉排下一件"}
{"edge":"e1","in":"v","from":"s1","to":"n1"}
{"edge":"e2","in":"v","from":"s2","to":"n2"}
{"edge":"e3","in":"v","from":"s3","to":"n3"}
{"edge":"e4","in":"v","from":"s4","to":"n4"}
{"edge":"e5","in":"v","from":"n1","to":"d1"}
{"edge":"e6","in":"v","from":"n2","to":"d2"}
{"edge":"e7","in":"v","from":"n3","to":"d3"}
{"edge":"e8","in":"v","from":"n4","to":"d4"}
{"edge":"e9","in":"v","from":"d1","to":"d3","label":"句子搬去這裡"}
```

這塊板子的結構我用 `lib/board.js` 的 `checkBoard` 空跑過，回 `ok:true`、零問題；之後只改了三個標籤的文字。

### 2. 口號 1：把「刪 markdown」和「規則改成檢查」分開

**演講說的是哪一個。** 前判引到的字幕只支持後者：03:12 與 09:10 兩句都是「把糾正做成確定性檢查，不要再加一行規則」。「刪掉大部分 markdown 檔」這句話在兩份前判的引句裡都沒有。字幕原檔在 11-15 的暫存目錄，已經不在，所以我不能斷言講者沒說，只能說查得到的部分沒有。Threads 貼文的第一句是貼文者自己的濃縮。

**fankeel 的 markdown 是什麼。** 追蹤中的 3,404 份（我用 `git ls-files` 重數，總數與分類數相同）：

| 類別 | 份數／行數 | 性質 |
|---|---|---|
| skills | 29／6,088 | 規則，用到才讀 |
| agents | 18／2,194 | 規則，派工時讀 |
| `docs/90-agent/reference` | 24／8,050 | 規則與現況說明，用到才讀 |
| judgements、records、reports、decisions | 1,457／約 109,000 | 紀錄 |
| todo、plans | 826／約 31,700 | 工作佇列 |
| `docs/99-archive` | 870／510,521 | 已退役，搜尋預設不進去 |
| guide、architecture | 15／3,469 | 給人看的說明 |

- 規則類是 71 份、約 16,300 行，佔份數 2%。
- 沒有 CLAUDE.md。每回合注入的那一塊上限 2,400 字元，由程式從 `lib/stages.js` 組出來，不讀任何 markdown。
- 所以演講擔心的事（過期文字每次都誤導 agent）在 fankeel 身上只對得上規則類。紀錄類像藥廠的批次紀錄：不放在產線上，但不能燒。

**規則有多少是程式在把關。** `docs/90-agent/reference/enforcement.md` 的 63 條注入規則，reader 逐列數的結果：

- hook 強制 7 條，script 強制 4 條。
- 12 條有「跑了才查」的腳本。該頁 `:14` 自己寫：沒有東西讓它跑，跳過規則的站也就跳過檢查。
- 40 條只有那句話。
- 交件聯鎖另有 7 列沒編號，其中 4 列是純文字。

第一份判決 `…pyramid.md:288` 已經說過：42 條只有文字，其中約 23 條可以機械判定，「那是一串小項目，不是一件設計」。這個判斷不變。

**fankeel 已經有的做法是對帳，不是刪。** `tests/enforcement.test.js` 會拿表去對 `lib/stages.js`，規則沒有列、列的規則不見了、強制者的路徑不存在都會紅（`enforcement.md:18`）。另有 `docs-check.js`、`cite-check.js`、`skills-check.js`、`todo-check.js`、`version.js` 在對文件與程式。

**判定。** 刪文件不做。句子可以刪的時機，是它有了程式強制者之後：那時句子縮成一個指向檢查的指標，解釋搬進檢查的錯誤訊息。pick 的表裡「該改用什麼」那一欄就是這個搬法。

### 3. 口號 2：實測

**量得出來，但只有最近 14 筆。** 分型別的花費 11-19 才開始記。11-16 到 11-19 之間 $763.57 的 agent 花費沒有型別，不能分。

我用 `registry.readAll('.', {shelf:true})` 重算一次，金額與 reader 完全相同。reader 寫「15 筆任務」，我數到帶型別的紀錄是 14 筆，合計同為 $822.38。reader 說這些是 11-20 到 11-25 結束的工作，日期我沒有自己核對。

| 分類 | 金額 | 佔比 | 內含 |
|---|---|---|---|
| 產生 | $338.83 | 41.2% | planner 122.77、implementer 121.02、mockup 91.95、fixer 2.88、writer 0.21 |
| 主對話 | $250.70 | 30.5% | 沒辦法再分成「在寫」還是「在查」 |
| 沒歸類 | $104.65 | 12.7% | brain 64.95、unknown 34.03 等 |
| 檢查 | $76.73 | 9.3% | reviewer 58.83、render-reviewer 15.24、verifier 2.22、mutator 0.44 |
| 讀與判 | $51.46 | 6.3% | judge 34.86、reader 15.90、researcher 0.70 |

按站分：build 33.3%、plan 19.9%、design 18.0%、ask 11.2%、survey 7.3%、land 4.7%、verify 4.6%、audit 1.0%。

**同一批資料，三種分母，三個答案。**

- 全部花費裡，檢查類佔 9.3%。
- verify 加 audit 兩站佔 5.6%。
- 只看「寫程式對查程式」這一圈（implementer、fixer、writer 對上四種檢查 agent），檢查佔 38.2%。10-19 那一週用同樣算法是 45.9%（由 `2026-10-19-weekly-token-composition.md:107-120` 的列相加）。

**一個資料分不出來的訊號。** verifier 在 10 月那週是 $51.40，這 14 筆只有 $2.22。可能是整站代理（brain）代跑了驗證而沒歸到 verifier，也可能是真的驗得少了。reader 沒能確認 brain 派出去的 agent 有沒有記在各自的型別下。

**資料裡沒有的，都讓比例偏向產生。** 主對話沒有分寫與查；brain 與 unknown 約 $99 沒歸類；`suite.js` 跑測試不花 token，永遠不會出現。

**該不該當指標。** 當讀數可以，當目標不行，理由三個。

1. 最好的檢查是程式跑的，花費是零。fankeel 把檢查從模型搬到程式之後，這個比例會下降，而檢查其實變多了。
2. 它對分類太敏感：同一批錢可以說 9%，也可以說 38%。
3. 演講的「大部分 token 投入驗證」在查得到的字幕裡沒有原話，「70%」是貼文者的數字。

真正該看的是結果：落地後幾天內又出現幾個修補提交、verify 退回幾次。這次沒量。

**一個小缺口。** `scripts/spend.js` 只有兩種檢視，沒有分型別的。上面這張表要自己寫一段程式才拿得到。前兩份 token 判決也都沒算過產生對檢查。

### 4. 口號 3：禁用寫法

**現況。**

- 沒有現成的宣告方式。reader 在 lib、scripts、hooks、skills 搜 ban、forbid、deny、restricted、disallow，只找到 guard 的拒絕模式與敏感字表。最接近的 `lib/sensitive.js` 是一張給機密用的純字表，在提交時查。
- 沒有 hook 讀寫入的內容，只看路徑、工具、指令字串。
- fankeel 自己沒有 eslint、biome 或任何 lint 設定；`package.json` 的 scripts 只有 test、test:fast、clean。
- Trovara 的 eslint 沒有任何 `no-restricted-*`、自訂規則或 import 邊界，最接近禁用的只有 `no-explicit-any`。Trovara 根目錄也沒有 CLAUDE.md 或 AGENTS.md。

**retro 是不是正好違反 09:10 那句。是。**

- `agents/fankeel-retro.md:52-56`：每個候選寫成最小的文字修改；「A candidate that needs code — a hook, a script, `lib/` — is not a hunk; it is one `backlog:` line.」
- 沒有任何一步問「這條能不能由程式擋」。backlog 行要使用者開口才變成 TODO。
- reader 找到的過去案例裡，retro 自己產出的全是文字修改；程式檢查都是 backlog 行另外變成 TODO 之後才有。
- 第一份判決 `…pyramid.md:305` 說 pick 落地後值得開一張 TODO，把 backlog 行改成必答「能不能做成一條每任務檢查」。這張 TODO 沒有開（todo 目錄的 retro 類最高號是 3，講的是別的事）。

**fankeel 自己的 `useEffect`。** `lib/registry.js:409-414` 的註解原文：

> It is advisory. Nothing enforces it — it works because every writer goes through `update` or `replace` below, both of which take it. … `writeSession` is in this module and takes nothing, and nine writes in `scripts/task.js` used it directly. The rule is the entry point.

這是一個需要內行才用得對的低階寫法，規矩只寫在註解裡，而且被繞過九次。演講的處方是：只准在框架層用，產品程式碼碰到就紅。

我搜了兩個寫法現在的出現處：

- `writeSession(`：`lib/registry.js` 3 處，`lib/migrate-pack.js` 1 處。`scripts/task.js` 已經是 0 處，所以這一列起點是綠的，作用是防止再犯。
- `renameSync(`：`lib/registry.js` 1 處（收攏後的原子寫入），另有 9 個檔共 11 處。提交 8f74caabf 曾把五處手寫的原子寫入收成 `registry.writeAtomic`。這 11 處我沒有逐一讀，哪些正當要設計階段判。這一列會是「起點就紅」，正好用到聯鎖「不准變多」的規則。

### 5. 口號 4：fankeel 自己的難處

| 區塊 | 性質 | 出過的事 |
|---|---|---|
| guard 的指令判定（`lib/guard.js:330-718`） | 對字串是純函式 | 9 月起 96 次提交，約 70 次是修補，多半是引號、heredoc、cd、mktemp 這類漏洞與誤擋（只看提交標題） |
| 換站路線與 gate（`lib/stages.js:221`、`scripts/task.js:1191-1193`） | 7 站，來去加上 gate 答了沒，約 100 格，純邏輯 | c07bcf014 才補上「gate 沒答不能往前」 |
| 存活判定 `presumedGone`（`lib/live.js:178`） | 給定輸入是純函式，時間可注入，三種結果 | 4e53289c4：被重用的 pid 讓已停的列一直顯示執行中 |
| registry 鎖（`lib/registry.js:404-417`） | 綁檔案系統與時鐘；勸告性；等不到鎖時靜靜放棄這次寫入 | 寫入遺失、群組號重用、第二次離開覆蓋第一次等多個修補 |
| ledger（`lib/ledger.js:137-153`） | 先讀、再覆寫、再附加，沒有鎖 | 沒有紀錄；兩個 session 寫同一份計畫時理論上會互蓋 |

**為什麼不引進 TLA+ 或 Lean。**

- 兩者都是 Node 以外的工具鏈，`package.json` 沒有任何相依。
- 模型是程式以外的第二份東西，會跟程式脫節。這正是口號 1 在罵的事。
- 真正出事最多的兩塊，一塊是字串解析（guard），一塊綁著 Windows 檔案系統（鎖）。前者模型檢查幫不上，後者要先為檔案系統建模。

**白話版值得做，但排第二。** 用 `node --test` 的迴圈就能做，零相依：

- 換站路線約 100 格全部列出來，逐格斷言不變量。
- guard 用「包一層不該改變判定」的關係：同一道指令前面加 `cd x &&`、包括號、換引號，判定必須相同。基底指令乘上包法，幾千個案例。
- 成功條件可以先驗：把過去 10 個 guard 修補逐一還原，窮舉表不靠手寫案例要自己抓到至少 7 個。抓不到一半就放棄這條路。

排第二的原因：演講自己的順序是先有確定性的規範層，再談驗證層，而 fankeel 自己的程式連第一層都還沒有。

### 6. 借來的做法

1. **職業安全的控制層級。** 危害的處置由強到弱：消除、替代、工程控制、行政控制、個人防護。告示與訓練屬於行政控制，是倒數第二弱。一句規則就是告示；禁用寫法是消除；「只准在框架層用」是工程控制。借的做法：每個糾正先試最高一層，試不成才寫句子，並寫下為什麼試不成。
2. **藥廠的矯正預防措施。** 偏差單的矯正措施只寫「再訓練」通常過不了稽核，而且每個措施要排一次有效性檢查。retro 加一句話就是「再訓練」。借的做法是下面第 6 條成功條件的 30 天檢討。
3. **複式簿記。** 每條規則兩筆分錄：一句話，一個強制者。`tests/enforcement.test.js` 已經是試算表。fankeel 對口號 1 的回答是把帳對平，不是把帳本燒掉。
4. **編譯器測試的蛻變測試。** 不知道正確答案時，檢查「等價的輸入要得到等價的輸出」。借給口號 4 的 guard 那一塊。

### 7. pick 的形狀

**一件事：糾正寫法的出口，從一句話改成表裡的一列。** 三個部分。

1. **一支零相依的腳本與一張表。** 表的每一列有四欄：寫法（逐行比對的樣式）、只准在哪些路徑用、該改用什麼、出過什麼事（提交或紀錄）。腳本每找到一處印一行，帶上「該改用什麼」，有任何一處就以非零結束。腳本放在外掛裡，任何專案都能用。
2. **fankeel 自己第一個用。** `.fankeel/suite.json` 加 task 層，一條 `{dir: ".", run: <那支腳本>}`。頭兩列用 §4 的兩個寫法，第三列以後由設計階段從歷史裡找，每列都要有事故依據。
3. **retro 的 diff 多一個合法目標。** 寫法類的糾正可以提成表的一列，照現有的「提 diff、使用者核可」流程走。retro 仍然不寫 hook 或腳本。

**不做什麼。**

- 不做寫入當下就擋。11-16 的決定已放棄（`records/2026-11.md:1854`），而且影片沒說檢查在寫入當下跑（`…rejudge.md:127`）。
- 不改 `lib/suite.js`，不加新的層或新的鍵；task 層的一條仍是 `{dir, run}`。
- 不替 Trovara 寫它的列。那屬於已排給使用者的驗收。
- 不取代 linter（見 §8）。

**成功條件（都能失敗）。**

1. 種一個違規：在暫存分支的 scripts 檔加一行 `registry.writeSession(`。`suite.js --task` 要印 `task-check: red` 並以 1 結束，`ledger.js complete` 要拒絕那個範圍。任一沒發生即失敗。
2. 起點就紅的那一列：多一處要判變多而擋下，少一處要放行。
3. 真實觸發：落地後 fankeel 接下來 10 個 build 任務的紀錄，每個都有 task 檢查的判定。再出現「none（沒有 task tier）」即失敗。reader 回報現在的 build 紀錄正是這樣寫的（`docs/90-agent/records/task-20261118T155556/build.md:17`，我沒有自己開）。
4. 缺「該改用什麼」或「出過什麼事」的列，腳本自己拒絕。
5. 整張表在 fankeel 上跑不超過 5 秒。每個任務都跑，所以要快。
6. 30 天檢討：表不到三列，而且紀錄裡沒有一次紅或變多，就拆掉。沒在擋東西的檢查比沒有更糟，因為它讓人以為有人把關。

**設計階段要堵的一個洞。** 改表本身要算「改檢查設定」。現有的分級會擋計畫沒點名的設定檔變更（`lib/lenses.js:100-115`），`suite.js --task` 也會拒絕改到 task 層的範圍（`scripts/suite.js:586-598`），但這兩處現在都不認得這張新表。不堵上，agent 刪一列就過關。

**跟前判與已落地的關係。**

- 用的是 11-16 落地的 task 層、基準、跳過註解分級，原樣不動。
- 第 3 部分是第一份判決後續候選 C 的窄版：C 說的是「必答能不能做成檢查」，這裡只給寫法類的糾正一個便宜的可執行出口。
- 它順便是聯鎖的第一次真實使用。fankeel 把聯鎖交給別的專案之前，自己沒在真任務上跑過；落地兩天後光靠審查就補了五個缺口。

### 8. 「交給外部工具」的提醒

11-13 的判決在 `…summit-2026.md:205` 自己標了「這是『交給外部工具』的判定」，並在 `:268` 寫「專案自訂的程式碼硬規則，我判給各專案自己的 linter」。這份判決把其中最小的一塊收進 fankeel：逐行比對的禁用表不需要 linter，Python 與 TypeScript 都能用。

需要看語法樹的規則（import 邊界、React hooks 規則）這份判決仍然交給專案自己的 linter。依長期方向在此點明：這仍是一個交給外部工具的判定。禁用表若活過 30 天檢討，下一步才是討論要不要自己做邊界檢查。

### 9. 抽查與沒查到的

- 抽查相符的行：`…pyramid.md:304-306`、`…rejudge.md:127-131`、`…summit-2026.md:205`、`2026-10-19-weekly-token-composition.md:104-121`、`hooks/leave.js:60-77`、兩份 `suite.json`、`agents/fankeel-retro.md:50-56`、`enforcement.md:9-18`、`lib/registry.js:400-419`、`lib/ledger.js:136-153`、`records/2026-11.md:1849-1857`、`scripts/judge.js:296-309`。提交 c07bcf014、4e53289c4、8f74caabf 的標題，`lib/registry.js` 自 9 月起 80 次提交，markdown 的五個計數，都重跑相符。
- brief 的兩個前提不成立：Trovara 沒有 task 層；`records/2026-11.md:106` 那列（$29.23）是 11-02 的，不是最近一次，那份檔由舊到新排。
- 沒查到或沒做的：
  - 字幕原檔，以及「markdown」「70%」「TLA／Lean」的原話。
  - 14 筆紀錄的日期。
  - `hooks/gate.js` 內部與 `taskCheckRefusal` 的本體。
  - 修補提交的分類只看標題。
  - Trovara 的 `docs/agent/architecture/*.md` 裡有沒有寫法規則。
  - `renameSync(` 那 11 處各自正不正當。
  - `CONTRIBUTING.md:41` 我只看到點名 new dependency 的那一行，沒讀上下文。
- 沒寫 `context.md`：這是一次性的 ask，沒有後續站要重讀。
- 我在 hook 指定的暫存目錄 `F:\ymlab\fankeel\.fankeel\build\task-20261125T054600\scratch\judge-115\` 留了六個 `p1.jsonl` 到 `p6.jsonl`。那是派工清單的分段，因為清單太長，一道指令塞不下。可以刪。

### 10. 值得另開、這次沒開的

我不能寫檔，以下只是候選。

1. 口號 4 的白話版：guard、換站路線、存活判定的窮舉測試，成功條件是 §5 的回溯驗證。
2. `scripts/spend.js` 加分型別的檢視，讓 §3 那張表一道指令就有；順便釐清 brain 派出去的 agent 記在誰名下。
3. `lib/ledger.js:137-153` 先讀再覆寫、沒有鎖：先確認兩個 session 會不會寫同一份計畫的 ledger。
4. `enforcement.md` 的 `last_verified: 2026-11-13` 比它最後一次提交（11-24）舊。

相關檔案：

- `F:\ymlab\fankeel\.fankeel\suite.json`
- `F:\ymlab\SBIR\ProjectWorkspace\Trovara\.fankeel\suite.json`
- `F:\ymlab\fankeel\lib\registry.js`
- `F:\ymlab\fankeel\lib\ledger.js`
- `F:\ymlab\fankeel\agents\fankeel-retro.md`
- `F:\ymlab\fankeel\docs\90-agent\reference\enforcement.md`
- `F:\ymlab\fankeel\hooks\leave.js`
- `F:\ymlab\fankeel\scripts\spend.js`
- `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-15-all-code-is-slop-pyramid.md`
- `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-15-all-code-is-slop-rejudge.md`
- `F:\ymlab\fankeel\.fankeel\build\ask\115-workflow-result.json`
