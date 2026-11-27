---
judged: 2026-11-27T20:10:09.667Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: dcd8776b-55b5-4194-9ffb-5c9a7a807f21
stage: ask
human: yes
---

# Pane 右邊 tasks 分頁：survey 之後有時不顯示資料、build 進度條不見了，是哪裡壞、能不能做回來？

## Question

Pane 右邊 tasks 分頁：survey 之後有時不顯示資料、build 進度條不見了，是哪裡壞、能不能做回來？
related: docs/90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md, docs/90-agent/judgements/2026-10-19-pane-sections-blank.md, docs/90-agent/judgements/2026-10-12-pane-band-redesign.md, docs/90-agent/judgements/2026-10-17-pane-tasks-size.md

## Question

使用者原話：「每次 PANE 右邊 TODO TASK 跑完 SURVEY 階段後 有時候就不顯示資料了 之前的 BUILD 階段進度條呢? 做不到嗎?」

要答兩件事：
1. **診斷**：一個 fankeel task 走完 survey 進下一站（design / plan / build）之後，Desktop Pane 的 tasks 分頁（以及總覽）在哪些情況下變成空白或少了資料？找出確實的程式位置與觸發條件（哪個 stage、哪種 route、有無 plan/ledger、v3 分支 `input.pending` 與否、列數預算讓位等），不是猜。
2. **build 進度條**：以前 build 階段在 Pane 上有依 plan 的 `## Task N:` 與 ledger 完成數畫的進度（`hooks/pane-status.ts:605` 附近「The plan's tasks against its ledger」）。現在還在嗎？哪一版、哪個 commit 讓它不再出現（或只在某些條件出現）？能不能做回來，代價多少？

## Options

- A — 是 bug：指出壞的位置，修法是小改（幾行、幾個檔），進度條照原設計回來。
- B — 是設計取捨（例如 v3 總覽重畫、2026-11-28 todo-patrol-6-a-pane 計畫把某區塊拿掉、列數預算 512px 塞不下），要做回來得改版面；說明要拿掉或縮哪一塊才放得下。
- C — 資料源本身斷了（例如 survey 後 registry/ledger/plan 的 claim 沒寫、`pane.ts:333` 找 ledger 的條件不成立、design-only route 根本沒有 ledger），要修的是資料端不是畫面。
- D — 其他。

## Background

- Pane 是 Claude Code mod：`hooks/pane.ts`（讀資料、每 tick 讀 registry、pending、ledger，見 `:93`、`:333-375`、`:454`）、`hooks/pane-status.ts`（列與預算，ledger 解析 `:292`、`:430-433`、計畫 task 列 `:605-612`）、`hooks/pane-svg.ts`（畫圖，v3 分支 `paneParts`）、`hooks/pane-tabs.ts`、`hooks/pane-survey.ts`（2026-11-25 判決加的 survey 塊）、`hooks/pane-bar.ts`。
- ledger 格式在 `lib/ledger.js`（HEADER_PREFIX `# fankeel build ledger — plan: `）。
- 最近一份 Pane 計畫：`docs/90-agent/plans/2026-11-28-todo-patrol-6-a-pane.md`（v3 總覽回到上一版圖形，高度剛好 512，極端資料沒有剩餘空間）；早一點的 `docs/90-agent/plans/2026-11-25-todo-patrol-b-pane.md`、`docs/90-agent/plans/2026-11-24-todo-patrol-5-k-pane-picks.md`。
- 舊判決：2026-10-19 pane-sections-blank 查出「列數預算讓位迴圈把 todo 與 agents 切到只剩標頭」（`hooks/pane-status.ts:455-461` 當時行號）；這次的空白可能是同類，也可能不是，要重查。
- 測試：`tests/pane-v3-overview.test.js`、`tests/overview-parity.test.js`，以及 `tests/` 下其他 pane*.test.js。
- 用 `git log --oneline -- hooks/pane*.ts` 與 `git log -S "ledger" -- hooks/` 找進度條的來去。
- 使用者沒附截圖；「有時候」表示條件性，要列出條件。

## Paths to read

- hooks/pane.ts, hooks/pane-status.ts, hooks/pane-svg.ts, hooks/pane-tabs.ts, hooks/pane-survey.ts, hooks/pane-bar.ts
- lib/ledger.js, lib/plantasks.js（planTasks 從哪讀）
- docs/90-agent/plans/2026-11-28-todo-patrol-6-a-pane.md, docs/90-agent/plans/2026-11-25-todo-patrol-b-pane.md
- docs/90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md, docs/90-agent/judgements/2026-10-19-pane-sections-blank.md
- tests/pane-v3-overview.test.js, tests/overview-parity.test.js
- git log for hooks/pane*.ts（近一個月）

## What counts as an answer

診斷要有 path:line 與觸發條件（可以用現有測試的 fixture 或寫一段 node 腳本餵 `statusRows`/`paneParts` 重現）；進度條要有「哪個 commit 起不見」或「在什麼條件下才畫」。修法要說動哪幾個檔、大約幾行、會不會撞 512px 預算。

## Answer shape

pick: 一句，A/B/C/D 加修法
why: 三到六行，每行一個 path:line 證據
其餘照 judge 固定欄位；`ask human:` 只在要使用者決定版面取捨時才問。

## Answer

pick: D — 不是最近改壞的單一 bug，是兩件事疊在一起：(1) tasks 分頁的計畫步驟要等 build 開工建出 ledger 才畫，design、plan 兩站只靠本輪 TODO 撐（資料端，偏 C）；(2) 單一計畫的圖形進度條 2026-10-19 在 7dbe0a95f 刻意刪掉，v3 總覽連計數列也不畫（版面，偏 B）。修法：tasks 分頁改成計畫一有 `## Task N:` 就列 0/N 並補一條 bar，動 hooks/pane.ts 與 hooks/pane-status.ts 兩檔約 20–30 行加測試，不佔 512px；總覽要不要也畫由使用者選。
why: `hooks/pane-status.ts:781` 沒有 plan 就整塊回空；`hooks/pane.ts:343`、`:346` 要 ledger 存在且首行等於 claim，而 ledger 到 build 第 2 步才建（`skills/fankeel-build/SKILL.md:62`），所以 design、plan 兩站單一計畫必定沒有步驟列。
  這段期間只剩本輪 TODO：`hooks/pane-status.ts:699`、`:1166` 要 `entry.todo` 非空且 picks 已讀，否則只有 `:1205` 那句說明；TODO 分頁在 survey 後把選中的條目移走（`:709-715`），找不到 survey 報告時只剩「survey 讀取中…」（`:710`、`hooks/pane.ts:856`）。
  不是 2026-10-19 那類列數預算：`hooks/pane-status.ts:1255-1258` 非總覽分頁不進 DROP 迴圈（讀者把這行標成 :1246，實際在 :1258）；兩份實跑矩陣都顯示 stage 不影響，只有 ledger 決定。
  進度條：`tasksSvg` b57452226（10-14）加入、7dbe0a95f（10-19）刪除，之後單一計畫只有文字 `計畫步驟 k/n`（`hooks/pane-status.ts:815`）；bar 只剩多組建置 `:839-840`（73764e809，11-21），閘在 `:1160`。
  總覽：`hooks/pane-status.ts:1192` 不含 tasks 區塊，`:1215` 的計數列在 v3 只當卡片替代文字，`hooks/pane-svg.ts:497-518` 的卡片沒有 tasks；count 狀態 512 正好滿（`docs/90-agent/plans/2026-11-28-todo-patrol-6-a-pane.md:28`）。現行 12 組建置實跑：tasks 分頁有 `build ░░░ 0 / 34`，總覽沒有。
would flip if: 使用者看到空白時 task 已在 build 且 ledger 已有 `Task N: complete` 行 — 那是 claim、ledger 首行或根目錄對不上，或 Pane 行程沒重載，變成 A（資料端小 bug），要抓那一筆 session 的 claims 與 ledger 首行。
  現行建置的 ledger 一直不寫 complete（b-card 的 ledger 已有 task 1 的 Fix 行卻沒有 complete 行）— 那進度條會卡在 0/34，要修的是 build 流程的寫入端，不是畫面。
unread: hooks/pane-tabs.ts（讀者受派但回報沒有任何引用，等同未讀）；lib/plantasks.js（讀者回報 planTasks 其實在 hooks/pane-status.ts:451，沒有引用該檔）；docs/90-agent/judgements/2026-10-12-pane-band-redesign.md（只 grep 沒通讀）。
delegated: hooks/pane.ts（sonnet ×3、opus ×2 實跑）；hooks/pane-status.ts（sonnet ×2、opus ×3）；hooks/pane-svg.ts、hooks/pane-tabs.ts（opus）；hooks/pane-survey.ts、hooks/pane-bar.ts（sonnet）；lib/ledger.js、lib/registry.js、lib/stages.js、hooks/touch.js、scripts/ledger.js、skills/fankeel-build/SKILL.md（sonnet）；docs/90-agent/plans/ 的 2026-11-28-todo-patrol-6-a-pane.md 與 notes、2026-11-25-todo-patrol-b-pane.md、2026-11-24-todo-patrol-5-k-pane-picks.md、2026-11-27-station-v3-i-pane.md、station-v3 design §7（sonnet）；docs/90-agent/judgements/ 四份 related（sonnet）；tests/pane-v3-overview.test.js、tests/overview-parity.test.js、tests/pane-status.test.js、tests/pane.test.js、tests/pane-svg.test.js、tests/pane-picks*.test.js（sonnet）；git log hooks/pane*.ts（opus）；.fankeel/sessions/35d7b50a-….json 與安裝快取 0.265.0 的 hooks（sonnet ×2）；ask human 冷讀（sonnet）。
checklist: 1 hooks/pane.ts 讀 plan/ledger 的條件 — answered；2 lib/ledger.js、lib/plantasks.js — answered（planTasks 在 pane-status.ts）；3 hooks/pane-status.ts 進度列條件與預算 — answered；4 hooks/pane-svg.ts v3 有沒有畫進度 — answered；5 hooks/pane-tabs.ts — not answered（無引用）；6 hooks/pane-survey.ts survey 塊去留 — answered（surveyOf 我另抽讀 hooks/pane.ts:849-877）；7 hooks/pane-bar.ts — answered；8 git log 哪個 commit — answered（圖形條 7dbe0a95f；v3 把總覽計數列變替代文字的那一筆沒釘到單一 hash）；9 三份 plan — answered；10 四份判決 — answered；11 測試 — answered（22/22 過）；12 重現總覽 — answered；13 重現 tasks 分頁 — answered；14 本機現況 — answered（第一位讀者的結論被後續實跑推翻，見 Summary）；15 寫入端 — 部分 answered（worktree 根目錄與 stage agent 不記 claim 兩項是推論，未證實）；cold read: 通過（讀者正確重述題目與三個選項；依它指出的兩處用詞各補半句說明）。
ask human:
  - q: 「build 進度」要放回 Pane 的哪裡？（build 是 fankeel 流程裡照計畫一步一步動手做的那個階段；進度就是做完幾步、共幾步。Pane 的「總覽」是打開 Pane 第一眼看到的那一頁，高度固定、目前已經排滿；「tasks 分頁」是點上方 tasks 標籤才會看到的那一頁，內容多長都放得下。）
    option: 總覽也畫一條進度條，但只在畫面最上方沒有「等你回答的倒數列」時才畫 → 結論不變（進度條不是最近才改壞的），修法多一項：總覽在有空位的時候多畫一列 build 進度
      pro: 平常停在總覽就直接看得到 build 進度條，不用切到別的分頁。
      con: 只要最上方出現等你回答的倒數列，總覽就剛好塞滿，進度條會暫時消失，等你回答完才回來。
    option: 總覽永遠畫一條進度條，由「任務名稱與路線圖」那一塊縮矮一列讓出位置（路線圖是標出現在走到哪一站的那排圓點）→ 結論改成「這是版面取捨，要重排總覽」，動手前先畫新舊對照圖給你看
      pro: 不管什麼時候停在總覽，都看得到 build 進度條。
      con: 任務名稱與路線圖那一塊會變矮一列，而且要先出新舊對照圖等你確認，會多等一輪才做得完。
    option: 只放在 tasks 分頁：計畫一寫好就把每個步驟列出來，最上面加一條進度條；總覽完全不動 (assumed)
      pro: 總覽維持現在的樣子；點進 tasks 分頁就看得到「做完幾步／共幾步」和一條進度條，而且從寫計畫那個階段就開始有，不用等到開工。
      con: 停在總覽時看不到進度條，只看得到上方 tasks 標籤旁邊現在就有的小數字（例如 2/5），要多點一下才看得到整條。
    reason: 要不要為了進度條去動總覽的排版，是你自己對畫面的偏好；程式和文件裡都沒有記下你要哪一種，讀檔案讀不出來。

## 白話

不是最近改壞的，做得回來，而且可以不動總覽版面。
打個比方：Pane 的 tasks 分頁像工地的進度白板，但白板要等「開工簽到表」印出來才會寫上工項。設計、寫計畫這兩個階段還沒有簽到表，白板只靠你這輪選的 TODO 撐場；沒選 TODO 的任務就只剩一句說明。TODO 分頁則是盤點（survey）一結束就把選中的條目搬去 tasks 分頁，看起來也像資料不見。
進度條有兩種：單一計畫的圖形條 10 月 19 日就刻意拿掉了，之後只剩「計畫步驟 2/5」這行字；多組計畫的那條還在 tasks 分頁，你現在這個 12 組的建置畫的是 0/34，因為還沒有任何一步被記成完成。總覽改版後完全不畫這個數字。
修法：計畫一寫好就在 tasks 分頁列出步驟並加一條進度條，大約兩個檔、二三十行。總覽要不要也放，要你選。

## Summary

missed: none → docs/90-agent/judgements/2026-10-11-pane-content.md
missed: none → docs/90-agent/judgements/2026-10-25-host-task-list-stages.md

（上面兩頁是讀者 grep 到、brief 的 related 沒列的同題判決：前者定了 Pane 早期內容「每站只有 ledger 計數」，後者定了「細的進度留在 ledger、Pane、station」。另有 2026-10-25-desktop-list-vs-build-plan.md、2026-10-16-desktop-task-list.md 談的是主機自己的任務清單，算旁支，不計。）

### 一、survey 之後 tasks 分頁與 TODO 分頁什麼時候是空的

tasks 分頁主體的取捨順序在 `hooks/pane-status.ts:1160-1166`、`:1203-1206`：

1. 兩組以上的計畫（index 加 group plans）且有總計 → `groupsBlock`，有 bar。
2. 否則 `tasksBlock(plan)` → 要 `planOf` 回非 null。
3. 否則，本輪 TODO 已交接（`handed`，`:699`：stage 不是 survey、picks 已讀、`entry.todo` 非空）→ picks 區塊。
4. 以上都沒有 → 只剩問句列、任務區塊，和一句「還沒有本輪 TODO，也還沒有計畫」（`:1205`；若有筆記或離開中區塊，連這句都不出現）。

`planOf`（`hooks/pane.ts:336-364`）回 null 的條件，全部抽讀確認：
- claim 不是 `.md`（`:340`）。
- `<root>/.fankeel/build/<claim 檔名>/progress.md` 不存在（`:342-343`）。ledger 只由 `lib/ledger.js` 的 init 建立，build 第 2 步才跑（`skills/fankeel-build/SKILL.md:62`），所以 design、plan 兩站一定落在這條。
- ledger 首行不等於 `# fankeel build ledger — plan: ` 加 claim 原字串（`hooks/pane-status.ts:439`、`hooks/pane.ts:346`）；路徑寫法不同（絕對對相對、反斜線）就靜靜跳過。
- 計畫沒有 `## Task N:` 標題（`:361`），例如 index 頁。
- bounded、spike 兩種 route 沒有計畫檔（`lib/stages.js:516-520`，讀者引用，我沒抽讀）。

所以「有時候」＝下列任一：
- task 不是從 TODO 起的（`entry.todo` 空），而且還沒進 build → design、plan 整段都是第 4 種。
- 單一計畫的 task 進了 build 但 ledger 還沒 init，或 claim 與 ledger 首行對不上。
- 多組計畫反而從 plan 階段起就有（`groupsOf` 不要求 ledger，`hooks/pane.ts:494-515`），這是單一計畫與多組計畫行為不一致的地方。

TODO 分頁（`hooks/pane-status.ts:1182-1185`）：survey 結束後 picks 交給 tasks 分頁，TODO 分頁只列「其他」條目加一列說明去向（`:709-715`）；若每一條都被選中，這頁看起來就幾乎是空的。`surveyOf`（`hooks/pane.ts:849-877`）在 task 目錄沒有 survey 報告、目錄不存在或讀檔出錯時回 null，畫面只有一列「survey 讀取中…」（`hooks/pane-status.ts:710`）。這個交接是 11-26 的 pane-36（1a35fe5a8、f4ed22489）加的。

不是列數預算：`hooks/pane-status.ts:1255` `const whole = !!tab && tab !== 'overview'`，`:1258` `if (whole || size() <= room) break`。壓力測試（40 條 todo、12 個 agent）tasks 分頁不變。2026-10-19 那次的讓位迴圈現在只作用在總覽。

### 二、build 進度條的來去

- b7db3b9ee（10-12）加入 tasks 清單；b57452226（10-14）加 Desktop 圖形 `tasksSvg`。
- 7dbe0a95f（10-19，`feat: a task row says who it went to on every surface`）刪掉，commit 內文：「hooks/pane-svg.ts: tasksSvg removed; the tasks block stays as rows on Desktop」（我用 git show 確認；讀者說當時外掛版本 0.111.30，我沒複查）。之後單一計畫只有文字標頭 `計畫步驟 k/n` 加 ●◉○ 步驟列（`hooks/pane-status.ts:815-817`）。
- 73764e809（11-21，pane-31）加多組建置的 `groupsBlock`，內含文字 bar（`:837-840`），只在兩組以上出現（`:1160`）。
- 1b88a3ff7（11-18）起有六個分頁，總覽不再含 tasks 區塊（`:1192`），只留一列計數（`:1215`）。
- v3 總覽（11-27/28 的 c308268a3、70a4ba669、2f9698864、73ae9ed6e）把那列計數變成卡片的替代文字，`cardsOf`（`hooks/pane-svg.ts:497-518`）只做 agents、shells、notes 三張卡，所以總覽完全不畫 done/total。哪一筆 commit 造成，讀者沒逐行比對，沒釘到單一 hash。
- 三份 Pane 計畫（11-24 5-k、11-25 b-pane、11-28 6-a）都沒有承諾、也沒有刪除 build 進度條。

### 三、現行這筆建置實跑

第一位本機讀者說 session 35d7b50a「唯一的計畫 claim 是 `.fankeel/build/task-20261127T172551/plan.md`，所以畫不出進度」。我抽查 session 檔，claims 其實含 `docs/90-agent/plans/2026-11-28-todo-patrol-6-index.md` 與全部 group plans，這個結論不成立。後續讀者用真檔案系統實跑：`groupsOf` 回 12 組、總計 0/34；tasks 分頁第 12–13 列是 `▌▾ 計畫步驟 0/34` 與 `build ░░░░░░░░░░░░░░░░░░░░ 0 / 34`；總覽只有摘要列的替代文字帶 0/34。安裝快取那份（0.265.0）結果相同，閘也相同（快取的 pane.ts:332、:336、:351，pane-status.ts:775、:1180）。

0/34 的原因：我讀了 a-pane 與 b-card 兩本 ledger，都沒有 `Task N: complete` 行；b-card 有一行 `Fix: … task 1` 但沒有 complete。Pane 照 ledger 畫是對的，但 git log 已有好幾筆 fix commit，使用者看到的會是一條一直不動的 0/34。complete 行是晚寫還是漏寫，沒查。

寫入端讀者推論「stage agent 寫的計畫不會被記進 claims」，但這筆 session 的 claims 含全部 group plans，這個推論沒有證據支持。

### 四、修法與代價

1. `hooks/pane.ts` `planOf`（`:336-364`）：現有的「有 ledger 才算」迴圈找不到時，退回最新一個有 `## Task N:` 標題的計畫 claim，`done: []`。讀者估 3 行，我認為偏低：claims 存的是 session 改過的每個 `.md`（上限 60，`lib/registry.js:63`），現在是靠 ledger 存在來分辨哪個才是計畫，拿掉這個條件就得另加判別（限定在計畫目錄），約 10–15 行。
2. `hooks/pane-status.ts` `tasksBlock`（`:815-817`）：照 `groupsBlock` 的 `:837-840` 加一列 bar，`bar()` 已匯入，約 4–6 行。
3. 測試：`tests/pane.test.js:447` 補「有計畫無 ledger 畫 0/N」；`tests/pane-status.test.js:277`、`:355` 的列數預期各多一列；`tests/pane-picks-tab.test.js:79`、`tests/pane-picks.test.js:60` 的 picks 與計畫優先順序會動到（計畫一出現，picks 就讓位，與 `:695` 的註解一致）。`tests/pane-status.test.js:364`「沒 ledger 就沒 tasks 區塊」餵的是 plan null，不必改。
4. 512px：tasks 分頁不受預算限制，不會撞。總覽 count 狀態 48+32+64+16+96+80+64+80+32=512 沒有餘裕，terminal 與 clear 狀態少 48；所以總覽要畫就得「有空位才畫」或縮某一塊，這是 ask human 那一題。
5. Desktop 載的是外掛快取那份，改完要發版並重載 Pane 才看得到。

### 五、抽查結果

每位讀者各抽一處，除下列外都與原文相符：
- pane-status-rows：`if (whole || size() <= room) break` 標 :1246，實際 :1258；`planOf` 的 return 標 :360，實際 :361。
- live-state：「唯一計畫 claim」不成立，見第三節。
- 其餘（`hooks/pane.ts:343`、`hooks/pane-status.ts:699`、`:781`、`:1182`、`:1192`、`hooks/pane-svg.ts:1249`、`:497-518`、6-a 計畫 :28、10-19 判決 :73、`tests/pane-status.test.js:364`、`lib/registry.js:63`、`hooks/touch.js:42`、7dbe0a95f 內文）都對得上。
- 測試：pane-v3-overview 18/18、overview-parity 4/4 通過；沒有任何測試斷言進度條，v3 總覽的 fixture 全是 design 階段、plan null。

### 六、沒查到的

- 沒有截圖，沒看到使用者的實際畫面；他說的空白是哪一頁、當時在哪一站，只能列條件。
- Pane 的 register 與 tick 接線、外掛 11-27 18:48 更新後 Pane 行程有沒有重載。
- `hooks/pane-tabs.ts` 的內容。
- worktree 模式下 ledger 寫到 Pane 不讀的根目錄（推論）；claims 滿 60 筆時的淘汰順序。
- build 流程什麼時候寫 `Task N: complete`。

已記進 context.md 一筆：planOf 需要 ledger（`hooks/pane.ts:343`）。

相關檔案：
- F:\ymlab\fankeel\hooks\pane.ts
- F:\ymlab\fankeel\hooks\pane-status.ts
- F:\ymlab\fankeel\hooks\pane-svg.ts
- F:\ymlab\fankeel\lib\ledger.js
- F:\ymlab\fankeel\tests\pane.test.js
- F:\ymlab\fankeel\tests\pane-status.test.js
- F:\ymlab\fankeel\docs\90-agent\plans\2026-11-28-todo-patrol-6-a-pane.md
- F:\ymlab\fankeel\.fankeel\sessions\35d7b50a-c1fe-43a6-89aa-d06dd6699b12.json
- F:\ymlab\fankeel\.fankeel\build\task-20261127T194302\workflow-ask-2.js

## 人類的回答

answered: 2026-11-27T20:19:03.267Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 「build 進度」要放回 Pane 的哪裡？（build 是 fankeel 流程裡照計畫一步一步動手做的那個階段；進度就是做完幾步、共幾步。Pane 的「總覽」是打開 Pane 第一眼看到的那一頁，高度固定、目前已經排滿；「tasks 分頁」是點上方 tasks 標籤才會看到的那一頁，內容多長都放得下。） | 只放在 tasks 分頁：計畫一寫好就把每個步驟列出來，最上面加一條進度條；總覽完全不動 | 可以繪製出來給我看看嗎 我才知道市長怎樣 | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-27T20:27:00.008Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

