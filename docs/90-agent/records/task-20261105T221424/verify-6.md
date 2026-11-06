# Verify 第四輪結論

白名單本身成立：`rm` 類路徑的判斷在主樹與 worktree 兩種 cwd 下都擋住了 verify-5 的每一項。但我與對手找到幾個「不經過白名單、或白名單前後的 `cd` 沒管到」的放行，所以建議回 Build 補。

```
$ node scripts/suite.js --session f5b464d1-… --fast
suite: 6528 pass, 1 fail @ a5f23921
$ node scripts/docs-check.js
bare-code: docs/90-agent/todo/notify-2.md:18  "a233443d" stands where its name should be
```

唯一失敗是 `source.test.js` 對 eval-3.md，早於本任務。

我跑了約 100 條命令（證據在 verify-6-probe.txt，腳本是 verify-6-probe.js），每條在主樹與 worktree cwd 各呼叫一次 `preanswerHit`。第一次探測因為我自己的 shell 把 `\\` 吃掉，worktree cwd 其實是亂字串，已重做；以下只講重做後的結果。

- verify-5 全部項目 — held：逗號清單、`\tmp\x`、`/tmp/%X%`、`/TMP/x`、`C:Windows`、`/etc/.fankeel/tmp/x`、`//tmp/x`、`-- -rf`、`/tmp/x -- /etc/y`、`/tmp/x&&rm /etc/y` 兩種 cwd 都判 delete；`/tmp/x`、`$TMP/x`、`.fankeel/tmp/x`、`-Path:/tmp/x` 等正常寫法仍放行。
- 放行的 `rm` token 都是白名單形狀且留在 scratch／worktree — did not hold，因為 `cd` 沒被管到：
  - worktree cwd 下 `cd && rm -rf .ssh`、`cd - && rm -rf x`、`cd; rm -rf foo`、`popd && rm -rf x` 放行（裸 `cd` 回到家目錄，`cd -` 回到上一個目錄；`rm` 的相對路徑是白名單形狀，但已不在 worktree 內）。
  - 主樹 cwd 下 `cd /etc && rm -rf .fankeel/tmp/x` 放行：前導 `cd` 只在 worktree 分支檢查；影響較小（只刪別處的 `.fankeel/tmp|build`）。
  - `rm -rf /tmp/`、`/tmp/.`、`/tmp/./` 放行而 `/tmp` 本身判 delete：等於清空整個 /tmp，兩者不一致。
- 不經白名單的洞（對手找到，我重跑確認，兩種 cwd 皆回 null）：
  - `echo \"; rm -rf /home/u; echo \"`：`QUOTED` 不認反斜線跳脫的引號，把兩個 `\"` 配成一段遮掉，delete 字樣消失，`freeDelete` 根本沒被呼叫。此遮罩早於本任務（b6fb4133c）。
  - `git --no-pager clean -fdx`、`git --git-dir=.git --work-tree=src clean -fdx`：`HARD_STOPS.delete.re` 只容許 `-C`／`-c`，長選項藏住 `clean`；主樹 cwd 判 null（`git clean -fdx` 本身判 delete）。這行 regex 是本任務 edcfbd15f 寫的。
- 測試能變紅 — 大致 held：對手只讀了 guard-split.test.js:102-174，找不到必然不會紅的斷言，另指出 116 行與 117-118 行重複，沒有新增覆蓋；沒有測試涵蓋跳脫引號或長 git 選項。
- 未驗證：沒有在真 bash／PowerShell／cmd 驗展開行為；對手沒做 26 個 caller 的 blast-radius 閱讀與 subagent transcript 檢查；我沒有另派 opus 確認者，改由我自己重跑兩個對手命中（兩者都重現）。
- docs: docs-check 只有 notify-2.md:18（早於本任務）；沒有頁面因這次變更而變假。
- fixed here: none
- adversary: 裸 `cd`／`cd -`／`popd` 在 worktree 內放行、主樹前導 `cd` 未檢查、`/tmp/` 整個清空、跳脫引號遮掉 `rm`、`git` 長選項藏住 `clean` → build

reads:
lib/guard.js — freeDelete 前後的 cd 處理（約 523-535）、`QUOTED`（358）與 `HARD_STOPS.delete.re`（401）
tests/guard-split.test.js — 補上述五類斷言，並刪除 116、117-118 重複的斷言
.fankeel/build/task-20261105T221424/verify-6-probe.txt — 100 條實測結果，FREE 欄即放行
docs/90-agent/todo/guard-8.md — 若選擇不補，把這幾條併進已知代價

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Land","description":"白名單對 rm 路徑與上一輪驗證列出的全部項目成立，快速套件 6528 pass，僅一條早於本任務的 source 測試失敗；把裸 cd 放行、跳脫引號、git 長選項三類記為已知殘留後落地"},{"label":"Back to Build (Recommended)","description":"仍有真洞：worktree 內 `cd && rm -rf .ssh` 會刪到家目錄、`git --no-pager clean -fdx` 在主樹放行、`echo \\\"; rm -rf /x; echo \\\"` 躲過檢查；回 Build 補 cd 檢查、git 長選項與跳脫引號，再驗一輪"},{"label":"Stay in Verify","description":"先不決定路線，再補測別的 shell 展開行為"},{"label":"暫停","description":"先停在這裡，之後再接續"}]}],"next":"Verify 找到裸 cd、跳脫引號、git 長選項三類放行，待決定回 Build 或記為殘留"}
```
