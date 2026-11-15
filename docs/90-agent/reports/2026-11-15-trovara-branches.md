---
status: current
last_verified: 2026-11-15
---

# Trovara 分支讀完（11-15）：fankeel 在大專案上留下的反覆問題

一句話：讀了 87 條分支（21 條人開、66 條 agent 開）與 95 個 session 的 429 次 hook 拒絕，找到 5 條反覆出現的問題，其中 3 條已有 fankeel TODO 修過，新開 2 條 TODO：[land-18](../todo/land-18.md)、[await-25](../todo/await-25.md)。

來源條目：[foreign-2](../todo/foreign-2.md)。專案：F:/ymlab/SBIR/ProjectWorkspace/Trovara，HEAD feat/role-workbench，87 條分支、3492 個 commit，最早 commit 2026-03-19。只用 `git -C` 讀，沒有 checkout。條目寫的 99 條是 `git branch -a` 的數字，包含 87 條本地分支加 12 條 remote-tracking 分支；11-15 讀的是 87 條本地分支，其中 `worktree-agent-*` 66 條。

## 量法

- 分支清單：`git -C <Trovara> for-each-ref --sort=-committerdate refs/heads`；相對 main 的領先與落後：`for-each-ref --format='%(refname:short) %(ahead-behind:main)'`
- 合併狀態：`git branch --merged main`／`--no-merged main`，`git worktree list`；agent 分支的建立日讀 Trovara 的 `.git/logs/refs/heads/worktree-agent-*`（reflog 第一筆），因為分支尖端的 commit 日期是它開出來的那個 commit 的日期，不是分支建立的日期
- fankeel 痕跡：`git log --all` 中 revert、fankeel、hook 字樣的 commit；`docs: task-<id> <stage> conclusion` 形狀的 commit；`.fankeel/build/` 52 個任務資料夾裡被拒或退回的紀錄；`scripts/sessions.js --breakdowns --project F--ymlab-SBIR-ProjectWorkspace`，再把 refused 的 429 筆照拒絕文字開頭分類
- 對照 fankeel 版號：transcript 裡 plugin 快取路徑上的版號只在三天出現：2026-10-12 是 0.101.0，10-14 是 0.105.0，11-13 是 0.216.0。`docs: task-<id> <stage> conclusion` 形狀的 commit 共 166 筆，最早一筆是 d56b5f0b（2026-11-02）；最早動到 `.fankeel/` 的 commit 是 d213d0f5（2026-08-25）

Trovara 的 session 都不是在 Trovara 裡開的：transcript slug 是 `F--ymlab-SBIR-ProjectWorkspace`，起跑目錄 F:/ymlab/SBIR/ProjectWorkspace 不是 git repo；task 資料夾 159 個在 `ProjectWorkspace/.fankeel/build`，Trovara 自己的 `.fankeel/build` 只有 52 個。agent worktree 卻建在 `Trovara/.claude/worktrees`。

## 讀過的分支

| 分支群 | 條數 | 最新 commit 日期 | 已 merge 進 main | 讀了什麼 |
|---|---|---|---|---|
| feat/ | 15 | 2026-11-15 | 14 | 14 條領先 main 0 個 commit，尖端日期 2026-07-06 到 09-28；feat/role-workbench 領先 667、落後 13（main 的 13 個 commit 是 11-09 的 ILS AI 擷取 gold 評測） |
| archive/ | 3 | 2026-08-02 | 1 | compose-flatten-20260706 未 merge 的 1 個 commit 768ab1f2；orphans-20260801 未 merge 的 1 個 commit d3d5fae6；dashboard-decision-20260727 領先 0 |
| docs/、fix/、main | 3 | 2026-11-09 | 3 | docs/sbir-split-20260914、fix/bom-extract-equipment-name 領先 0；main 尖端 198b0f80 |
| worktree-agent-* | 66 | 2026-11-07 | 65 | 日期與合併狀態；reflog 讀了全部 66 條；內容只抽查 3 條：aac472ed（唯一未 merge，`git cherry` 標為已在 feat/role-workbench）、a9c3350b、a6484d78 |

## 反覆出現的問題

### 1. agent worktree 分支 merge 後沒刪

- 證據：66 條 `worktree-agent-*`，65 條已 merge 進 main 仍在；分支尖端日期 2026-10-16（64 條）與 2026-11-07（2 條），reflog 的建立日是 11-06 三條、11-08 二十八條、11-09 兩條、11-13 三十三條。`git worktree list` 還列著 13 個 agent worktree，10 個是 detached HEAD，3 個掛在分支上（a6484d78、a9c3350b、aac472ed）。
- 對照：fankeel land-6（[land-6](../todo/land-6.md)）2026-10-21 修了「只在成功路徑清理」，sha 310df451。晚於修正日的有 66 條，也就是全部：照 reflog，每一條都建於 2026-11-06 之後；66 條全是 `Created from 113896ea`（origin/HEAD，2026-10-16），其中 64 條的 reflog 只有建立那一筆。
- 判斷：沒有一條是修正日前的舊殘留，修正之後還是一直留下來。兩個可能的原因都還沒驗證，因為 `scripts/land.js` 與 `scripts/residue.js` 不在本 task 的讀檔範圍：其一，session 從非 git 的 ProjectWorkspace 起跑，land 的清理可能是以那裡為 repo 跑的，碰不到 Trovara；其二，agent 一開始就 `git checkout --detach <sha>`，分支停在建立點、worktree 移掉之後分支還在。開成 [land-18](../todo/land-18.md)。

### 2. 主控者被拒後又開一個 await

- 證據：429 筆拒絕中有 117 筆是 `already awaiting <agent>`，全都在 2026-11-09 到 11-15，分布在 12 個 session：f1eafdab 25 筆、2d6b7219 22 筆（對 a38e82ea6cb255eac 7 次）、0d828dae 16 筆（對 ad5c9cfd214081b06 8 次）、a0a6c369 8 筆（對 aae993130bf351900 7 次）。
- 對照：fankeel [await-20](../todo/await-20.md) 與 [await-21](../todo/await-21.md) 在 8b6a7a4ae（2026-11-06，`feat: guard refuses a second await by the same agent`）把第二個 await 改成由 guard 拒絕。
- 判斷：修正只是把白白喚醒換成一次拒絕。拒絕文字要主控者結束回合，主控者還是一再重開，同一個 agent 最多 8 次。拒絕是 fankeel 的 guard 發的，重試的也是照 fankeel 規則跑的主控者，跟 Trovara 的程式無關。開成 [await-25](../todo/await-25.md)。

### 3. gate 題目沒照報告檔逐字問

- 證據：`this question does not match <報告檔>'s json gate block word for word` 有 60 筆，從 2026-10-21 到 11-04，28 個 session，例如 `ProjectWorkspace/.fankeel/build/task-20261022T141248/build-2.md`；11-11 與 11-13 各剩 1 筆。
- 對照：fankeel [gate-26](../todo/gate-26.md)，91276a6f0，2026-11-06。
- 判斷：fankeel 的問題，已經修了，修正後只剩 2 筆。不開新條目。

### 4. gate 前沒印白話說明

- 證據：`the user has not seen this gate's plain explanation` 有 89 筆，從 2026-11-09 到 11-13，12 個 session：54c9a49d 15 筆、31922a3a 10 筆、bba37f1f 9 筆；11-14 與 11-15 是 0 筆。
- 對照：規則由 86ca67d46（2026-11-10，`feat: print plain four-part explanation before every gate`）加入；fankeel [gate-29](../todo/gate-29.md) 在 37bf29b2f（2026-11-12）改成由程式強制。
- 判斷：fankeel 新規則上線那幾天的磨合期。11-13 還有 16 筆，可能是 Trovara 當時的 plugin 還沒更新到 gate-29，這點沒查證；11-14 起是 0 筆。不開新條目。

### 5. gate 卡片格式退件

- 證據：`this gate cannot go out` 與 `the gate in <報告檔> cannot be asked` 共 56 筆，27 個 session，從 2026-10-20 到 11-14，每週都有，例如 `ProjectWorkspace/.fankeel/build/task-20261027T064917/plan.md` 的「"Task 1" stands where its name should be」、`task-20261113T222308/design.md does not exist`，以及 `option one "Go to build (Recommended)" must read "Go to Build"`。
- 對照：fankeel [gate-first-try-rate](../todo/gate-first-try-rate.md) 與 [2026-11-14 的手對報告](2026-11-14-gate-first-try-check.md)，本 repo 30 個 gate 裡有 6 筆格式退件。
- 判斷：跟本 repo 是同一種退件，已經有條目在量。不開新條目；Trovara 這 56 筆可以當那條的第二個樣本。

## 只見一次

- 真正的 revert commit 只有一筆：4c51548c（2026-08-08，`Revert "feat(nsn-search): 建單鈕改成常駐文字鈕…"`），3492 個 commit 裡沒有第二筆。
- records 與 judgements 寫到外掛的預設路徑：`.fankeel/build/ask/prompt-2-fankeel-dist-fallback.md` 記下 2026-10-20 Trovara 被寫出 `docs/90-agent/records/2026-10.md`，之後這個路徑才補進 Trovara 的 `.fankeel/docs.json`（現在是宣告過的 bucket）。這份 prompt 已經交給 fankeel；fankeel 這邊修了沒有，本 task 沒查。
- reviewer 的沙箱擋掉寫入，連 pytest 都跑不了：`.fankeel/build/2026-09-12-c4-risk-simulator/progress.md:26`。

## 該開成 fankeel 的 TODO

| 問題 | TODO id | 為什麼該開 |
|---|---|---|
| agent worktree 分支 merge 後沒刪 | [land-18](../todo/land-18.md) | land-6 修正之後建的 66 條全部留著，13 個 worktree 也還在；registry 根不是 git、專案是子目錄 repo 的情形沒有測試 |
| 主控者被拒後又開一個 await | [await-25](../todo/await-25.md) | await-20／21 修正後 6 天 117 次拒絕，同一 agent 最多 8 次，修正沒擋住重試 |
| gate 題目沒照報告檔逐字問 | 已有 [gate-26](../todo/gate-26.md) | 修正後只剩 2 筆 |
| gate 前沒印白話說明 | 已有 [gate-29](../todo/gate-29.md) | 11-14 起 0 筆 |
| gate 卡片格式退件 | 已有 [gate-first-try-rate](../todo/gate-first-try-rate.md) | 同一種退件，條目正在量 |

## 不開的

- 受控站裡主控者自己寫檔：`<stage> is a controlled stage` 82 筆，41 個 session，從 2026-10-19 到 11-15，大多數 session 1 到 3 筆（54c9a49d 最多 9 筆）。guard 照設計擋下，拒絕文字也說了該派誰；量沒有變多。
- 給 agent 的訊息超過 2000 字：15 筆，14 個 session（例如 08f7a48c 5612 字、0d828dae 8049 字）。guard 照設計擋下，每個 session 大多只有一次。
- Stop hook 的 `<stage> is open and nothing in the background will wake this session`：36 筆，13 個 session，從 2026-10-22 到 11-13（da093a63、f1eafdab 各 6 筆）。hook 照設計催主控者做下一步；之後有沒有真的停住，本 task 沒查。
- 把不在 `stage.agents` 的站派給 stage agent：3 筆，3 個 session（418ccfcb 的 land、2d6b7219 與 4e3635d2 的 design）。拒絕文字直接說在本 session 做，次數少。
- agent worktree 全從 origin/HEAD 113896ea 開：這個 commit 落後 feat/role-workbench 1382 個 commit。fankeel 的 brief 已經要求 agent 先 `git checkout --detach <sha>`，10 個 detached worktree 停在別的 sha 可以為證。它也是第 1 條裡分支沒動過的原因，併在 land-18 一起看。
- 14 條 feat/ 與 docs/、fix/ 分支 merge 後沒刪：人開的分支，是 Trovara 自己的流程。
- archive/ 兩條沒 merge：刻意保存，分支名就寫明是封存。

unread: sessions.js 的 slug 是工作區 `F--ymlab-SBIR-ProjectWorkspace`，不是 Trovara 自己的，所以 95 個 session 裡可能混有同一個工作區其他專案的 session，無法照專案分開；agent 分支的內容只抽查 3 條；人開的分支只看了 log 與領先、落後數，沒看 diff；sessions.js 的 backToBuild 69、stoodDown 33、hookErrors 39 沒有逐筆分類；`scripts/land.js` 與 `scripts/residue.js` 沒讀，第 1 條的原因未驗證；plugin 版號只在三天的 transcript 讀得到。
