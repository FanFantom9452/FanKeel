# Build 第七輪：補上 verify-6 找到的五類放行

提交 40100cbb3（範圍 16f6c02c9..40100cbb3）。每一項都是改成「擋下」，沒有放寬。檢查前後的 `cd`、`git` 長選項、引號遮罩這三類檢查，已寫進 review brief 的待辦建議，下次 review 要問「指令有沒有改目錄、藏子命令、或在檢查前遮掉文字」。

- lib/guard.js +38/-23 — `DIRCHANGE`：任何 cd/pushd/popd/Set-Location/sl/chdir 都不算免費刪除，只有 worktree 內一個前導 `cd <worktree 內絕對路徑> &&` 例外；`named()`：`/tmp/`、`/tmp/.`、`.fankeel/tmp/` 這類只有根目錄的路徑不放行；`GIT_OPTS` 讓 delete、merge、SHARED_DELETE 三條 regex 都容許任意 git 選項；`QUOTED` 認得反斜線跳脫，`maskQuoted` 遇到反引號跳脫的引號（PowerShell）就不遮罩，整行交給硬停檢查
- tests/guard-split.test.js +57/-3 — 每一類的命中與「仍放行」的近似案例；改了兩個原本允許主樹前導 cd 的案例為擋下
- 第 5 項（刪重複斷言）：116-118 行在 HEAD 並無重複（同一條只在 MAIN／TREE 各一次），沒有刪；另移除一條前後都不變紅的斷言

review 一輪：對手跑約 100 條變體，只找到 PowerShell 反引號跳脫引號一項，已改成遮罩不啟用並加測試，未再複審（依指示只一輪）。未在真 bash／PowerShell 驗證展開行為；worktree 內相對路徑的 `.fankeel/tmp/` 與 `git --no-pager clean` 仍放行，與原本 `git clean -fd` 在 worktree 的處理一致（worktree 整個會被丟棄）。

done: 此為 verify 回流修正，無計畫 ledger；快速套件 6532 pass、1 fail（`source.test.js` 對 eval-3.md，早於本任務）
docs-check: 只剩 notify-2.md:18（早於本任務），0 fixed, 1 left

reads:
lib/guard.js — DIRCHANGE、named、GIT_OPTS、maskQuoted 與 freeDelete 的新流程
tests/guard-split.test.js — 新增的五類斷言
.fankeel/build/task-20261105T221424/verify-6-probe.txt — 重跑它確認 FREE 欄只剩預期項目

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Verify (Recommended)","description":"cd、scratch 根目錄、git 長選項、跳脫引號四類都改成擋下並有測試；快速套件 6532 pass，僅一條早於本任務的 source 測試失敗；進 Verify 再驗一輪"},{"label":"Stay in Build","description":"對手的反引號跳脫引號修正未經第二輪 review，若想先複審再進 Verify 選此項"},{"label":"暫停","description":"先停在這裡，之後再接續"}]}],"next":"Build 補完 cd、scratch 根目錄、git 長選項、跳脫引號四類，待進 Verify 再驗"}
```
