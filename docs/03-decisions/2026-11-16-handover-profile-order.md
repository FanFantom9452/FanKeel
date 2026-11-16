---
status: decision
last_verified: 2026-11-16
---

# 交棒中誰的話先算：人當下的話、profile、交棒預答、hook 預設（11-16）

一句話：交棒之後，答案照這個順序取：人當下的話 > profile > 交棒預答 > hook 預設；hook 只照著做，不自己決定。交棒的硬停仍一律排隊，例外只有兩個：`land.integration: merge` 下 land 的合併，以及任務自己證明過的 worktree 清理（交棒中或 `task.js away`）。

這頁修訂 [plan 關卡交棒（11-11）](2026-11-11-plan-handover.md) 的硬停那一條：「五類一律 deny」多了上面兩個例外。同一頁「`handoverAt` 不因使用者下一句話而清」那一條不變。

來由是同一天的三份判決：[交棒任務停在 land](../90-agent/judgements/2026-11-16-handover-land-stall.md)、[交棒與 profile 誰先](../90-agent/judgements/2026-11-16-handover-profile-priority.md)、[交棒中的清理與回頭查](../90-agent/judgements/2026-11-16-handover-cleanup-lookback.md)。

## 決定

- 順序：人當下的話 > profile > 交棒預答 > hook 預設。
- 人當下的話：使用者在對話裡親口說的，session 照做。開口不會清掉 `handoverAt`，硬停也不因此放行；解除交棒要開新 task 或 `task.js down`。
- 人開過口時，hook 不再說人不在：`spokeAt` 晚於 `handoverAt` 時，`hooks/wrap-up.js` 與 `hooks/gate.js` 的拒絕改說交棒仍在，照 `(Recommended)` 那一項走。
- profile：guard 每次讀現在的 profile，不用交棒當下凍結的那份，所以交棒後改 profile 立刻生效。
- 不能改設定放行自己：交棒中 `task.js profile set land.integration merge` 判成 `rules` 硬停，因為 `lib/guard.js` 的 `PROFILE_KEY` 多認 `land.integration` 與 `land.push`。
- 例外一，land 的合併：profile 的 `land.integration` 是 `merge`、而且 stage 是 land 時，guard 放行 `node <路徑>/land.js merge …` 與 `git [-C <dir>] merge … main|master`。
- 例外一的界線：`landAllows('merge', data, extra)` 只回這兩條；`git merge fk/…` 直接併進主線、`gh pr merge` 照樣排隊。
- 例外二，任務自己的清理：交棒中或 `task.js away`、stage 是 land、`land.integration` 是 `merge`、`task.js land` 記的是 merge、任務有 worktree 時，放行本 session 的 `land.js clean --session <id>`。
- 例外二的界線：`landAllows('delete', data, extra)` 要整段就是這一行；別人的 id、多一個 `--root`、後面接別的指令都不符合。
- clean 動手前自證四件事：合併已完成、分支在主線裡、合併後主線上有綠的 `test` 行、worktree 沒有未提交的檔。
- 自證不過就不動手：印 `land.js: not cleaning while away — <項>`，排進收工清單，worktree 與分支都留著。
- 自證過了照常清除，多印一行回頭查的路：`proved: <branch> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`。
- land 鎖蓋到測完：`scripts/version.js` 升版時不再放鎖。`land.js release --session <id>` 在主 checkout 測綠才放鎖，同時寫 land-log 的 `test` 行。
- 被鎖的任務照印出的那行等：跑 `wait.js --for <持有者 id8>`，之後重跑同一條 `land.js merge`。
- 其餘照 11-11：push、別的刪檔、launch、改規則一律排隊。`land.push` 這次不動。

## 為什麼

- profile 是使用者自己寫下的答案，交棒預答是 plan 關卡一次推給後面各站的。兩者衝突時，人寫的那個比較接近人的意思。
- 原本三層各說各的：profile 說併，預答說還要問，guard 擋下。交棒任務因此停在 land，等一個不在的人。
- 只放行 `land.js merge`：它自己拿鎖、檢查主 checkout，衝突時會中止，主線不動。
- 清理可以自己做：合併 commit 帶任務的 trailer，`git log <merge8>^1..<merge8>^2` 看得回分支上的每個 commit。
- 有未提交的檔時 `git worktree remove` 會拒絕；只有被忽略的檔隨 worktree 消失，使用者已同意這點。
- 鎖原本在升版時就放，只蓋到併完，沒蓋到測完；不升版的專案要等 60 分鐘。
- 人開口不清 `handoverAt`：使用者在交棒與 profile 誰先那份判決的第二題，選了交棒到任務結束才解除。

## 放棄了什麼

- 交棒當下把 profile 存進預答：交棒後改 profile 不會生效，順序也變成預答在前。
- 人在 land 站開口就清掉 `handoverAt`：使用者選了維持現狀。
- 在 main 打 tag、把分支改成 tag、打包未提交的檔：合併 commit 已經是回頭查的錨點。
- 只清 worktree、留下分支：之後沒有任何東西會去清那個分支。
- 合併後用 `suite.js --tree <main>` 留紀錄：對有 worktree 的任務，`scripts/suite.js` 拒絕 `--tree`，所以改由 `land.js release` 寫 land-log 的 `test` 行。
