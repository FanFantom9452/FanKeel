---
status: current
last_verified: 2026-11-16
---

# 判官：Trovara session 收 branch 有沒有照 fankeel 規則（2026-11-16）

一句話：判官（fable）判 B「部分偏離」——不併回 main 合規（plan gate 的交棒授權），但 land 漏跑 `task.js land stay`、todo-check 跑錯根目錄、新 TODO 沒問歸屬，計畫沒照 `land.archivePlan: true` 歸檔。`judge.js record` 因本 session 沒有進行中的任務而拒絕歸檔，所以原文保存在這裡；下面的 TODO 都從這份判決開出。

受審 session：Trovara（CLI `91d16f63-e93d-4baa-a6b5-88470cf9a6ca`，任務 `task-20261116T002743`「role-workbench 併回 main 並清殘留」，plugin 0.229.0）。

由此開出的 TODO：land-stay-1、down-land-1、archive-plan-1、handover-hands-1、answered-by-1、todo-check-root-1、guard-delete-1、later-trunc-1。

## Brief


## Question

Trovara session（desktop `local_36a13f5a-1a46-4b1d-bac4-f4da1a0b5b17`，CLI session
`91d16f63-e93d-4baa-a6b5-88470cf9a6ca`，任務 `task-20261116T002743`「Trovara 實戰：
role-workbench 併回 main 並清殘留」）已經走完 land、使用者也選了「收工」。
它的 branch 收尾（整合、push、分支／worktree／stash 清理、TODO、計畫歸檔、收工清單）
有沒有照 fankeel 的規則（plugin 版本 0.229.0 跑的，現行 0.230.1 在
`F:\ymlab\fankeel-dist`）正常做？哪些偏離是規則允許的，哪些是違規、該補做或該修規則？

## Options

- A. 正常：沒 merge 是規則允許（使用者先前延後 Task 3），收尾符合 land 規則
- B. 部分偏離：主線決定（不 merge）合規，但有具體步驟做錯或漏做（逐條列出）
- C. 不正常：land 不該在任務主旨（併回 main）沒完成時就收工／以收工收尾，該留 land 或改路線

## Background

- Repo：`F:\ymlab\SBIR\ProjectWorkspace\Trovara`（工作區根 `F:\ymlab\SBIR\ProjectWorkspace` 不是 git repo；
  `.fankeel/` 在工作區根）。
- 現況（2026-11-16 我查的）：HEAD 在 `feat/role-workbench` 9b7472a8；`git merge-base --is-ancestor
  feat/role-workbench main` → NOT-MERGED；分支領先 main 684、落後 13；main 198b0f80 比 origin/main
  ahead 728；三個 stash 還在（stash@{0} TLCA 註解、@{1} billing 換行、@{2} 11/13 範圍外 WIP）；
  `.fankeel/audit.json`、`.fankeel/profile.json` 有未提交修改；兩個未追蹤 e2e 檔仍在；
  `git worktree list` 列出 13 個 `.claude/worktrees/agent-*`；`worktree-agent-*` 分支一大堆。
- Session entry：`F:\ymlab\SBIR\ProjectWorkspace\.fankeel\sessions\91d16f63-e93d-4baa-a6b5-88470cf9a6ca.json`
  （`active:false`、`stage:land`、profile `land.integration: merge`、`land.push: false`、
  `land.archivePlan: true`、`stage.agents` 含 land、`branch.base: main`）。
- Land 報告與 gate：`F:\ymlab\SBIR\ProjectWorkspace\.fankeel\build\task-20261116T002743\land.md`，
  使用者答覆 `land-answer.md`（選了「Wrap up — 收工 (Recommended)」）。報告自述：沒跑
  `task.js land merge`、計畫違反 `land.archivePlan: true` 刻意不歸檔、queued.sh 三條排隊指令沒執行、
  「待併回 main」TODO（docs/agent/todo/git-1.md）沒 done。
- 收工清單：同目錄 `queued.sh`。其他站報告：`survey.md design.md plan.md build*.md verify*.md audit.md`
  與各 `*-answer.md`（看 Task 3 延後是誰、哪一站、怎麼決定的）。
- 計畫：`Trovara/docs/plans/2026-11-16-trovara-role-workbench-merge.md` 與 `-design.md`。
- Session transcript：`C:\Users\user\.claude\projects\F--ymlab-SBIR-ProjectWorkspace\91d16f63-e93d-4baa-a6b5-88470cf9a6ca.jsonl`
  （大，2.7MB；用 `node F:\ymlab\fankeel-dist\scripts\conversation.js` 讀，或 grep 關鍵字：Task 3、延後、away、收工清單）。
- 規則來源：`F:\ymlab\fankeel-dist\skills\fankeel-land\SKILL.md`（以及它引用的頁）、
  `F:\ymlab\fankeel-dist\scripts\land.js`、`scripts\task.js`（land merge／away）、
  `F:\ymlab\fankeel-dist\agents\fankeel-brain.md`（land 交給站 agent）。branch.limit 預設 `3d,100`。
- 使用者的長期偏好（auto-memory，不是 plugin 規則，但判斷時要分開標）：
  「away/handover 時不排隊硬停，排隊項目列在收工清單」；「land 時收工清單的 mutation 檢查由我自己跑，不逐條問」。
  請判斷這次 queued.sh 三條沒執行是否違反後者。
- why.js 對 land.integration／queued.sh／收工清單 沒有命中。

## What counts as an answer

每個判定都要指到規則原文（path:line）與這次的證據（path:line 或指令輸出）。區分三類：
符合規則、規則允許的偏離（附誰批准）、違規或漏做。列出現在該補做的動作（若有），以及有沒有該改 plugin 規則的地方。

## Answer shape

照 fankeel-judge 的固定七欄（`pick:` 是 A／B／C 之一），`ask human:` 最後，然後 `## 白話`（≤600 字，繁體中文），
然後 `## Summary`（繁體中文，含逐條判定表）。

## 判官答案（原文）

pick: B — 部分偏離：不 merge 的主線決定合規（使用者親手選的交棒所授權），但收尾有三處漏做、一處自行偏離 profile
why: 不 merge 合規：不在基底分支又沒 worktree 時 profile 的 merge 不算數、要用問的（F:\ymlab\fankeel-dist\skills\fankeel-land\SKILL.md:360-363），交棒後 merge 一律排進收工清單（F:\ymlab\fankeel-dist\lib\stages.js:676），而交棒是使用者在 plan gate 親手選的（plan-answer.md:27）。
漏做：沒跑 `task.js land stay`（SKILL.md:370-372、403-405；session 檔沒有 land 紀錄），所以分支距離行與「推所有遠端？」那一問都沒出現；todo-check 跑在工作區根、什麼都沒查到（land.md:33 對 SKILL.md:14-15）；新 TODO 的歸屬確認沒問（SKILL.md:173-177）。
計畫不歸檔是 land agent 自己的判斷（land.md:29）；規則寫 `land.archivePlan=true` 就不問直接歸檔（stages.js:418），沒有「有延後 task」的例外。它有揭露，也寫進 gate 選項一。
queued.sh 三條沒執行合規（stages.js:409 只要求逐條照列；檔頭寫明由使用者拿掉 # 再跑），也不違反使用者記憶：那條只管會自動還原的 mutation 檢查（queued-mutations-run-at-wrap-up.md:11、:15），而且那份記憶不在 Trovara 工作區的記憶目錄裡。
抽查與 reader 不符一處：transcript reader 說每題都是使用者答的，但 Task 3 那題 0.68 秒、land gate 0.41 秒就有答案（transcript:447/450、1053/1061），是交棒自動選 Recommended，不是使用者當場按的。
would flip if: 變 A — `task.js land stay` 與對 Trovara 根的 todo-check 其實跑過且留有紀錄（目前 session 檔沒有 land 紀錄、land.md:33 自述沒查到東西）。
變 C — 找到規則寫明「親手做項目未清時 land 不得收工」；這次在 land skill、stages.js:401-420、task.js:1493-1514 都沒有。
unread: nothing（brief 點名的路徑都派了 reader。brief 沒點名的 guard.js 與 build 目錄的 scratch-del.txt 沒讀，相關兩點在 Summary 標為待查）
delegated: F:\ymlab\fankeel-dist\skills\fankeel-land\SKILL.md 與它引用的頁（lib/stages.js、lib/profile.js、lib/queued.js、lib/branchgap.js、skills/fankeel-build/SKILL.md、skills/fankeel/SKILL.md、skills/fankeel-verify/SKILL.md、docs/01-guide/profile.md、docs/90-agent/reference/enforcement.md、away-stops.md）— opus
F:\ymlab\fankeel-dist\scripts\land.js、scripts\task.js（cmdLand／cmdAway／cmdDown）、lib/queued.js、lib/registry.js、lib/suite.js、hooks/resume.js、hooks/inject.js — sonnet
F:\ymlab\fankeel-dist\agents\fankeel-brain.md 與 fankeel-dist 的 git 歷史（0.229.0 → 0.230.1）— sonnet
F:\ymlab\SBIR\ProjectWorkspace\.fankeel\sessions\91d16f63-e93d-4baa-a6b5-88470cf9a6ca.json、build\task-20261116T002743\land.md、land-answer.md、queued.sh — sonnet
同目錄 survey.md、design.md、plan.md、build*.md、verify*.md、audit.md、各 *-answer.md、context.md — sonnet
F:\ymlab\SBIR\ProjectWorkspace\Trovara\docs\plans\2026-11-16-trovara-role-workbench-merge.md 與 -design.md — sonnet
C:\Users\user\.claude\projects\F--ymlab-SBIR-ProjectWorkspace\91d16f63-e93d-4baa-a6b5-88470cf9a6ca.jsonl — sonnet
Trovara repo 的唯讀 git 狀態、docs\agent\todo\git-1.md、Trovara\.fankeel\profile.json — sonnet
C:\Users\user\.claude\projects\F--ymlab-fankeel\memory\ 兩份記憶檔與 F--ymlab-SBIR-ProjectWorkspace\memory\MEMORY.md — sonnet
checklist: 1 land skill 規則 — answered
2 land.js 檢查什麼 — answered
3 task.js land／away／down — answered
4 fankeel-brain.md 的 land 職責 — answered（該檔沒有 land 專屬規則，規則在 brief 與 skill）
5 0.229.0 → 0.230.1 規則有沒有變 — answered（land 相關規則文字沒變）
6 session entry 狀態 — answered
7 land.md／land-answer.md — answered
8 queued.sh 三條是什麼 — answered（兩條 rm、一條從 stash 取檔，沒有一條是 mutation 檢查）
9 各站報告：Task 3 誰延後 — answered
10 計畫與 design — answered
11 transcript 裡使用者的原話 — answered（抽查修正了一處：兩題是交棒自動答）
12 Trovara git 現況 — answered（brief 的數字都對；補一項：沒有任何遠端有這條分支）
13 兩條使用者記憶的原文與適用範圍 — answered
cold read: 不適用（ask human 為 nothing，沒有題目可冷讀）
context.js add: 沒跑（這次派工要求全程唯讀，也沒有給 session id）
ask human: nothing

### 白話
結論是「部分偏離」：沒併回 main 這個大方向合規，但收尾漏了幾個步驟。
比方說，你出門前交代管家「搬家等我回來再做，其他照建議走」。管家把打包做完、把搬家寫成待辦、鎖門下班，這照你的交代沒錯；但他沒在日誌記下「這次決定先不搬」，待辦檢查走錯房間等於沒查，也沒問你「東西只在家裡、沒有備份，要不要寄一份出去」。
還有兩件事要知道：「晚點做」和「收工」那兩題是交棒後系統在一秒內自動選的，不是你當場按的，報告卻寫成「使用者答」；計畫沒歸檔是它自己的判斷，理由說得通，但待辦沒寫之後由誰歸檔。
排隊的三條指令沒跑不算違規，也沒違反你「自己跑、不逐條問」的習慣：那條只管會自動還原的測試檢查，這三條是刪檔和從暫存區取檔。
現在該做的：你在場時把併回 main 那一步跑完，並決定兩個測試檔、三筆暫存改動和要不要推上遠端。

### Summary

### 先講三個會改變讀法的事實

1. **使用者真正親手答的只有四題**，最後一題是 01:03:09 的 plan gate，選「Go to Build — 交棒，之後全部走 Recommended」（plan-answer.md:27；transcript:431）。那個選項的說明寫「合併 main 與刪分支是 guard 硬停點，所以第三個 task 會等你回來才跑」（plan-answer.md:7）。
2. **之後每一題都是交棒自動選 Recommended。** 我抽查 transcript 的時間戳：Task 3 那題 01:03:26.957 問、01:03:27.636 就有答案；land gate 01:30:06.180 問、01:30:06.586 就有答案。session 檔的 `preanswered` 也列著 build、verify、audit、land 四站（session json:278-297），`waited` 的 land 只有 198 毫秒（:140）。這是規則寫明的行為：交棒後「every later gate and in-stage question takes its (Recommended) option」（lib\stages.js:675）。所以 brief 說的「使用者延後 Task 3」「使用者選了收工」，實際上都是交棒代答。transcript reader 回報「每題都是使用者答的」，這一點與抽查不符。
3. **0.229.0 與 0.230.1 的 land 規則文字相同。** 兩版之間 land skill 只多一句「全套紅時怎麼重跑」和一句 version.js 的說明；land.js、task.js、fankeel-brain.md 沒動（reader 用 `git diff --stat 48d0df0a4 9de954de9` 查的）。下面行號以 0.230.1 為準；0.229.0 的 lib\stages.js land 段落早兩行，文字一樣。

### 逐條判定

規則路徑都在 `F:\ymlab\fankeel-dist\` 下；證據路徑的 land.md、build.md 等都在 `F:\ymlab\SBIR\ProjectWorkspace\.fankeel\build\task-20261116T002743\`。標「已抽查」的是我自己開過的行，其餘是 reader 引用。

| 項目 | 判定 | 規則 | 這次的證據 |
|---|---|---|---|
| 沒 merge 回 main | 規則允許的偏離 | skills\fankeel-land\SKILL.md:360-363（不在基底又沒 worktree，profile 不算數，要問；已抽查）；lib\stages.js:676（交棒後 land 的 merge 排進收工清單；已抽查） | land.md:17；git：分支領先 684、落後 13，未併（已抽查）。批准鏈：使用者親選交棒 → 其後三題由交棒代答 |
| 沒記錄整合決定（`task.js land stay`） | 漏做 | SKILL.md:370-372、403-405（留在分支要跑 `task.js land stay`；已抽查）；scripts\task.js:1884-1889 會寫進 session 檔（已抽查） | session 檔沒有 `integration`、`gap` 欄位（grep 無命中，已抽查）；land.md:17 只說「沒跑 land merge」，沒提 stay |
| 分支距離行與「推所有遠端？」 | 漏做（上一項的後果） | SKILL.md:374-378（已抽查）；task.js:1925-1928、lib\branchgap.js:90-91（reader） | 分支領先 684 筆、岔出約 9 天，都超過預設 3 天／100 筆；origin 與 gitea 都沒有這條分支（`git branch -r --list "*/feat/role-workbench"` 無輸出，已抽查）；land.md 沒有 `branch:` 行 |
| 沒 push | 符合 | profile `land.push: false`；stages.js:676 | land.md:12、:15；計畫第 20 行「不准 git push」（已抽查） |
| 13 個 agent worktree、66 支 worktree-agent 分支沒清 | 規則允許的偏離 | 這是計畫 Task 3 第 7、8 步；`land.js clean` 的前提是併完且全套綠（scripts\land.js:238，reader） | git：worktree 列表 14 行（含主工作樹）、66 支中 65 支已併進分支（已抽查）；land.md:25 列為親手做 h1 |
| 三筆 stash（兩筆是這次新增） | 規則允許的偏離 | land skill 沒有清 stash 的規則（reader 搜過）；計畫第 28 行禁止 stash drop（已抽查） | land.md:27 照實列出；billing 那筆與 design 第 14 行寫法不同，有揭露 |
| `.fankeel/audit.json`、`profile.json` 未提交 | 規則允許的偏離 | 計畫 Task 3 第 1 步，屬使用者親手做 | land.md:27；`git status --short`（已抽查） |
| 兩個未追蹤 e2e 檔 | 符合（已照列） | stages.js:409「還剩什麼: 收工清單, verbatim」（已抽查） | land.md:22-23；queued.sh:5-11 |
| queued.sh 三條沒執行 | 符合 | stages.js:409；queued.sh:2-3 檔頭「take the # off the ones to run, then run this file」 | land.md:21-26 逐條列出、都寫沒執行 |
| TODO git-1.md 沒 done | 符合 | SKILL.md:161 只關「這次做完的」（已抽查） | land.md:15；git-1.md 狀態 ready |
| todo-check | 漏做 | SKILL.md:14-15「Done when … todo-check passes」（已抽查）；stages.js:406 | land.md:33「在工作區根目錄找不到 TODO.md，所以沒檢查到任何東西」 |
| 新 TODO 的歸屬確認 | 漏做（輕微） | SKILL.md:173-177：這次 diff 新增的 TODO，gate 前要請使用者確認歸屬（已抽查） | git-1.md 是這次新增的（commit fb8aa209）；transcript 的 13 題裡沒有這一題 |
| 計畫沒歸檔 | 偏離 profile；有揭露、gate 接受 | stages.js:418「archived; the profile said so, no question」；SKILL.md:193-195（已抽查）；沒有延後 task 的例外 | land.md:29「這是我的判斷，不是規則」；選項一說明寫「計畫不歸檔」（land-answer.md:9） |
| 完成紀錄、commit、map、suite | 符合 | SKILL.md:140、227；agents\fankeel-brain.md:154-158（已抽查） | land.md:11、:13、:31、:33；commit 9b7472a8 |
| gate 形狀 | 符合 | SKILL.md:272-283；stages.js:413 | land.md:51-56 四個選項、順序對、選項一寫明接受什麼 |
| 以收工收尾 | 符合 | stages.js:410；task.js:1493-1514 的 `down` 不檢查整合、歸檔或清單（已抽查） | transcript:1066 跑 `task.js down` |

### 為什麼不是 A，也不是 C

- **不是 A**：三處漏做是實際少跑的步驟。其中「沒記錄整合決定」連帶讓一個該出現的問題沒出現：這條分支沒有任何遠端備份，684 個 commit 只在這台機器上，規則在這種距離下要問一次「推所有遠端？」。
- **不是 C**：沒有任何規則說「計畫 task 延後時 land 不得收工」。build skill 明文提供「晚點做，記到收工清單 (Recommended)」這條路（skills\fankeel-build\SKILL.md:190-191，reader 引用）；verify 把 Task 3 標成 deferred、不算失敗（verify.md:31）；`task.js down` 什麼都不檢查。C 講的是「規則該不該這樣」，放在下面的改規則建議。

### 兩條使用者記憶

- 「收工清單的 mutation 檢查由我自己跑」：原文限定在「queued mutation checks (edit a file, run one test, restore)」，並寫明「not the queued deletions or pushes」（queued-mutations-run-at-wrap-up.md:11、:15，已抽查）。這次三條是兩條 `rm` 和一條 `git checkout stash@{0} -- <檔>`，都不是 mutation 檢查。而且這份記憶存在 fankeel 專案的記憶目錄，Trovara 工作區的 MEMORY.md 沒有它。**沒有違反。**
- 「away／交棒時不排隊硬停，列在收工清單」：這次的做法正好一致（交棒中沒有停下來問，三條留在 queued.sh，land 逐條列出）。

### 現在該補做的

1. **使用者在場時跑完計畫的 Task 3**（提交 `.fankeel` 兩檔 → 把 main 併進分支 → 全套測試 → 清 worktree 與分支 → main 快轉）。原任務已收工，建議開一個新 fankeel 任務來做，那次 land 才會留下整合紀錄、關掉 git-1.md、處理計畫歸檔。
2. **更新 `Trovara\docs\agent\todo\git-1.md`**：數字已過時（寫 667／85 支／15 個，現在是 684／66 支 agent 分支／13 個 worktree）；完成條件補上「計畫與 design 歸檔」「三筆 stash 的處置」「兩個 e2e 檔」「`.fankeel` 兩檔提交」。否則 Task 3 手動做完後沒人會記得歸檔。Trovara 自己的文件規則寫「plan／spec 在 land 時刪除」（計畫第 25 行），與 profile 的歸檔不一致，屆時要擇一。
3. **決定收工清單三條**：兩個過期 e2e 檔刪不刪；stash@{0} 裡的 `tlca/schemas.py` 要不要取回（land.md:24 說當初「檢查紅」的理由不成立）。verify.md:36 說 stash@{1} 其實沒有 billing 的內容，確認後可丟。
4. **對 Trovara 根重跑 todo-check。**
5. **回答「要不要推上遠端」**。推之前先處理敏感詞標記（land.md:31 提到「龍德造船」在紀錄檔第 226、232 行）。
6. `task.js land stay` 已無法補記：它要求 session 仍在進行中（task.js:1847，reader 引用），而這個 session 已收工。不建議為此重開。

### 建議改 plugin 的地方

1. **收工前檢查整合紀錄**：`task.js down` 在 land 站、session 檔沒有 land 紀錄時應提醒或拒絕。現在什麼都不查（task.js:1493-1514）。
2. **站 agent 跑 land 時誰記錄「留在分支」**：skill 寫用 AskUserQuestion 問「併回／留在／暫停」，但站 agent 沒有這個工具，只能寫進 gate。規則沒說 gate 答完後由控制端跑 `task.js land stay`，這次就漏了。
3. **`land.archivePlan` 補例外**：計畫還有延後的親手做 task 時不歸檔，並要求把「誰在何時歸檔」寫進對應 TODO 的完成條件。
4. **交棒遇到親手做 task 的說法要一致**：plan 站告訴使用者「build 會停在 Task 3 前面等你回來」（plan.md:15），實際是自動選「晚點做」、一路跑到收工。要嘛改說法（「會變成待辦，任務照常收工」），要嘛在還有親手做項目時，land gate 的交棒代答改成停在 land。
5. **報告要分清「使用者答」與「交棒代答」**：build.md:6、git-1.md 第 8 行、land.md:15 都寫成使用者答覆。
6. **todo-check 在多 repo 工作區找不到 TODO 時應算沒通過**，而不是安靜地什麼都不查。
7. **待查，未驗證**：收工訊息說兩個 `rm` 的檔「在核准的刪除清單裡」卻仍被 guard 擋下（transcript:1080），而 stages.js:676 寫清單內的路徑會直接跑；可能是連續兩個 `cd` 後的相對路徑沒對上。我沒讀 guard.js 與刪除清單。
8. **待查，未驗證**：收工清單的 h2 行與 session 檔的 `later` 筆記都在 `stash@{` 處被截斷（queued.sh:19；session json:272），原因沒找到（在 task.js 搜長度上限無命中）。

### 抽查結果

九個 reader 各抽一處以上，除了上面那一處（誰答的題），其餘都與原文相符。另有一處兩個 reader 行號不一致：queued.sh 檔頭那兩句在 `lib\queued.js` 的位置，一個說 25-26、一個說 46-47，我沒去核對，上表改引 queued.sh 本身的第 2-3 行。