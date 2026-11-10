---
judged: 2026-11-10T15:28:15.242Z
model: fable 5.2
agent: fankeel-judge
task: "判決：agent 寫檔路徑管理規則（近 50 個 session）"
session: 8a936b78-0bdb-40e6-beba-b1ad8c2a3a5b
stage: survey
human: yes
---

# 76 — agent 寫檔不管路徑：要不要、怎麼定規則

## Question

# 76 — agent 寫檔不管路徑：要不要、怎麼定規則

html: yes

## Question

使用者原話：「請你幫我分析近期 50 個 SESSION，我發現 AGENT 在做任務的時候都沒有在管理路徑，想寫哪裡就寫哪裡，有辦法制定規則嗎？」

要判的是兩件事，收斂成一個 `pick:`：

1. **量**：最近 50 個 session（主對話加各自的 subagent）裡，Write／Edit／Bash 重導向（`>`、`tee`、`Out-File`、`Set-Content`、`mkdir`、`cp`/`mv` 目的地）實際寫到哪些路徑？哪些落在「沒有人宣告過的地方」——不在 `.fankeel/map.md` 的 filing 表、不在 `.fankeel/build/task-<started>/`、不在 `.fankeel/tmp/`、不在 `tests/tmp.js` 給的暫存、不在 worktree 裡、也不是程式碼本身該在的目錄？依模式分類，給次數與代表例（session id 前 8 碼 + 路徑）。
2. **規則**：該用哪一種機制把它管起來，以及規則本身長什麼樣（可寫檔的根目錄清單、命名、誰來清）。

## Options

- **A. 文字規則**：在 stage 注入的規則（`lib/stages.js` 的 block，`BLOCK_CAP = 2400`）或 CLAUDE.md 加一段「寫檔只能寫到這幾個根」。便宜，但靠模型自律。
- **B. guard 擋寫入**：`hooks/guard.js` / `lib/guard.js` 已有 `scratchOnly`、`insideOnly` 白名單（給刪除用）與 `asksBrief` 放行；把同一套白名單延伸到 Write/Edit 與 Bash 重導向，寫到未宣告路徑時 warn 或 deny（照 profile `guard` 的 ask/deny/off）。
- **C. 事後掃描**：不擋，交給一支腳本（類似 `scripts/residue.js`、`scripts/tmp-clean.js`）在 land／SessionEnd 列出「這個 session 寫到未宣告路徑的檔」，讓使用者或 land 收掉。
- **D. 給路徑而非限制**：每個 dispatch 的 brief 都帶一個指定的輸出路徑（像 verifier 已經拿到 evidence 檔路徑那樣），讓 agent 沒有需要自己挑路徑的時候；配合 A/B/C 其中之一兜底。
- **E. 不做**：量出來的散落少且無害，不值得規則。

可以組合，但 `pick:` 要說先做哪個、版本怎麼 bump（bug fix patch、feature minor）。

**開放題的做法**：先把名詞換成動詞——不是「路徑規則」，而是「agent 在什麼時候決定要寫到哪、誰給它答案、寫完誰收」——再從別的領域借一兩個做法當候選（例如：作業系統的 sandbox／chroot 寫入根、建置系統的 out-of-source build 與 `$OUT` 目錄、Bazel 的宣告輸出、XDG Base Directory 規範），寫明借的是哪個做法。借做法，不扮角色。最後仍收斂成一個 `pick:`。

## Background

- 專案：fankeel（Claude Code plugin），repo `F:\ymlab\fankeel`，plugin 本體 `F:\ymlab\fankeel-dist`（`<plugin>`）。
- 這台機器的 session transcript：`C:\Users\user\.claude\projects\F--ymlab-fankeel\*.jsonl`（約 164 個，取 mtime 最新 50 個）；subagent 的在 `<session>/subagents/agent-*.jsonl`。`node <plugin>/scripts/conversation.js` 是讀 transcript 的既有工具。`.fankeel/build/ask/measure-sessions.js` 是先前寫的量測腳本（DIR 寫死成別台機器的 `C:/Users/Owner/...`，要改路徑才能用）。
- 已宣告的 filing（`.fankeel/map.md`）：docs/90-agent/{judgements,records,reports,plans,todo,reference}、docs/01-guide、docs/02-architecture、docs/03-decisions、docs/99-archive、tests/fixtures、bench、.fankeel/verify、skills、agents、.claude/agents、lib/chartroom。
- 已有的暫存慣例：`.fankeel/build/task-<started>/`（stage 交接，`lib/handoff.js`）、`.fankeel/tmp/`、`tests/tmp.js`（測試暫存唯一來源）、`.fankeel/worktrees/<id8>`。
- 已有的相關機制：`lib/guard.js` 的 `scratchOnly`／`insideOnly` 刪除白名單（`^[A-Za-z0-9._/-]+$`、無 `..`、錨定前綴 `.fankeel/build/`、`.fankeel/tmp/` 等；records task-20261105T221424 build-6/7、verify-6/7）；`asksBrief` 讓 ask brief 直寫；TODO `docs/90-agent/todo/guard-6.md`。
- 今天的相關判決：`docs/90-agent/judgements/2026-11-10-agent-shell-residue.md`（render 殘留，pick：先修 render.js 收尾、再加依簽名收的清理工具），可能和本題的 C 重疊——請說明兩者關係，不重判那一題。
- 眼前就看得到的散落例子（請以 transcript 證實或否定，不要只引這些）：repo 根有 `.fankeel/fix-title-tmp.js`（未追蹤，`.fankeel/` 根而非 tmp/build）；`.gitignore` 有 `.claude-tmp-main-check/`、`.superpowers/`、`.playwright-mcp/`、`.impeccable/`；`.fankeel/build/ask/` 堆了 `uxerflow-raw.json`、`ux_dose-corpus.md`、`measure-sessions.js`、`src/` 等非 brief 檔。
- 使用者的方向：fankeel 長期要長成完整的一套工具（不輕易判「交給外部工具」）；每次改動都要 release（patch/minor）。

## Paths to read

- `C:\Users\user\.claude\projects\F--ymlab-fankeel\` 最新 50 個 `*.jsonl` 與其 `subagents/`
- `F:\ymlab\fankeel-dist\lib\guard.js`、`F:\ymlab\fankeel-dist\hooks\guard.js`、`F:\ymlab\fankeel-dist\lib\handoff.js`、`F:\ymlab\fankeel-dist\lib\stages.js`
- `F:\ymlab\fankeel-dist\scripts\residue.js`、`scripts\tmp-clean.js`、`scripts\conversation.js`
- `F:\ymlab\fankeel\.fankeel\map.md`、`F:\ymlab\fankeel\.gitignore`、`F:\ymlab\fankeel\docs\90-agent\todo\guard-6.md`
- `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-10-agent-shell-residue.md`
- `git -C F:\ymlab\fankeel status --short --ignored` 與 `git log --since=2026-10-27 --name-status`（看有沒有誤 commit 的散落檔）

## What counts as an answer

- 量測有數字：50 個 session 共寫了幾個不同路徑、其中幾個落在未宣告位置，依模式分組（例如：repo 根暫存腳本、`.fankeel/` 根、`.fankeel/build/ask/` 混放、系統 temp、跨 repo 寫入、被 commit 進去的），每組 2–3 個代表例。說明是主對話還是 subagent、哪一種 agent 最常犯。
- 判斷問題是「沒地方可寫」（brief 沒給路徑）還是「有地方但不寫」（規則沒說／沒擋）——這決定 A/B/C/D。
- 一個 `pick:`，附上規則本體草稿：允許的寫入根清單、暫存命名、誰在什麼時候清；以及要改的檔與 bump 級別。
- 若需要使用者決定（例如要 deny 還是 warn），放進 `ask human:`。

## Answer shape

judge 的七欄，`ask human:` 最後；然後 `## 白話`（≤600 字）；然後 `## Summary`，含一張「模式 × 次數 × 代表例 × 會被哪個選項擋下」的表（可用 ```chartroom 畫長條圖）。

## Answer

pick: D 先、C 接著，A 只當 D 的載體，B 暫緩，E 否。第一步（minor）：程式算出每個 task 唯一的暫存夾 `.fankeel/build/task-<started>/scratch/`（沒有 task 的 session 用 `.fankeel/tmp/<id8>/`），印進每份 brief、加進 controller 的寫入放行。第二步（minor）：land 與 SessionEnd 依同一張根清單清。
why: 量到 4236 次寫入（Write/Edit 3907 + shell 目的地 329）：repo 根 0 次、`.fankeel/` 根 0 次、誤 commit 0／1361，不是亂寫到危險處。
  散的是暫存：系統 temp 裸路徑約 295 次（99 個 shell 目的地只有 1 個帶 `fankeel-` 前綴、清得到）、非 task 的 build 子夾約 446 次、`.fankeel/tmp/` 只 3 次；沒有東西在清，磁碟上 build/ 1039 項、tmp/ 104 項、ask/ 非 brief 68 項。
  原因是「沒人給答案」：唯一的暫存規則只給 implementer（`agents/fankeel-implementer.md:36`），而且它自己允許系統 temp；controller 在受控 stage 只能寫 ask/（`hooks/guard.js:248`）。
  A 單做沒位置（stage block 上限是 `lib/render.js:777` 的 2640，不是 brief 寫的 2400；reader 回報 survey 已超 14 字，brief 另有 9500 可用）。B 對 Write/Edit 擋得到 0–1 件，shell 沒有目的地解析器，現有字詞判斷這次就誤擋了唯讀量測。
  負責 shell 的 reader 被 guard 擋下、什麼都沒量；shell 數字是我補量的，只含重導向、mkdir、`--out`，不含 tee、cp/mv、PowerShell cmdlet、腳本內 writeFileSync。
would flip if: 沒量到的動詞（tee、cp/mv、Out-File、writeFileSync）裡有成批寫到 repo 根或 repo 外 → B（warn）提到第一步。
  D 上線後清單外仍持續出現新散檔 → 補 B。
unread: `F:\ymlab\fankeel\.fankeel\build\ask\measure-sessions.js`（沒用它，另寫量測）；`lib/stages.js`、`scripts/conversation.js`、`hooks/guard.js` 66–300 行只由 reader 讀了判定行；較舊的 114 個 session；`lib/chartroom/` 的格式（所以沒畫 chartroom，改用表格）。
delegated: 50 個 transcript 與 2161 個 subagent transcript 的 Write/Edit — reader（opus）；同一批的 shell 寫入 — reader（opus，被 guard 擋下，無結果）；同一批的點名散檔追查 — reader（sonnet）；`lib/guard.js`、`hooks/guard.js`、`.claude-plugin/plugin.json`、`docs/90-agent/todo/guard-6.md`、`lib/profile.js` — reader（sonnet）；`lib/handoff.js`、`lib/render.js`、`lib/stages.js`、`agents/*.md`、`tests/tmp.js`、skills 的 grep — reader（sonnet）；`scripts/residue.js`、`scripts/tmp-clean.js`、`scripts/conversation.js`、`scripts/land.js`、`hooks/touch.js`、`hooks/leave.js`、`docs/90-agent/judgements/2026-11-10-agent-shell-residue.md` — reader（sonnet）；`.fankeel/map.md`、`.gitignore`、`git status --short --ignored`、`git log --since=2026-10-27 --name-status`、`.fankeel/` 現況 — reader（sonnet）。
checklist: 1 結構化寫入的量測 — answered；2 shell 寫入的量測 — 部分（reader 被擋；我補量了重導向／mkdir／`--out`，其餘動詞沒量）；3 點名散檔是誰寫的 — 部分（ask/src 追到；`fix-title-tmp.js`、`.claude-tmp-main-check/`、ux 資料檔找不到寫的人）；4 guard 現況 — answered；5 brief 與既有文字規則 — answered；6 事後掃描現況與今日判決的重疊 — answered；7 filing、磁碟現況、誤 commit — answered；8 借用做法 — answered（自行判斷，未上網）。
ask human:
  - q: 你看到的「想寫哪就寫哪」是哪一種？
    option: `.fankeel/build`、`.fankeel/tmp`、ask 夾和系統暫存越堆越多、同類檔每次放不同地方 (assumed)
      pro: 和量到的一致，D 加 C 正好對症。
      con: 如果你看到的其實是別處的檔，這兩步不會讓它消失。
    option: repo 根目錄、別的專案或桌面出現不認得的檔 → B 先做：guard 對 repo 根與 repo 外的新檔 warn（minor），D、C 隨後
      pro: 直接攔在寫入當下。
      con: transcript 裡量到 0 件，等於為沒量到的行為寫一段 shell 解析。
    reason: transcript 量不到 repo 根的寫入，磁碟上那兩件也找不到寫的人；只有你知道自己看到的是哪一堆。
  - q: guard 要不要現在就管寫入（B）？
    option: 先不管，等 D、C 上線後看清單 (assumed)
      pro: 不會多出誤擋；現有判斷這次已誤擋兩支唯讀腳本。
      con: 真的寫到怪地方時，要等事後清單才看得到。
    option: 現在加 warn（放行但提醒模型）→ 第一步變成 D 加 B（warn），同一版 minor
      pro: 有現成寫法可照抄（`lib/sensitive.js` 的提醒式回覆）。
      con: 只管得到 Write/Edit，量到的違規接近 0。
    option: 現在加 deny → 第一步變成 D 加 B（deny），同一版 minor
      pro: 最嚴，寫不進去就是寫不進去。
      con: 合法寫入範圍是整個原始碼樹，白名單一漏就卡住正常工作。
    reason: 要多嚴是你的偏好；量測只能說現在擋得到的件數接近 0。
  - q: 暫存夾什麼時候清？
    option: land 成功就刪那個 task 的 scratch，報告留著 (assumed)
      pro: 不會再堆，也不用記得去清。
      con: land 之後想回頭看中間檔就沒了。
    option: 留 7 天再刪 → 第二步改成依天數清
      pro: 留一段回頭查的時間。
      con: 多一個天數設定，磁碟上永遠有一週的量。
    option: 不自動刪，只列出來 → 第二步只做清單
      pro: 不會誤刪。
      con: 現在的 1039 項就是「沒人刪」堆出來的。
    reason: 要不要留中間檔回頭查，是你的工作習慣。

## 白話

先給每個任務一個固定的「暫存抽屜」，再補一個會倒垃圾的人；現在不必加擋寫的門禁。
就像辦公室沒人說草稿紙放哪：有人塞自己抽屜，有人放公用桌，有人丟走廊，而且沒有清潔工。
量了最近 50 個 session（連同 2161 個子代理），寫檔約 4200 次：寫到專案根目錄 0 次、被誤 commit 0 個，所以不是亂寫到危險的地方。
問題在暫存檔沒有唯一去處：約 300 次寫到系統暫存、約 450 次寫到各自取名的 build 子夾，而大家以為的暫存夾只被用了 3 次；這些地方都沒人清，build 夾已堆到 1039 項。
唯一寫過「暫存放哪」的說明只給了一種子代理，而且它自己就說可以放系統暫存。
所以做法是：派工單上直接印出這次任務的暫存夾，任務收尾時自動清掉；兩步各升一次 minor 版。

## Summary

### 先把名詞換成動詞

題目問的是「agent 什麼時候決定寫到哪、誰給它答案、寫完誰收」，量測給的答案如下。

- **什麼時候決定**：交付物在派工時就定了（docs 的 499 次寫入有 433 次路徑是別人給的）。暫存是做到一半才決定，多半自己挑（系統 temp 的 196 次 Write 有 162 次自選）。
- **誰給答案**：只有 implementer 的 agent 檔講過暫存放哪。其他 agent 與主對話都沒有。controller 在受控 stage 被 guard 限在 ask/。
- **寫完誰收**：沒有人。land 只移 worktree 和分支。`tmp-clean.js` 只收系統 temp 裡 `fankeel-` 開頭的夾，而且只有 `npm run clean` 會叫它。

所以問題是「沒地方可寫／沒人給路徑」，不是「有規則不守」。這決定了 D 先於 B。

### 量測範圍

- 50 個最新主 transcript（9cf97941，11-01 16:30Z，到 8a936b78，11-10 15:07Z）加 2161 個 subagent transcript，0 個解析失敗。
- **結構化寫入**（Write/Edit，reader 量）：3907 次、1877 個不同路徑。主對話 348 次／185 個，subagent 3559 次／1719 個。
- **shell 目的地**（我補量）：10,691 個 Bash/PowerShell 指令裡，260 個帶目的地，共 329 次、175 個不同目的地（重導向 171、`--out` 84、mkdir 74）。
- 兩者合計 4236 次。
- **沒量到的**：tee、cp/mv、Out-File／Set-Content／New-Item、腳本內的 `fs.writeFileSync`、git clone。shell 這邊也沒做「路徑是誰給的」與「事後有沒有刪」。

### 模式 × 次數 × 代表例 × 哪個選項管得到

次數寫成「Write/Edit + shell」。

| 模式 | 次數 | 誰寫的 | 代表例 | 哪個選項管得到 |
|---|---|---|---|---|
| 系統 temp 裸路徑 | 196 + 99，共 200 個不同路徑；另有約 20 次變數或相對路徑也指向 temp | implementer 118 + 20、reviewer 37（shell）、brain 32（shell）、general-purpose 31 + 3、main 29 + 4 | 38b2fdf8 implementer `%TEMP%/fk-task7-repoint.js`；cd7716d6 general-purpose `%TEMP%/rz/lib/zip.js`；reviewer `cd /tmp && mkdir -p rv8 … > actual.js` | D。C 現在收不到：99 個 shell 目的地只有 1 個帶 `fankeel-` 前綴 |
| 非 task 的 build 子夾 `<date>-<slug>/…` | 359 + 87，共 281 個不同路徑；另有約 53 次變數或相對路徑 | mockup 274、implementer 43、verifier 19、main 13 | 94e42e71 mockup `.fankeel/build/2026-10-27-board-icons/src/part.html`；38b2fdf8 implementer `…/2026-11-06-station-accounts/task-5-scratch/apply.js` | 各 agent 檔各自宣告過，但不在同一張表。D 收進根清單，C 清已 land 的 |
| ask/ 混放 | 5 + 2；磁碟上 206 項裡 68 項不是 brief | 主對話為主 | ef7573a1 main `ask/commit-todos-40.txt`；7a19c544 main `mkdir -p …/ask/src && git clone`；磁碟上 `uxerflow-raw-2.json` 165 KB | D（controller 有暫存夾可寫就不必塞 ask/）；C 列出非 brief |
| build/ 根散檔 | 0 + 2；磁碟上約 170 個 `agents-<uuid>.json` 與 `plain-<uuid>.json` | 主對話 2 次；其餘是外掛自己的程式寫的 | main `.fankeel/build/commit-todo-entries.txt`；`lib/agentends.js:19`、`hooks/gate.js:337` | C。大宗不是 agent 行為 |
| 工具設定檔 | 5 + 0 | main 3、subagent 2 | 5d0f1b0f main `.claude/settings.local.json` | 都是被交代的，不用管 |
| 別的 repo | 1 + 0 | implementer | 45487ab9 `F:/ymlab/sbir/projectworkspace/.claude/settings.local.json`（路徑是 brief 給的） | 只有 B 擋得到；1 件且是交代的 |
| repo 根、`.fankeel/` 根 | 0 + 0；磁碟上 2 件 | 找不到寫的人 | `.fankeel/fix-title-tmp.js`（315 B，11-10 05:18）；`.claude-tmp-main-check/`（18 檔） | 若出自沒量到的動詞，要 B；C 的清單會列出 |
| 誤 commit | 10-27 以來 1821 個 commit、1361 個新增路徑，0 個散檔 | 無 | 無 | 不需要 |
| `.fankeel/tmp/` | 1 + 2 | 幾乎沒人用 | `.fankeel/tmp/g1prefix.txt` | 磁碟上 104 項（最舊 10-30）沒人清，歸 C |

宣告內的大宗：agent worktree 1777 次、task 夾 557 + 47 次、docs 499 次、程式碼 462 + 13 次、brief 34 + 1 次。

### 哪種 agent 最常犯

照嚴格分類（Write/Edit 加 shell）：

| agent | 清單外次數 | 佔它自己的 Write/Edit |
|---|---|---|
| mockup | 284 + 4 | 99% |
| implementer | 166 + 20 | 7.3% |
| main | 47 + 7 | 13.5% |
| general-purpose | 41 + 3 | 35% |
| reviewer | 0 + 37（都在 /tmp） | 沒有 Write |
| brain | 4 + 32 | 1% |
| verifier | 22 + 0 | 47.8% |

但 mockup 的 dated 夾、verifier 的 `<plan>/`、implementer 的「task 夾或系統 temp」都是它們自己的 agent 檔允許的。扣掉之後，真正沒有任何規則可循的是 general-purpose、main、reviewer、brain。它們的暫存全是自選。

### 各 reader 的發現

- **guard**（`F:\ymlab\fankeel\lib\guard.js`、`hooks\guard.js`）
  - PreToolUse 已掛在 `Edit|Write|NotebookEdit` 與 `Bash|PowerShell`（`.claude-plugin/plugin.json:126`、`:148`）。
  - 刪除白名單的核心 `scratchPath(w, roots)` 在 `lib/guard.js:539`，根是 `.fankeel/build/`、`.fankeel/tmp/`、`/tmp/`（`:509`）。reader 說它沒有匯出。
  - `writesFiles` 只回是或否，不抽目的地；重導向目的地的解析器不存在。
  - 提醒但放行的前例在 `lib/sensitive.js:238`。
  - brain 的 Write 已被限在自己的 task 夾（`lib/guard.js:756`）。
  - `guard-6.md` 狀態是 done，講的是刪除，不是寫入。
- **brief 與規則**（`F:\ymlab\fankeel-dist\lib\render.js`）
  - `BLOCK_CAP = 2640` 在 `lib/render.js:777`。brief 寫的「`lib/stages.js` 的 2400」檔案和數字都不對。
  - reader 量到 survey 2654（超 14）、build 剩 20、design 剩 187。
  - 所有 subagent 都收到的規則在 `:609`，由 `:939` 迴圈印出，上限 `BRIEF_MAX = 9500`（`:840`）。這是加一行 `scratch:` 的共用位置；brain 的 brief 另在 `:693` 組。
  - 沒有任何注入文字提到 `.fankeel/tmp`，也沒有程式會建立它。
  - `handoff.js:44` 的 `dirFor` 算 task 夾；沒有暫存子夾，也沒有 `lib/paths.js`。
- **掃描與清理**
  - `residue.js` 只列 git 未決定的路徑。`.fankeel/build`、`tmp` 被 ignore，所以看不到。
  - `tmp-clean.js:14`、`:57` 只收系統 temp 的 `fankeel-` 夾，直接刪。
  - `hooks/touch.js` 記錄 Write/Edit 路徑，但上限 60、不含 shell、不含 repo 外。
  - land（`scripts/land.js:82-100`）只移 worktree 與分支。
  - 沒有任何東西清 ask/。
- **repo 現況**
  - `.fankeel/map.md` 的 filing 沒有任何暫存條目。
  - `fankeel-dist` 是從本 repo clone 的外掛本體，落後 main。
  - `git worktree list` 有 2 個 worktree 在系統 temp。
- **散檔追查**
  - ask/src 是主對話在至少 5 個 session 用 `mkdir -p` 加 `git clone` 建的。
  - 11-09 的 ux 資料檔、`fix-title-tmp.js`、`.claude-tmp-main-check/` 在這個目錄的 transcript 裡找不到寫入。我另外搜了 `C:\Users\user\.claude\projects` 全部專案，也沒找到 `fix-title-tmp` 的 Write、重導向或 writeFileSync。

### 抽查

| 抽查位置 | 結果 |
|---|---|
| `…\38b2fdf8-…\subagents\agent-a0dd45d593658ecfd.jsonl:230` | 相符：Write 到 `C:/Users/user/AppData/Local/Temp/fk-task7-repoint.js` |
| `…\7a19c544-cf62-4049-a038-fd1de16ec7e5.jsonl:56` | 相符：`mkdir -p …/ask/src && git clone` |
| `lib/guard.js:359-365`、`:507-548` | 相符 |
| `hooks/guard.js:72`、`:248` | 相符 |
| `agents/fankeel-implementer.md:36-44` | 相符 |
| `lib/render.js:609`、`:777`、`:840`、`:939` | 相符 |
| `scripts/tmp-clean.js:14`、`:37`、`:57` | 相符 |
| `.gitignore` 第 2、4、5、8 行 | 相符 |
| 磁碟件數 1039／373／206／138／104 | 我重數相符 |

不符或沒重現的三處：

- repo 現況 reader 把 `fix-title-tmp.js` 的日期寫成 May 10，實際是 2026-11-10 05:18。
- shell reader 回報「Bash 37,486 個」。我對同一批檔案數到 10,691 個，兩個樣本檔的前綴比對是 344/344 與 73/73，所以它的數字沒有重現。
- 該 reader 被 guard 擋下：唯讀 agent 的指令字面出現 rm、mv、cp、tee 就算寫入（`lib/guard.js:359-365`），連搜尋這些字的唯讀腳本也跑不了。我的補量第二版多加幾行統計後也被擋一次，原因未查；第三版沿用第一版寫法才跑完。這是 B 不宜現在延伸到 shell 的直接證據。

### 借來的做法

- **建置系統的宣告輸出**（Bazel 的 declared outputs、out-of-source build 的 `$OUT`）：每個動作開工前就被告知輸出夾。對應 D 的 `scratch:` 一行。
- **XDG Base Directory**：依用途定一張小表，程式查表而不各自發明資料夾。對應新增一個根清單模組，brief、guard、清理腳本共用。
- **systemd-tmpfiles／tmpreaper**：每個暫存根宣告誰清、多久清。對應 C。
- **sandbox 寫入白名單**：對應 B，暫緩。

### 規則本體草稿

寫入根：

1. **交付物**：程式碼目錄與 map 的 filing 資料夾。路徑只由 brief 或 skill 給，agent 不自選。
2. **階段交接**：`.fankeel/build/task-<started>/`。
3. **暫存，唯一答案**：`.fankeel/build/task-<started>/scratch/`；沒有 task 的 session 用 `.fankeel/tmp/<session id8>/`。brief 直接印出絕對路徑。它落在 brain 既有的寫入範圍與 guard 既有的免問刪除範圍內。
4. **設計稿與證據**：`.fankeel/build/<date>-<slug>/` 維持現狀，路徑由派工 prompt 給。
5. **ask/**：只收 `<N>-<slug>-brief.md`、`-answer.md`、`-research.md`。commit 訊息檔、抓回來的資料、clone 的 repo 進暫存夾。
6. **系統 temp**：只准 `tests/tmp.js` 與 `fankeel-<用途>-` 開頭的夾，不准裸檔。
7. **不准**：repo 根、`.fankeel/` 根、`.fankeel/build/` 根散檔、別的 repo（brief 明寫才行）。

命名：暫存夾內自由；系統 temp 一律 `fankeel-<用途>-XXXXXX`。

誰清：

- land 成功後刪該 task 的 `scratch/`，報告留著。
- SessionEnd（`hooks/leave.js:141` 已有掛點）刪自己的 `.fankeel/tmp/<id8>/`。
- `tmp-clean.js` 改成預設只列、加 `--apply`，範圍擴到 `.fankeel/tmp/` 與已 land 的 scratch。
- audit 的 `residue.js` 多報各根件數。
- 現有存量（1039／104／68）先列給使用者看過再刪。

### 要改的檔與 bump

**第一步，D，minor**

- `lib/handoff.js`：加算暫存夾的函式。
- `lib/render.js`：`:939` 旁與 `:693` 一帶各加一行。
- `hooks/guard.js`：`:72-77` 旁加 controller 的暫存放行，`:248` 的拒絕訊息印出暫存路徑。主對話的 stage block 已滿，規則改由這句拒絕訊息在它要寫的當下送到。
- `agents/fankeel-implementer.md:36-44`：改指 brief 那一行，拿掉「或系統 temp」。
- `agents/fankeel-verifier.md:45`、`skills/fankeel-weekly/SKILL.md:57,70,158`：把 `<scratch>` 定義成 brief 那一行。
- `tests/agents.test.js:568`，加上 brief 與 guard 的測試。

**第二步，C，minor**

- `scripts/tmp-clean.js`、`scripts/land.js:82-100`、`hooks/leave.js`、`scripts/residue.js`。

**B 不排入。**

### 和今天 agent-shell-residue 判決的關係

那一題管的是殘留的行程與 `%TEMP%\fankeel-render-*` 設定檔，依簽名收，已做成 `lib/reap.js` 並掛在 `leave.js`。它不掃檔案寫入，也不碰 ask/ 與 build/，範圍不重疊。共用的是同一個掛點和同一個原則（預設只列、靠前綴認）。所以這裡的 C 應該擴 `tmp-clean.js` 並沿用 `leave.js`，不另開第三支清理腳本。那份判決第 205 行已警告 `tmp-clean.js` 現在是直接刪、不看時間。

### 已寫入 context

已寫入 `F:\ymlab\fankeel\.fankeel\build\task-20261110T150029\context.md` 四條：`lib/render.js:777`、`lib/guard.js:539`、`agents/fankeel-implementer.md:36`、`hooks/guard.js:248`。

## 人類的回答

answered: 2026-11-10T15:34:22.802Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你看到的「想寫哪就寫哪」是哪一種？ | `.fankeel/build`、`.fankeel/tmp`、ask 夾和系統暫存越堆越多、同類檔每次放不同地方 | `.fankeel/build`、`.fankeel/tmp`、ask 夾和系統暫存越堆越多、同類檔每次放不同地方 | 照 pick: |
| guard 要不要現在就管寫入（B）？ | 先不管，等 D、C 上線後看清單 | 先不管，等 D、C 上線後看清單 | 照 pick: |
| 暫存夾什麼時候清？ | land 成功就刪那個 task 的 scratch，報告留著 | land 成功就刪那個 task 的 scratch，報告留著 | 照 pick: |
decision: 照 pick:

