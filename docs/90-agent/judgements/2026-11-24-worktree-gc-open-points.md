---
judged: 2026-11-24T07:44:25.206Z
model: fable 5.2
agent: fankeel-judge
task: "worktree.js gc：條件式判斷可刪的 worktree、junction 安全刪除、land 自動跑、orient 顯示可清數、建立方收尾"
session: c0702a43-56de-423a-a80e-d643fc089bec
stage: design
human: no
---

# 110 — worktree gc 的四個開放點

## Question

# 110 — worktree gc 的四個開放點

## Question

worktree gc 的設計（spec 見下）有四個點沒定。每一點各選一個選項，合成一份設計，並說哪一點最可能讓它再次失效。

1. **入口**
   - 1A：gc 就是 `residue.js --sweep`，擴充它認得的種類（spec 現行寫法）。
   - 1B：新增獨立的 `scripts/worktree.js gc` 指令，判斷邏輯放 `lib/worktree.js`，residue sweep 與 land 都呼叫同一套。
2. **Desktop app 的 `claude/*` 分支與 `.claude/worktrees/<非 agent->` worktree**
   - 2A：只回報、永遠不刪（spec 現行）。
   - 2B：分支已合進 base、worktree 乾淨、安靜超過 N 天就刪。
   - 2C：回報，並在 land／orient 列出來讓使用者一鍵確認刪除。
3. **數量上限 `worktree.limit`**
   - 3A：不要這個鍵。
   - 3B：預設 10，超過只在 orient 警告（spec 現行）。
   - 3C：超過時擋住新建（task.js start、Agent isolation 的 dispatch），先清再建。
4. **收尾責任**
   - 4A：只靠事後 sweep（land 收尾＋orient 顯示）。
   - 4B：事後 sweep，加上每個建立方自己保證收尾：Agent isolation 的 worktree 在 commit.js 失敗／中止路徑也移除，A/B 腳本加 trap，task.js down 時移除自己的 `fk/<id8>`。
   - 4C：其他（請具體說）。

## Background

- 使用者原話：「我們 FANKEEL 之後要不要制定規則阿 不然原本是為了效率才引入 WORKTREE 機制 然後現在又因為效率 拉了一堆 WORKTREE 這個也要做好管理」。
- 2026-11-24 在 F:/ymlab/fankeel 手清了 41 個登記中的 worktree 和約 20 個孤兒目錄：28 個 `.claude/worktrees/agent-*`（全部已落地；其中 4 個 HEAD 不是 main 的 ancestor，而是以新 hash、同 subject 進了 main），2 個 Desktop app worktree，1 個 `fk/<id8>`，10 個 `%TEMP%/fankeel-ab-pin-*`／`fankeel-base-*`／`mainck`（3 個 `locked initializing`），`.fankeel/worktrees/` 底下 8 個沒有 `.git` 的殘渣目錄，以及 7 個已合併的 `claude/*` 分支（仍在，未刪；其中一個 12 小時前還在用）。
- 實測（Node 24.21、Git 2.56.0.windows.2）：`fs.rmSync(recursive)` 不穿過 junction；`git worktree remove --force` 不穿過，但刪不掉含 junction 的目錄，留下殘殼。殘殼裡的 `station-ui/node_modules` 是 implementer 照計畫手動 `mklink /J` 指向主 checkout 的 junction。
- 現有清理：`scripts/residue.js:466` 的 `sweep()` 只清 `worktree-agent-*` 分支、detached `agent-*` worktree、沒登記的 `.claude/worktrees/agent-*` 目錄；兩小時安靜規則＋`git cherry`。`scripts/land.js:422` 收尾時跑它。`scripts/land.js:350` 移除 `.fankeel/worktrees/<id8>` 後不檢查目錄。`scripts/commit.js:224-239` 只在 commit 成功後移除 agent worktree。`scripts/task.js:1526` 在 start 時建 `.fankeel/worktrees/<id8>`（分支 `fk/<id8>`）。`lib/stall.js:324` 只數暫存樹。`scripts/drive.js:141`、`scripts/suite.js:365` 有 finally；`docs/90-agent/reports/evidence/2026-10-09-build-verify-ab/ab.sh:121` 沒有 trap。`scripts/orient.js` 不印 worktree。
- 先例：`lib/profile.js:30` 的 `branch.limit`（`3d,100`）只在 land 問要不要推，不擋。
- why.js 列出的前事：TODO land-18「agent 分支｜子目錄 repo 沒清」（done）、`docs/99-archive/2026-11-16-branch-gap-d-commit.md`（commit.js 刪 detached 分支）、`docs/90-agent/records/2026-11.md:83`（「桌面 app 的 worktree 不會被碰」是已上線的承諾）、`docs/99-archive/2026-10-02-worktree-habit-design.md` §5（worktree 開發習慣的原始決定）。
- fankeel 長期方向是長成一整套工具；「交給外部工具」的結論要說明為什麼。

## Read

- F:/ymlab/fankeel/.fankeel/worktrees/c0702a43/docs/90-agent/plans/2026-11-24-worktree-gc-design.md（spec）
- F:/ymlab/fankeel/.fankeel/build/task-20261124T070856/survey.md
- F:/ymlab/fankeel/scripts/residue.js（:440-540）
- F:/ymlab/fankeel/scripts/commit.js（:140-260）
- F:/ymlab/fankeel/scripts/land.js（:330-430）
- F:/ymlab/fankeel/scripts/task.js（:1500-1560，以及 `down` 的實作）
- F:/ymlab/fankeel/docs/99-archive/2026-10-02-worktree-habit-design.md
- F:/ymlab/fankeel/docs/90-agent/todo/land-18.md

## What counts as an answer

四點各一個選項，組成 `pick:`，例如 `pick: 1A+2C+3B+4B`。每一點用一句話說明選它的理由，必須指到上面讀過的檔案某一行或某個實測事實。若某點的選項都不對，給 4C 式的具體替代。最後指出哪一點最可能讓 worktree 再度堆積。

## Answer shape

七個欄位，`pick:` 是合成的選項串，`ask human:` 放在最後。若有一點必須由使用者決定（例如 2B 的 N 天），就在那裡問，問題要附選項。然後是 `## 白話`（600 字以內），最後是 `## Summary`。

## Answer

pick: 1A+2C+3B+4C（4C＝sweep 是唯一的事後刪除者，並在 task.js start 建之前多跑一次；建立方只修成功路徑的刪法，失敗與 down 都不刪。3B 帶兩個修正：只算閒置的、land 報告也印）
why: 1A：sweep 的呼叫方只有 `scripts/land.js:422` 和 CLI，擴充它每次 land 自動生效；spec :17 已把共用的移除放進 `lib/worktree.js`，新指令只是同一件事的第二個入口。
2C：`docs/90-agent/records/2026-11.md:83` 的承諾只管那次 sweep，源頭 `docs/90-agent/todo/land-11.md:22` 寫的是跳過「仍在使用的」；repo 裡沒有檔案能判斷是否在用，而 7 條 `claude/*` 以 `git cherry` 看全已落地，所以由人確認一次。
3B：`hooks/dispatch-gate.js:190` 只能 ask 且不讀 isolation，一次 build 可同時開到 `dispatch.inflight`（此專案 19）個 worktree，擋不了也不該擋；登記數直接比 10 會把正常 build 算成超標，先例 `hooks/gate.js:563` 是把提醒放進 land。
4C：`scripts/commit.js:168` 失敗時刻意留 worktree 給重派，`scripts/task.js:1682` 規定 down 不刪、`:1805` adopt 會接回同一個 worktree，`fankeel-ab-pin-*` 是 `tests/ab-build-verify.test.js:39` 建的且已有 finally；4B 三項不是毀掉未落地的工作，就是沒對到建立方。
最可能再堆積的是第 4 點：sweep 判「kept」的那一類沒有主人。抽查 15 處全部相符；兩處 reader 結論需補正（keen-dhawan 其實已落地、ab-pin 的建立方是測試），見 Summary。
would flip if: 第 1 點翻成 1B：有 hook 或 `lib/` 的程式需要「可清數」（例如改採 3C）時，判斷邏輯必須搬進 `lib/worktree.js`。
第 2 點翻成 2B：找得到 Desktop session 是否開著的訊號（本次沒查 repo 以外的 `%APPDATA%`、`~/.claude`）；第 3 點升級成「超限時 land 必問」：提醒連續被略過。
unread: nothing（brief 列的八個路徑全部交給 reader；沒查到的事列在 Summary 末段）
delegated: `.fankeel/worktrees/c0702a43/docs/90-agent/plans/2026-11-24-worktree-gc-design.md`（sonnet）；`.fankeel/build/task-20261124T070856/survey.md`（sonnet）；`scripts/residue.js`（sonnet）；`scripts/commit.js` 與 `tests/commit-*.test.js`（sonnet）；`scripts/land.js`（sonnet）；`scripts/task.js`（sonnet）；`docs/99-archive/2026-10-02-worktree-habit-design.md`、`docs/90-agent/todo/land-18.md`（sonnet）；`docs/90-agent/records/2026-11.md`、`docs/99-archive/2026-11-16-branch-gap-d-commit.md`（opus）；`scripts/drive.js`、`scripts/suite.js`、`ab.sh`、`lib/stall.js`（sonnet）；`lib/profile.js`、`scripts/orient.js`、`hooks/`（sonnet）；現況 git 指令（sonnet）
checklist: 1 spec 四點現行寫法 — answered；2 survey 各種殘留的建立方與原因 — answered（survey 沒有逐類的根因，見 Summary）；3 residue.js 能否擴充 — answered；4 commit.js 失敗路徑 — answered；5 land.js 收尾與 branch.limit — answered；6 task.js start 與 down — answered；7 worktree-habit-design §5 — answered；8 land-18 — answered；9 桌面 app 承諾的原句與範圍 — answered；10 暫存 worktree 的建立方 — answered（reader 沒找到 ab-pin 的建立方，我用 grep 補上）；11 branch.limit、orient、hook — answered；12 現況 — answered；cold read: 沒有 `ask human:` 問題，未派
ask human: nothing

## 白話

清理沿用現有的掃除指令，不另開新指令。桌面 app 留下的分支先列給你看，你確認才刪。上限設 10 個，只提醒，不擋新建。程式失敗時不自己刪，改讓掃除在開新任務前也跑一次。
這像辦公室的共用冰箱。過期又沒人認領的，清潔人員直接丟。貼了別人名字的，清潔人員先問本人。
桌面 app 的分支就是貼了別人名字的那種。fankeel 看不出那個對話還開不開著，所以請你確認一次。
不擋新建，是因為一次大型實作會同時開十幾個 worktree（每個 agent 各自一份的工作副本）。擋了就失去當初要的效率。
失敗時不刪，是因為還沒合進主線的工作只存在那個 worktree 裡。
最可能再堆起來的是收尾這一點。掃除決定留著的那些沒有人負責，只有超過上限的提醒會把它們帶到你面前。

## Summary

以下路徑的根目錄是 `F:/ymlab/fankeel`，樹在 commit 0bf43717d；spec 在 worktree `F:/ymlab/fankeel/.fankeel/worktrees/c0702a43`（commit 76be7d094）。

### 合成後的設計

1. **入口（1A）**：`residue.js --sweep` 就是 gc，不新增 `worktree.js` 指令。`lib/worktree.js` 只放共用的移除函式。CLI 需要加一個 dry-run 旗標，因為現在只有 `--root`、`--sweep`（`scripts/residue.js:534`），使用者看到「3 可清」時沒辦法先看是哪三個。
2. **自動刪的種類**：照 spec §2、§3（`fk/<id8>`、兩種孤兒目錄、三種暫存樹、作者＋author date＋subject 相同就算已落地）。
3. **Desktop（2C）**：sweep 自己永遠不刪 `claude/*` 分支與非 agent 的 `.claude/worktrees/<name>`。符合「已落地＋沒有 worktree 或 worktree 乾淨＋24 小時沒動」的，在 land 收尾合成一題：一個選項全部刪、一個選項留著。離開模式不問，列進收工清單。orient 只印數字，因為 orient 從不寫入（`scripts/orient.js:17`）。24 小時這個門檻會排除今天 03:21 還有 commit 的 `claude/mobile-station-redesign-8329ec`。
4. **上限（3B，兩個修正）**：`worktree.limit` 預設 10，不擋。修正一：只算閒置的（registry 沒有 active entry 指著、且過了兩小時安靜期），不算登記總數。修正二：超過時除了 orient 那一行，land 報告也印同一行，並列出每個 kept 與原因。
5. **收尾（4C）**：
   - sweep 是唯一會刪「沒正常結束」的 worktree 的程式。
   - 多一個觸發點：`task.js start` 在 `git worktree add`（`scripts/task.js:1530`）之前先跑一次 sweep；失敗只印訊息、不擋 start，和 `:744` 現在對 git 拒絕的處理一樣。
   - 建立方只修成功路徑：`commit.js` 與 `land.js` 改用共用的移除並檢查目錄真的不在。
   - 不做：`commit.js` 失敗路徑刪 worktree、`task.js down` 刪 `fk/<id8>`、在 `ab.sh` 加 trap。

### 每一點的依據

**第 1 點（1A）**
- spec :7、:46 明寫不另起 `worktree.js`；:17-18 新增 `lib/worktree.js` 的 `removeWorktree`，三處共用。抽查 spec :15-46，相符。
- `scripts/residue.js` 共 555 行，`sweep` 的呼叫方只有 `scripts/land.js:36`、`:422` 與自己的 CLI（`:545`）；hooks、lib、skills 都沒有呼叫方，只有 `skills/fankeel-land/SKILL.md:487` 的說明。
- 種類是逐類寫死的（`:472` 分支、`:486` detached worktree、`:505` 孤兒目錄），沒有樣式表；sweep 需要的 `worktreesOf`（`:221`）、`sweepable`（`:453`）、`touchedSince`（`:429`）、`worktreesInUse`（`:202`）都已在這支檔案裡。抽查 `:470-499`，相符。
- script 引用 script 在這個 repo 是既有做法（`scripts/land.js:36`、`scripts/layout.js:25`），所以 orient 與 task.js 引用 `residue.js` 不需要先搬家。
- `scripts/worktree.js`、`lib/worktree.js` 現在都不存在。

**第 2 點（2C）**
- 承諾原句在 `docs/90-agent/records/2026-11.md:83`：「residue.js --sweep 會刪掉沒人指向、兩小時沒動的 agent-* 空殼目錄，桌面 app 的 worktree 不會被碰」。抽查相符。它講的是那次 sweep 與目錄，沒提 `claude/*` 分支。
- 源頭是 session 自己寫的 TODO：`docs/90-agent/todo/land-11.md:22`「但跳過桌面 app 擁有且仍在使用的 worktree」。抽查相符。opus reader 沒找到使用者在 gate 上做過這個決定；它沒搜 ask 檔與對話紀錄，所以不能排除。
- 理由是命名（`docs/99-archive/2026-11-02-todo-patrol.md:27`、`lib/handoff.js:14`），程式碼註解在 `scripts/residue.js:497-498`。抽查相符。
- 現況（我自己跑的指令）：登記的 worktree 只剩 2 個（main 與 `fk/c0702a43`）；`claude/*` 有 7 條，都沒有 worktree。6 條是 main 的 ancestor。`claude/keen-dhawan-9268ef` 不是 ancestor，但 `git cherry main claude/keen-dhawan-9268ef` 只有一行 `-`，也就是已落地。**這是對 reader 的補正**：live-state reader 寫它「NOT merged」，那只是 ancestor 測試的結果。brief 說的「7 個已合併」是對的。
- 最舊一條是 2026-11-08，16 天累積 7 條。`docs/90-agent/judgements/2026-11-06-git-workflow.md:200` 記著 11-06 已經有人手刪過 3 條（reader 引用，我沒開）。2A 等於讓這件事每兩週手做一次。
- 2B 不選：`.git/worktrees/`、`.claude/worktrees/` 裡沒有 lock 或 session 檔能看出 Desktop session 是否還開著，spec :44 自己也這麼寫。
- 2C 的成本：`land.js` 目前沒有任何「列出來請使用者確認刪除」的步驟，也沒有 AskUserQuestion（land reader）；這一題是新東西，要走 land skill 的 gate。reader 沒讀 fankeel-land skill 的內文，那裡是否已有類似步驟沒查。

**第 3 點（3B，修正後）**
- `branch.limit` 的實際做法不是「只在某處警告」：`scripts/task.js:2172-2178` 在 land 報告印 `push: ask — …`，`hooks/gate.js:563-568` 在超限時退回沒帶這一行的 land gate。兩處都抽查相符。它從不擋工作，但保證使用者在 land 看得到。
- orient 只在被叫到時才跑（`skills/fankeel/SKILL.md:336`、`skills/fankeel-survey/SKILL.md:46`），唯一的 SessionStart hook 是 `hooks/carry.js`（`.claude-plugin/plugin.json:18`）。所以 spec :35「只在 orient 那一行加註」比先例弱，讀到的又是 agent 不是使用者。
- 3C 不選：`hooks/dispatch-gate.js` 只用 `subagent_type`、`description`、`model`（`:166`、`:193`），從不讀 `isolation`，而且只回 `permissionDecision: 'ask'`（`:190`，抽查相符）。agent worktree 是 Claude Code 自己建的，不是 fankeel（`agents/fankeel-brain.md:162-163`、`scripts/commit.js:149-150`）。`task.js start` 連 git 拒絕都不會讓 start 失敗（`:744`）。
- 「只算閒置的」的理由：build 把每個 implementer 都用 `isolation: "worktree"` 送出（`skills/fankeel-build/SKILL.md:279`、`lib/stages.js:958`），`dispatch.inflight` 預設 8、可設 unlimited（`lib/profile.js:37`），這個專案是 19。登記總數超過 10 是正常運作，照 spec :35 的算法提醒會變成雜訊。
- 3A 不選：spec :30 讓有未提交檔的 worktree 永遠 kept，沒有一個數字就沒有任何時刻會把這一堆交到人手上。

**第 4 點（4C）**
- `commit.js` 失敗路徑：`:180`、`:191`、`:192`、`:197`、`:213-216` 全部在任何移除之前就回傳。註解 `:166-171` 寫明衝突後「the worktree is kept for the task's re-dispatch」，`:218-221` 寫明有 tracked 檔被改時整個留著。兩段都抽查相符。cherry-pick 被 abort 之後，那個 commit 只存在 worktree 的 HEAD；在這裡刪就是毀掉未落地的工作。reader 回報測試釘住這個行為（`tests/commit-worktree.test.js:124-150`、`:166-183`，`tests/commit-lock.test.js:297-309`），這幾行我沒開。
- `task.js down`：`:1682-1684` 的 Invariant 5 寫「standing down sets a flag, it never deletes」，`cmdDown` 裡沒有任何 git 呼叫；`:1805` 的 adopt 會把 `worktree` 欄位抄進新 entry。兩處抽查相符。down 同時代表做完、暫停、放棄三種情況，在 down 時刪會刪到之後要接回的工作。
- A/B 的 trap：`ab.sh` 是存證，worktree 預設放在 `.fankeel/build/2026-10-09-build-verify-ab/wt-<tag>`（`ab.sh:41`、`:69`），不在暫存目錄。**這是對 reader 與 spec 的補正**：temp-creators reader 回報找不到 `fankeel-ab-pin-*` 的建立方；我用 grep 找到它是測試 `tests/ab-build-verify.test.js:39-40`，而且 `:47-49` 已經有 finally 會 `git worktree remove --force`。所以 spec §5 把 ab-pin 樹歸給 `ab.sh` 是錯的，加 trap 也對不到建立方。
- `drive.js`（`:131-143`）、`suite.js`（`:351-365`）、那個測試都已有 finally，三者都沒有 signal handler，也都沒傳 `--lock`。留下來的是被殺掉的那幾次，包含 `git worktree add` 做到一半被殺的 `locked initializing`。建立方的程式碼抓不到被殺，只有事後掃得到。也就是說 4B 講的「建立方保證收尾」在事實上沒有還沒做、又不會傷到工作的對象。
- 加 `task.js start` 這個觸發點的理由：sweep 現在只有 land 會叫。沒走到 land 的 session 永遠不會觸發清理，而建立的那一刻正是數量增加的那一刻。它用的保護和 land 時相同（active entry、兩小時、`git cherry`、乾淨），沒有新的風險種類。

### spec 還要補的四個洞（四點之外）

1. **`--force` 會吃掉現有的保護**。spec :17 的 `removeWorktree` 一律 `git worktree remove --force`，:18 要 `commit.js`、`land.js` 也改用。但 `commit.js` 現在靠「不帶 --force、git 自己拒絕髒樹」來保住別人改過的 tracked 檔（`:218-221`），`land.js:350` 也是不帶 `--force`。junction 殘殼不需要 `--force`：被忽略的檔案不擋 remove（`commit.js:220-221`），擋住的是刪目錄那一步。建議 `removeWorktree` 先跑不帶 force 的 remove，成功後目錄還在才 `fs.rmSync`；`--force` 只給已經通過 `sweepable()` 的 sweep 用。
2. **adopt 會拿到死路徑**。spec :22 會刪掉已 stood down、沒有未落地 commit 的 `fk/<id8>` worktree；之後 adopt（`task.js:1805`）照抄 `worktree` 欄位，reader 回報那裡沒有檢查目錄存在。要嘛 adopt 檢查，要嘛 sweep 清掉欄位。
3. **重派後的舊 worktree 永遠對不上**。spec :29 只認作者、author date、subject 三者相同。失敗後重派的 implementer 會寫出新的 author date，舊 worktree 的 commit 永遠是 `+`，永遠 kept。
4. **`mainck` 不合任何樣式**。它是手建的（`docs/90-agent/records/task-20261119T094337/audit.md:13`），spec :24 的樣式抓不到，只會出現在數字裡。

### 最可能再堆積的一點

第 4 點。這次清掉的 41 個裡 28 個是 agent worktree，建立方是 fankeel 管不到的 Claude Code，失敗時又刻意留著。能刪它們的只有 sweep，而 sweep 判「kept」的那些（有未提交檔、重派後對不上的 commit、移除失敗）沒有任何人負責。第 3 點的提醒是唯一會把這一堆帶到使用者面前的東西，所以它如果只印在 orient，兩點會一起失效。

這是推論，不是查到的事實：survey 沒有逐類的數量，也沒有說明那 28 個已落地的 agent worktree 為什麼躲過了先前 land 時的 sweep（survey reader 的 MISSING 清單）。我推測的原因是 junction 殘殼、換了 hash 的 commit、以及 sweep 只在 land 跑，三者都沒有實測。

### 沒查到或沒驗證的

- Desktop app 在 repo 以外有沒有 session 狀態（`%APPDATA%`、`~/.claude`）。
- Desktop app 在分支或 worktree 被刪後會怎樣。這要使用者在自己畫面上才看得到，2C 讓使用者在確認時自己判斷。
- fankeel-land skill 的內文是否已有清理提問；`hooks/stop.js:104`、`hooks/agent-end.js:113` 的條件。
- `tests/commit-worktree.test.js`、`tests/commit-lock.test.js` 的行號是 reader 引用，我沒開。
- `fk/3afce359` 這條沒有 worktree 的分支是否已合併。
- survey 標為「not checked」的約 45 個模組行（`survey.md:30-84`）。

### 過程備註

- 抽查共 15 處（11 個 reader 各至少一處），原文全部與 reader 引用相符。兩處補正是 reader 的結論範圍不足，不是引用錯誤。
- 寫進 context.md 六條：`tests/ab-build-verify.test.js:39`、`scripts/task.js:1682`、`scripts/commit.js:168`、`hooks/gate.js:563`、`hooks/dispatch-gate.js:190`、`scripts/residue.js:481`。
- fan-out 指令在這台機器上超過約 8,000 字元會被截斷而失敗（三次，都沒寫出任何檔案）；我把 11 個 reader 的提示縮短後才寫成 `F:/ymlab/fankeel/.fankeel/build/task-20261124T070856/workflow-ask-1.js`。

### 相關檔案

- F:/ymlab/fankeel/.fankeel/worktrees/c0702a43/docs/90-agent/plans/2026-11-24-worktree-gc-design.md
- F:/ymlab/fankeel/scripts/residue.js
- F:/ymlab/fankeel/scripts/commit.js
- F:/ymlab/fankeel/scripts/land.js
- F:/ymlab/fankeel/scripts/task.js
- F:/ymlab/fankeel/scripts/orient.js
- F:/ymlab/fankeel/hooks/gate.js
- F:/ymlab/fankeel/hooks/dispatch-gate.js
- F:/ymlab/fankeel/tests/ab-build-verify.test.js
- F:/ymlab/fankeel/docs/90-agent/records/2026-11.md
- F:/ymlab/fankeel/docs/90-agent/todo/land-11.md
- F:/ymlab/fankeel/.fankeel/build/task-20261124T070856/context.md
