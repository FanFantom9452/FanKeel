---
judged: 2026-11-15T21:04:00.666Z
model: fable 5.2
agent: fankeel-judge
task: "參照 Lauren Tan〈All Code Is Slop〉演講：深度分析並設計 fankeel 該取的高信任做法"
session: 27982090-7aba-40a1-ac31-890e051253f3
stage: design
human: no
sources: youtube.com/watch?v=O_zcc6Xl12g
---

# 98 — 重問：Lauren Tan〈All Code Is Slop〉每任務檢查聯鎖，帶使用者的回答與影片原檔

## Question

sources: youtube.com/watch?v=O_zcc6Xl12g
record: docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md

# 98 — 重問：Lauren Tan〈All Code Is Slop〉每任務檢查聯鎖，帶使用者的回答與影片原檔

## Question

第一份判決（上面 `record:`，請整份讀，特別是 `pick:`、`## Summary` §1、§6、§9）選了「任務交件聯鎖」：在 `.fankeel/suite.json` 加一層 `task` 檢查，build 每個任務提交後、派 reviewer 之前跑；紅了不派 reviewer、退回 implementer，`ledger.js complete` 沒有該 sha 的綠紀錄就拒絕；新加的「跳過檢查」註解數出來列到 gate。

它問了使用者三題，使用者這樣回答（原文）：

1. 沒過要擋還是只報 → 「**你建議怎麼做 我希望 就是按照需求做到好**」
2. 第一個試的專案 → 「**Trovara**」（定案）
3. 新加的跳過檢查註解怎麼處理 → 「**你推薦怎麼做**」

追問時使用者選了重問判官，補充（原文）：

> supplement: 我那個結論是影片的 這裡 https://youtu.be/O_zcc6Xl12g?si=CcDz3Ht-PmUhW9bg

意思是：使用者貼的中文摘要就是這支影片的摘要。第一份判決的 §1 只找到會議頁與機器逐字稿、影片沒看，並列了一串「只在二手摘要、一手對不上」的說法（四層切法、Dependency Graph Analyzer、`setInterval`、Warp、個人 3,000 PR、3→300 PR/日）。

要你判的：

- **A. 以這支影片為一手來源**，重新核對第一份判決 §1 的「對不上」清單：哪些影片裡其實有、哪些仍查不到。若影片內容改變任何一個做法的判定（尤其第 2、3、4、10、12 列），說出來。
- **B. 替使用者把第 1、3 題決定掉**：使用者明說要你推薦、「按照需求做到好」。給出你的推薦與理由，並把邊界定清楚：
  - 第 1 題：擋的範圍（起點就紅的項目、五輪上限後怎麼辦、跑太久時怎麼辦、只跑被改到的 `dir`）。
  - 第 3 題：跳過檢查註解是「列給人看」「一律擋」還是分級（例如整檔 disable、改 lint 設定檔一律擋，單行 disable 附理由則列出）。演講主張幾乎全禁註解，fankeel 11-13 判決拒絕全禁「寫為什麼」的註解；跳過檢查註解是另一類，請就這一類判。
- **C. 確認或修正 pick**，給出可以直接進 design gate 的最終形狀：動哪些檔、`suite.json` 的 `task` 層格式、Trovara 的第一份清單（以它實際的 package.json／pyproject 指令為準，指令名請在 Trovara checkout 裡核對）、會失敗的成功條件。

`ask human:` 盡量寫 `nothing`：使用者已表明要你決定。只有檔案與影片都答不了、且答案會改變 pick 的事才問，最多一題。

## Background

- 第一份判決：`docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md`（brief 是 `.fankeel/build/ask/97-all-code-is-slop-pyramid-brief.md`，演講中文摘要全文在那份 brief）。
- researcher 第一次的網路紀錄：`.fankeel/build/task-20261115T200411/scratch/97-all-code-is-slop-research.md`。
- facts：`.fankeel/build/task-20261115T200411/context.md`（判官上次寫入七條）。
- `seen.js find youtube.com/watch?v=O_zcc6Xl12g` → not seen；near: `youtube.com/watch?v=ZZ19zhYnDKY — 影片 — 2026-11-13`（AI Engineer Summit 2026 那份判決的來源，`docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md`）。這是新的影片，沒有涵蓋到日期可沿用，整支都要看（逐字稿或字幕即可）。
- Trovara checkout：`F:\ymlab\SBIR\ProjectWorkspace\Trovara`（第一份判決 §3 列的三次 verify 退回紀錄、`frontend/scripts/check-color-tokens.mjs`、README:159-161 的後端指令）。
- 先例：`lib/suite.js:158-164`（`.fankeel/suite.json` 的 `{dir, run}`、`TIERS`）、`skills/fankeel-build/SKILL.md:418`、`:440-448`（render 的 `disposition: ship` 是 `ledger.js complete` 的拒絕條件）、`lib/ledger.js:118-124`、`lib/lenses.js:34-35`、`agents/fankeel-reviewer.md:69-74`。

## Paths to read

- 上面 Background 的所有路徑。
- 影片：https://youtu.be/O_zcc6Xl12g（請派 `fankeel:fankeel-researcher` 或 reader 取字幕／逐字稿；拿不到就說拿不到，不要猜）。
- `skills/fankeel-build/SKILL.md` 的五輪上限（`:486` 一帶，第一份判決說它沒親自開）與 parent 提交（`:279`）。
- `scripts/suite.js` 的鎖（第一份判決 §9 說沒查「每任務檢查要不要沿用 suite 一次只跑一個的鎖」）。

## What counts as an answer

- A：一張「第一份判決 §1 對不上的說法 × 影片裡有沒有（附時間點）」的表。
- B：第 1、3 題各一個推薦，附邊界與理由；這兩個推薦直接寫進 pick。
- C：一個 `pick:`，可直接當 design 的做法：檔案表、`task` 層格式、Trovara 第一份清單、會失敗的成功條件；`would flip if:`。

## Answer shape

照 `fankeel-judge` agent 檔的七個欄位，`ask human:` 最後（預期 `nothing`），然後 `## 白話`（600 字以內，繁體中文，先結論，含你替使用者決定的兩題），然後 `## Summary`（繁體中文，長度不限）。

## Answer

pick: 維持第一份判決的「任務交件聯鎖」，並把兩題定掉。(1) 擋：`.fankeel/suite.json` 的 `task` 層在每個任務提交後、派 reviewer 前由程式跑，只跑 `dir` 被改到的項目；起點是綠、任務後變紅就不派 reviewer、退回 implementer，`ledger.js complete` 沒有該 sha 的通過紀錄就拒絕；起點就紅的項目不追舊帳，但輸出行數不准比任務前多；五輪仍紅不寫 ruling 放行，任務留成未完成到 build gate；單項逾時（建議 180 秒）不擋只列；不拿 suite 的鎖。(2) 跳過檢查註解分級：整檔關掉、沒指名規則、沒寫理由、改到計畫沒點名的檢查設定檔 → 擋；單行、指名規則、帶理由 → 列在 build gate 並進 reviewer brief。第一個試的專案 Trovara，清單五條：前端 `npm run lint`、`npm run typecheck`、`npm run check:tokens`，後端 `uv run --extra dev ruff check src`、`uv run --extra dev mypy src`。
why: 影片（AI Engineer 頻道，2026-11-14 上傳，17:31，自動字幕）把 §1 六項裡三項補成「有」（四層 02:03、Dependency Graph Analyzer 06:41、個人 3,000 PR 00:42），一項部分（3 變 300 在 03:36，沒說「每日」），兩項仍沒有（setInterval、Warp 字幕 0 命中）；第 2、3、4、10、12 列的判定都不變。
擋：使用者要「按照需求做到好」，演講的需求是確定性檢查擋下新違規（15:17「prevent new occurrences of anti-patterns and then clean up those old patterns」）；Trovara 三次退回都是「報告說過、實際沒過」，只報不擋等於現狀多一行字。
起點就紅由第一份判決的「只報不擋」改成「不准變多」：Trovara 五條裡三條現在就紅（check:tokens exit 1、ruff 80 errors、mypy 505 errors），只報不擋會讓試點五分之三不設防，而 11-01 那次退回正是「ruff 沒有新增違規」被擊倒（Trovara docs/90-agent/records/task-20261101T081750/verify.md:30）。
分級：一律擋會卡住正當用法（Trovara 現有約 107 個 `# noqa`、56 個 `# type: ignore`、40 個單行 eslint-disable）；只列又擋不住最省事的過關法，因為 reviewer 明文不報被關掉的行（agents/fankeel-reviewer.md:72-74）。影片沒談這類註解，這是 fankeel 自己的延伸。
每任務跑得起：Trovara 量到 lint 9 秒、typecheck 12 秒、tokens 1 秒、ruff 1 秒、mypy 27 秒，第一份判決的「要好幾分鐘就改收尾跑」不成立；不拿鎖是因為那把鎖全機共用（lib/suitelock.js:24），每個任務會排在別的 session 9–13 分鐘的 suite 後面。
would flip if: 行數比對在 Trovara 試跑時誤擋（沒新增違規卻多行），或漏掉「修一個、補一個」而再被 verify 退回 → 起點就紅的項目退回「只報不擋」，改由專案用檢查工具自己的基準機制。
「指名規則但沒寫理由就擋」在 Trovara 頭幾個任務反覆退回正當用法 → 這一級降為列出；使用者要每一條跳過都親自同意 → 改一律擋。
unread: 影片畫面沒人看，只有自動字幕 `en-orig`，金字塔那張投影片沒看。第一份判決我自己只開了 144-187、255-284、315-348 三段，§3 與 §9 靠 reader 回報。`lib/ledger.js:118-124`、`scripts/ledger.js:803-821`、`lib/lenses.js:25-45`、`skills/fankeel-build/SKILL.md:279`、`:418`、`:440-448`、`agents/fankeel-reviewer.md:74-80` 只有 reader 讀。build 對 `blocked:` 任務的既有處理、計畫 `Files` 區塊怎麼被強制（只看到 SKILL.md:240 一行片段）沒查。
delegated: `docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md`（sonnet，整份）；`.fankeel/build/ask/97-all-code-is-slop-pyramid-brief.md`、`.fankeel/build/task-20261115T200411/scratch/97-all-code-is-slop-research.md`、`.fankeel/build/task-20261115T200411/context.md`（sonnet）；`docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md`、`docs/90-agent/todo/verify-10.md`、`agents/fankeel-reviewer.md`、`agents/fankeel-implementer.md`、`docs/90-agent/reference/plain-language.md`、skills／agents／lib／scripts／hooks 的 grep（sonnet）；`skills/fankeel-build/SKILL.md`、`lib/ledger.js`、`scripts/ledger.js`、`lib/lenses.js`、`tests/ledger-render.test.js`、`agents/fankeel-brain.md`（sonnet）；`lib/suite.js`、`scripts/suite.js`、`lib/suitelock.js`、`.fankeel/suite.json`、`tests/suite-tiers.test.js`、`tests/suitelock.test.js`（sonnet）；Trovara checkout `F:\ymlab\SBIR\ProjectWorkspace\Trovara`（`frontend/package.json`、`backend/pyproject.toml`、`README.md`、`frontend/scripts/check-color-tokens.mjs`、三份 verify 紀錄，加五條指令各實跑一次）（sonnet）；影片字幕下載與比對，存成 `F:\ymlab\fankeel\.fankeel\build\task-20261115T200411\scratch\98-video\O_zcc6Xl12g.en-orig.vtt`（sonnet）；網路（fankeel-researcher，opus，寫成 `F:\ymlab\fankeel\.fankeel\build\task-20261115T200411\scratch\98-all-code-is-slop-video-research.md`）。
checklist: 1 第一份判決的 pick、§1、表、§3、§6、§9——answered；2 中文摘要的說法清單——answered；3 第一次網路紀錄的標記——answered（沒有逐項表，標記在 :35-56）；4 context.md 有無第八條——answered（當時只有七條，這次加到十五條）；5 影片——answered（字幕拿到；researcher 讀不到 YouTube 字幕，改用會議的直播逐字稿，兩邊一致）；6 11-13 判決對註解與專案 lint 的判定——answered；7 現有的跳過註解規則與白話規則——answered（沒有任何程式在數這類註解）；8 parent 提交、每任務順序、五輪上限——answered；9 complete 拒絕的形狀——answered（reader 回報，我沒開）；10 suite 格式與鎖——answered；11 Trovara 指令、基準、時間——answered（三條起點就紅是不是這個分支未提交的改動造成的，沒查）；cold read: 沒做，`ask human:` 是 nothing，沒有題目可冷讀。
ask human: nothing

## 白話

維持原本的選擇，並把兩題替你定了：每個任務寫完，fankeel 先跑專案自己列的檢查，沒過就不送審、直接退回去修。
這像交作業前先過自動閱卷機，機器沒過老師就不收。
第一題選「擋」，因為 Trovara 有三次是到驗收才發現檢查沒過。原本就有的舊錯不追究，但不准變多。修五輪還沒過，這個任務不算完成，留到 build 結束時給你決定。單項檢查跑超過三分鐘就中止，只列出不擋。
第三題選「分級」。整個檔案關掉檢查、沒指名規則、或沒寫理由的，一律擋。單行、指名規則又寫了理由的，列在核准畫面給你看。
影片核對完：四層、Dependency Graph Analyzer、個人 3,000 個 PR 影片裡都有。setInterval 和 Warp 沒有。「3 變 300」有，但講者沒說「每日」。原本的判定一項都沒變。
Trovara 第一份清單是前端三條、後端兩條。其中三條現在就是紅的，所以先照「不准變多」處理。

## Summary

### 1. A：第一份判決 §1「對不上」的說法 × 影片

影片是「All Code Is Slop (Except Mine) - Lauren Tan, SpaceXSI」，AI Engineer 頻道，2026-11-14 上傳，長 17:31。字幕只拿到自動產生的 `en-orig`（`en` 那一軌回 HTTP 429）。行號是字幕檔 `F:\ymlab\fankeel\.fankeel\build\task-20261115T200411\scratch\98-video\O_zcc6Xl12g.en-orig.vtt` 的行號；字幕是滾動式，每句重複約三次，取第一次出現。

| 第一份判決說對不上的 | 影片裡 | 時間 | 字幕原句 | 字幕行 |
|---|---|---|---|---|
| 「四層」的切法 | 有 | 02:03–02:59 | "The first two layers are deterministic, so using your code itself. So, things like good API design, architecture, refactoring, or using lint rules, type…"；"Verification, both runtime and formal, are great tools to layer on"；"And then finally, you want to layer with a little bit of prose" | 410-438、490-498、554-562 |
| Dependency Graph Analyzer | 有 | 06:41 | "or banned by our dependency graph analyzer and some lint rules" | 1378-1386 |
| `setInterval` | 沒有（0 命中） | 07:24 | 講者只說 "set timeout, request animation frame, request idle callback" | 1546（reader 回報） |
| Warp | 沒有（0 命中） | 16:07 | "Graph Bot ... tons of connectors, routines that can kick off cursor, cloud agents" | 3506（reader 回報） |
| 個人 3,000 PR | 有 | 00:42–00:46 | "…month and I shipped 3,000 pull requests" | 111-114 |
| 每日 3 個 PR 變 300 個 | 部分 | 03:36–03:46 | "I remember going into work in [2024] … three pull requests that my colleagues wrote … And today, that number is more like 300." | 730、762 |
| Graphbot 是辨識錯字 | 定不了 | 00:16 | 字幕寫成 "Grokbot" 與 "Graph Bot" 兩種 | 26（reader 回報） |
| PSAC 是 pstack | 一致 | 13:04 | "P stack, potato stack" | reader 沒釘行號 |
| Pros 是 prose | 一致 | 02:59 | "a little bit of prose" | 562 |

三點說明：

- 四層：摘要的四層與順序成立。講者沒說「four」這個字，但說了「前兩層是確定性的」，第一層是程式本身（API 設計、架構、重構），第二層是 lint、型別，接著驗證，最後一點文字。第一份判決寫「一手文字把架構、lint、型別、測試併成一個確定性底層」，讀得比影片粗。一位 reader 把這項標成「部分，三組不是四層」；它數的是組（確定性、驗證、文字），前兩層合成一組，內容與另一位 reader 相同。
- 「每日」：我對字幕 grep `per day`，0 命中；`a day` 只出現在「version about once a day」（2994 行）。3 與 300 有，2024 有，「每日」是摘要的讀法。
- Warp：connectors 與 routines 在影片裡是講者自家產品的功能。摘要的「Warp」字幕裡找不到。

數字仍是講者自述，沿用第一份判決的做法，不當依據。

### 2. 影片對第 2、3、4、10、12 列的影響

沒有一列的判定翻掉。

- 第 2 列（寫的當下就拒絕難用對的 API）：影片說 `useEffect` 在產品程式碼被禁、只准在 Dune 內部 API 用（05:52），靠 lint 執行。影片沒說檢查在「寫入的當下」跑。所以第一份判決第二條翻案條件（改做寫入當下的禁用清單）在影片裡沒有依據，維持每任務跑。
- 第 3 列（目錄加 import 邊界）：影片確認，而且多一件事：邊界是「dependency graph analyzer」加 lint 兩樣工具擋的。`task` 層的 `{dir, run}` 不挑工具，專案的依賴圖檢查可以直接列成一條。Trovara 後端已有 `backend/tests/test_module_boundaries.py`（第一份判決第 3 列引的，我沒跑），是下一條候選。
- 第 4 列（不讓 agent 用註解辯護）：影片說的是「ban 99% of comments」（08:20，字幕 1754 行），不是全禁；理由是會過期、沒人讀、是 escape hatch、無法強制。影片完全沒提 `eslint-disable`、`@ts-ignore`、`any`（兩位 reader 各自全文搜尋都沒有）。全禁維持已拒。可借的新東西一件：lint 的錯誤訊息直接叫 agent「fix the root cause」（08:56，字幕 1890-1906 行），所以退回 implementer 的訊息固定帶一句「修根本原因，不要關掉檢查」。
- 第 10 列（UI 屬性測試、fuzz）：影片確認 Bombadil 抓到幾個 UI bug（10:45），release 後 fuzz 再自動合併修復 PR（16:21–16:42）。這類檢查慢又不固定，不放 `task` 層，維持「專案自己列進 nightly」。
- 第 12 列（把每次糾正變成檢查）：有直接引句了，03:12「make that a deterministic check instead of adding another line to your rules」、09:10「every time we correct our agents, it turns into one of these deterministic checks」。仍是後續（候選 C），因為它需要一個跑檢查的地方，也就是這次的 pick。15:17 的順序「先擋新增、再清舊的」是下面「起點就紅」規則的依據。

### 3. B 第 1 題：擋，以及四個邊界

推薦擋。理由在 `why:`。邊界如下。

**起點就紅的項目。** build 開始、第一個任務記 BASE 之前（`skills/fankeel-build/SKILL.md:199`），把 `task` 層每一條跑一次當基準，記下結束碼與輸出行數。之後每個任務：

- 基準是綠，任務後變紅 → 擋。
- 基準就紅，任務後輸出行數沒變多 → 過，gate 上列一行「起點就紅：這條、N 行」。
- 基準就紅，任務後行數變多 → 擋，退回時寫明「任務前 N 行、現在 M 行」。
- 行數變少 → 過，新的數字成為下一個任務的基準。

這與第一份判決 §6 的「起點就紅只報不擋」不同。我改它的理由：Trovara 實測五條裡三條起點就紅，只報不擋會讓這三條每次 build 都印同一行、什麼都不擋。比行數而不比內容，是因為 ruff 這類工具會印出附近的程式碼片段，鄰近程式碼一動，內容就不同，逐行比對會誤擋；行數只有違規變多才會變多。代價是「修一個、補一個」數不出來，這種情況仍由 verify 接。沒有基準的項目（build 中途才加進清單）紅了就算紅。

**五輪上限。** 檢查紅了就重啟同一個 implementer（`skills/fankeel-build/SKILL.md:650`），算進既有的五輪（`:486`）。既有規則是第五輪後把剩下的寫成 ruling 並標完成（`:500-502`）；檢查紅不適用這條。`complete` 照樣拒絕，沒有 ruling 能蓋過，和 render 一樣（`tests/ledger-render.test.js:207` 的測試名是「a skip ruling no longer lets a page task through」，reader 回報）。任務留成未完成，build 繼續做不依賴它的任務，build gate 的 `done: <n> of <m>`（`:714-722`）會少一個並附紅的輸出尾段，由使用者在那裡決定。build 中途不另外問人。build 對 implementer 回 `blocked:` 的既有處理我沒開，design 要對一下這條能不能直接沿用。

**跑太久。** 單項有時限，建議 180 秒；Trovara 最慢的一條量到 27 秒。逾時就中止，記成「逾時」：不擋、不退回，在 gate 列出，因為 implementer 修不了「慢」。180 秒是我提的數字，沒有用冷快取量過。現有的 suite 跑法沒有時限（`lib/suite.js:333`，reader 回報）。

**只跑被改到的 `dir`。** 用 `git diff --name-only <BASE>..<sha>`，有任一路徑在某條的 `dir` 底下才跑那一條；`dir` 是 `.` 的每次都跑。沒有一條適用時記一筆「沒有要跑的」，`complete` 照過。現在沒有這種機制（reader 回報 `lib/suite.js` 唯一的 `git diff --name-only` 在 `:500`，用途是判斷紀錄過期）。

**鎖。** 不沿用。那把鎖在 `os.tmpdir()` 底下，全機一把（`lib/suitelock.js:24`），起因是多個 session 同時跑測試讓測試隨機失敗（`lib/suitelock.js:2-4`）。lint 與型別檢查沒有看時間的斷言。拿鎖的話，每個任務的二三十秒檢查會排在別的 session 的整套 suite 後面，一套要 9–13 分鐘（`scripts/suite.js:60`，reader 回報）。相對地，文件要寫明 `task` 層不放測試。

### 4. B 第 3 題：分級

只看這次改動新增的行，既有的不追。

擋（和檢查紅了同一種處理：不派 reviewer、退回、`complete` 拒絕）：

1. 整檔或整段關掉：不是 `-next-line`／`-line` 的 `eslint-disable`、`@ts-nocheck`、`# ruff: noqa`、`# flake8: noqa`、`# mypy: ignore-errors`。
2. 沒指名規則：不帶規則名的 `eslint-disable-next-line`、`@ts-ignore`、不帶代碼的 `# noqa`、不帶代碼的 `# type: ignore`。
3. 指名了規則，但同一行沒寫理由。
4. 改到檢查的設定檔（eslint、tsconfig、ruff、mypy 的設定，以及 `.fankeel/suite.json` 本身），而計畫裡這個任務沒有點名那個檔。

列出（不擋）：單行、指名規則、帶理由的跳過。build gate 逐條列檔名、行號、規則、理由；同一份清單進 reviewer 的 brief，`agents/fankeel-reviewer.md:72-74` 的「不報」加一個例外：被關掉的那一行不報，但跳過註解的理由成不成立要判。計畫點名過的設定檔改動也列出。

不處理：測試的 `.skip`。那是另一類，`task` 層不跑測試。

理由：

- 一律擋行不通。Trovara 自己的程式碼裡，這類註解是日常用法：約 107 個 `# noqa`（都帶代碼）、56 個 `# type: ignore`（帶代碼、沒理由）、40 個單行 `eslint-disable`（24 個帶理由）、4 個整檔的。這些是 reader 用 regex 數的近似值。一律擋會讓每個正當用法都停下來等人。
- 只列擋不住。檢查一旦會擋人，加一行跳過註解就是最省事的過關法；reviewer 被明文告知不報這種行；現在也沒有任何程式在數它們（reader grep 的結論，屬推論）。
- 第 3 級比 Trovara 後端現有的習慣嚴（56 個 `# type: ignore[...]` 都沒寫理由）。我仍然選擋：理由只要多打幾個字，而它正是 fankeel 自己「註解寫為什麼」的慣例（`agents/fankeel-implementer.md:80-84`，11-13 判決 `:206` 拒絕全禁時引的同一條），也是使用者在 gate 上幾秒內能判斷的依據。這一級在 `would flip if:` 留了退路。
- 第 4 級沒有做成「一律擋」，因為加一條 lint 規則正是演講要的方向，計畫點名的改動應該放行。這一級要讀計畫的 `Files` 區塊；那個區塊現在怎麼被強制我只看到 `skills/fankeel-build/SKILL.md:240` 一行片段，design 要先確認。

### 5. C：最終形狀

**流程。**

1. build 開始：跑一次基準（全部條目）。
2. implementer 的 brief 尾端列出 `task` 層的指令，要它交件前自己先跑（brief 的尾端文字在 `scripts/ledger.js:165`，reader 回報）。
3. parent 提交任務後（`skills/fankeel-build/SKILL.md:277-303`）、跑 `lenses.js <BASE>..<sha>` 的同一步（`:418`）、派 reviewer（`:327`）之前，跑每任務檢查，同一步掃新增的跳過註解。寫一筆以 sha 為鍵的紀錄。每一條都跑完，不像 daily 停在第一個紅（`lib/suite.js:344`，reader 回報）。
4. 紅或有「擋」級的註解：不派 reviewer，輸出尾段加那句固定的話退回 implementer。
5. `ledger.js complete`（`scripts/ledger.js:803-821`，reader 回報）：專案宣告了非空的 `task` 層時，沒有 `--range` 直接拒絕（照 `SKILL.md:447`）；range 的 sha 沒有通過紀錄也拒絕，訊息要印出紅的條目與該跑的指令。
6. verify 的「Always run」（`skills/fankeel-verify/SKILL.md:69`）在專案有宣告時改讀這一層。Trovara 根目錄沒有 package.json，名稱慣例在那裡找不到東西。
7. 沒有計畫檔的小任務：第一版不擋，build 結束時跑一次並列出。要不要讓 `task.js stage` 也拒絕，留給 design。

**檔案表。**

| 檔 | 改什麼 |
|---|---|
| `lib/suite.js`（`:164`、`:176-187`、`:331-360`） | `TIERS` 加 `task`；每任務跑法：挑 `dir`、全部跑完、單項時限、記行數、與上一筆比 |
| `scripts/suite.js`（`:247-266` 旁、`:405`） | 新旗標：基準跑法與 `<BASE>..<sha>` 跑法；不拿鎖、不需 `--session` |
| `lib/lenses.js`（`:25-45`）、`scripts/lenses.js` | 在新增行裡找跳過註解並分級 |
| `scripts/ledger.js`、`lib/ledger.js` | `complete` 的新拒絕；brief 尾端列指令 |
| `skills/fankeel-build/SKILL.md` | 基準、新的一步、五輪的例外、`## Output` 多兩行 |
| `skills/fankeel-verify/SKILL.md` | 有宣告時讀 `task` 層 |
| `agents/fankeel-implementer.md`、`agents/fankeel-reviewer.md` | 交件前先跑；「不報」的例外 |
| `docs/01-guide/development.md`（`:40-47`）、`docs/90-agent/reference/enforcement.md`、`docs/03-decisions/` 新一頁、`docs/90-agent/todo/verify-10.md` | 使用者文件、強制表、決定紀錄、verify-10 由 watch 轉入這個任務 |
| `tests/suite-tiers.test.js`、新的每任務檢查測試、照 `tests/ledger-render.test.js:156`、`:169`、`:278` 寫的 ledger 測試、lenses 測試 | 見成功條件 |
| Trovara `.fankeel/suite.json`（新檔，現在不存在） | 第一份清單 |

init 自動草擬（`skills/fankeel-init/SKILL.md:76-77`、`agents/fankeel-init-scout.md:71-74`）不在第一版。

**`task` 層格式。** 與 daily、nightly 同形，條目只有 `dir` 與 `run`，第一版不加新鍵。現在的讀法會把其他鍵丟掉（`lib/suite.js:186`）；`run` 是 shell 字串，在 `dir` 底下跑（`lib/suite.js:291`、`:342`，reader 回報）。

**Trovara 第一份清單。** 指令名都在 checkout 裡核對過：`frontend/package.json:9`、`:10`、`:15`，`README.md:159`、`:161`。

```json
{
  "task": [
    { "dir": "frontend", "run": "npm run lint" },
    { "dir": "frontend", "run": "npm run typecheck" },
    { "dir": "frontend", "run": "npm run check:tokens" },
    { "dir": "backend", "run": "uv run --extra dev ruff check src" },
    { "dir": "backend", "run": "uv run --extra dev mypy src" }
  ]
}
```

2026-11-16 的基準，各跑一次，在分支 `feat/role-workbench`（commit 6a117986，工作區有 26 行未提交的狀態）：

| 條目 | 結束碼 | 秒 | 輸出 | 第一版的處理 |
|---|---|---|---|---|
| `npm run lint` | 0 | 9 | 0 errors、1 warning | 綠，會擋 |
| `npm run typecheck` | 0 | 12 | 無 | 綠，會擋 |
| `npm run check:tokens` | 1 | 1 | 2 個 token 沒宣告 | 起點就紅，不准變多 |
| `ruff check src` | 1 | 1 | 80 errors | 起點就紅，不准變多 |
| `mypy src` | 1 | 27 | 505 errors in 91 files | 起點就紅，不准變多 |

每任務多花的時間：只動前端約 22 秒，只動後端約 28 秒，都動約 50 秒。

三件 design 要先處理的事：

- 後端兩條要有 `UV_PROJECT_ENVIRONMENT=.venv-uv`，README 寫每個新 shell 都要重設（`README.md:112-113`）。`run` 是 shell 字串，Windows 上大概要寫成 `set UV_PROJECT_ENVIRONMENT=.venv-uv&& uv run …`。這個寫法我沒跑過；reader 實跑時用的是哪個環境也沒回報（`backend/.venv` 與 `backend/.venv-uv` 都早就存在）。
- `npm run lint` 是 `eslint .`，warning 不會讓它非零結束。11-08 那次退回的規則是 `react-refresh/only-export-components`（Trovara `docs/90-agent/records/task-20261108T182406/verify.md:29`），設定來自 `reactRefresh.configs.vite`（`frontend/eslint.config.js:34`）；它在這個專案是 error 還是 warning 我沒查到。成功條件 7(b) 會測出來。
- 沒放進清單的：`ruff format src`（會改寫檔案，`README.md:160`）、pytest、vitest、playwright（測試）、`npm run build`。

**會失敗的成功條件。**

1. 暫存 repo 放一條 `node -e "process.exit(1)"` 與一個改了檔的 range：`ledger.js --plan <file> --range <BASE>..<sha> complete 1 "x"` 要非零結束，並印出那一條與該跑的指令。今天會成功結束。換成 `process.exit(0)` 並跑過檢查後，`complete` 要成功。
2. 只改 `api/` 的 range 不跑 `dir` 是 `web` 的那一條，紀錄寫明沒跑，`complete` 成功。
3. 起點就紅：一條固定印 3 行並非零結束的檢查，任務後仍印 3 行 → `complete` 成功、輸出含「起點就紅」；改成印 4 行 → 拒絕。
4. 逾時：一條睡過時限的檢查被中止，紀錄是逾時，`complete` 成功，輸出有一行逾時。
5. 註解分級：diff 新增 `/* eslint-disable */`、`// @ts-ignore`、不帶代碼的 `# noqa`、不帶理由的 `// eslint-disable-next-line no-console`，四種各自被拒絕；帶規則又帶理由的那一種不被拒絕，輸出列出檔名、行號、規則、理由。
6. 沒宣告 `task` 層的專案：`tests/suite-tiers.test.js` 與 `tests/ledger-render.test.js` 既有測試一字不改仍綠。
7. Trovara 上看得到的行為：
   - (a) 重現 11-10：一個讓 `tsc -b` 出錯的任務在 build 標不了完成，reviewer 沒被派。
   - (b) 重現 11-08：在頁面檔加一個非元件的 export，`npm run lint` 要非零結束。它若結束碼是 0，這條就不成立，清單要改成 `npm run lint -- --max-warnings 0`，並先清掉現有那 1 個 warning。
   - (c) 重現 11-01：加一個 ruff 違規，輸出行數比基準多而被擋。
   - (d) 每任務多花的時間超過量到的兩倍（前端 44 秒、後端 56 秒）就算失敗。

### 6. 各 reader 找到什麼，以及抽查

每位 reader 我各開了至少一處它引的行，全部相符。

- 第一份判決：reader 的回報有字數上限，只給了段落的行號範圍。我自己開了 144-187（pick 與三題）、255-284（§1 與表）、315-348（§6），行號都對得上。§3 與 §9 我沒開。
- 97 brief 與第一次網路紀錄：摘要的四層在 `:67-70`，Dependency Graph Analyzer 在 `:85`，setInterval 在 `:88`，Warp 在 `:103`，3 變 300 在 `:74`。我開了 65-104，相符。第一次網路紀錄沒有逐項表，標記在 `:35-56`；它從沒查過 3 變 300、Brett Taylor、Cindy 這幾項。
- 11-13 判決：`:206` 是「不借：全禁與本 repo『註解寫為什麼』的慣例相反」，我開了，相符。`verify-10.md:8` 的轉 ready 條件是「第一次有專案自訂的程式碼規則漏過 reviewer、到 land 後才被發現而重做」。
- build 與 ledger：我開了 `SKILL.md:484-503`，五輪上限與第五輪後寫 ruling 標完成都相符。`:650` 我用 grep 看到。ledger 的部分我沒開。
- suite 與鎖：我開了 `lib/suitelock.js:1-26` 與 `lib/suite.js:176-189`，相符。
- Trovara：我開了 `frontend/package.json:5-18`、`README.md:108-117` 與 `:154-163`、11-08 的 `verify.md:27-31`，都相符。
- 影片字幕：我對字幕檔 grep，114、314、410-438、490-498、554-562、730、762、1378-1386、1754、1890-1906、3322-3330 各行都在；`warp`、`interval`、`per day` 都是 0 命中。
- 網路 researcher：它讀不到這支 YouTube 影片的字幕，改用會議的直播逐字稿（`ai.engineer/api/code/reading-download/transcripts/lauren-tan.srt`，01:01:02–01:18:38），時間點是換算的估計值。我開了它的檔案 `:37-40`、`:69-71`，結論與字幕檔一致。它說「Warp 可能在 YouTube 自己的字幕裡」，字幕檔證實沒有。

### 7. 沒查到與副作用

- 影片畫面沒人看。講者產品名（Grokbot 或 Graph Bot）定不了。
- Trovara 三條起點就紅，是不是這個分支未提交的改動造成的，沒查。
- 跳過註解的數量是 regex 近似值。
- 副作用兩件，都在允許範圍內，但要讓你知道。Trovara 的 reader 跑 mypy 時更新了 `backend/.mypy_cache`（被 git 忽略的快取目錄，時間戳 2026-11-16 04:43）；`git status --porcelain` 前後一致。字幕 reader 在 `F:\ymlab\fankeel\.fankeel\build\task-20261115T200411\scratch\98-venv` 建了一個裝 yt-dlp 的虛擬環境。
- context.md 這次加了八條（第 8 到第 15 條），涵蓋五輪上限、鎖的範圍、條目只留 `dir` 與 `run`、影片字幕的命中、四層、Trovara 的指令與基準。
