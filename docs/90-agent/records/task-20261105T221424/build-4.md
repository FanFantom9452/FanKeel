# Build 修補報告（verify-3 退回後收尾）

結論：verify 退回的三件已處理完，快速套件 6523 通過、1 失敗；唯一的失敗是 `docs/90-agent/todo/eval-3.md` 指向 `scripts/eval.js` 的既有問題，早於本任務。mktemp 變數放行經五輪 review 仍有漏洞，依你的決定整段拿掉，另開 TODO。

- lib/guard.js — `scratchOnly`/`insideOnly` 拒絕含 `..` 的路徑；agent worktree 內 `git branch -d/-D`、`git stash drop/clear`、`git worktree remove`、`land.js clean` 仍算 delete；mktemp 變數放行已移除，任何 `$VAR` 路徑（舊有的 `$TMP/` 除外）都算 delete。
- lib/profile.js +1/-1 與 docs/01-guide/profile.md +1/-1 — `gate.away` 說明改為硬停被拒絕並排隊，表由 `node scripts/profile-table.js` 重生，`tests/profile-table.test.js` 轉綠。
- tests/guard-split.test.js — 加了 `..`、worktree 共用倉庫刪除、各種變數的斷言；mktemp 形式全部斷言為 delete。
- docs/90-agent/todo/guard-8.md (new) — 日後讓 `S=$(mktemp -d) && … rm -rf "$S"` 重新放行的 TODO，完成條件列出五輪找到的繞法（重新指派、引號內指派、`false &&`、子 shell/管線/`if`、括號內夾帶命令、`;` 串接時 mktemp 失敗讓 `$S` 空掉）。

done: 修補 3 件 of 3（含 reviewer 五輪、第六次移除範圍 review 無缺陷）
docs-check: 無新增項目；列出的都是 build 前就在的（我只確認 profile.md 與 away-queue 相關的一行 `profile.md:72` 非本次改動，其餘沒有逐條比對）
deferred: mktemp 變數放行 — docs/90-agent/todo/guard-8.md

delete 數字：`node .fankeel/tmp/fkscan2.js 30` 最新為 179（push 39、merge 22、launch 41）。verify 時是 169，中途 155、174；push 也在漲，代表 session 集合在變動，這個腳本沒有固定樣本，數字不能互相比較，design 預期的約 92 沒有達到，我沒有逐類證明剩下是哪些。拿掉 mktemp 放行後，原先約 98 次的 `$(mktemp)` rm 會被排隊，而不是放行。

未檢查：第一次快速套件的 `tests/source.test.js` 失敗屬既有問題，未動；agent 行為（排隊後是否跳過）仍沒有真實 stage agent 驗證。

reads:
lib/guard.js — 檢視 freeDelete、scratchOnly 與 SHARED_DELETE 的最終形狀
docs/90-agent/todo/guard-8.md — 日後重做 mktemp 放行時要擋的繞法清單
tests/guard-split.test.js — delete 規則的斷言

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Verify (Recommended)","description":"三件修補完成：profile 表轉綠、free-delete 拒絕 `..` 且 worktree 內共用倉庫刪除仍擋、mktemp 變數放行拿掉並開 TODO；快速套件只剩一條早於本任務的 todo 前置資料失敗。delete 數字約 179，未達 design 預期的 92"},{"label":"Stay in Build","description":"不進 verify，先決定要不要再放寬 delete 規則（例如讓 `cd <worktree> && git reset --hard` 帶其他絕對路徑也放行）以逼近 92"},{"label":"暫停","description":"先停在這裡，之後再接續"}]}],"next":"Build 修補完成，進 Verify 重驗；mktemp 放行另開 TODO「mktemp 變數 rm 放行」"}
```
