# Verify 第二輪

結論：verify-3 的兩個洞（`..` 路徑、worktree 內共用倉庫刪除）已補上，profile 表也轉綠；但 adversary 找到 free-delete 規則還有新的漏洞，其中一個我親自重現了：`rm -rf /tmp/$X` 與 `rm -rf $TMP/$X` 在主樹回傳 null（放行），只要 `X` 是 `../..` 或 `/` 就會刪到 scratch 之外，與「任何 `$VAR` 路徑都算 delete」的說法不符。因此這輪退回 build。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session f5b464d1-4188-432e-9392-cac31bd6b991 --fast
suite: 6523 pass, 1 fail @ c54ec309
```

```
$ node --test tests/guard-split.test.js
ℹ pass 8 / ℹ fail 0
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
（5 項，皆為本任務前就存在：subagents.md:90、brain-2.md:19、preanswered-gate.md:18、judge-6.md:18、notify-2.md:18）
$ node .fankeel/tmp/fkscan2.js 30
current HARD_STOPS would hit (if preanswered): {"push":39,"delete":181,"merge":22,"launch":41}
```

- 唯一失敗是 `tests/source.test.js` 對 `docs/90-agent/todo/eval-3.md` 的檢查，依你所說早於本任務，我沒有重新查證。
- fkscan 的 delete 數字 181 沒有固定樣本（push 39 與前次相同，delete 比 build 報的 179 多 2，包含本 session 新增的命令），不能和 verify-3 的 169 比較；依你的決定，它不再以 design 的約 92 為目標，而是「mktemp 變數 rm 排隊、不放行」。這點成立：`rm -rf $(mktemp -d)`、`S=$(mktemp -d) && rm -rf "$S"` 都回傳 delete（我親自跑過）。
- `..` 路徑 — 大致成立：`rm -rf ../../src`、`./a/../../b`、`.fankeel/tmp/../../src`、`..` 在主樹與 worktree 都回傳 delete；但 adversary 回報 worktree 內 `rm -rf ..;` 這類 `..` 後接 `;|&)` 的寫法回傳 null（`lib/guard.js:447`），我的探針因 worktree 路徑判斷方式不同無法重現，這一點未獨立確認。
- worktree 內共用倉庫刪除 — 成立：`git branch -D`、`git -C /x branch --delete`、`git stash drop`、`land.js clean` 回傳 delete；`git worktree remove`（無 `--force`）本來就不在 HARD_STOPS，不影響。
- profile 表 — 成立：`tests/profile-table.test.js` 已含在 6523 通過內。
- 不成立：任何 `$VAR` 路徑都算 delete — `rm -rf /tmp/$X`、`rm -rf $TMP/$X` 回傳 null（`lib/guard.js:459-466`，`scratchOnly` 不檢查 `$`）。
- 測試有效性：`tests/guard-split.test.js:85` 用單引號字串 `'...\tmp\..\..\src'`，`\t` 變成 Tab，沒有真的測到反斜線 `..`，拿掉 `DOTDOT` 也不會紅。我沒有做 mutation 測試。

docs: none（沒有新發現被本次改動弄錯的頁面）
fixed here: none（沒有 docs 修正，不需要 commit file）
adversary: 4 項 → build（一個 reviewer，1 次派遣，沙盒 model 依 agent 檔）。(1) `scratchOnly` 放行 `/tmp/$X`、`$TMP/$X`（已重現）；(2) worktree 內 `..` 後接 `;|&)` 時 `insideOnly` 放行（未獨立重現）；(3) PowerShell `-Path:C:/Windows` 帶冒號的參數值被當選項略過（未重現）；(4) 開頭反斜線 `\Users\x`、UNC 在 worktree 內不算絕對路徑（未重現）。另有測試 85 空轉。未派第二位確認者，因為只有(1)經我自己驗證，其餘列為待 build 先重現。

未檢查：agent 排隊後是否真的跳過（仍無真實 stage agent 驗證）；mutation 測試未做。

reads:
lib/guard.js — 431-470 行，`SCRATCH`、`insideOnly`、`scratchOnly` 要補 `$`、反引號、`..;`、`-opt:path`、`\` 開頭
tests/guard-split.test.js — 第 85 行改為雙反斜線並補 worktree `..;` 與 `/tmp/$X` 的斷言
docs/90-agent/todo/guard-8.md — 與 `$VAR` 相關的延後清單，確認新增的洞沒有重複

```json gate
{"questions":[{"header":"Verify→Build","question":"Verify -> Build | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Back to Build (Recommended)","description":"補 `scratchOnly` 放行 `/tmp/$X`、`$TMP/$X`（已重現，X 為 `../..` 時會刪到 scratch 外），並先重現再處理 adversary 報的 worktree `..;`、`-Path:` 冒號參數、`\\` 開頭路徑，再把測試 85 改成真的反斜線；快速套件 6523 通過、1 失敗（早於本任務的 source 測試，對一份 todo 頁的檢查）"},{"label":"Stay in Verify","description":"先不處理，等你決定這些邊界漏洞要不要都修"},{"label":"Go to Land","description":"承認 `/tmp/$X` 這類漏洞，直接收尾並把它們補進「mktemp 變數 rm 放行」那份 TODO；風險是 free-delete 在 X 被設成 `/` 或 `../..` 時會放行刪除，違背 design 的反向設計"},{"label":"暫停","description":"先停在這裡，之後再接續"}]}],"next":"Verify 退回 Build：補 scratchOnly 的 $ 變數漏洞與 worktree `..;` 等邊界，再重驗"}
```
